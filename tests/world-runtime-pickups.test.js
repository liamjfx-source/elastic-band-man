// WORLD-03B3: actual pickup region/collection guards; no WebGL or save-runtime claim.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'..','source.html'),'utf8');
let checks=0;const ok=(v,m)=>{assert.ok(v,m);checks++;};
const eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const a=src.indexOf('function bwPickupRegion('),b=src.indexOf('function update(dt)',a);
ok(a>=0&&b>a,'actual production functions');
const sites=[140,192,244,296].map((x,i)=>({kind:'annex'+i,to:[x,6]}));
const factory=new Function('annexes',src.slice(a,b)+String.raw`
 let p={x:0,z:30,y:0,hp:50,bands:0},underground=false,facility=false,zoneEntry='lab',sandbox=false;
 let pickups=[],caches=[],inv={wood:0,stone:0,metal:0},xp={wood:0,stone:0,metal:0},writes=0,notes=[],wall=false;
 function bwFacilityOn(){return facility}function bwStock(){}function stage(){return 0}function tone(){}
 function note(s){notes.push(s)}function saveWorld(){writes++}function blocked(){return wall}
 return {bwPickupRegion,bwPickupActiveRegion,bwPickupHere,bwCollect,bwTapCollect,
 set:(state,list)=>{p={x:0,z:30,y:0,hp:50,bands:0,...state.p};underground=!!state.below;facility=!!state.fac;zoneEntry=state.entry||'lab';sandbox=!!state.sandbox;wall=!!state.wall;pickups=list;caches=state.caches||[];writes=0;inv={wood:0,stone:0,metal:0};xp={wood:0,stone:0,metal:0};notes=[];},
 snapshot:()=>({p:{...p},writes,inv:{...inv},xp:{...xp},notes:[...notes]})};
`);
const host=factory(sites);
const item=(x,z,extra={})=>({x,z,y:.7,taken:false,...extra});
const cases=[
 ['surface',{p:{x:0,z:30}},item(0,30)],
 ['lab',{p:{x:0,z:-34},entry:'cave'},item(0,-34)],
 ...sites.map(s=>[s.kind,{p:{x:s.to[0],z:-2},entry:s.kind},item(s.to[0],-2)]),
 ['dungeon',{p:{x:0,z:221},below:true},item(0,221,{dungeon:true})],
 ['training',{p:{x:0,z:420},fac:true},item(0,420,{bwFac:true})]];
for(const [region,state,record] of cases){
 eq(host.bwPickupRegion(record,sites),region,'legacy ownership');
 for(const [active,context] of cases){
  const q={...record};host.set(context,[q]);
  const eligible=region===active&&active!=='dungeon'&&active!=='training';
  eq(host.bwPickupHere(q),eligible,'cross-region guard');
  const before=host.snapshot();
  eq(host.bwCollect(q),eligible,'collection guard');
  const after=host.snapshot();
  eq(q.taken,eligible,'taken state');
  eq(after.writes,eligible?1:0,'save only on valid collection');
  eq(after.p.bands,eligible?before.p.bands+1:before.p.bands,'no foreign reward');
  eq(host.bwCollect(q),false,'no double reward');
 }
}
for(const [region,state,record] of cases.slice(0,6)){
 for(const spec of [{material:'wood'},{assetLoot:'metal',material:'metal'},{}, {cache:0,material:'stone'}]){
  const q={...record,...spec};host.set({...state,caches:[{need:0,tower:true}]},[q]);
  const before=JSON.stringify(q);ok(host.bwPickupHere(q),'visible');eq(JSON.stringify(q),before,'classification never mutates save');
  host.bwTapCollect(q);eq(q.taken,true,'legitimate tap');
  const after=host.snapshot();eq(after.writes,1,'save once');
  eq(after.p.bands,spec.assetLoot?0:1,'same reward');
  if(spec.material)eq(after.inv[spec.material],spec.assetLoot?1:spec.cache!=null?10:3,'existing loot quantity');
  host.bwTapCollect(q);eq(host.snapshot().writes,1,'no duplicate tap');
 }
}
const surface=item(0,221),dungeon=item(0,221,{dungeon:true}),training=item(0,221,{bwFac:true});
for(const [q,expected] of [[surface,true],[dungeon,false],[training,false],[item(0,221,{region:'lab'}),false],[item(0,221,{region:'unknown'}),false]]){
 host.set({p:{x:0,z:221}},[q]);eq(host.bwPickupHere(q),expected,'overlap with future surface');}
for(const q of [null,item(NaN,30),item(0,Infinity)]){host.set({},[q]);eq(host.bwPickupHere(q),false,'invalid record');}
const stale=item(0,30),replacement={...stale};host.set({},[replacement]);eq(host.bwCollect(stale),false,'stale object from previous load');host.bwTapCollect(stale);eq(host.snapshot().writes,0,'stale tap');
const far=item(0,34);host.set({},[far]);host.bwTapCollect(far);eq(far.taken,false,'same range');
const occluded=item(0,30);host.set({wall:true},[occluded]);host.bwTapCollect(occluded);eq(occluded.taken,false,'same wall trace');
const roof=item(0,30,{cache:0,material:'wood'});host.set({caches:[{need:9}]},[roof]);host.bwTapCollect(roof);eq(roof.taken,false,'same cache gate');
for(const [region,state,record] of cases.slice(0,6)){
 for(let z=-26;z<=14;z+=.5)for(const x of [0,139,140,156,192,244,296]){
  const q=item(x,z);const actual=host.bwPickupRegion(q,sites);
  const site=sites.find(a=>Math.abs(x-a.to[0])<=16);
  eq(actual,site?site.kind:'lab','annex partition');
 }
}
// Verify the live source hooks rather than a copied implementation.
for(const fragment of [
 'if(!bwPickupHere(b)||b.taken||!pickups.includes(b))return false',
 'if(!bwPickupHere(b)||b.taken||!pickups.includes(b))return;',
 'for(let b of pickups)if(!b.taken&&bwPickupHere(b)&&!bwLooseSupply(b)',
 'for(const b of pickups){if(b.taken||!bwPickupHere(b)||',
 'for(let b of pickups)if(!b.taken&&bwPickupHere(b)&&!(interior',
 'bwLooseSupply(b)&&!b.taken&&bwPickupHere(b)',
 'for(const a of pickups)if(!a.taken&&bwPickupHere(a)&&a.cache==null',
 '()=>!b.taken&&pickups.includes(b)&&bwPickupHere(b)',
 'if(!bwLooseSupply(b)||b.taken||!bwPickupHere(b)',
 '()=>!chosen.taken&&pickups.includes(chosen)&&bwPickupHere(chosen)',
 'if(!b.taken&&bwLooseSupply(b)&&bwPickupHere(b)'
])ok(src.includes(fragment),'runtime hook '+fragment);
console.log('BW-WORLD-03B3: '+checks+' pickup region, reward, stale-reference, save-shape and source-hook checks passed.');
