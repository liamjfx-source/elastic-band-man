// BW-WORLD-03B1. Static collision parity, bounded query behavior, namespace assembly.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
const spatial=require(path.join(root,'world','spatial-index.js'));
const regions=require(path.join(root,'world','regions.js'));
const {createStaticCollisionHost}=require(path.join(root,'world','runtime-static.js'));
let count=0;
const ok=(c,m)=>{assert.ok(c,m);count++;};
const eq=(a,b,m)=>{assert.deepEqual(a,b,m);count++;};
const throws=(fn)=>{assert.throws(fn);count++;};
const inside=(r,x,z,pad=0)=>Math.abs(x-r.x)<r.w/2+pad&&Math.abs(z-r.z)<r.d/2+pad;
const legacy=(blocks,x,z,y)=>blocks.some(b=>inside(b,x,z,.31)&&y<b.h-.05);
const host=createStaticCollisionHost(spatial,regions);
const ns=regions.REGION_NAMESPACES,r=ns.annex.relative;
const rects=[['surface',ns.surface.liveBounds],['lab',ns.lab.bounds],...ns.annex.centers.map(x=>['annex',{xMin:x+r.xMin,xMax:x+r.xMax,zMin:r.zMin,zMax:r.zMax}])];
let seed=12345;function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
const blocks=[];
for(const [region,b] of rects){
 for(let i=0;i<140;i++)blocks.push({x:b.xMin-2+rng()*(b.xMax-b.xMin+4),z:b.zMin-2+rng()*(b.zMax-b.zMin+4),w:rng()*7,d:rng()*7,h:rng()*15});
}
// Boundary-crossing and long lab wall examples.
blocks.push({x:15.1,z:-42,w:.9,d:112,h:19},{x:0,z:14.9,w:2,d:.6,h:3},{x:68,z:90,w:3,d:2,h:4});
for(const [region,b] of rects){
 for(let i=0;i<2500;i++){
  const x=b.xMin+rng()*(b.xMax-b.xMin),z=b.zMin+rng()*(b.zMax-b.zMin),y=rng()*18-1;
  eq(host.blocked(blocks,region,x,z,y,inside),legacy(blocks,x,z,y),'random static parity');
 }
 for(const x of [b.xMin,b.xMax])for(const z of [b.zMin,b.zMax])for(const y of [0,2,20])
  eq(host.blocked(blocks,region,x,z,y,inside),legacy(blocks,x,z,y),'boundary parity');
}
for(const b of blocks.slice(-3))for(const dx of [0,b.w/2+.31-1e-7,b.w/2+.31,b.w/2+.31+1e-7])for(const dz of [0,b.d/2+.31-1e-7,b.d/2+.31+1e-7])
 eq(host.blocked([b],b.z>14?'surface':'lab',b.x+dx,b.z+dz,b.h-.051,inside),legacy([b],b.x+dx,b.z+dz,b.h-.051),'strict edge');
const isolated=[{x:2,z:220,w:2,d:2,h:5},{x:2,z:30,w:2,d:2,h:5}];
ok(!host.blocked(isolated,'surface',2,31.32,0,inside),'outside exact footprint');
ok(host.blocked(isolated,'surface',2,30,0,inside),'surface collider');
const changed=[];ok(!host.blocked(changed,'surface',0,30,0,inside),'empty');
changed.push({x:0,z:30,w:2,d:2,h:3});ok(host.blocked(changed,'surface',0,30,0,inside),'append rebuild');
changed[0].x=20;host.invalidate();ok(!host.blocked(changed,'surface',0,30,0,inside),'explicit invalidation after edit');
ok(host.blocked([{x:0,z:30,w:2,d:2,h:3},{x:NaN,z:0,w:1,d:1,h:1}],'surface',0,30,0,inside),'invalid record legacy fallback');
const idx=spatial.createSpatialIndex();
idx.insert({id:'large',region:'surface',x:0,z:30,radius:1e6});
idx.insert({id:'other',region:'dungeon',x:0,z:30,radius:1e6});
idx.insert({id:'small',region:'surface',x:30,z:30,radius:1});
const ids=a=>a.map(e=>e.id);
const wide={xMin:-1e6,xMax:1e6,zMin:-1e6,zMax:1e6};
eq(ids(idx.queryAabb('surface',wide)),ids(idx.bruteForceAabb('surface',wide)),'huge AABB bounded');
eq(ids(idx.queryRadius('surface',0,30,1)),ids(idx.bruteForceRadius('surface',0,30,1)),'huge record bounded');
ok(idx.operationCounts().wideQueryFallbacks===2,'large query fallback counted');
idx.update('large',{radius:0});
eq(ids(idx.queryRadius('surface',0,30,1)),['large'],'radius cache shrinks');
idx.update('large',{region:'dungeon',radius:1e6});
eq(ids(idx.queryRadius('surface',0,30,1)),[],'region transfer cache');
idx.remove('other');idx.remove('large');
eq(ids(idx.queryRadius('dungeon',0,30,1)),[],'remove max cache');
throws(()=>idx.insert({id:'bad',region:'madeup',x:0,z:0}));
throws(()=>idx.update('small',{x:NaN}));eq(idx.get('small').x,30,'atomic invalid update');
throws(()=>idx.insert({id:'badchunk',region:'surface',x:1e100,z:0}));
eq(ids(idx.queryAabb('surface',{xMin:-1e100,xMax:1e100,zMin:-1e100,zMax:1e100})),['small'],'unsafe chunk range exact fallback');
const src=fs.readFileSync(path.join(root,'source.html'),'utf8');
const asm=fs.readFileSync(path.join(root,'assemble.py'),'utf8');
ok(src.includes('return bwStaticBlocked(x,z,y)||furniture.some'),'actual collision hook');
ok(src.includes("typeof BWWorldRuntime==='undefined'?blocks.some"),'raw-source fallback');
ok(asm.includes("game=game.replace('@@WORLD_RUNTIME@@',world)"),'actual assembler injection');
for(const token of ["if(underground)return y>bwDungeonHeight","return bwFacilityBlocked(x,z,y)","return [bwAshwickEnabled?bwAshwickLimits.left:-surfaceBounds.half,surfaceBounds.half,15,surfaceBounds.end]"])ok(src.includes(token),'unchanged legacy dispatch');
const wrap=file=>'(function(){const module={exports:{}};\n'+fs.readFileSync(path.join(root,'world',file),'utf8')+'\nreturn module.exports;})()';
const browser=new Function('const spatial='+wrap('spatial-index.js')+';const regions='+wrap('regions.js')+';const host='+wrap('runtime-static.js')+';return host.createStaticCollisionHost(spatial,regions);')();
ok(browser.blocked(isolated,'surface',2,30,0,inside),'browser namespace bridge executes without global CommonJS');
console.log('BW-WORLD-03B1: '+count+' checks passed; synthetic exact collision parity and bounded index queries; no browser/performance claim.');
