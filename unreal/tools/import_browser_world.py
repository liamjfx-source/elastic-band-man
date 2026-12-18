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

import unreal

ROOT='/Game/BlackwaterWorldPort'
MODES=('world','training','dungeon_1_bays','dungeon_4_bays','dungeon_12_bays')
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


def static_actor(spawn, label, mesh, loc, scale=None, collider=False):
    a=spawn(unreal.StaticMeshActor,loc,unreal.Rotator())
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


def preview(mode, meshes, registry, probe, path_root):
    lvl=unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
    asset=unreal.get_editor_subsystem(unreal.EditorAssetSubsystem)
    actors=unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
    if lvl.is_in_play_in_editor():raise RuntimeError('Stop Play In Editor first')
    if unreal.EditorLoadingAndSavingUtils.get_dirty_map_packages():
        raise RuntimeError('Save the current level before creating this isolated preview')
    path=f'{path_root}/Maps/Preview_{mode}'
    if asset.does_asset_exist(path):raise RuntimeError(f'Refusing to overwrite {path}')
    axis,pos,dims=calibrated_axes(meshes['axis_probe'],probe)
    unreal.log(f'Browser coordinate routing (index, sign): {axis}')
    cube=asset.load_asset('/Engine/BasicShapes/Cube.Cube')
    if cube is None:raise RuntimeError('Missing Engine Cube collision proxy')
    if not lvl.new_level(path):raise RuntimeError(f'Cannot create isolated preview {path}')
    spawn=actors.spawn_actor_from_class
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


def run(directory, mode):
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
    dest=stem+('/Assets' if mode is None else '/'+mode+'/Assets')
    if editor_assets.does_directory_exist(dest):raise RuntimeError(f'Refusing to overwrite {dest}')
    tools=unreal.AssetToolsHelpers.get_asset_tools()
    meshes={name:import_mesh(tools,files[name],f'{dest}/{name}') for name in sorted(files)}
    if mode is not None:preview(mode,meshes,registry,manifest['axis_probe'],stem)
    unreal.log(f'Imported {len(meshes)} verified meshes into {dest}')


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('export_directory',type=Path)
    cli.add_argument('--preview',choices=MODES)
    ns=cli.parse_args()
    run(ns.export_directory.resolve(),ns.preview)
