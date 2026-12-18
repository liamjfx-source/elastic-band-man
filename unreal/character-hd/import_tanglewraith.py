"""Verify/extract the exact private Meshy ZIP; optionally import in Unreal Editor."""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import re
import shutil
import struct
from zipfile import ZipFile

ZIP_SHA = '1a78206dc0bffaabf21e608b779e9dea497483764a3c2f050d10d5900b36439f'
FBX_MAGIC = b'Kaydara FBX Binary  \0\x1a\0'
PNG_MAGIC = b'\x89PNG\r\n\x1a\n'
DEST = '/Game/BlackwaterCharacterPort/Tanglewraith_HD_Review'
MAX_UNPACKED = 1_500_000_000


def digest(path):
    h = hashlib.sha256()
    with path.open('rb') as stream:
        for block in iter(lambda:stream.read(1024*1024),b''):
            h.update(block)
    return h.hexdigest()


def classify(archive):
    found, metadata = {}, {}
    total = 0
    for info in archive.infolist():
        name = info.filename
        if info.is_dir():
            continue
        if ('\\' in name or ':' in name or name.startswith('/') or
                '..' in PurePosixPath(name).parts or (info.external_attr >> 16)&0o170000 == 0o120000):
            raise ValueError(f'Unsafe ZIP entry: {name!r}')
        total += info.file_size
        if total>MAX_UNPACKED or not info.file_size or info.flag_bits&1:
            raise ValueError('Invalid/encrypted archive members or uncompressed size exceeds budget')
        basename = PurePosixPath(name).name
        lower = basename.lower()
        with archive.open(info) as entry:
            hdr = entry.read(27)
        if lower.endswith('.fbx'):
            if hdr[:23]!=FBX_MAGIC or len(hdr)!=27 or struct.unpack_from('<I',hdr,23)[0]!=7400:
                raise ValueError(f'Not the expected binary FBX 7400: {basename}')
            walk = bool(re.search(r'walk(?:ing)?',lower))
            run = bool(re.search(r'run(?:ning)?',lower))
            if walk and run:raise ValueError(f'Ambiguous motion name: {basename}')
            key = 'walk' if walk else 'run' if run else 'mesh'
            details = {'type':'fbx','version':7400}
        elif lower.endswith('.png'):
            if len(hdr)<24 or hdr[:8]!=PNG_MAGIC or hdr[12:16]!=b'IHDR':
                raise ValueError(f'Missing PNG IHDR: {basename}')
            wh = struct.unpack_from('>II',hdr,16)
            roles = [x for x in ('normal','roughness','metallic') if x in lower]
            if len(roles)>1:raise ValueError(f'Ambiguous texture name: {basename}')
            key = roles[0] if roles else 'base_color'
            side = 8192 if key=='base_color' else 4096
            if wh!=(side,side):raise ValueError(f'{basename}: expected {side}x{side}, got {wh}')
            details = {'type':'png','width':wh[0],'height':wh[1]}
        else:
            raise ValueError(f'Unexpected non-directory ZIP entry: {basename}')
        if key in found:
            raise ValueError(f'Duplicate {key} in archive')
        found[key]=info
        metadata[key]={'source_name':basename,'bytes':info.file_size,**details}
    if set(found)!={'mesh','walk','run','base_color','normal','roughness','metallic'}:
        raise ValueError(f'Incorrect archive members: {sorted(found)}')
    return found,metadata


def stage(path, output, expected_sha=ZIP_SHA):
    if output.exists():raise ValueError(f'Refusing to replace {output}')
    actual = digest(path)
    if actual!=expected_sha:raise ValueError(f'Archive SHA-256 mismatch: {actual}')
    with ZipFile(path) as archive:
        found,metadata=classify(archive)
        output.mkdir(parents=True,exist_ok=False)
        try:
            for key,info in sorted(found.items()):
                name=key+('.fbx' if metadata[key]['type']=='fbx' else '.png')
                target=output/name
                # Stream to fixed names, read to EOF for CRC verification.
                with archive.open(info) as src,target.open('xb') as dst:
                    shutil.copyfileobj(src,dst,1024*1024)
                metadata[key].update(staged_name=name,sha256=digest(target))
            report=dict(archive_sha256=actual,members=metadata)
            (output/'preflight.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf8')
        except BaseException:
            # Only files created by this invocation in the newly created folder.
            for key in found:
                for ext in ('fbx','png'):(output/f'{key}.{ext}').unlink(missing_ok=True)
            (output/'preflight.json').unlink(missing_ok=True)
            output.rmdir()
            raise
    return report


def editor_import(output, members):
    import unreal
    assets = unreal.get_editor_subsystem(unreal.EditorAssetSubsystem)
    tools = unreal.AssetToolsHelpers.get_asset_tools()
    if assets.does_directory_exist(DEST):
        raise ValueError(f'Refusing to overwrite {DEST}. A partial import must be reviewed first.')
    world = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
    if world.is_in_play_in_editor():
        raise ValueError('Stop Play In Editor before importing.')
    def task(role, folder, cls, options=None):
        imp=unreal.AssetImportTask()
        for k,v in {'filename':str(output/members[role]['staged_name']),
                    'destination_path':f'{DEST}/{folder}','automated':True,'replace_existing':False,
                    'save':False}.items():
            imp.set_editor_property(k,v)
        if options is not None:
            # Dedicated legacy factory so explicit animation-only settings aren't
            # silently ignored by a different Interchange pipeline.
            imp.set_editor_property('factory',unreal.FbxFactory())
            imp.set_editor_property('options',options)
        tools.import_asset_tasks([imp])
        objects=[x for x in imp.get_objects() if isinstance(x,cls)]
        if len(objects)!=1:raise RuntimeError(f'{role}: expected one {cls.__name__}; got {len(objects)}')
        return objects[0]
    def fbx(skeleton=None):
        is_mesh=skeleton is None
        opts=unreal.FbxImportUI()
        kind=(unreal.FBXImportType.FBXIT_SKELETAL_MESH if is_mesh else unreal.FBXImportType.FBXIT_ANIMATION)
        for k,v in {'automated_import_should_detect_type':False,'mesh_type_to_import':kind,
                   'import_mesh':is_mesh,'import_as_skeletal':True,'import_animations':not is_mesh,
                   'import_materials':False,'import_textures':False}.items():
            opts.set_editor_property(k,v)
        if not is_mesh:
            opts.set_editor_property('skeleton',skeleton)
            anim_data=opts.get_editor_property('anim_sequence_import_data')
            anim_data.set_editor_property('use_default_sample_rate',False)
            anim_data.set_editor_property('custom_sample_rate',60)
        return opts
    def canonical(obj, folder, name):
        # Stable paths consumed by native ABlackwaterCharacter; do not rely
        # on FBX-generated take names.
        target=f'{DEST}/{folder}/{name}'
        if obj.get_path_name().split('.')[0]!=target:
            if assets.does_asset_exist(target) or not assets.rename_asset(obj.get_path_name(),target):
                raise RuntimeError(f'Could not assign stable runtime asset path {target}')
        result=assets.load_asset(target)
        if result is None:raise RuntimeError(f'Missing runtime asset {target}')
        return result
    mesh=canonical(task('mesh','Mesh',unreal.SkeletalMesh,fbx()),'Mesh','SK_Tanglewraith')
    skeleton=mesh.get_editor_property('skeleton')
    if skeleton is None:raise RuntimeError('Imported mesh has no skeleton')
    anims={}
    for role in ('walk','run'):
        seq=canonical(task(role,'Motion',unreal.AnimSequence,fbx(skeleton)),'Motion','A_Tanglewraith_'+role.capitalize())
        if seq.get_editor_property('skeleton')!=skeleton or seq.get_play_length()<=0:
            raise RuntimeError(f'{role}: incompatible skeleton or empty motion')
        anims[role]={'asset':seq.get_path_name(),'seconds':seq.get_play_length()}
    mat=tools.create_asset('M_Tanglewraith_Rubber',f'{DEST}/Material',unreal.Material,unreal.MaterialFactoryNew())
    if mat is None:raise RuntimeError('Cannot create review material')
    ml=unreal.MaterialEditingLibrary
    for row,(role,prop,sampler) in enumerate((
            ('base_color',unreal.MaterialProperty.MP_BASE_COLOR,unreal.MaterialSamplerType.SAMPLERTYPE_COLOR),
            ('normal',unreal.MaterialProperty.MP_NORMAL,unreal.MaterialSamplerType.SAMPLERTYPE_NORMAL),
            ('roughness',unreal.MaterialProperty.MP_ROUGHNESS,unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_GRAYSCALE))):
        tex=task(role,'Textures',unreal.Texture2D)
        tex.set_editor_property('srgb',role=='base_color')
        if role=='normal':tex.set_editor_property('compression_settings',unreal.TextureCompressionSettings.TC_NORMALMAP)
        if role=='roughness':tex.set_editor_property('compression_settings',unreal.TextureCompressionSettings.TC_GRAYSCALE)
        exp=ml.create_material_expression(mat,unreal.MaterialExpressionTextureSample,-400,300*row + 500)
        exp.set_editor_property('texture',tex)
        exp.set_editor_property('sampler_type',sampler)
        if not ml.connect_material_property(exp,'R' if role=='roughness' else 'RGB',prop):
            raise RuntimeError(f'Could not connect {role} on review material')
    zero=ml.create_material_expression(mat,unreal.MaterialExpressionConstant,-400,300)
    zero.set_editor_property('r',0.)
    if not ml.connect_material_property(zero,'',unreal.MaterialProperty.MP_METALLIC):
        raise RuntimeError('Could not apply nonmetallic rubber')
    ml.recompile_material(mat)
    slots=mesh.get_editor_property('materials')
    if len(slots)!=1:raise RuntimeError('Expected one mesh material slot; review mapping manually')
    slot=slots[0]
    slot.set_editor_property('material_interface',mat)
    mesh.set_editor_property('materials',[slot])
    if not assets.save_directory(DEST,only_if_is_dirty=False,recursive=True):
        raise RuntimeError(f'Asset save failed in {DEST}')
    report={'mesh':mesh.get_path_name(),'skeleton':skeleton.get_path_name(),
            'material':mat.get_path_name(),'animations':anims,
            'not_tested':['pose/foot contact','root motion','stretch','LOD','cook','device performance']}
    (output/'unreal_import.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf8')
    unreal.log(f'Installed HD character content at {DEST}; native pawn selects it automatically when all three assets exist.')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive',type=Path)
    parser.add_argument('new_output_folder',type=Path)
    parser.add_argument('--editor-import',action='store_true')
    ns=parser.parse_args()
    output=ns.new_output_folder.resolve()
    report=stage(ns.archive.resolve(),output)
    print(json.dumps(report,indent=2))
    if ns.editor_import:editor_import(output,report['members'])
