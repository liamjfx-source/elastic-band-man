'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../source.html'),'utf8');
function section(a,b){const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>=0&&j>i);return src.slice(i,j)}
const contracts=section('const surfaceBounds=','const annexes=');
const fitting=section('function fitRooms(','fitRooms(structures,[]);');
const build=section('function bwAshwickBuild(){','bwAshwickBuild();');
const bounds=section('function limits(){','// The centre of the lab bulkhead');
const collision=section('function bwStaticBlocked(x,z,y){','// Resolve shared pool seams once.')+section('function bwDynamicRegionAllows(o){','function roofPresent(b){');
const decor=section('function bwAshwickWall(','function dressPlot(b){');
const make=(enabled,urban)=>new Function(`
 const plots=[{name:'LEGACY',x:0,z:30}],nodes=[{n:3}],structures=[{plot:'LEGACY',n:1}],pickups=[{x:0,z:30,taken:true}],roads=[[0,97,104,5]],initialStructures=structures.map(q=>({...q})),initialPickups=pickups.map(q=>({...q})),draws=[];
 const box=(...a)=>draws.push(['box',...a]),earthBox=(...a)=>draws.push(['earth',...a]),roadBox=(...a)=>draws.push(['road',...a]),plotLettering=(...a)=>draws.push(['text',...a]),mul=(c,k)=>c.map(x=>x*k);
 let p={x:0,z:97},underground=false,rooms=0,zoneEntry='lab',annexes=[],furniture=[],blocks=[],overhead=[],platforms=[],safe=[],interior=null;
 const block=(x,z,w,d,h,c)=>{blocks.push({x,z,w,d,h});box(x,h/2,z,w,h,d,c)};
 const bwFacilityOn=()=>false,annex=()=>null,bwPoolShaft=()=>false,roomBlocked=()=>false,bwDungeonKind=()=>false,bwDoorBlocked=()=>false,bwDungeonHeight=16,cabinPlot={name:'LEGACY-CABIN'},cabinCollider=q=>q,isInCabinDoorVolume=()=>false,cabinPart=()=>null;
 const inside=(r,x,z,pad=0)=>Math.abs(x-r.x)<r.w/2+pad&&Math.abs(z-r.z)<r.d/2+pad;
 ${contracts.replace(/const bwAshwickEnabled=(?:true|false);/,'const bwAshwickEnabled='+enabled+';').replace(/const bwAshwickUrbanEnabled=(?:true|false);/,'const bwAshwickUrbanEnabled='+urban+';')}${fitting}${build}${bounds}${collision}${decor}
 bwAshwickBuild();bwAshwickUrbanBuild();
 return {plots,nodes,structures,pickups,roads,initialStructures,initialPickups,draws,bwAshwickMigrate,bwSurfacePoint,bwSurfaceAtlasBounds,limits,outside,blocked,p,bwAshwickUrbanSites,bwAshwickStyle,bwAshwickPalette,bwAshwickWall,bwAshwickDressPlot,setInterior(b){interior=b}};
`)();
let checks=0;function eq(a,b){assert.equal(a,b);checks++}
const on=make(true,true),pilot=make(true,false),off=make(false,true);
eq(off.plots.length,1);eq(pilot.plots.length,5);eq(on.plots.length,23);eq(on.nodes.length,23);eq(on.pickups.length,23);eq(on.structures.length,463);eq(on.initialStructures.length,463);eq(on.initialPickups.length,23);
eq(on.limits()[0],-201);eq(on.bwSurfaceAtlasBounds().join(','),'-202,68,14,139');eq(pilot.bwSurfaceAtlasBounds().join(','),'-141,68,14,139');
eq(on.nodes[0].n,3);eq(on.pickups[0].taken,true);eq(on.structures[0].n,1);
eq(on.plots.slice(1,5).map(b=>b.name).join('|'),pilot.plots.slice(1).map(b=>b.name).join('|'));
eq(new Set(on.plots.map(b=>b.name)).size,23);eq(new Set(on.plots.filter(b=>b.ashwick).map(b=>on.bwAshwickStyle(b))).size,7);
for(let x=-201;x<=-67;x+=1){eq(on.outside(x,15),false);eq(on.outside(x,138),false);eq(on.outside(x,14),true);eq(on.outside(x,139),true);}
const same=(a,b)=>Math.abs(a-b)<1e-6;
function walk(x,z,X,Z){const n=Math.max(1,Math.ceil(Math.hypot(X-x,Z-z)/.2));for(let i=0;i<=n;i++){const a=x+(X-x)*i/n,b=z+(Z-z)*i/n;eq(on.blocked(a,b,0),false);}}
for(const b of on.plots.filter(b=>b.ashwick)){
 const {x,z}=b;const road=on.bwAshwickUrbanSites.find(q=>q[0]===b.name)?.[4]??(z<97?89:119);
 eq(on.structures.filter(q=>q.plot===b.name).length,21);
 eq(on.structures.filter(q=>q.plot===b.name&&q.kind==='roof').length,4);
 eq(on.structures.filter(q=>q.plot===b.name&&q.kind==='bench').length,1);
 for(const [a,c,w,d] of on.roads)eq(Math.abs(x-a)<w/2+4-.001&&Math.abs(z-c)<d/2+4-.001,false);
 walk(-52,97,-163,97);walk(-163,97,-163,road);walk(-163,road,x,road);walk(x,road,x,z-2);walk(x,z-2,x,road);walk(x,road,-163,road);walk(-163,road,-163,97);walk(-163,97,-52,97);
 eq(on.blocked(x+3,z+4,0),true);eq(on.blocked(x,z-4,0),true);
 const parts=on.structures.filter(q=>q.plot===b.name&&!q.kind);
 on.draws.length=0;on.bwAshwickDressPlot(b,parts,10);eq(on.draws.some(d=>d[0]==='text'&&d[1]===b.name),true);eq(on.draws.every(d=>d.slice(1).filter(v=>typeof v==='number').every(Number.isFinite)),true);
 on.setInterior(b);on.draws.length=0;on.bwAshwickDressPlot(b,parts,10);eq(on.draws.length,25);on.setInterior(null);
 on.draws.length=0;on.bwAshwickWall(parts[0],b,2.8,true);eq(on.draws.length>5,true);
}
// Existing pilot save: do not recreate salvaged pilot parts or taken pickups.
const names=new Set(on.plots.filter(b=>b.ashwickUrban).map(b=>b.name));
on.structures.splice(0,on.structures.length,...on.structures.filter(q=>!names.has(q.plot)));
on.pickups.splice(0,on.pickups.length,...on.pickups.filter(q=>!names.has(q.ashwickLoot)));
on.structures[1].n=0;on.pickups[1].taken=true;
on.bwAshwickMigrate({ashwickPilot:true});eq(on.structures.length,463);eq(on.pickups.length,23);eq(on.structures[1].n,0);eq(on.pickups[1].taken,true);
on.bwAshwickMigrate({ashwickPilot:true,ashwickUrban:true});eq(on.structures.length,463);eq(on.pickups.length,23);
on.structures.splice(1);on.pickups.splice(1);on.bwAshwickMigrate({});eq(on.structures.length,463);eq(on.pickups.length,23);
console.log('BW-WORLD-04C urban district: '+checks+' focused assertions passed');
