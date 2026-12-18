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
MODES=('world','lab','annex0','annex1','annex2','annex3','training',
       'dungeon_1_bays','dungeon_4_bays','dungeon_12_bays')
SURFACE_MESHES={'blackwater','ashwick','structures','vegetation'}
POOL_BOTTOM=-2.45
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


def walk_layout(mode, registry):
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
    return meshes,point,boxes


def spawn_walk_preview(spawn, mode, meshes, registry, pos, dims, cube):
    selected,(x,z),boxes=walk_layout(mode,registry)
    for name in sorted(selected):
        static_actor(spawn,f'BW source mesh: {name}',meshes[name],unreal.Vector())
    for label,x0,y0,z0,w,h,d in boxes:
        static_actor(spawn,'BW '+label,cube,pos(x0,y0,z0),dims(w,h,d),True)
    # Heading matches browser forward (-Z) after calibration, including when
    # Interchange mirrors/permutes axes. Starter pawn comes from project mode.
    heading=pos(0,0,-1)
    yaw=math.degrees(math.atan2(heading.y,heading.x))
    a=spawn(unreal.PlayerStart,pos(x,1.3,z),unreal.Rotator(yaw=yaw))
    a.set_actor_label('Blackwater walk test start')
    sun=spawn(unreal.DirectionalLight,pos(x,12,z),unreal.Rotator(pitch=-50,yaw=yaw-35))
    sun.set_actor_label('Blackwater preview key')
    light=spawn(unreal.PointLight,pos(x,5,z),unreal.Rotator())
    light.set_actor_label('Blackwater preview start fill')


def preview(mode, meshes, registry, probe, path_root, walk=False):
    lvl=unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
    asset=unreal.get_editor_subsystem(unreal.EditorAssetSubsystem)
    actors=unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
    if lvl.is_in_play_in_editor():raise RuntimeError('Stop Play In Editor first')
    if unreal.EditorLoadingAndSavingUtils.get_dirty_map_packages():
        raise RuntimeError('Save the current level before creating this isolated preview')
    prefix='Walk' if walk else 'Preview'
    path=f'{path_root}/Maps/{prefix}_{mode}'
    if asset.does_asset_exist(path):raise RuntimeError(f'Refusing to overwrite {path}')
    axis,pos,dims=calibrated_axes(meshes['axis_probe'],probe)
    unreal.log(f'Browser coordinate routing (index, sign): {axis}')
    cube=asset.load_asset('/Engine/BasicShapes/Cube.Cube')
    if cube is None:raise RuntimeError('Missing Engine Cube collision proxy')
    if not lvl.new_level(path):raise RuntimeError(f'Cannot create isolated preview {path}')
    spawn=actors.spawn_actor_from_class
    if walk:
        spawn_walk_preview(spawn,mode,meshes,registry,pos,dims,cube)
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


def run(directory, mode, walk=False):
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
    if walk and mode is None:raise ValueError('--walk requires --preview')
    if not walk and mode in ('lab','annex0','annex1','annex2','annex3'):
        raise ValueError('Isolated lab/annex levels require --walk')
    if walk:
        # Validate before creating packages. Import only geometry placed in this level.
        selected,_,_=walk_layout(mode,registry)
        files={k:files[k] for k in sorted(selected|{'axis_probe'})}
    folder=('walk_'+mode) if walk else mode
    dest=stem+('/Assets' if folder is None else '/'+folder+'/Assets')
    if editor_assets.does_directory_exist(dest):raise RuntimeError(f'Refusing to overwrite {dest}')
    tools=unreal.AssetToolsHelpers.get_asset_tools()
    meshes={name:import_mesh(tools,files[name],f'{dest}/{name}') for name in sorted(files)}
    if mode is not None:preview(mode,meshes,registry,manifest['axis_probe'],stem,walk=walk)
    unreal.log(f'Imported {len(meshes)} verified meshes into {dest}')


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('export_directory',type=Path)
    cli.add_argument('--preview',choices=MODES)
    cli.add_argument('--walk',action='store_true',help='create an isolated layout/movement QA level')
    ns=cli.parse_args()
    run(ns.export_directory.resolve(),ns.preview,ns.walk)
