#!/usr/bin/env python3
"""Export authored Blackwater world data and original meshes from a pinned browser checkout."""
from __future__ import annotations

import argparse
import base64
import collections
from functools import partial
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import math
from pathlib import Path
import struct
import subprocess
import sys
import tempfile
import threading

SOURCE_PIN = '40a5704f87b0580be3f73e978b5c2a1d4aa1cf13'
CAPTURE = """
(() => {
  const take = fn => {
    const previous = mesh;
    mesh = [];
    try { fn(); return new Float32Array(mesh); }
    finally { mesh = previous; }
  };
  const tut = take(() => bwRenderFacility());
  const dungeon = {};
  const previous={underground,rooms,blueprint};
  try {
    underground=true;blueprint=null;
    for (const n of [1,4,12]) {rooms=n;dungeon['dungeon_'+n+'_bays']=take(()=>renderSurvival());}
  } finally {
    underground=previous.underground;rooms=previous.rooms;blueprint=previous.blueprint;
  }
  const district = take(() => {
    for (const q of structures)
      if (q.n > 0) facade(q,q.h*q.n/3);
  });
  const extra={};const frontagePlots=[];
  if(__CAPTURE_FRONTAGE__){
    const previousInterior=interior,originalLettering=plotLettering;
    try{
      // Source strokes advance +X. The authored shop front is on +browser Z,
      // so glTF's -Z-facing visitor sees their reverse. Mirror only the
      // captured glyph triangles around the sign centre, not boards or trim.
      plotLettering=function(name,x,...tail){
        const start=mesh.length;
        originalLettering(name,x,...tail);
        if((mesh.length-start)%18)throw new Error('Unexpected sign vertex format');
        for(let i=start;i<mesh.length;i+=18){
          for(let j=0;j<18;j+=6)mesh[i+j]=2*x-mesh[i+j];
          for(let j=0;j<6;j++){
            const a=mesh[i+6+j];mesh[i+6+j]=mesh[i+12+j];mesh[i+12+j]=a;
          }
        }
      };
      interior=null;
      extra.ashwick_frontage=take(()=>{
        for(const b of plots.filter(b=>b.ashwick)){
          const parts=structures.filter(q=>q.plot===b.name&&q.n===3&&!q.kind);
          if(!parts.some(q=>q.z===b.z+4)) throw new Error('Missing Ashwick frontage '+b.name);
          bwAshwickDressPlot(b,parts,0);
          frontagePlots.push(b.name);
        }
      });
    }finally{interior=previousInterior;plotLettering=originalLettering;}
  }
  const placards={};
  for(let i=0;i<protestSigns.length;i++)
    placards['placard_'+String(i+1).padStart(2,'0')]=take(()=>drawProtestPlacard(i,0,0,0,1.05,.6,.055));
  const forest = take(() => {
    for (const a of thickets) fir(a.x,a.z,a.h,19);
  });
  const registry = {
    plots, sites, roads, blocks, overhead, safe, platforms, pools, structures,
    resourceNodes:nodes, pickups, vegetation:thickets,
    tutorial:{bounds:BW_FAC,bays:BW_FAC_BAYS,gates:BW_FAC_GATES,anchors:BW_FAC_ANCHORS,
      solids:BW_FAC_SOLIDS,decks:BW_FAC_DECKS,nodes:BW_FAC_NODES,site:BW_FAC_PLOT,
      pools:BW_FAC_POOLS,safe:BW_FAC_SAFE},
    sceneDecor:bwPlanDecor(),
    surfaceBounds, ashwickBounds:bwAshwickLimits
  };
  window.__bwWorldExport = {
    buffers:{static:window.__bwPinnedStatic,tutorial:tut,structures:district,vegetation:forest,...dungeon,...placards,...extra},
    frontagePlots,
    batches:batches.map(({first,count,zone,region,sky})=>({first,count,zone,region,sky})),
    registry,
    atlases:window.__bwWorldAtlases,
    assetNames:[...bwFiles.keys()].sort(),
    flags:{ashwick:bwAshwickEnabled,urban:bwAshwickUrbanEnabled}
  };
})();
"""


def read_data(browser_root: Path, chromium: str, scratch: Path, include_frontage=False):
    # Instrument only a temporary file. The canonical build and browser saves are never modified.
    import shutil
    from playwright.sync_api import sync_playwright
    compose = subprocess.run([sys.executable, 'assemble.py', '--standalone', str(scratch/'release.html')],
                             cwd=browser_root, capture_output=True, text=True)
    if compose.returncode:
        raise RuntimeError(compose.stderr)
    f = scratch/'release.html'
    html = f.read_text(encoding='utf-8')
    anchor = 'let staticMesh=packWorld();'
    if html.count(anchor) != 1 or html.count('</script>') != 1:
        raise ValueError('Pinned source capture anchors changed')
    html = html.replace(anchor, anchor + 'window.__bwPinnedStatic=staticMesh;')
    atlas_anchor=" paint(tile.getContext('2d'));"
    if html.count(atlas_anchor)!=1:raise ValueError('Pinned atlas capture anchor changed')
    html=html.replace(atlas_anchor,atlas_anchor+
      "if(id==='signs'||id==='bough'){window.__bwWorldAtlases??={};window.__bwWorldAtlases[id]=tile.toDataURL('image/png');}")
    capture=CAPTURE.replace('__CAPTURE_FRONTAGE__','true' if include_frontage else 'false')
    html = html.replace('</script>', capture + '\n</script>')
    f.write_text(html, encoding='utf-8')
    if (browser_root/'docs/assets').is_dir():
        shutil.copytree(browser_root/'docs/assets',scratch/'assets')
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=scratch))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as pw:
            b = pw.chromium.launch(executable_path=chromium,
                args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
            page = b.new_page()
            errors = []
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.add_init_script("const f=requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>cb.name==='tick'?0:f(cb);")
            page.goto(f'http://127.0.0.1:{server.server_port}/release.html?test',timeout=90000)
            page.wait_for_function('!!window.__bwWorldExport',timeout=30000)
            meta=page.evaluate("""() => {const {buffers,...m}=window.__bwWorldExport;return {...m,
                lengths:Object.fromEntries(Object.entries(buffers).map(([k,v])=>[k,v.byteLength]))};}""")
            if errors:
                raise RuntimeError(errors)
            for name, n in meta['lengths'].items():
                with (scratch/(name+'.bin')).open('wb') as fp:
                    for i in range(0,n,262144):
                        raw=page.evaluate("""([n,i,j])=>{const v=window.__bwWorldExport.buffers[n];
                          const bytes=new Uint8Array(v.buffer,v.byteOffset+i,Math.min(j,v.byteLength-i));
                          let str=''; for(let p=0;p<bytes.length;p+=8192)
                            str+=String.fromCharCode(...bytes.subarray(p,p+8192)); return btoa(str);}""",
                            [name,i,262144])
                        fp.write(base64.b64decode(raw,validate=True))
            b.close()
            return meta
    finally:
        server.shutdown()
        server.server_close()


def category(chunk, batch, ashwick):
    x=sum(chunk[i] for i in (0,6,12))/3
    z=sum(chunk[i] for i in (2,8,14))/3
    if batch['region']: return batch['region']
    if batch['zone']==3: return 'annex_shared'
    if batch['zone']==2: return 'lab_caves'
    if batch['zone']==0 and z<=14: return 'lab_caves_transition'
    if x < ashwick['right'] and ashwick['back'] <= z <= ashwick['front']:
        return 'ashwick'
    return 'blackwater'


class Glb:
    """A native import mesh with flat normals, indexed attributes and material batches."""
    def __init__(self):
        self.primitives=collections.defaultdict(list)

    def add(self, tri, style):
        p=[tuple(tri[i:i+3]) for i in (0,6,12)]
        # Browser data and glTF are both stored as X/elevation/Z in metres.
        # Flip Z and reverse winding together to maintain the source face normals.
        p=[(x,y,-z) for x,y,z in (p[0],p[2],p[1])]
        a=[p[1][i]-p[0][i] for i in range(3)];b=[p[2][i]-p[0][i] for i in range(3)]
        n=(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
        ln=math.hypot(*n)
        if ln<1e-9: return False
        n=tuple(v/ln for v in n)
        colors=[tri[i+3:i+6] for i in (0,12,6)]
        for xyz,col in zip(p,colors):
            c=[col[0],col[1],col[2]-8*style if 1<=style<=5 else col[2]-56 if style==7 else col[2]]
            uv=None
            if style in (6,7):
                uv=(col[0],col[1])
                c=[1,1,1] if style==6 else [(.84,.95,.89)[i]*(col[2]-56)*.78 for i in range(3)]
                if not all(0<=v<=1 for v in uv):raise ValueError('Source atlas coordinates out of range')
            self.primitives[style].append((xyz,n,tuple(int(min(1,max(0,v))*255+.5) for v in c)+(255,),uv))
        return True

    def save(self, path, atlases=None):
        data=bytearray(); views=[]; acc=[]; primitives=[]; materials=[]
        images=[];textures=[];atlas_ids={}
        def texture(style):
            if style in atlas_ids:return atlas_ids[style]
            name='signs' if style==6 else 'bough'
            raw=atlases[name]
            while len(data)%4:data.append(0)
            offset=len(data);data.extend(raw)
            views.append(dict(buffer=0,byteOffset=offset,byteLength=len(raw)))
            images.append(dict(name=name,bufferView=len(views)-1,mimeType='image/png'))
            textures.append(dict(source=len(images)-1))
            atlas_ids[style]=len(textures)-1
            return len(textures)-1
        def put(b,ct,count,typ,target,normalized=False,mins=None,maxs=None):
            while len(data)%4: data.append(0)
            offset=len(data);data.extend(b)
            views.append(dict(buffer=0,byteOffset=offset,byteLength=len(b),target=target))
            a=dict(bufferView=len(views)-1,componentType=ct,count=count,type=typ)
            if normalized:a['normalized']=True
            if mins is not None:a.update(min=mins,max=maxs)
            acc.append(a);return len(acc)-1
        names={0:'VertexTint',1:'Timber',2:'Brick',3:'Road',4:'Earth',5:'Water',6:'OriginalSignAtlas',7:'OriginalFoliageCutout'}
        for style, vertices in sorted(self.primitives.items()):
            keys={}; unique=[]; ids=[]
            for v in vertices:
                if v not in keys:keys[v]=len(unique);unique.append(v)
                ids.append(keys[v])
            indices=put(struct.pack(f'<{len(ids)}I',*ids),5125,len(ids),'SCALAR',34963)
            pos,norm,col,uv=zip(*unique)
            p=put(b''.join(struct.pack('<3f',*v) for v in pos),5126,len(pos),'VEC3',34962,
                  mins=[min(a) for a in zip(*pos)],maxs=[max(a) for a in zip(*pos)])
            n=put(b''.join(struct.pack('<3f',*v) for v in norm),5126,len(norm),'VEC3',34962)
            c=put(b''.join(bytes(v) for v in col),5121,len(col),'VEC4',34962,True)
            mat=dict(name=names.get(style,'Tagged'),doubleSided=style in (6,7),
                pbrMetallicRoughness=dict(baseColorFactor=[1,1,1,1],metallicFactor=0,roughnessFactor=.9))
            attrs=dict(POSITION=p,NORMAL=n,COLOR_0=c)
            if style in (6,7):
                mat['pbrMetallicRoughness']['baseColorTexture']=dict(index=texture(style))
                attrs['TEXCOORD_0']=put(b''.join(struct.pack('<2f',*v) for v in uv),5126,len(uv),'VEC2',34962)
                if style==7:mat.update(alphaMode='MASK',alphaCutoff=.27)
                else:mat['extensions']={'KHR_materials_unlit':{}}
            materials.append(mat)
            primitives.append(dict(attributes=attrs,indices=indices,material=len(materials)-1))
        while len(data)%4:data.append(0)
        j=dict(asset=dict(version='2.0',generator='Blackwater browser world exporter'),
            scene=0,scenes=[dict(nodes=[0])],nodes=[dict(mesh=0,name=path.stem)],
            meshes=[dict(primitives=primitives)],materials=materials,buffers=[dict(byteLength=len(data))],
            bufferViews=views,accessors=acc)
        if images:j.update(images=images,textures=textures)
        if 6 in self.primitives:j['extensionsUsed']=['KHR_materials_unlit']
        head=json.dumps(j,separators=(',',':')).encode()
        head+=b' '*((-len(head))%4)
        path.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(head)+len(data))+
            struct.pack('<I4s',len(head),b'JSON')+head+struct.pack('<I4s',len(data),b'BIN\0')+data)


def export(root, chromium, out, include_frontage=False):
    commit=subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip()
    status=subprocess.check_output(['git','status','--porcelain','--untracked-files=no'],cwd=root,text=True)
    if commit!=SOURCE_PIN or status:
        raise ValueError(f'Requires clean browser revision {SOURCE_PIN}; received {commit}')
    if out.exists() and any(out.iterdir()):raise ValueError('Use an empty output directory to avoid stale or overwritten assets')
    out.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        temp=Path(td)
        import shutil
        materialized=temp/'checkout';materialized.mkdir()
        files=['source.html','assemble.py','world','construction','progression','tutorial','docs']
        git=subprocess.Popen(['git','-c','core.autocrlf=false','archive',SOURCE_PIN,*files],cwd=root,stdout=subprocess.PIPE)
        subprocess.run(['tar','-x','-C',str(materialized)],stdin=git.stdout,check=True)
        git.stdout.close()
        if git.wait():raise RuntimeError('Cannot export pinned browser checkout')
        meta=read_data(materialized,chromium,temp,include_frontage)
        if not all(meta['flags'].values()):raise ValueError('Pinned districts unexpectedly disabled')
        atlases={}
        for k in ('signs','bough'):
            uri=meta['atlases'][k]
            if not uri.startswith('data:image/png;base64,'):raise ValueError('Expected canvas PNG atlas')
            attrib=base64.b64decode(uri.split(',',1)[1],validate=True)
            if not attrib.startswith(bytes.fromhex('89504e470d0a1a0a')):raise ValueError('Invalid canvas PNG header')
            atlases[k]=attrib
        registry=meta['registry']
        for kind in ('plots','sites','blocks','overhead','safe','platforms','pools','structures','resourceNodes','pickups','vegetation','sceneDecor'):
            for i,row in enumerate(registry[kind]):
                row['sourceId']=f'{kind}:{i}'
        registry['roads']=[dict(sourceId=f'roads:{i}',x=x,z=z,w=w,d=d) for i,(x,z,w,d) in enumerate(registry['roads'])]
        out.joinpath('world-registry.json').write_text(json.dumps(registry,separators=(',',':'))+'\n',encoding='utf-8')
        groups=collections.defaultdict(Glb)
        skipped=collections.Counter()
        counts=collections.Counter()
        for name,size in meta['lengths'].items():
            raw=(temp/(name+'.bin')).read_bytes()
            if len(raw)!=size or size%72:raise ValueError(f'Invalid packed triangles {name}')
            if name=='static':
                table=meta['batches']
                if sum(x['count'] for x in table)*24!=size:raise ValueError('Static batches do not cover captured buffer')
            else:table=[dict(first=0,count=size//24,region=name,zone=-1,sky=False)]
            for batch in table:
                if batch['first']%3 or batch['count']%3:raise ValueError('Misaligned batch')
                raw_slice=memoryview(raw)[batch['first']*24:(batch['first']+batch['count'])*24]
                for tri in struct.iter_unpack('<18f',raw_slice):
                    if not all(math.isfinite(x) for x in tri):raise ValueError('Invalid packed vertex')
                    if batch.get('sky') or tri[3]<0:
                        skipped['browser_sky']+=1;continue
                    style=7 if 56<=tri[5]<64 else 6 if 48<=tri[5]<56 else max(0,min(5,int(tri[5]//8)))
                    region=category(tri,batch,registry['ashwickBounds'])
                    if groups[region].add(tri,style):counts[region]+=1
                    else:skipped['zero_area']+=1
        if sum(counts.values())+sum(skipped.values())!=sum(meta['lengths'].values())//72:
            raise RuntimeError('Lost triangles')
        # Known metre-space extents are used by the Unreal editor importer to
        # determine the actual Interchange axis signs and scale without guessing.
        probe=Glb()
        a,b,c,d=(1,2,4),(3,2,4),(1,6,4),(1,2,10)
        def tr(v0,v1,v2):return sum((tuple(v)+(.7,.7,.7) for v in (v0,v1,v2)),())
        for t in ((a,b,c),(a,d,b),(a,c,d),(b,d,c)):probe.add(tr(*t),0)
        probe.save(out/'axis_probe.glb')
        assets={}
        for name, glb in sorted(groups.items()):
            if not counts[name]:continue
            file=out/(name+'.glb')
            glb.save(file,atlases)
            assets[name]=dict(file=file.name,triangles=counts[name],sha256=sha256(file.read_bytes()).hexdigest())
        bundled_line=next(line.strip() for line in (materialized/'docs'/'Blackwater-v0.12.7.html').read_text().splitlines()
                          if line.lstrip().startswith('const bundled={'))
        prop_src=json.loads(bundled_line[len('const bundled='):].removesuffix(';'))
        if not set(meta['assetNames']).issubset(prop_src):raise ValueError('Active static asset registry changed')
        (out/'props').mkdir()
        props={}
        for name in meta['assetNames']:
            if not all(c.isascii() and (c.isalnum() or c=='-') for c in name):raise ValueError('Invalid prop name')
            data=base64.b64decode(prop_src[name],validate=True)
            if struct.unpack_from('<4sII',data)!=(b'glTF',2,len(data)):raise ValueError('Invalid source GLB '+name)
            file=out/'props'/(name+'.glb');file.write_bytes(data)
            props[name]=dict(file=file.name,sha256=sha256(data).hexdigest(),bytes=len(data))
        summary=dict(schema=1,browser_commit=commit,
            axes=dict(browser='(x,elevation,z) metres',glTF='(x,elevation,-z) metres',
                      planned_unreal_cm='(100*z,100*x,100*elevation) before optional level offset'),
            registry_counts={k:len(v) for k,v in registry.items() if isinstance(v,list)},
            registry_sha256=sha256((out/'world-registry.json').read_bytes()).hexdigest(),
            assets=assets, prop_assets=props,
            unavailable_prop_references=sorted({q['n'] for q in registry['sceneDecor']}-set(props)), axis_probe=dict(file='axis_probe.glb',sha256=sha256((out/'axis_probe.glb').read_bytes()).hexdigest(),
                source_center=[2,4,7],source_half_extent=[1,2,3]),excluded_triangles=skipped, browser_assetIndex_names=meta['assetNames'],
            atlas_sha256={name:sha256(data).hexdigest() for name,data in atlases.items()},
            missing=['Browser shader lighting and dirt materials; Unreal atlas/alpha import not yet verified','Original prop normalization and placement in Unreal, imported character rig',
                     'Native collision/interaction parity','Editable structure state','Dungeon builder',
                     'Native levels, actor placement, UE compile/PIE and physical devices'])
        if include_frontage:
            authored=[p['name'] for p in registry['plots'] if p.get('ashwick')]
            if meta['frontagePlots']!=authored or 'ashwick_frontage' not in assets:
                raise ValueError('Incomplete Ashwick frontage export')
            summary['ashwick_frontage_plots']=authored
        (out/'world-export.json').write_text(json.dumps(summary,indent=2,sort_keys=True)+'\n',encoding='utf-8')
        print(json.dumps(summary,indent=2,sort_keys=True))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('browser_checkout',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--include-ashwick-frontage',action='store_true',help='capture original dynamic exterior sign/dressing mesh')
    args=parser.parse_args()
    export(args.browser_checkout.resolve(),args.chromium,args.output.resolve(),args.include_ashwick_frontage)
