"""Run inside Unreal Editor with Python Editor Script Plugin enabled.

Asset-only: py path/to/import_browser_world.py D:/UnpackedBlackwater
Opt-in preview: add --preview world (or training/dungeon_1_bays/dungeon_4_bays/dungeon_12_bays).
New imported assets use /Game/BlackwaterWorldPort, without modifying existing maps.
"""
from __future__ import annotations

import argparse
from hashlib import sha256
import json
import math
from pathlib import Path
import re
import struct
import tempfile

import unreal

ROOT='/Game/BlackwaterWorldPort'
MODES=('world','lab','annex0','annex1','annex2','annex3','training',
       'dungeon_1_bays','dungeon_4_bays','dungeon_12_bays')
SURFACE_MESHES={'blackwater','ashwick','structures','vegetation'}
POOL_BOTTOM=-2.45
TINT_SLOTS=('VertexTint','Timber','Brick','Road','Earth','Water')
ATLAS_SLOTS=('OriginalSignAtlas','OriginalFoliageCutout')
PIN='40a5704f87b0580be3f73e978b5c2a1d4aa1cf13'


def verified_asset(directory, info):
    name=info['file']
    if not re.fullmatch(r'[a-z][a-z0-9_]*\.glb',name):raise ValueError(f'Invalid asset name: {name!r}')
    p=directory/name
    if not p.is_file() or sha256(p.read_bytes()).hexdigest()!=info['sha256']:
        raise ValueError(f'SHA-256 mismatch: {p}')
    return p


def import_mesh(tools, path, dest):
    task=unreal.AssetImportTask()
    for key,val in (('filename',str(path)),('destination_path',dest),
            ('automated',True),('replace_existing',False),('save',True)):
        task.set_editor_property(key,val)
    tools.import_asset_tasks([task])
    meshes=[obj for obj in task.get_objects() if isinstance(obj,unreal.StaticMesh)]
    if len(meshes)!=1:
        raise RuntimeError(f'Expected one StaticMesh from {path.name}; got {len(meshes)}. Check Interchange log.')
    return meshes[0]


def calibrated_axes(mesh, probe):
    bounds=mesh.get_bounds()
    local=[bounds.origin.x,bounds.origin.y,bounds.origin.z]
    extents=[bounds.box_extent.x,bounds.box_extent.y,bounds.box_extent.z]
    src=probe['source_half_extent']; centers=probe['source_center']
    # Probe extents are 1:2:3. Derive scale and permutation, then check signed
    # centres independently; fail closed if Interchange recentered or distorted it.
    scale=min(extents)/min(src)
    if not math.isclose(scale,100,rel_tol=.015):
        raise ValueError(f'Unexpected metre-to-cm conversion: {scale}')
    result=[]
    for actual,c in zip(extents,local):
        k=min(range(3),key=lambda i:abs(actual-src[i]*scale))
        if not math.isclose(actual,src[k]*scale,rel_tol=.015):raise ValueError('Probe dimension mismatch')
        if not math.isclose(abs(c),centers[k]*scale,rel_tol=.015):raise ValueError('Probe centre mismatch')
        result.append((k,-1 if c<0 else 1))
    if sorted(x[0] for x in result)!=[0,1,2]:raise ValueError('Probe axes are not a permutation')
    def pos(x,y,z):
        values=(x,y,z)
        return unreal.Vector(*(values[i]*sign*scale for i,sign in result))
    def size(x,y,z):
        values=(x,y,z)
        # Engine Cube is 100 cm; scale actor by source size in metres.
        return unreal.Vector(*(values[i]*scale/100 for i,_ in result))
    return result,pos,size


def static_actor(spawn, label, mesh, loc, scale=None, collider=False, rotation=None):
    a=spawn(unreal.StaticMeshActor,loc,rotation if rotation is not None else unreal.Rotator())
    a.set_actor_label(label)
    comp=a.get_editor_property('static_mesh_component')
    comp.set_static_mesh(mesh)
    comp.set_collision_profile_name(unreal.Name('BlockAll' if collider else 'NoCollision'))
    if scale is not None:a.set_actor_scale3d(scale)
    if collider:
        a.set_actor_hidden_in_game(True)
        comp.set_cast_shadow(False)
    return a


def marker(spawn,label,loc):
    a=spawn(unreal.TargetPoint,loc,unreal.Rotator())
    a.set_actor_label(label)
    return a


def footprint(row):
    x,z,w,d=(row[k] for k in ('x','z','w','d'))
    return x-w/2,x+w/2,z-d/2,z+d/2


def subtract(rect, cut):
    l,r,b,f=rect
    L,R,B,F=cut
    x0,x1,z0,z1=max(l,L),min(r,R),max(b,B),min(f,F)
    if x0>=x1 or z0>=z1:return [rect]
    return [(a,c,d,e) for a,c,d,e in ((l,x0,b,f),(x1,r,b,f),
            (x0,x1,b,z0),(x0,x1,z1,f)) if a<c and d<e]


def cut_rect(rect, cuts):
    pieces=[rect]
    for cut in cuts:pieces=[part for piece in pieces for part in subtract(piece,cut)]
    return pieces


def walk_layout(mode, registry, legacy_structure_collision=False):
    """Pure metre-space preview layout; source surfaces, pools and scoped solids."""
    fac=registry['tutorial']
    if mode=='world':
        a=registry['ashwickBounds']; s=registry['surfaceBounds']
        bounds=(a['left'],s['half'],a['back'],s['end'])
        point=(0,30)
        meshes=SURFACE_MESHES
        pools=[]
    elif mode=='training':
        t=fac['bounds']
        bounds=(t['x0'],t['x1'],t['z0'],t['z1'])
        spawn=fac['bays'][0]['spawn']
        point=(spawn['x'],spawn['z'])
        meshes={'tutorial'}
        pools=fac['pools']
    elif mode=='lab':
        bounds=(-14,14,-96,12)
        point=tuple(next(row['to'] for row in registry['sites'] if row['kind']=='lab'))
        meshes={'lab_caves','lab_caves_transition'}
        pools=registry['pools']
    elif mode.startswith('annex'):
        point=tuple(next(row['to'] for row in registry['sites'] if row['kind']==mode))
        x,_=point
        bounds=(x-9.6,x+9.6,-24.4,8.4)
        meshes={mode}
        pools=registry['pools']
    elif mode.startswith('dungeon_'):
        n=int(mode.split('_')[1])
        bounds=(-4.54,4.54,219-n*6,224)
        point=(0,221)
        meshes={mode}
        pools=[]
    else:
        raise ValueError(f'Unknown layout: {mode}')
    l,r,b,f=bounds
    def overlaps(row):
        L,R,B,F=footprint(row)
        return min(r,R)>max(l,L) and min(f,F)>max(b,B)
    holes=[]
    for row in filter(overlaps,pools):
        L,R,B,F=footprint(row)
        holes.append((max(l,L),min(r,R),max(b,B),min(f,F)))
    boxes=[]
    def slab(label, rect, top, thickness):
        l,r,b,f=rect
        boxes.append((label,(l+r)/2,top-thickness/2,(b+f)/2,r-l,thickness,f-b))
    for n,rect in enumerate(cut_rect(bounds,holes)):slab(f'floor {n}',rect,0,.35)
    for i,hole in enumerate(holes):
        for j,rect in enumerate(cut_rect(hole,holes[:i])):
            slab(f'pool bed {i}.{j}',rect,POOL_BOTTOM,.3)
    # In the browser, scene boundaries constrain movement even where there is
    # no modelled wall. Give the preview the same hard boundary.
    for label,rect in [('west',(l-.3,l,b-.3,f+.3)),('east',(r,r+.3,b-.3,f+.3)),
                       ('north',(l,r,b-.3,b)),('south',(l,r,f,f+.3))]:
        slab('edge '+label,rect,24,27)
    if mode=='training':
        groups=(('wall',fac['solids']),('island',fac['safe']),('deck',fac['decks']))
    elif mode.startswith('dungeon_'):
        groups=()
    else:
        groups=(('wall',registry['blocks']),('overhead',registry['overhead']),
                ('island',registry['safe']),('deck',registry['platforms']))
    for kind,rows in groups:
        for i,row in enumerate(rows):
            if not overlaps(row) or min(row['h'],row['w'],row['d'])<=0:continue
            label=f'{kind} {row.get("sourceId",i)}'
            h=row['h']
            if kind=='deck':slab(label,footprint(row),h,.18)
            elif kind=='island':slab(label,footprint(row),h,max(h,.18)-POOL_BOTTOM)
            else:boxes.append((label,row['x'],row.get('y',h/2),row['z'],row['w'],h,row['d']))
    if mode=='world' and legacy_structure_collision:
        # Ashwick's hand-authored interiors need their own collider export.
        # Applying these legacy fallbacks there can close the authored doors.
        legacy={p['name'] for p in registry['plots'] if not p.get('ashwick')}
        for row in registry['structures']:
            if row['plot'] not in legacy or row.get('kind','wall') not in ('wall','roof','partition'):
                continue
            h=row['h']*row['n']/3
            if h<=0 or not overlaps(row):continue
            boxes.append(('structure '+row['sourceId'],row['x'],row.get('y',0)+h/2,row['z'],row['w'],h,row['d']))
    return meshes,point,boxes


def native_cm(x,h,z):
    # Same relative coordinate convention as FBuilder::Pos in AshwickPreview;
    # no live ACharacter-specific origin is implied in this level.
    return ((z-97)*100,(x+134)*100,h*100)


def apply_axis(axis, xyz):
    return tuple(xyz[k]*sign for k,sign in axis)


def mesh_native_yaw(axis):
    x,z,up=(apply_axis(axis,v) for v in ((1,0,0),(0,0,1),(0,1,0)))
    angle=math.atan2(x[0],x[1])
    c,s=math.cos(angle),math.sin(angle)
    def rotate(v):return (c*v[0]-s*v[1],s*v[0]+c*v[1],v[2])
    expects=((0,1,0),(1,0,0),(0,0,1))
    if not all(abs(a-b)<1e-6 for vec,expected in zip((x,z,up),expects) for a,b in zip(rotate(vec),expected)):
        raise ValueError('Native QA cannot map this imported basis by a single upright rotation')
    return round(math.degrees(angle))


def glb_json(stream, name):
    magic,version,total=struct.unpack('<4sII',stream.read(12))
    length,kind=struct.unpack('<I4s',stream.read(8))
    if magic!=b'glTF' or version!=2 or kind!=b'JSON' or not 0<length<5_000_000:
        raise ValueError(f'Unexpected glTF header: {name}')
    return json.loads(stream.read(length)),total


def source_materials(file):
    with file.open('rb') as stream:
        doc,_=glb_json(stream,file.name)
        return {m['name'] for m in doc['materials']}


def read_original_atlases(files, expected):
    """Read only verified embedded PNG byte ranges. No external URI fetching."""
    found={}
    for p in files.values():
        with p.open('rb') as stream:
            doc,total=glb_json(stream,p.name)
            if total!=p.stat().st_size:raise ValueError(f'Invalid size for {p.name}')
            size,kind=struct.unpack('<I4s',stream.read(8))
            start=stream.tell()
            if kind!=b'BIN\0' or start+size!=total:raise ValueError(f'Invalid GLB binary chunk: {p.name}')
            for image in doc.get('images',()):
                name=image.get('name')
                if name not in ('signs','bough'):continue
                view=doc['bufferViews'][image['bufferView']]
                offset,n=view.get('byteOffset',0),view['byteLength']
                if (image.get('mimeType')!='image/png' or view.get('buffer')!=0 or
                        not 0<=offset<size or not 24<=n<=8_000_000 or offset+n>size):
                    raise ValueError(f'Invalid embedded atlas {name} in {p.name}')
                stream.seek(start+offset)
                png=stream.read(n)
                if not png.startswith(bytes.fromhex('89504e470d0a1a0a')) or sha256(png).hexdigest()!=expected.get(name):
                    raise ValueError(f'Original atlas hash mismatch for {name} in {p.name}')
                found[name]=png
    return found


def source_slot_kind(slot, material, source):
    def identifies(value, name):
        return name.casefold() in re.split(r'[^a-z0-9]+',value.casefold())
    # Explicit atlas IDs win over tint and are never replaced by a tint material.
    for name in ATLAS_SLOTS:
        if name in source and (len(source)==1 or any(identifies(v,name) for v in (slot,material))):
            return name
    tint=set(TINT_SLOTS)&source
    for name in TINT_SLOTS:
        if name in tint and (len(source)==1 or any(identifies(v,name) for v in (slot,material))):
            return name
    if tint and not(set(ATLAS_SLOTS)&source):return 'VertexTint'
    return None


def slot_is_tinted(slot, material, source):
    return source_slot_kind(slot,material,source)=='tint'


def make_tint_material(tools, assets, dest, tag='VertexTint'):
    name='M_BW_Source'+tag
    material=tools.create_asset(name,dest,unreal.Material,unreal.MaterialFactoryNew())
    if material is None:raise RuntimeError('Could not create isolated vertex tint material')
    lib=unreal.MaterialEditingLibrary
    color=lib.create_material_expression(material,unreal.MaterialExpressionVertexColor,-360,0)
    rough=lib.create_material_expression(material,unreal.MaterialExpressionConstant,-360,180)
    rough.set_editor_property('r',.9)
    if not (lib.connect_material_property(color,'RGB',unreal.MaterialProperty.MP_BASE_COLOR) and
            lib.connect_material_property(rough,'',unreal.MaterialProperty.MP_ROUGHNESS)):
        raise RuntimeError('Could not wire vertex tint and roughness')
    material.set_editor_property('two_sided',True)
    lib.recompile_material(material)
    if not assets.save_loaded_asset(material):raise RuntimeError('Could not save vertex tint material')
    return material


def make_atlas_materials(tools, assets, dest, pngs):
    mapping={}
    lib=unreal.MaterialEditingLibrary
    with tempfile.TemporaryDirectory(prefix='bw-world-atlases-') as folder:
        for name,data in sorted(pngs.items()):
            tex_path=Path(folder)/f'T_BW_Original_{name}.png'
            tex_path.write_bytes(data)
            task=unreal.AssetImportTask()
            for key,value in [('filename',str(tex_path)),('destination_path',dest),
                              ('automated',True),('replace_existing',False),('save',False)]:
                task.set_editor_property(key,value)
            tools.import_asset_tasks([task])
            textures=[x for x in task.get_objects() if isinstance(x,unreal.Texture2D)]
            if len(textures)!=1:raise RuntimeError(f'Could not import one {name} texture')
            tex=textures[0]
            tex.set_editor_property('srgb',True)
            leaf=name=='bough'
            tex.set_editor_property('compression_no_alpha',not leaf)
            mat=tools.create_asset(f'M_BW_Original_{name}',dest,unreal.Material,unreal.MaterialFactoryNew())
            if mat is None:raise RuntimeError(f'Could not create {name} material')
            mat.set_editor_property('two_sided',True)
            sample=lib.create_material_expression(mat,unreal.MaterialExpressionTextureSample,-640,0)
            sample.set_editor_property('texture',tex)
            sample.set_editor_property('sampler_type',unreal.MaterialSamplerType.SAMPLERTYPE_COLOR)
            if leaf:
                mat.set_editor_property('blend_mode',unreal.BlendMode.BLEND_MASKED)
                mat.set_editor_property('opacity_mask_clip_value',.27)
                vertex=lib.create_material_expression(mat,unreal.MaterialExpressionVertexColor,-640,280)
                multiply=lib.create_material_expression(mat,unreal.MaterialExpressionMultiply,-320,0)
                if not all((lib.connect_material_expressions(sample,'RGB',multiply,'A'),
                        lib.connect_material_expressions(vertex,'RGB',multiply,'B'),
                        lib.connect_material_property(multiply,'',unreal.MaterialProperty.MP_BASE_COLOR),
                        lib.connect_material_property(sample,'A',unreal.MaterialProperty.MP_OPACITY_MASK))):
                    raise RuntimeError('Could not connect the original masked foliage graph')
            else:
                mat.set_editor_property('shading_model',unreal.MaterialShadingModel.MSM_UNLIT)
                if not lib.connect_material_property(sample,'RGB',unreal.MaterialProperty.MP_EMISSIVE_COLOR):
                    raise RuntimeError('Could not connect the original sign atlas graph')
            lib.recompile_material(mat)
            if not all(assets.save_loaded_asset(x) for x in (tex,mat)):
                raise RuntimeError(f'Could not save original {name} atlas assets')
            mapping['OriginalFoliageCutout' if leaf else 'OriginalSignAtlas']=mat
    return mapping


def apply_review_materials(actor, overrides, materials_in_source):
    comp=actor.get_editor_property('static_mesh_component')
    summary={}
    for i,slot in enumerate(comp.get_material_slot_names()):
        current=comp.get_material(i)
        name=current.get_name() if current is not None else ''
        kind=source_slot_kind(str(slot),name,materials_in_source)
        if kind in overrides:
            comp.set_material(i,overrides[kind])
        summary[f'{i}:{slot}']=kind if kind in overrides else 'unchanged'
    unreal.log(f'{actor.get_actor_label()} material mapping: {summary}')


def spawn_walk_preview(spawn, mode, meshes, registry, pos, dims, cube, axis,
                       native_review=False, vertex_tint=None, material_map=None):
    selected,(x,z),boxes=walk_layout(mode,registry,legacy_structure_collision=native_review)
    mesh_origin=unreal.Vector()
    mesh_rotation=unreal.Rotator()
    if native_review:
        mesh_origin=unreal.Vector(*native_cm(0,0,0))
        mesh_rotation=unreal.Rotator(yaw=mesh_native_yaw(axis))
        pos=lambda x,h,z:unreal.Vector(*native_cm(x,h,z))
        dims=lambda w,h,d:unreal.Vector(d,w,h)
    for name in sorted(selected):
        actor=static_actor(spawn,f'BW source mesh: {name}',meshes[name],mesh_origin,rotation=mesh_rotation)
        if vertex_tint is not None:
            apply_review_materials(actor,vertex_tint,material_map[name])
    for label,x0,y0,z0,w,h,d in boxes:
        static_actor(spawn,'BW '+label,cube,pos(x0,y0,z0),dims(w,h,d),True)
    # Subtract translation by taking the difference between two points.
    heading=pos(0,0,-1)-pos(0,0,0)
    yaw=math.degrees(math.atan2(heading.y,heading.x))
    if mode=='world' and native_review and vertex_tint and 'OriginalFoliageCutout' in vertex_tint:
        # Playable R3 starts on the existing native Ashwick road and uses the
        # same frame as its runtime survival markers.
        x,z=-134,97
    a=spawn(unreal.PlayerStart,pos(x,1.3,z),unreal.Rotator(yaw=yaw))
    a.set_actor_label('Blackwater walk test start')
    sun=spawn(unreal.DirectionalLight,pos(x,12,z),unreal.Rotator(pitch=-50,yaw=yaw-35))
    sun.set_actor_label('Blackwater preview key')
    # UE 5.9 Python exposes the component as a property, not get_light_component().
    sun.light_component.set_mobility(unreal.ComponentMobility.MOVABLE)


def preview(mode, meshes, registry, probe, path_root, walk=False, native_review=False,
            vertex_tint=None, material_map=None, repair_atlases=False, map_suffix='', dress_callback=None):
    lvl=unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
    asset=unreal.get_editor_subsystem(unreal.EditorAssetSubsystem)
    actors=unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
    if lvl.is_in_play_in_editor():raise RuntimeError('Stop Play In Editor first')
    if unreal.EditorLoadingAndSavingUtils.get_dirty_map_packages():
        raise RuntimeError('Save the current level before creating this isolated preview')
    prefix='NativeLooks' if repair_atlases else 'NativeWalk' if native_review else 'Walk' if walk else 'Preview'
    path=f'{path_root}/Maps/{prefix}_{mode}{map_suffix}'
    if asset.does_asset_exist(path):raise RuntimeError(f'Refusing to overwrite {path}')
    axis,pos,dims=calibrated_axes(meshes['axis_probe'],probe)
    unreal.log(f'Browser coordinate routing (index, sign): {axis}')
    cube=asset.load_asset('/Engine/BasicShapes/Cube.Cube')
    if cube is None:raise RuntimeError('Missing Engine Cube collision proxy')
    if native_review:mesh_native_yaw(axis)
    if not lvl.new_level(path):raise RuntimeError(f'Cannot create isolated preview {path}')
    spawn=actors.spawn_actor_from_class
    if walk:
        spawn_walk_preview(spawn,mode,meshes,registry,pos,dims,cube,axis,native_review,vertex_tint,material_map)
        if dress_callback is not None:dress_callback(axis)
        if not lvl.save_current_level():raise RuntimeError(f'Cannot save walk test {path}')
        unreal.log(f'Created {path}. Layout and movement test only; no gameplay parity or save compatibility claim.')
        return
    selected=(set(meshes)-{'axis_probe','tutorial'}-{x for x in meshes if x.startswith(('dungeon_','placard_'))}) if mode=='world' else (
        {'tutorial'} if mode=='training' else {mode})
    for name in sorted(selected):static_actor(spawn,f'BW source mesh: {name}',meshes[name],unreal.Vector())
    if mode=='world':
        for rows,kind in ((registry['blocks'],'walls'),(registry['overhead'],'overheads')):
            for row in rows:
                height=row['h']
                if min(height,row['w'],row['d'])<=0:continue
                z_center=row.get('y',height/2)
                static_actor(spawn,f'BW {kind} {row["sourceId"]}',cube,pos(row['x'],z_center,row['z']),
                             dims(row['w'],height,row['d']),True)
        for row in registry['sites']:
            name=row['name']
            marker(spawn,'BW entrance: '+name,pos(row['x'],0,row['z']))
            marker(spawn,'BW arrival: '+name,pos(row['to'][0],0,row['to'][1]))
        for row in registry['plots']:
            marker(spawn,'BW plot: '+row['name'],pos(row['x'],0,row['z']))
        for row in registry['resourceNodes']:
            marker(spawn,'BW resource: '+row['type']+' '+row['sourceId'],pos(row['x'],0,row['z']))
    elif mode=='training':
        for row in registry['tutorial']['solids']:
            static_actor(spawn,'BW training '+row['kind'],cube,pos(row['x'],row['h']/2,row['z']),
                         dims(row['w'],row['h'],row['d']),True)
        for k,v in registry['tutorial']['anchors'].items():
            marker(spawn,f'BW tutorial: {k} ({v["label"]})',pos(v['x'],0,v['z']))
    if not lvl.save_current_level():raise RuntimeError(f'Preview created, but could not save {path}')
    unreal.log(f'Created {path}. Geometry/selected static collision only; not a gameplay-ready map.')


def run(directory, mode, walk=False, native_review=False, repair_atlases=False):
    manifest=json.loads((directory/'world-export.json').read_text(encoding='utf-8'))
    if manifest.get('schema')!=1 or manifest.get('browser_commit')!=PIN:
        raise ValueError('Unexpected world schema or browser commit')
    registry_path=directory/'world-registry.json'
    packed=registry_path.read_bytes()
    if sha256(packed).hexdigest()!=manifest['registry_sha256']:
        raise ValueError('World registry SHA-256 mismatch')
    registry=json.loads(packed)
    assets={**manifest['assets'],'axis_probe':manifest['axis_probe']}
    files={k:verified_asset(directory,v) for k,v in assets.items()}
    editor_assets=unreal.get_editor_subsystem(unreal.EditorAssetSubsystem)
    stem=f'{ROOT}/Source_{PIN[:8]}'
    if repair_atlases and not native_review:raise ValueError('--repair-atlases requires --native-review')
    if native_review and not walk:raise ValueError('--native-review requires --walk')
    if walk and mode is None:raise ValueError('--walk requires --preview')
    if not walk and mode in ('lab','annex0','annex1','annex2','annex3'):
        raise ValueError('Isolated lab/annex levels require --walk')
    if walk:
        # Validate before creating packages. Import only geometry placed in this level.
        selected,_,_=walk_layout(mode,registry)
        files={k:files[k] for k in sorted(selected|{'axis_probe'})}
    atlas_bytes=read_original_atlases(files,manifest['atlas_sha256']) if repair_atlases else None
    if repair_atlases and mode=='world' and set(atlas_bytes)!={'signs','bough'}:
        raise ValueError('Expected both original atlases in the selected R2 world geometry')
    folder=('native_looks_'+mode) if repair_atlases else ('native_walk_'+mode) if native_review else ('walk_'+mode) if walk else mode
    dest=stem+('/Assets' if folder is None else '/'+folder+'/Assets')
    if editor_assets.does_directory_exist(dest):raise RuntimeError(f'Refusing to overwrite {dest}')
    tools=unreal.AssetToolsHelpers.get_asset_tools()
    meshes={name:import_mesh(tools,files[name],f'{dest}/{name}') for name in sorted(files)}
    surface_material={tag:make_tint_material(tools,editor_assets,dest,tag) for tag in TINT_SLOTS} if native_review else None
    if atlas_bytes:
        surface_material.update(make_atlas_materials(tools,editor_assets,dest,atlas_bytes))
    material_map={k:source_materials(p) for k,p in files.items()} if native_review else None
    if mode is not None:
        preview(mode,meshes,registry,manifest['axis_probe'],stem,walk,native_review,surface_material,material_map,repair_atlases)
    unreal.log(f'Imported {len(meshes)} verified meshes into {dest}')


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('export_directory',type=Path)
    cli.add_argument('--preview',choices=MODES)
    cli.add_argument('--walk',action='store_true',help='create an isolated layout/movement QA level')
    cli.add_argument('--native-review',action='store_true',help='use the native preview frame, R3 collision and vertex tint')
    cli.add_argument('--repair-atlases',action='store_true',help='explicitly restore original sign and foliage shaders')
    ns=cli.parse_args()
    run(ns.export_directory.resolve(),ns.preview,ns.walk,ns.native_review,ns.repair_atlases)
