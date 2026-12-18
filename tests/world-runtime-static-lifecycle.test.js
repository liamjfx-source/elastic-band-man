'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../source.html'),'utf8');
function section(a,b){const i=source.indexOf(a),j=source.indexOf(b,i);assert.ok(i>=0&&j>i);return source.slice(i,j)}
const packing=section('function bwStaticTriangleRegion(','// Batch the below-ground set dressing');
const drawing=section('function drawWorld(eye,aspect){','gl.bindBuffer(gl.ARRAY_BUFFER,sb);gl.bufferData');
const lifecycle=section('function bwRuntimeRegionKey(){','function clearFoeSelection(){');
const sites=[0,1,2,3].map(i=>({kind:'annex'+i,to:[140+i*52,6]}));
let checks=0;function eq(a,b){assert.equal(a,b);checks++}
const make=new Function('sites','input',`
 const annexes=sites,batches=[],visibleCanopy=[],calls=[];
 let mesh=input.slice(),underground=false,p={z:30},facility=false,entry='lab',yaw=0,quality=1,arm=6.6;
 let bwLastRuntimeRegion=null,bwRegionEpoch=0,aimPoint='aim',bwWorkAnim='work',fightFX=[1],strikePoint='strike',sceneryKey='cache',lastMini=2;
 const bwNodes=new Map([[1,1]]),bwFurniture=new Map([[1,1]]);
 const counts={walk:0,foe:0,scene:0,hold:0};
 const clearWalkTask=()=>counts.walk++,clearFoeSelection=()=>counts.foe++,cancelScene=()=>counts.scene++,cancelHold=()=>counts.hold++;
 const bwFacilityOn=()=>facility,annex=()=>!underground&&p.z<=14?sites.find(s=>s.kind===entry):null;
 const sb={},draw=()=>{},bwFast=()=>false,gl={TRIANGLES:4,drawArrays:(_mode,first,count)=>calls.push({first,count})};
 ${packing}${drawing}${lifecycle}
 const data=packWorld();
 return {data,batches,visibleCanopy,calls,counts,bwStaticTriangleRegion,bwStaticBatchAllows,bwRuntimeRegionKey,bwSyncRuntimeRegion,
  set(region){underground=region==='dungeon';facility=region==='training';p.z=region==='surface'?30:region==='training'?400:region==='dungeon'?221:0;entry=region},
  draw(){calls.length=0;drawWorld([140,0,0],2);return calls.map(c=>batches.find(b=>b.first===c.first))},
  seed(){aimPoint='aim';bwWorkAnim='work';fightFX=[1];strikePoint='strike';sceneryKey='cache';lastMini=2;visibleCanopy.push(1);bwNodes.set(1,1);bwFurniture.set(1,1)},
  state(){return {bwRegionEpoch,aimPoint,bwWorkAnim,fightFX,strikePoint,sceneryKey,lastMini,canopy:visibleCanopy.length,nodes:bwNodes.size,furniture:bwFurniture.size}}};
`);
const tri=(x,z,wide=false,card=false,sky=false)=>[x,0,z,sky?-1:.5,.4,card?60:.3,x+(wide?10:1),1,z,.4,.4,.4,x,1,z+1,.4,.4,.4];
const triangles=[tri(0,30,true),tri(0,-10,true),tri(0,-10,true,false,true),tri(116,0,true)];
for(const a of sites)for(const wide of [false,true])for(const card of [false,true])triangles.push(tri(a.to[0],0,wide,card));
const api=make(sites,triangles.flat());
eq(api.data.length,triangles.length*18);eq(api.batches.reduce((sum,b)=>sum+b.count,0),triangles.length*3);
const canonical=a=>Array.from(Float32Array.from(a)).join(',');
const packed=[];for(let i=0;i<api.data.length;i+=18)packed.push(canonical(api.data.slice(i,i+18)));
eq(packed.sort().join('|'),triangles.map(canonical).sort().join('|'));
for(const a of sites){
 const region=a.kind;api.set(region);
 eq(api.bwRuntimeRegionKey(),region);
 for(const x of sites)for(const zone of [0,1,2,3,4]){
  eq(api.bwStaticBatchAllows({zone:3,region:x.kind},zone,region),zone===3&&x.kind===region);
  eq(api.bwStaticBatchAllows({zone:0,region:null},zone,region),true);
 }
 for(const b of api.draw())eq(!b.region||b.region===region,true);
 for(const b of api.visibleCanopy)eq(!b.region||b.region===region,true);
 eq(api.batches.some(b=>b.region===region&&b.wide),true);
}
for(const region of ['surface','lab','dungeon','training',...sites.map(s=>s.kind)]){
 api.set(region);eq(api.bwRuntimeRegionKey(),region);
 api.bwSyncRuntimeRegion(true);api.seed();
 const before=api.state().bwRegionEpoch;
 eq(api.bwSyncRuntimeRegion(),false);eq(api.state().bwRegionEpoch,before);
 for(const other of ['surface','lab','dungeon','training',...sites.map(s=>s.kind)]){
  api.set(region);api.bwSyncRuntimeRegion(true);api.seed();const epoch=api.state().bwRegionEpoch;
  const counts={...api.counts};api.set(other);eq(api.bwSyncRuntimeRegion(),other!==region);
  const s=api.state();eq(s.bwRegionEpoch,epoch+(other!==region?1:0));
  for(const k of ['walk','foe','scene','hold'])eq(api.counts[k],counts[k]+(other!==region?1:0));
  eq(s.sceneryKey,other===region?'cache':null);eq(s.lastMini,other===region?2:-1);eq(s.nodes,other===region?1:0);eq(s.furniture,other===region?1:0);eq(s.canopy,other===region?1:0);
  eq(s.aimPoint,other===region?'aim':null);eq(s.bwWorkAnim,other===region?'work':null);eq(s.strikePoint,other===region?'strike':null);eq(s.fightFX.length,other===region?1:0);
 }
}
console.log('BW-WORLD-03B7: '+checks+' focused assertions passed');
