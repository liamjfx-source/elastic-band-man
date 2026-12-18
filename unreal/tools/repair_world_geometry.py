"""Recovery R4: remove repeated solid triangles from verified R2 source copies.
No source ZIP or existing Unreal asset is overwritten. Preserve sign/foliage atlas
indices, vertex data, material IDs and relative positions. This addresses exact
duplicate faces, not every possible coplanar intersection.
"""
from pathlib import Path
from hashlib import sha256
import json
import struct

ORDER=('ashwick','blackwater','structures','vegetation')
ATLAS={'OriginalSignAtlas','OriginalFoliageCutout'}

def clean(directory):
    directory=Path(directory)
    manifest_path=directory/'world-export.json'
    manifest=json.loads(manifest_path.read_text(encoding='utf-8'))
    seen=set()
    removed={}
    for key in ORDER:
        info=manifest['assets'][key]
        path=directory/info['file']
        raw=path.read_bytes()
        if sha256(raw).hexdigest()!=info['sha256']:
            raise ValueError(f'Source hash mismatch: {key}')
        magic,ver,total,length,kind=struct.unpack_from('<4sIII4s',raw)
        if (magic,ver,total,kind)!=(b'glTF',2,len(raw),b'JSON'):
            raise ValueError(f'Invalid GLB: {key}')
        doc=json.loads(raw[20:20+length])
        size,bin_kind=struct.unpack_from('<I4s',raw,20+length)
        if bin_kind!=b'BIN\0' or size!=len(raw)-28-length:
            raise ValueError('Invalid binary chunk')
        data=bytearray(raw[28+length:])
        count=0
        def accessor(i,fmt,components):
            a=doc['accessors'][i]
            v=doc['bufferViews'][a['bufferView']]
            expected_type='SCALAR' if components==1 else 'VEC3'
            if a['type']!=expected_type or v.get('buffer',0)!=0 or 'sparse' in a:
                raise ValueError('Unsupported accessor')
            width=struct.calcsize('<'+fmt*components)
            stride=v.get('byteStride',width)
            if stride!=width:raise ValueError('Unexpected interleaved accessor')
            start=v.get('byteOffset',0)+a.get('byteOffset',0)
            end=start+a['count']*width
            if start<0 or end>len(data):raise ValueError('Accessor outside buffer')
            return a,v,start,list(struct.iter_unpack('<'+fmt*components,data[start:end]))
        for primitive in doc['meshes'][0]['primitives']:
            material=doc['materials'][primitive['material']]['name']
            if material in ATLAS:continue
            ia=doc['accessors'][primitive['indices']]
            fmt={5125:'I',5123:'H'}[ia['componentType']]
            a,v,start,indices=accessor(primitive['indices'],fmt,1)
            _,_,_,positions=accessor(primitive['attributes']['POSITION'],'f',3)
            if len(indices)%3:raise ValueError('Unaligned triangles')
            keep=[]
            for i in range(0,len(indices),3):
                ids=[x[0] for x in indices[i:i+3]]
                signature=tuple(sorted(tuple(round(c,4) for c in positions[j]) for j in ids))
                if signature in seen:
                    count+=1
                else:
                    seen.add(signature)
                    keep.extend(ids)
            if not keep:raise ValueError('Unexpected empty material section')
            # Retain all original buffer offsets (including embedded PNGs).
            # Shrink only the index accessor; unused trailing bytes are harmless.
            payload=struct.pack('<'+fmt*len(keep),*keep)
            data[start:start+len(payload)]=payload
            a['count']=len(keep)
            if 'min' in a:a['min']=[min(keep)]
            if 'max' in a:a['max']=[max(keep)]
        head=json.dumps(doc,separators=(',',':')).encode()
        head+=b' '*((-len(head))%4)
        result=struct.pack('<4sII',b'glTF',2,28+len(head)+len(data))+struct.pack('<I4s',len(head),b'JSON')+head+struct.pack('<I4s',len(data),b'BIN\0')+data
        path.write_bytes(result)
        info['sha256']=sha256(result).hexdigest()
        info['triangles']-=count
        removed[key]=count
    manifest['recovery_r4_removed_triangles']=removed
    manifest_path.write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8')
    return removed
