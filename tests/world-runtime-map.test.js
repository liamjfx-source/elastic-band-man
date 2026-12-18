// BW-WORLD-03B2: regional projection and actual source map setup/click parity.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
const projection=require(path.join(root,'world','map-projection.js'));
const {createRuntimeMap}=require(path.join(root,'world','runtime-map.js'));
const host=createRuntimeMap(projection);
let n=0;function eq(a,b,m){assert.deepEqual(a,b,m);n++;}
function ok(v,m){assert.ok(v,m);n++;}
const src=fs.readFileSync(path.join(root,'source.html'),'utf8');
const asm=fs.readFileSync(path.join(root,'assemble.py'),'utf8');
const a=src.indexOf(' // WORLD-03B2: shared regional projection'),b=src.indexOf(' if(full)chart=',a);
ok(a>=0&&b>a,'actual plotMap projection fragment found');
const actualSetup=new Function('BWWorldMap','full','w','h','p','underground','rooms','surface','fac','bwFacilityLimits','annex','const bwAshwickEnabled=false,bwSurfaceAtlasBounds=()=>[-68,68,14,139];\n'+src.slice(a,b)+'\nreturn {left,right,top,bottom,scale,cx,cz,X:X(4),Y:Y(35)};');
const cases=[{surface:true,px:0,pz:30},{surface:false,px:1,pz:-42},...([140,192,244,296].map(x=>({surface:false,annexCenter:x,px:x+2,pz:4}))),{underground:true,rooms:0,px:0,pz:221},{underground:true,rooms:12,px:2,pz:150},{facilityLimits:[-9,9,380,464],px:0,pz:450}];
for(const c of cases)for(const [w,h] of [[120,120],[180,140],[390,720],[844,320],[568,280],[320,440],[36,37]])for(const full of [true,false]){
 const opts={...c,w,h,full,playerX:c.px,playerZ:c.pz};
 const p=host.create(opts),bounds=c.facilityLimits|| (c.underground?[-5,5,219-c.rooms*6,225]:c.surface?[-68,68,14,139]:c.annexCenter!=null?[c.annexCenter-10,c.annexCenter+10,-25,9]:[-15,15,-100,13]);
 eq([p.left,p.right,p.top,p.bottom],bounds,'original bounds');
 const args=[full,w,h,{x:c.px,z:c.pz},!!c.underground,c.rooms||0,!!c.surface,!!c.facilityLimits,()=>c.facilityLimits,()=>c.annexCenter==null?null:{to:[c.annexCenter,6]}];
 eq(actualSetup(host,...args),actualSetup(undefined,...args),'actual setup equals legacy path');
 eq(p.minimapWidthM,c.underground?21:39,'local minimap width');
 if(p.scale===0)continue;
 for(let i=0;i<=16;i++){
  const x=p.left+(p.right-p.left)*i/16,z=p.bottom-(p.bottom-p.top)*i/16;
  const pt=projection.worldToScreen(p,x,z);
  const q=host.screenToWorld(p,pt.sx,pt.sy);
  ok(Math.abs(q.x-x)<1e-8&&Math.abs(q.z-z)<1e-8,'inverse round trip');
  eq(host.inMapBounds(p,x,z),true,'map boundary included');
 }
 eq(host.inMapBounds(p,p.right+.001,p.top),false,'outside boundary rejected');
}
const j=src.indexOf("$('chart').onclick=e=>{"),k=src.indexOf("window.addEventListener('resize'",j);
ok(j>=0&&k>j,'actual chart handler found');
function clickWith(hostOrUndefined,chart,x,z,contact,pilot=false){
 const nodes={chart:{getBoundingClientRect:()=>({left:13,top:17,width:chart.w*1.25,height:chart.h*.75})}};
 const pins={};let draws=0;
 const run=new Function('BWWorldMap','chart','$','pins','storyMapHit','storyContacts','plotMap','bwAshwickEnabled','bwAshwickPoint',src.slice(j,k));
 run(hostOrUndefined,chart,id=>nodes[id],pins,()=>contact||null,[],()=>draws++,pilot,(x,z)=>x>=-140&&x<=-67&&z>=70&&z<=124);
 const {sx,sy}=projection.worldToScreen(chart,x,z);
 nodes.chart.onclick({clientX:13+sx*1.25,clientY:17+sy*.75});
 return {pins,draws};
}
for(const c of cases){
 const chart={...host.create({...c,w:390,h:650,full:true,playerX:c.px,playerZ:c.pz}),area:c.surface?'Blackwater':c.underground?'Dungeon':c.facilityLimits?'Training Facility':'Lab'};
 for(const [x,z] of [[c.px,c.pz],[chart.right+1,chart.top+1],[chart.left+1,chart.bottom-1],[chart.right-1,chart.top+1]]){
  eq(clickWith(host,chart,x,z),clickWith(undefined,chart,x,z),'actual click handler parity');
 }
 if(c.surface)eq(clickWith(host,chart,0,30,{id:'mara',x:-2.4,z:33.1}),{pins:{Blackwater:{x:-2.4,z:33.1,npc:'mara'}},draws:1},'NPC tracking takes priority');
}
const pilotChart={...projection.createProjection({full:true,w:390,h:650,playerX:-100,playerZ:97,bounds:{left:-141,right:68,top:14,bottom:139}}),area:'Blackwater'};
for(const h of [host,undefined]){
 eq(clickWith(h,pilotChart,-110,97,null,true).draws,1,'pilot waypoint allowed');
 eq(clickWith(h,pilotChart,-110,40,null,true).draws,0,'unbuilt west waypoint rejected');
}
ok(asm.includes("game=game.replace('@@WORLD_MAP@@',map_js)"),'assembly uses runtime map');
const wrap=(name,dep='')=>'(function(){const module={exports:{}};'+dep+'\n'+fs.readFileSync(path.join(root,'world',name),'utf8')+'\nreturn module.exports;})()';
const built=new Function('const regions='+wrap('regions.js')+';const projection='+wrap('map-projection.js',"const require=name=>{if(name==='./regions')return regions;throw Error('Unknown map dependency '+name);};")+';const runtime='+wrap('runtime-map.js')+';return runtime.createRuntimeMap(projection);')();
eq(built.create({surface:true,full:false,w:120,h:120,playerX:0,playerZ:30}).scale,120/39,'browser namespace wrapper');
console.log('BW-WORLD-03B2: '+n+' projection, actual source setup/click and namespace checks passed; no canvas/WebGL/device claim.');
