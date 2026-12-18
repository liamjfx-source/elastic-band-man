#!/usr/bin/env python3
"""Pack the original Blackwater mesh, textures and sampled skin clips as glTF 2.0."""
from __future__ import annotations
import argparse
import base64
from hashlib import sha256
import json
from pathlib import Path
import struct
import subprocess

import numpy as np
from scipy.spatial.transform import Rotation

PIN = '40a5704f87b0580be3f73e978b5c2a1d4aa1cf13'
SOURCE = 'docs/Blackwater-v0.12.7.html'
MARKER = 'const BLACKWATER_MESH_ASSET='
JOINT_COUNT = 26


def packed(repo):
    html = subprocess.check_output(['git', '-C', str(repo), 'show', f'{PIN}:{SOURCE}'])
    lines = [line.lstrip() for line in html.splitlines() if line.lstrip().startswith(MARKER.encode())]
    if len(lines) != 1:
        raise ValueError('Expected one canonical packed model')
    return json.loads(lines[0][len(MARKER):].removesuffix(b';'))


def decode(value, dtype, width):
    a = np.frombuffer(base64.b64decode(value, validate=True), dtype=dtype).reshape(-1, width)
    if not np.isfinite(a).all():
        raise ValueError('Non-finite source data')
    return a


class Pack:
    def __init__(self):
        self.doc = dict(asset=dict(version='2.0', generator='Blackwater UE character export'),
                        buffers=[], bufferViews=[], accessors=[])
        self.data = bytearray()

    def view(self, data, target=None):
        while len(self.data) % 4:
            self.data.append(0)
        views = self.doc['bufferViews']
        item = dict(buffer=0, byteOffset=len(self.data), byteLength=len(data))
        if target is not None:
            item['target'] = target
        views.append(item)
        self.data.extend(data)
        return len(views)-1

    def accessor(self, data, kind, ctype=5126, target=None, bounds=False):
        dtype = {5121:'u1', 5123:'<u2', 5126:'<f4'}[ctype]
        a = np.ascontiguousarray(data, dtype=dtype)
        item = dict(bufferView=self.view(a.tobytes(),target), componentType=ctype,
                    count=len(a), type=kind)
        if bounds:
            item['min'] = np.atleast_1d(a.min(axis=0)).tolist()
            item['max'] = np.atleast_1d(a.max(axis=0)).tolist()
        self.doc['accessors'].append(item)
        return len(self.doc['accessors'])-1

    def encode(self):
        self.doc['buffers'] = [dict(byteLength=len(self.data))]
        header = json.dumps(self.doc, separators=(',', ':'), allow_nan=False).encode()
        header += b' '*(-len(header)%4)
        data = bytes(self.data)+b'\0'*(-len(self.data)%4)
        return (struct.pack('<4sII', b'glTF', 2, 28+len(header)+len(data))+
                struct.pack('<I4s',len(header),b'JSON')+header+
                struct.pack('<I4s',len(data),b'BIN\0')+data)


def write(source):
    p = decode(source['positions'],'<f4',3)
    n = decode(source['normals'],'<f4',3)
    uv = decode(source['uvs'],'<f4',2)
    triangles = decode(source['indices'],'<u2',3)
    j0 = decode(source['joints'],'<f4',4)
    w = decode(source['weights'],'<f4',4)
    if not(len(p)==len(n)==len(uv)==len(j0)==len(w)>0 and len(triangles)>0 and triangles.max()<len(p)):
        raise ValueError('Malformed mesh streams')
    if not ((j0>=0)&(j0<JOINT_COUNT)&(j0==j0.astype(int))).all():
        raise ValueError('Invalid joint index')
    if (w<0).any() or not np.allclose(w.sum(axis=1),1,atol=2e-6,rtol=0):
        raise ValueError('Invalid skin weights')
    if not np.allclose(np.linalg.norm(n,axis=1),1,atol=2e-5,rtol=0):
        raise ValueError('Invalid source normal lengths')
    j = j0.astype(np.uint8)
    clips = source['clips']
    if set(clips) != {'idle','walk','run','jump'}:
        raise ValueError('Original clip set changed')

    out = Pack()
    doc = out.doc
    # The browser retained final skin matrices but dropped the authoring
    # hierarchy. Build an explicitly synthetic root and 26 joint pivots.
    centers = np.zeros((JOINT_COUNT,3))
    for i in range(JOINT_COUNT):
        influence = np.sum(np.where(j==i,w,0),axis=1)
        if influence.sum()>0:
            centers[i] = np.average(p.astype(np.float64),axis=0,weights=influence)
    doc['nodes'] = [dict(name='BW_CharacterRoot',children=list(range(1,JOINT_COUNT+1)))]
    doc['nodes'] += [dict(name=f'BW_Palette_{i:02}',translation=c.tolist()) for i,c in enumerate(centers)]
    mesh_node = len(doc['nodes'])
    doc['nodes'].append(dict(name='Elastic_Band_Man',mesh=0,skin=0))
    doc['scenes'] = [dict(nodes=[0,mesh_node])]
    doc['scene'] = 0

    # M(t) is the final palette matrix. Replay it using a bind-space
    # translation B and animation transform M(t)*B, so (M(t)*B)*inv(B)=M(t).
    inverse = np.tile(np.eye(4),(JOINT_COUNT+1,1,1))
    inverse[1:,:3,3] = -centers
    doc['skins'] = [dict(name='BW_BrowserPalette',skeleton=0,joints=list(range(JOINT_COUNT+1)),
                         inverseBindMatrices=out.accessor(inverse.transpose(0,2,1).reshape(-1,16),'MAT4'))]
    attr = dict(POSITION=out.accessor(p,'VEC3',target=34962,bounds=True),
                NORMAL=out.accessor(n,'VEC3',target=34962),
                TEXCOORD_0=out.accessor(uv,'VEC2',target=34962),
                JOINTS_0=out.accessor(np.where(w>0,j+1,0),'VEC4',5121,target=34962),
                WEIGHTS_0=out.accessor(w,'VEC4',target=34962))
    doc['meshes'] = [dict(name='Elastic_Band_Man',primitives=[dict(attributes=attr,
                     indices=out.accessor(triangles.reshape(-1),'SCALAR',5123,34963),material=0)])]
    doc['images'], doc['textures'] = [], []
    jpeg_hashes = {}
    for i,(name,uri) in enumerate(zip(('base_color','normal','roughness'),source['textures'],strict=True)):
        tag,blob = uri.split(',',1)
        jpg = base64.b64decode(blob, validate=True)
        if tag != 'data:image/jpeg;base64' or not (jpg.startswith(b'\xff\xd8') and jpg.endswith(b'\xff\xd9')):
            raise ValueError('Expected original JPEG payload')
        doc['images'].append(dict(name='BW_'+name, mimeType='image/jpeg', bufferView=out.view(jpg)))
        doc['textures'].append(dict(sampler=0,source=i))
        jpeg_hashes[name] = sha256(jpg).hexdigest()
    doc['samplers'] = [dict(magFilter=9729,minFilter=9987,wrapS=33071,wrapT=33071)]
    doc['materials'] = [dict(name='BW_Original_Band_Material',doubleSided=True,
                             normalTexture=dict(index=1),
                             pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),
                                 metallicRoughnessTexture=dict(index=2),metallicFactor=0,roughnessFactor=1))]
    doc['animations'] = []
    max_error = 0.
    clip_info = {}
    for name, clip in sorted(clips.items()):
        count, duration = clip['count'],clip['duration']
        m = decode(clip['matrices'],'<f4',16).reshape(count,JOINT_COUNT,4,4).transpose(0,1,3,2).astype(float)
        if not np.allclose(m[...,3,:],[0,0,0,1],atol=2e-6,rtol=0):
            raise ValueError('Non-affine skin matrix')
        r = m[...,:3,:3]
        if not (np.allclose(r.transpose(0,1,3,2)@r,np.eye(3),atol=2e-6,rtol=0) and
                np.allclose(np.linalg.det(r),1,atol=2e-6,rtol=0)):
            raise ValueError('Skin sample has scale/reflection; refusing lossy rigid conversion')
        q = Rotation.from_matrix(r.reshape(-1,3,3)).as_quat().reshape(count,JOINT_COUNT,4)
        for i in range(1,count):
            flip = np.sum(q[i]*q[i-1],axis=1)<0
            q[i,flip] *= -1
        q = q.astype('<f4')
        t = (m[...,:3,3]+np.einsum('fjab,jb->fja',r,centers)).astype('<f4')
        time = out.accessor(np.linspace(0,duration,count,dtype='<f4'),'SCALAR',bounds=True)
        anim = dict(name=name,samplers=[],channels=[])
        for bone in range(JOINT_COUNT):
            for path, data, kind in (('translation',t[:,bone],'VEC3'),('rotation',q[:,bone],'VEC4')):
                anim['channels'].append(dict(sampler=len(anim['samplers']),target=dict(node=bone+1,path=path)))
                anim['samplers'].append(dict(input=time,output=out.accessor(data,kind),interpolation='LINEAR'))
        doc['animations'].append(anim)
        # Validate every original indexed vertex at every key after float32
        # quantization, against the unmodified browser CPU palette equation.
        replay_r = Rotation.from_quat(q.reshape(-1,4)).as_matrix().reshape(count,JOINT_COUNT,3,3)
        replay_t = t - np.einsum('fjab,jb->fja',replay_r,centers.astype('<f4'))
        for frame in range(count):
            def pose(matrix, translation):
                return ((np.einsum('vkab,vb->vka',matrix[j],p)+translation[j])*w[...,None]).sum(axis=1)
            expected = pose(r[frame],m[frame,:,:3,3])
            actual = pose(replay_r[frame],replay_t[frame])
            max_error = max(max_error,float(np.linalg.norm(expected-actual,axis=1).max()))
        clip_info[name] = dict(frames=count,seconds=duration)
    if max_error>5e-6:
        raise ValueError(f'Keyframe skinning mismatch: {max_error:g} m')
    glb = out.encode()
    report = dict(source_commit=PIN, source_file=SOURCE, mesh_sha256=sha256(glb).hexdigest(),
                  vertices=len(p), triangles=len(triangles), palette_joints=JOINT_COUNT,
                  synthetic_root=True, original_texture_sha256=jpeg_hashes, clips=clip_info,
                  max_sample_error_m=max_error, validated='all weighted vertices at all sampled keys',
                  not_validated=['Unreal import/cook','runtime pose selection/blends or arm stretch',
                                 'exact browser shader lighting or between-key matrix interpolation'])
    return glb, report


def main(repo, directory):
    payload, report = write(packed(repo))
    directory.mkdir(parents=True,exist_ok=False)
    (directory/'ElasticBandMan.glb').write_bytes(payload)
    (directory/'verification.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf8')
    print(json.dumps(report,indent=2))


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('repository',type=Path)
    cli.add_argument('new_output_directory',type=Path)
    args = cli.parse_args()
    main(args.repository,args.new_output_directory)
