"""R4.1: recreate the generated R4 layout using its existing meshes and add
the pinned browser's sceneDecor GLBs. Never overwrite the baseline level,
reimport the HD character, or mutate browser files. Props are visual only
until their original interaction/collision semantics are migrated.
"""
import json
import math
import re
from hashlib import sha256
from pathlib import Path
import unreal

SUFFIX='_Dressed'

def one_mesh(assets, folder):
    meshes=[]
    for name in assets.list_assets(folder,recursive=True,include_folder=False):
        if assets.find_asset_data(name).asset_class_path.asset_name==unreal.Name('StaticMesh'):
            obj=assets.load_asset(name)
            if isinstance(obj,unreal.StaticMesh):meshes.append(obj)
    if len(meshes)!=1:raise RuntimeError(f'Expected one installed source mesh in {folder}; got {len(meshes)}')
    return meshes[0]

def import_prop(assets,tools,source,destination,info):
    if not source.is_file() or sha256(source.read_bytes()).hexdigest()!=info['sha256']:
        raise ValueError(f'Prop source hash mismatch: {source.name}')
    if assets.does_directory_exist(destination):
        return one_mesh(assets,destination)
    task=unreal.AssetImportTask()
    for key,value in (('filename',str(source)),('destination_path',destination),
                      ('automated',True),('replace_existing',False),('save',True)):
        task.set_editor_property(key,value)
    tools.import_asset_tasks([task])
    meshes=[obj for obj in task.get_objects() if isinstance(obj,unreal.StaticMesh)]
    if len(meshes)!=1:raise RuntimeError(f'{source.name}: expected one static mesh, received {len(meshes)}')
    return meshes[0]

def add_props(world,folder,registry,manifest,dest,axis):
    assets=unreal.get_editor_subsystem(unreal.EditorAssetSubsystem)
    tools=unreal.AssetToolsHelpers.get_asset_tools()
    actors=unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
    loaded={}
    skipped=[]
    placed=0
    # Same normalized maximum dimension and ground-centred origin as bwParseGLB.
    # The source-world export reflects browser Z into glTF; original prop GLBs
    # are not reflected. Restore that reflection on the corresponding local axis.
    reflected_axis=next(i for i,(source_index,sign) in enumerate(axis) if source_index==2)
    for entry in registry['sceneDecor']:
        name=entry['n']
        if not re.fullmatch(r'[a-z0-9-]+',name):
            raise ValueError(f'Invalid prop name {name!r}')
        info=manifest['prop_assets'].get(name)
        if not info:
            skipped.append(name+': not present in pinned bundle')
            continue
        if name not in loaded:
            try:
                if info['file']!=name+'.glb':raise ValueError('Unexpected prop filename')
                loaded[name]=import_prop(assets,tools,folder/'props'/info['file'],dest+'/'+name.replace('-','_'),info)
            except Exception as exc:
                unreal.log_warning(f'Blackwater prop {name}: {exc}')
                loaded[name]=None
        mesh=loaded[name]
        if mesh is None:
            skipped.append(name+': import unavailable')
            continue
        bounds=mesh.get_bounds()
        span=2*max(bounds.box_extent.x,bounds.box_extent.y,bounds.box_extent.z)
        if not math.isfinite(span) or span<=0:
            skipped.append(name+': invalid bounds')
            continue
        uniform=100*float(entry['size'])/span
        scale=[uniform]*3
        scale[reflected_axis]*=-1
        yaw=world.mesh_native_yaw(axis)+180+math.degrees(float(entry['angle']))
        theta=math.radians(yaw)
        cx=bounds.origin.x*scale[0]
        cy=bounds.origin.y*scale[1]
        ox=math.cos(theta)*cx-math.sin(theta)*cy
        oy=math.sin(theta)*cx+math.cos(theta)*cy
        ground=bounds.origin.z*scale[2]-abs(bounds.box_extent.z*scale[2])
        x,y,z=world.native_cm(float(entry['x']),0,float(entry['z']))
        actor=world.static_actor(actors.spawn_actor_from_class,'BW original decor: '+name,mesh,
                unreal.Vector(x-ox,y-oy,z-ground),unreal.Vector(*scale),
                rotation=unreal.Rotator(yaw=yaw))
        actor.set_editor_property('tags',[unreal.Name('BWOriginalDecor')])
        placed+=1
    unreal.log(f'Blackwater R4.1 original props placed: {placed}/{len(registry["sceneDecor"])}; skipped: {skipped}')

def run(world,folder):
    folder=Path(folder)
    manifest=json.loads((folder/'world-export.json').read_text(encoding='utf-8'))
    packed=(folder/'world-registry.json').read_bytes()
    if manifest.get('browser_commit')!=world.PIN or manifest.get('schema')!=1 or sha256(packed).hexdigest()!=manifest['registry_sha256']:
        raise ValueError('Pinned world registry verification failed')
    registry=json.loads(packed)
    assets=unreal.get_editor_subsystem(unreal.EditorAssetSubsystem)
    level=unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
    stem=world.ROOT+'/Source_'+world.PIN[:8]
    path=stem+'/Maps/NativeLooks_world'+SUFFIX
    if assets.does_asset_exist(path):
        if not level.load_level(path):raise RuntimeError('Unable to open dressed recovery map')
        return
    dest=stem+'/native_looks_world/Assets'
    selected,_,_=world.walk_layout('world',registry)
    meshes={name:one_mesh(assets,dest+'/'+name) for name in sorted(selected|{'axis_probe'})}
    files={name:world.verified_asset(folder,manifest['assets'][name]) for name in selected}
    mapping={name:world.source_materials(p) for name,p in files.items()}
    materials={}
    for tag in world.TINT_SLOTS:
        materials[tag]=assets.load_asset(dest+'/M_BW_Source'+tag)
    materials['OriginalSignAtlas']=assets.load_asset(dest+'/M_BW_Original_signs')
    materials['OriginalFoliageCutout']=assets.load_asset(dest+'/M_BW_Original_bough')
    if any(value is None for value in materials.values()):
        raise RuntimeError('R4 materials not installed; preserve baseline and resolve import first')
    def dress(axis):
        add_props(world,folder,registry,manifest,stem+'/OriginalDecorR41',axis)
    world.preview('world',meshes,registry,manifest['axis_probe'],stem,True,True,materials,mapping,True,
                  map_suffix=SUFFIX,dress_callback=dress)
