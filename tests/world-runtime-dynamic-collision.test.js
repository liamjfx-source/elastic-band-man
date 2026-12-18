'use strict';
// Actual source predicates, with controlled geometry/state; no browser claim.
const fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync(require('node:path').join(__dirname,'../source.html'),'utf8');
const extract=(start,end)=>{const a=source.indexOf(start),b=source.indexOf(end,a);assert.ok(a>=0&&b>a);return source.slice(a,b)};
const code=extract('function bwDynamicRegionAllows(o){','function roofPresent(b){')+
extract('function roofPresent(b){','// Interior parts use')+
extract('function bwStaticBlocked(x,z,y){','function ground(x,z){')+
extract('function blocked(x,z,y){','// Resolve shared pool seams');
const make=new Function('ctx',`
 let {p,underground,zoneEntry,annexes,furniture,structures}=ctx;
 const bwFacilityOn=()=>ctx.facility, bwFacilityBlocked=()=>ctx.facilityBlocked;
 const outside=()=>false,bwDungeonHeight=8,bwPoolShaft=()=>false,annex=()=>null;
 const overhead=[],platforms=[],blocks=[],bwAshwickUrbanEnabled=false;
 const inside=(b,x,z,pad=0)=>Math.abs(x-b.x)<=b.w/2+pad&&Math.abs(z-b.z)<=b.d/2+pad;
 const bwDoorBlocked=(b,x,z,y,pad=.31)=>inside(b,x,z,pad)&&y<b.h;
 const bwDungeonKind=k=>k==='hatch',roomBlocked=()=>false,cabinCollider=b=>b;
 const cabinPlot={name:'CABIN'},cabinActive=()=>false,cabinPart=()=>null,isInCabinDoorVolume=()=>false;
 ${code}
 return {bwDynamicRegionAllows,blocked,topAt,roofPresent};
`);
const regions=['surface','lab','training','dungeon','annex-a','annex-b','annex-c','annex-d'];
const annexes=regions.slice(4).map(kind=>({kind}));
let checks=0;function eq(a,b){assert.equal(a,b);checks++}
const shape={x:2,z:30,w:2,d:2,h:2.8,n:3,mat:'wood',y:0};
for(const active of regions){
 const underground=active==='dungeon',facility=active==='training';
 const ctx={p:{x:2,z:active==='surface'?30:active==='training'?400:active==='dungeon'?221:0},underground,facility,facilityBlocked:false,zoneEntry:active,annexes,furniture:[],structures:[]};
 const api=make(ctx);
 for(const tag of [...regions,'invalid',42,null,undefined]){
  const expected=tag==null||tag===active;
  for(const dungeon of [false,true]){
   const q={...shape,region:tag,dungeon};
   eq(api.bwDynamicRegionAllows(q),expected);
   ctx.furniture.splice(0,ctx.furniture.length,q);ctx.structures.length=0;
   // Dungeon flag and training delegate remain authoritative.
   for(const [x,z,y,inside] of [[2,30,0,true],[2,30,3,false],[20,30,0,false]]){
    eq(api.blocked(x,z,y),!facility&&expected&&dungeon===underground&&inside);
   }
   ctx.furniture.length=0;
   ctx.structures.splice(0,ctx.structures.length,{...q,kind:'roof',y:3,h:.22});
   eq(api.topAt(2,30),expected?3+.22+.12:0);
   eq(api.roofPresent({x:2,z:30}),expected);
   ctx.structures.splice(0,ctx.structures.length,{...q,kind:'wall'});
   eq(api.blocked(2,30,0),!facility&&!underground&&expected);
  }
 }
 eq(api.bwDynamicRegionAllows({...shape,x:NaN,region:active}),false);
 eq(api.bwDynamicRegionAllows(null),false);
}
console.log('BW-WORLD-03B4: '+checks+' focused assertions passed');
