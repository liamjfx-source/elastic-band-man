#!/usr/bin/env python3
"""Check the produced GLBs, IDs and topology without requiring Unreal Editor."""
import argparse
from hashlib import sha256
import json
import math
from pathlib import Path
import struct

from export_browser_world import SOURCE_PIN


def verify_mesh(path, metadata):
    data=path.read_bytes()
    assert sha256(data).hexdigest()==metadata['sha256'], path
    magic,ver,length=struct.unpack_from('<4sII',data)
    assert (magic,ver,length)==(b'glTF',2,len(data)),path
    n,jtag=struct.unpack_from('<I4s',data,12)
    blob,btag=struct.unpack_from('<I4s',data,20+n)
    assert jtag==b'JSON' and btag==b'BIN\0' and 28+n+blob==len(data),path
    header=json.loads(data[20:20+n])
    payload=memoryview(data)[28+n:]
    assert header['buffers'][0]['byteLength']==len(payload) and len(payload)%4==0
    views,acc=header['bufferViews'],header['accessors']
    count=0
    for part in header['meshes'][0]['primitives']:
        attrs=part['attributes']; p,q,c=(acc[attrs[k]] for k in ('POSITION','NORMAL','COLOR_0')); ix=acc[part['indices']]
        assert p['count']==q['count']==c['count']
        assert p['componentType']==q['componentType']==5126
        assert c['componentType']==5121 and c['normalized'] and c['type']=='VEC4'
        assert ix['componentType']==5125 and ix['count']%3==0
        for spec, stride in ((p,12),(q,12),(ix,4),(c,4)):
            view=views[spec['bufferView']]
            off=view['byteOffset']; ln=view['byteLength']
            assert off%4==0 and ln==spec['count']*stride and off+ln<=len(payload)
        view=views[ix['bufferView']]; off=view['byteOffset']
        assert all(v[0]<p['count'] for v in struct.iter_unpack('<I',payload[off:off+view['byteLength']]))
        view=views[p['bufferView']];off=view['byteOffset']
        coords=list(struct.iter_unpack('<3f',payload[off:off+view['byteLength']]))
        assert all(math.isfinite(v) for v3 in coords for v in v3)
        for i,axis in enumerate(zip(*coords)):
            assert abs(min(axis)-p['min'][i])<.0001 and abs(max(axis)-p['max'][i])<.0001
        count+=ix['count']//3
    if 'triangles' in metadata:assert count==metadata['triangles']
    return count


def run(path):
    m=json.loads((path/'world-export.json').read_text())
    raw=(path/'world-registry.json').read_bytes(); r=json.loads(raw)
    assert m['browser_commit']==SOURCE_PIN and sha256(raw).hexdigest()==m['registry_sha256']
    names=set(m['assets']); expected={'blackwater','ashwick','lab_caves','lab_caves_transition','tutorial',
        'annex0','annex1','annex2','annex3','structures','vegetation','dungeon_1_bays','dungeon_4_bays','dungeon_12_bays'}
    assert names==expected,names
    all_ids=[]
    for k,v in m['registry_counts'].items():
        assert len(r[k])==v,(k,v)
        all_ids.extend(o['sourceId'] for o in r[k])
    assert len(all_ids)==len(set(all_ids))
    assert len(r['sites'])==6 and len(r['tutorial']['bays'])==6 and len(r['tutorial']['gates'])==5
    assert set(a['kind'] for a in r['sites'])=={'lab','cave','annex0','annex1','annex2','annex3'}
    assert all(r['ashwickBounds']['left']<=p['x']<=r['ashwickBounds']['right'] for p in r['plots'] if p.get('ashwick'))
    assert {'MARKET HALL','ASHWICK SHOP','FIRE STATION','ASHWICK GARAGE'}<=set(x['name'] for x in r['plots'])
    verify_mesh(path/m['axis_probe']['file'],m['axis_probe'])
    total=sum(verify_mesh(path/q['file'],q) for q in m['assets'].values())
    print(f'{len(names)} GLBs + axis probe verified; {total:,} triangles, {len(all_ids):,} stable records; all 6 sites and training bays present.')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('export_directory',type=Path)
    run(parser.parse_args().export_directory)
