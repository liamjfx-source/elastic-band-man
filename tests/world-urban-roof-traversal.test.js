
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'../source.html'),'utf8');
function section(a,b){const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>=0&&j>i,a);return src.slice(i,j)}
const contracts=section('const surfaceBounds=','const annexes=');
const fitting=section('function fitRooms(','fitRooms(structures,[]);');
const build=section('function bwAshwickBuild(){','bwAshwickBuild();');
const bounds=section('function limits(){','// The centre of the lab bulkhead');
const collision=section('function bwStaticBlocked(x,z,y){','// Resolve shared pool seams once.')+section('function bwDynamicRegionAllows(o){','function roofPresent(b){');
const roofTravel=section('function bwUrbanRoofSurfaces(){','function aimAt(')+section('function arcPoint(','function release(')+section('function bwUrbanRoofGrip(r){','function grapple(){');
const walk=section('function walkHeight(x,z,y){','const roomsAbove=');
const roof=section('function roofPresent(b){','// Interior parts use');
const distance=section('function bwCameraDistance(','function cameraPose(){');
const camera=section('function cameraPose(){','// Omit a suspended section');
const make=new Function(`
 const plots=[{name:'LEGACY',x:0,z:30}],nodes=[{n:3}],structures=[{plot:'LEGACY',n:1}],pickups=[{x:0,z:30,taken:true}],roads=[[0,97,104,5]],initialStructures=structures.map(q=>({...q})),initialPickups=pickups.map(q=>({...q})),draws=[];
 const box=(...a)=>draws.push(['box',...a]),earthBox=(...a)=>draws.push(['earth',...a]),roadBox=(...a)=>draws.push(['road',...a]),plotLettering=(...a)=>draws.push(['text',...a]),mul=(c,k)=>c.map(x=>x*k),add=(a,b)=>a.map((v,i)=>v+b[i]),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 let p={x:0,z:97,y:0},underground=false,rooms=0,zoneEntry='lab',annexes=[],furniture=[],blocks=[],overhead=[],platforms=[],safe=[],stairs=[],interior=null,cutX=0,cutZ=0,cutRoom=false,flight=null,grip=null,charging=false,blueprint=false,playing=true,sceneryKey=null,lastMini=0,saves=0,zoom=.28,pitch=.38,yaw=0,arm=6.6,armTime=0,now=10,fightLift=0;
 const block=(x,z,w,d,h,c)=>{blocks.push({x,z,w,d,h});box(x,h/2,z,w,h,d,c)};
 const bwFacilityOn=()=>false,annex=()=>null,bwPoolShaft=()=>false,bwPoolTrapped=()=>false,roomBlocked=()=>false,bwDungeonKind=()=>false,bwDoorBlocked=()=>false,bwDungeonHeight=16,bwPoolBottom=-3,cabinPlot={name:'LEGACY-CABIN'},cabinCollider=q=>q,isInCabinDoorVolume=()=>false,cabinPart=()=>null,cabinActive=()=>false,bwBuildingActive=()=>false,constructionCamera=()=>null;
 const inside=(r,x,z,pad=0)=>Math.abs(x-r.x)<r.w/2+pad&&Math.abs(z-r.z)<r.d/2+pad;
 const maxReach=()=>42,chemicalAt=()=>false,beams=[],caches=[],sandbox=true;let charge=1,aimPoint=null;
 const clearWalkTask=()=>{},clearFoeSelection=()=>{},bwResetMotion=()=>{},stopInput=()=>{},note=()=>{},saveWorld=()=>{saves++};
 ${contracts}${fitting}${build}${bounds}${collision}${roof}${walk}${distance}${camera}${roofTravel}
 bwAshwickBuild();bwAshwickUrbanBuild();bwUrbanArchitectureBuild();bwUrbanBuildWings();
 return {bwUrbanRoofSurfaces,bwRoofHeight,bwUrbanRoofGrip,route,setAim(v){aimPoint=v},clearInterior(){interior=null},plots,nodes,structures,pickups,initialPickups,draws,p,blocked,walkHeight,bwUrbanSpec,bwUrbanY,bwUrbanFootprint,bwUrbanDeck,bwUrbanFurniture,bwUrbanTravel,bwUrbanLiftNear,bwUrbanWings,bwCameraDistance,cameraPose,get saves(){return saves},setZoom(v){zoom=v;now+=10},setYaw(v){yaw=v;now+=10}};
`)();
let checks=0;function eq(a,b){assert.equal(a,b);checks++}function ok(a){assert.ok(a);checks++}
const a=make,city=a.plots.filter(p=>p.ashwick);
eq(city.length,22);eq(new Set(city.map(b=>a.bwUrbanSpec(b)[0])).size,6);
eq(a.bwUrbanSpec(city.find(b=>b.name==='ASHWICK FLATS'))[0],14);
eq(a.bwUrbanSpec(city.find(b=>b.name==='COUNCIL HOUSE'))[0],10);
eq(a.bwUrbanWings.length,8);
let floors=0,cellars=0,loot=0;
for(const b of city){
 const spec=a.bwUrbanSpec(b),[count,cellar]=spec;floors+=count;if(cellar)cellars++;
 Object.assign(a.p,{x:b.x,z:b.z+1.6,y:0});
 eq(a.blocked(a.p.x,a.p.z,0),false);
 for(let k=1;k<=count;k++){
  const h=a.bwUrbanY(k),r=a.bwUrbanFootprint(b,k);
  eq(a.bwUrbanDeck(b.x,b.z+1.6,h),h);eq(a.walkHeight(b.x,b.z+1.6,h),h);
  eq(a.blocked(b.x,b.z+1.6,h),false);
  eq(a.blocked(b.x,b.z+1.6,h-.12),true);
  if(k<count){eq(a.blocked(r.x+r.w/2-.12,r.z,h),true);eq(a.blocked(b.x-1.3,b.z-1.4,h),false);loot++}
  for(const q of a.bwUrbanFurniture(b,k))eq(a.blocked(q.x,q.z,h),true);
  if(count>1||cellar){ok(a.bwUrbanTravel(b,k));eq(a.p.y,h);eq(a.bwUrbanLiftNear().k,k);ok(a.bwUrbanTravel(b,0));}
 }
 if(cellar){
  ok(a.bwUrbanTravel(b,-1));eq(a.p.y,-3.25);eq(a.walkHeight(b.x,b.z,-3.25),-3.25);
  eq(a.blocked(b.x,b.z,-3.25),false);eq(a.blocked(b.x+4.1,b.z,-3.25),true);
  eq(a.blocked(b.x,b.z,-1),true);
  const rack=a.bwUrbanFurniture(b,-1)[0];eq(a.blocked(rack.x,rack.z,-3.25),true);
  ok(a.bwUrbanTravel(b,0));loot++;
 }else eq(a.bwUrbanTravel(b,-1),false);
}
eq(a.pickups.filter(q=>q.urbanLoot).length,loot);eq(new Set(a.pickups.filter(q=>q.urbanLoot).map(q=>q.urbanLoot)).size,loot);
for(const r of a.bwUrbanWings){Object.assign(a.p,{x:r.x,z:r.z+5,y:0});for(let z=r.z+5;z>=r.z-2;z-=.1)eq(a.blocked(r.x,z,0),false);eq(a.blocked(r.x+r.w/2-.12,r.z,0),true);eq(a.walkHeight(r.x,r.z,3.34),3.34);}
for(const b of city){Object.assign(a.p,{x:b.x,z:b.z+5.5,y:0});for(let z=b.z+5.5;z>=b.z-1;z-=.1)eq(a.blocked(b.x,z,0),false);}
ok(a.draws.every(d=>d.slice(1).filter(v=>typeof v==='number').every(Number.isFinite)));
ok(a.saves>0);ok(a.bwCameraDistance(.28)>23);eq(a.bwCameraDistance(1),6.6);
for(const b of [city[0],city.at(-1),{x:0,z:30}]){Object.assign(a.p,{x:b.x,z:b.z,y:0});for(const z of [.28,.72,1,1.85]){a.setZoom(z);for(const yaw of [0,Math.PI/2,Math.PI,Math.PI*1.5]){a.setYaw(yaw);const pose=a.cameraPose();ok([...pose.eye,...pose.target].every(Number.isFinite));}}}
ok(src.includes('bwCameraObstruction(P,uEye)')&&src.includes('bwCameraObstruction(cameraLeafPos,eye)'));
ok(src.includes('gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniform4fv(bwCameraCutUniform,bwCameraCutOff)'));
console.log('Vertical Ashwick: '+checks+' focused assertions, '+floors+' storeys, '+cellars+' basements, '+loot+' upper/basement loot records');

let roofChecks=0;const verify=(v,m)=>{assert.ok(v,m);roofChecks++};
a.clearInterior();Object.assign(a.p,{x:-150,z:97,y:0});const roofs=a.bwUrbanRoofSurfaces();verify(roofs.length===30,'22 main roofs + 8 wings');
for(const r of roofs){verify(a.bwRoofHeight(r.x,r.z)===r.h,'actual roof '+r.name);verify(a.walkHeight(r.x,r.z,r.h)===r.h,'support '+r.name);}
let reachable=0,grabs=0;
for(const r of roofs.filter(r=>r.h<16))for(const [sx,sz] of [[1,0],[-1,0],[0,1],[0,-1]]){
 const x=r.x+sx*(r.w/2+2),z=r.z+sz*(r.d/2+2);Object.assign(a.p,{x,z,y:0});if(a.blocked(x,z,0))continue;
 a.setAim([r.x,r.z,r.h,0]);const plan=a.route();if(!plan.bad){verify(plan.end===r.h&&plan.roofLaunch,'actual stretch landing '+r.name+' '+JSON.stringify(plan));reachable++;}
 const grip=a.bwUrbanRoofGrip(r);if(grip){verify(grip.h===r.h&&grip.urbanRoof,'actual grab height');grabs++;}
}
verify(reachable>=8,'multiple clear routes '+reachable);verify(grabs>=8,'multiple clear grabs '+grabs);
console.log('Urban roof: '+roofChecks+' checks; '+reachable+' clear stretch routes, '+grabs+' clear grabs');
