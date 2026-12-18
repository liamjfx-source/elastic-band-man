"""Offline checks against a verified R2 registry; this does not emulate Unreal."""
import json
from math import isclose
from pathlib import Path
import sys
import types

sys.modules.setdefault('unreal',types.ModuleType('unreal'))
from import_browser_world import MODES, POOL_BOTTOM, cut_rect, footprint, walk_layout


def contains(box, x, z):
    _,bx,_,bz,w,_,d=box
    return abs(x-bx)<w/2 and abs(z-bz)<d/2


def main(directory):
    directory=Path(directory)
    registry=json.loads((directory/'world-registry.json').read_text(encoding='utf8'))
    manifest=json.loads((directory/'world-export.json').read_text(encoding='utf8'))
    for mode in MODES:
        meshes,(x,z),boxes=walk_layout(mode,registry)
        assert meshes and meshes <= manifest['assets'].keys(), mode
        assert len({b[0] for b in boxes})==len(boxes), mode
        assert all(min(b[4:])>0 for b in boxes), mode
        assert any(b[0].startswith('floor ') and contains(b,x,z) and isclose(b[2]+b[5]/2,0)
                   for b in boxes), (mode,x,z)
        assert not any(contains(b,x,z) and b[2]-b[5]/2 < 2 and b[2]+b[5]/2 > .05
                       for b in boxes), (mode,'spawn blocked')
        for b in (b for b in boxes if b[0].startswith('pool bed')):
            assert isclose(b[2]+b[5]/2,POOL_BOTTOM)
            assert not any(contains(f,b[1],b[3]) for f in boxes if f[0].startswith('floor '))
        print(f'{mode}: {len(boxes)} positive collision proxies, clear start at {x:g},{z:g}')
    assert len([b for b in walk_layout('training',registry)[2] if b[0].startswith('pool bed')])==1
    assert len([b for b in walk_layout('lab',registry)[2] if b[0].startswith('pool bed')])>=10
    rect=(0,10,0,10)
    cuts=[footprint(dict(x=3,z=5,w=4,d=10)),footprint(dict(x=5,z=5,w=4,d=10))]
    pieces=cut_rect(rect,cuts)
    assert isclose(sum((r-l)*(f-b) for l,r,b,f in pieces),40)
    print('PASS: nine layout cases and overlapping pit subtraction (offline only)')


if __name__=='__main__':
    main(sys.argv[1])
