"""Offline invariants for R3; requires the existing R2 source bundle only."""
import json
import math
from pathlib import Path
import sys
import types

sys.modules.setdefault('unreal',types.ModuleType('unreal'))
from import_browser_world import (ATLAS_SLOTS, apply_axis, mesh_native_yaw, native_cm,
                                   read_original_atlases, slot_is_tinted, source_materials, source_slot_kind, walk_layout)

AXIS_FROM_WINDOWS=((0,1),(2,-1),(1,1))


def main(root):
    yaw=mesh_native_yaw(AXIS_FROM_WINDOWS)
    assert yaw==90
    c,s=math.cos(math.radians(yaw)),math.sin(math.radians(yaw))
    ox,oy,oz=native_cm(0,0,0)
    for p in [(0,1.3,30),(-119,0,79),(9,0,-32),(0,-2.45,-55),(-67,3.14,15)]:
        x,y,z=apply_axis(AXIS_FROM_WINDOWS,p)
        transformed=((c*x-s*y)*100+ox,(s*x+c*y)*100+oy,z*100+oz)
        assert all(math.isclose(a,b,abs_tol=1e-6) for a,b in zip(transformed,native_cm(*p)))
    try:mesh_native_yaw(((0,1),(2,1),(1,1)))
    except ValueError:pass
    else:raise AssertionError('A reflected basis cannot be mapped using only yaw')

    registry=json.loads((root/'world-registry.json').read_text())
    _,spawn,base=walk_layout('world',registry)
    _,r3_spawn,boxes=walk_layout('world',registry,legacy_structure_collision=True)
    assert r3_spawn==spawn and boxes[:len(base)]==base
    by_id={q['sourceId']:q for q in registry['structures']}
    legacy={p['name'] for p in registry['plots'] if not p.get('ashwick')}
    added=boxes[len(base):]
    assert added
    labels=set()
    for label,x,y,z,w,h,d in added:
        ident=label.removeprefix('structure ')
        q=by_id[ident]
        assert label not in labels and q['plot'] in legacy and q.get('kind','wall') in ('wall','partition','roof')
        labels.add(label)
        assert (x,z,w,d)==(q['x'],q['z'],q['w'],q['d'])
        assert math.isclose(y-h/2,q.get('y',0),abs_tol=1e-8)
        assert not (abs(x-spawn[0])<w/2 and abs(z-spawn[1])<d/2 and y-h/2<1.9)
        if q['plot']=='FORESTER CABIN' and q.get('kind','wall')=='wall':
            assert not (abs(-13-x)<w/2 and abs(40-z)<d/2),'Forester doorway sealed'

    mats=set()
    for p in root.glob('*.glb'):
        source=source_materials(p)
        mats|=source
        assert source
        for name in source.intersection(ATLAS_SLOTS):
            assert not slot_is_tinted('VertexTint',f'MI_{name}',source)
            assert not slot_is_tinted(name,'',source)
        for name in source.difference(ATLAS_SLOTS):
            assert slot_is_tinted(name,'',source)
        if source.intersection(ATLAS_SLOTS):
            assert not slot_is_tinted('unknown','WorldGridMaterial',source)
    assert set(ATLAS_SLOTS)<=mats
    assert source_slot_kind('WorldGridMaterial','',{'OriginalSignAtlas'})=='OriginalSignAtlas'
    assert source_slot_kind('VertexTint','M_OriginalFoliageCutout',{'VertexTint','OriginalFoliageCutout'})=='OriginalFoliageCutout'
    assert source_slot_kind('Unknown','WorldGridMaterial',{'VertexTint','OriginalSignAtlas'}) is None
    manifest=json.loads((root/'world-export.json').read_text())
    files={k:root/(k+'.glb') for k in walk_layout('world',registry)[0]}
    atlases=read_original_atlases(files,manifest['atlas_sha256'])
    assert set(atlases)=={'signs','bough'} and all(len(a)>24 for a in atlases.values())
    try:read_original_atlases(files,dict(manifest['atlas_sha256'],signs='0'*64))
    except ValueError:pass
    else:raise AssertionError('Corrupt texture hash was accepted')
    print(f'PASS: Windows axis calibration at five anchors, reflective-basis guard, {len(added)} legacy structure colliders atlas-safe material selection and both original texture hashes')


if __name__=='__main__':
    main(Path(sys.argv[1]))
