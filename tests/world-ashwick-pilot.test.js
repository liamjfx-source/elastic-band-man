'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../source.html'),'utf8');
function section(a,b){const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>=0&&j>i);return src.slice(i,j)}
const contracts=section('const surfaceBounds=','const annexes=');
const fitting=section('function fitRooms(','fitRooms(structures,[]);');
const build=section('function bwAshwickBuild(){','bwAshwickBuild();');
const bounds=section('function limits(){','// The centre of the lab bulkhead');
const collision=section('function bwStaticBlocked(x,z,y){','// Resolve shared pool seams once.')+section('function bwDynamicRegionAllows(o){','function roofPresent(b){');
const make=(enabled)=>new Function(`
 const plots=[{name:'LEGACY',x:0,z:30}],nodes=[{n:3}],structures=[{plot:'LEGACY',n:1}],pickups=[{x:0,z:30,taken:true}],roads=[[0,97,104,5]],initialStructures=structures.map(q=>({...q})),initialPickups=pickups.map(q=>({...q})),draws=[];
 const box=(...a)=>draws.push(['box',...a]),earthBox=(...a)=>draws.push(['earth',...a]),roadBox=(...a)=>draws.push(['road',...a]);
 let p={x:0,z:97},underground=false,rooms=0,zoneEntry='lab',annexes=[],furniture=[],blocks=[],overhead=[],platforms=[],safe=[];
 const bwFacilityOn=()=>false,annex=()=>null,bwPoolShaft=()=>false,roomBlocked=()=>false,bwDungeonKind=()=>false,bwDoorBlocked=()=>false,bwDungeonHeight=16,cabinPlot={name:'LEGACY-CABIN'},cabinCollider=q=>q,isInCabinDoorVolume=()=>false,cabinPart=()=>null;
 const inside=(r,x,z,pad=0)=>Math.abs(x-r.x)<r.w/2+pad&&Math.abs(z-r.z)<r.d/2+pad;
 ${contracts.replace(/const bwAshwickEnabled=(?:true|false);/,'const bwAshwickEnabled='+enabled+';').replace('const bwAshwickUrbanEnabled=true;','const bwAshwickUrbanEnabled=false;')}${fitting}${build}${bounds}${collision}
 bwAshwickBuild();
 return {plots,nodes,structures,pickups,roads,initialStructures,initialPickups,draws,bwAshwickMigrate,bwSurfacePoint,bwSurfaceAtlasBounds,limits,outside,blocked,p};
`)();
let checks=0;function eq(a,b){assert.equal(a,b);checks++}
const off=make(false),on=make(true);
eq(off.plots.length,1);eq(off.nodes.length,1);eq(off.pickups.length,1);eq(off.structures.length,1);eq(off.draws.length,0);eq(off.roads.length,1);eq(off.limits()[0],-67);
eq(on.plots.length,5);eq(on.nodes.length,5);eq(on.pickups.length,5);eq(on.structures.length,85);eq(on.initialStructures.length,85);eq(on.initialPickups.length,5);
eq(on.nodes[0].n,3);eq(on.pickups[0].taken,true);eq(on.structures[0].n,1);eq(on.limits()[0],-140);eq(on.bwSurfaceAtlasBounds().join(','),'-141,68,14,139');
for(let x=-52;x>=-134;x-=.25){eq(on.outside(x,97),false);eq(on.blocked(x,97,0),false);eq(on.roads.some(([a,z,w,d])=>Math.abs(x-a)<=w/2+.001&&Math.abs(97-z)<=d/2),true);}
for(let x=-140;x<-67;x+=1){eq(on.outside(x,69),true);eq(on.outside(x,125),true);eq(on.outside(x,97),false);eq(off.outside(x,97),true)}
for(const b of on.plots.filter(b=>b.ashwick)){
 const {x,z}=b;
 eq(on.structures.filter(q=>q.plot===b.name).length,21);
 eq(on.structures.filter(q=>q.plot===b.name&&q.kind==='roof').length,4);
 eq(on.structures.filter(q=>q.plot===b.name&&q.kind==='bench').length,1);
 for(let a=z+6;a>=z-2;a-=.1)eq(on.blocked(x,a,0),false);
 for(let a=z-2;a<=z+6;a+=.1)eq(on.blocked(x,a,0),false);
 eq(on.blocked(x+3,z+4,0),true);eq(on.blocked(x,z-4,0),true);
 const street=z<97?89:119;
 for(let a=street;a>=z+5;a-=.25)eq(on.blocked(x,a,0),false);
 for(let a=97;a!==street;a+=street>97?1:-1)eq(on.blocked(-134,a,0),false);
 for(let a=-134;a<=x;a+=.25)eq(on.blocked(a,street,0),false);
}
const before=on.structures.length;
on.structures.splice(1);on.pickups.splice(1);
on.bwAshwickMigrate({});eq(on.structures.length,before);eq(on.pickups.length,5);
on.structures[1].n=0;on.pickups[1].taken=true;on.bwAshwickMigrate({ashwickPilot:true});eq(on.structures[1].n,0);eq(on.pickups[1].taken,true);
on.bwAshwickMigrate({});eq(on.structures.length,before);eq(on.pickups.length,5);
console.log('BW-WORLD-04A: '+checks+' focused assertions passed');
