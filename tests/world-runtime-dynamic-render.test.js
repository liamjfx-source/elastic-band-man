'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync(require('node:path').join(__dirname,'../source.html'),'utf8');
function section(a,b){const i=source.indexOf(a),j=source.indexOf(b,i);assert.ok(i>=0&&j>i);return source.slice(i,j)}
const helpers=section('function bwRenderRegion(){','function dressPlot(b){');
const prepare=section('function bwPrepare(hidden){','function bwDrawAsset(');
const draw=section('function bwDrawWorld(eye){','async function bwEnsure(');
const make=new Function('ctx',`
 let {p,underground,zoneEntry,annexes,nodes,furniture}=ctx;
 const bwFacilityOn=()=>ctx.facility,bwFast=()=>false;
 const bwNodes=new Map(),bwFurniture=new Map(),cutLogs=new Set(),pickups=[],caches=[],interior=null;
 const bwNodeName=n=>n.type==='wood'?'pine-tree':'rock-cluster',bwReady=()=>true;
 const bwAssets=new Map([['crate-stack',{span:[1,1,1]}],['sandbags',{span:[1,1,1]}]]);
 const drawn=[],bwDrawAsset=(...a)=>drawn.push(a);
 ${helpers}${prepare}${draw}
 return {bwRenderRegion,bwRenderAllows,bwRenderTagKey,bwPrepare,bwDrawWorld,bwNodes,bwFurniture,drawn};
`);
const regions=['surface','lab','training','dungeon','annex-a','annex-b','annex-c','annex-d'];
const annexes=regions.slice(4).map(kind=>({kind}));
let checks=0;function eq(a,b){assert.equal(a,b);checks++}
const obj={x:2,z:30,w:2,d:2,h:2,n:2,max:3,type:'wood',kind:'crate',dungeon:false};
for(const active of regions){
 const ctx={p:{x:2,z:active==='surface'?30:active==='training'?400:active==='dungeon'?221:0},underground:active==='dungeon',facility:active==='training',zoneEntry:active,annexes,nodes:[],furniture:[]};
 const api=make(ctx);
 eq(api.bwRenderRegion(),active);
 for(const tag of [...regions,'invalid',42,null,undefined]){
  const o={...obj,z:ctx.p.z,region:tag};
  eq(api.bwRenderAllows(o),tag==null||tag===active);
  eq(api.bwRenderAllows(o,'surface'),tag==null||tag==='surface');
  ctx.nodes.splice(0,ctx.nodes.length,o);ctx.furniture.splice(0,ctx.furniture.length,o);
  api.bwPrepare([]);
  const visible=!ctx.underground&&ctx.p.z>14&&(tag==null||tag===active);
  eq(api.bwNodes.has(o),visible);eq(api.bwFurniture.has(o),visible);
  api.drawn.length=0;api.bwDrawWorld(null);eq(api.drawn.length,visible?2:0);
  // Mutating a tag after preparation must still prevent stale imported draws.
  o.region='invalid';api.drawn.length=0;api.bwDrawWorld(null);eq(api.drawn.length,0);
  eq(api.bwRenderAllows({...o,x:NaN,region:active}),false);
 }
 eq(api.bwRenderTagKey(obj,3),3);
 eq(api.bwRenderTagKey({...obj,region:active},3)===api.bwRenderTagKey({...obj,region:'invalid'},3),false);
 eq(api.bwRenderTagKey({...obj,region:active},3)===api.bwRenderTagKey({...obj,x:3,region:active},3),false);
}
console.log('BW-WORLD-03B5: '+checks+' focused assertions passed');
