// BW-TUT-02 / BW-TUT-03 — Blackwater Training Facility: six connected bays in their own coordinate block.
// The block (x -9..9, z 380..464) is >240 m beyond the surface (z<=138) and >155 m beyond the dungeon (z<=224),
// i.e. past the 125 m camera far plane, so no main-world geometry is visible. While training is active the
// source.html hooks (limits/blocked/region/renderSurvival/plotMap/scenery key/update) route to this module;
// outside training every hook is a no-op, so survival/sandbox geometry, collision and saves are untouched.
const BW_FAC=Object.freeze({x0:-9,x1:9,z0:380,z1:464,bayDepth:14,wallH:8,gateW:3.4});
const BW_FAC_GATES=Object.freeze([4.5,-4.5,4.5,-4.5,4.5]); // door centre x in divider k (between bay k and k+1)
const BW_FAC_BAYS=Object.freeze([
 {bay:1,id:'containment',name:'Containment',accent:[.35,1.6,1.25]},
 {bay:2,id:'traversal',name:'Traversal',accent:[1.7,1.25,.35]},
 {bay:3,id:'hazard',name:'Hazard & Combat',accent:[.75,1.9,.35]},
 {bay:4,id:'workshop',name:'Workshop',accent:[1.6,.85,.35]},
 {bay:5,id:'construction',name:'Construction & Underground',accent:[1.2,1.2,1.35]},
 {bay:6,id:'lab',name:'Industrial Lab',accent:[.55,.9,1.9]}
].map((b,i)=>{
 const zMax=BW_FAC.z1-i*BW_FAC.bayDepth,zMin=BW_FAC.z1-(i+1)*BW_FAC.bayDepth;
 // Bay 2 spawn sits on the launch-pad side of the trench (not the generic mid-bay formula).
 // Bay 2 pad sits close enough for Stage-0 stretch (≤8.5 m 3D) even with 0 practice bands.
 const spawn=i===0?{x:0,z:BW_FAC.z1-3,yaw:0}:i===1?{x:-2.0,z:445.5,yaw:0}:{x:BW_FAC_GATES[i-1],z:zMax-6,yaw:0};
 return Object.freeze({...b,zMax,zMin,spawn});
}));
const BW_FAC_ANCHORS=Object.freeze({
 'b1-ring':{x:0,z:455,label:'RING'},
 'b1-console':{x:6.1,z:457,label:'CONSOLE'},
 'b1-bands':{x:-3.2,z:454,label:'BANDS'},
 'gate-1':{x:4.5,z:448.4,label:'DOOR'},
 'b2-pad':{x:-2.0,z:444.8,label:'PAD'},
 'b2-roof':{x:3.6,z:440.6,label:'ROOF'},
 'b2-ledge':{x:5.9,z:438.2,label:'LEDGE'},
 'b2-ledge-top':{x:7.4,z:438.2,label:'TOP'},
 'gate-2':{x:-4.5,z:434.4,label:'DOOR'},
 'b3-sign':{x:5.2,z:432.2,label:'SIGN'},
 'b3-far':{x:3.6,z:425.2,label:'STONE'},
 'b3-bank':{x:-5.4,z:427.2,label:'BANK'},
 'b3-foe':{x:-4.2,z:423.6,label:'FOE'},
 'b3-bands':{x:2.4,z:422.8,label:'BANDS'},
 'gate-3':{x:4.5,z:420.4,label:'DOOR'},
 'b4-wood':{x:5.2,z:416.6,label:'WOOD'},
 'b4-stone':{x:5.2,z:412.2,label:'STONE'},
 'b4-metal':{x:1.2,z:412.6,label:'SCRAP'},
 'b4-bench':{x:-5.2,z:415,label:'BENCH'},
 'gate-4':{x:-4.5,z:406.4,label:'DOOR'},
 'b5-hut':{x:0,z:400,label:'HUT'},
 'b5-build':{x:2.2,z:400,label:'WALL'},
 'b5-hatch':{x:-4,z:398,label:'HATCH'},
 'gate-5':{x:4.5,z:392.4,label:'DOOR'},
 'b6-bench':{x:-2.2,z:386.5,label:'BENCH'},
 'b6-furnace':{x:1.2,z:386.5,label:'FURNACE'},
 'b6-gen':{x:-3.2,z:383.6,label:'GEN'},
 'b6-bat':{x:0,z:383.6,label:'BATTERY'},
 'b6-lamp':{x:3.2,z:383.6,label:'LAMP'},
 'b6-saw':{x:-4.2,z:385.4,label:'SAW'},
 'b6-crush':{x:2.4,z:385.4,label:'CRUSH'},
 'b6-console':{x:5.2,z:387,label:'CONSOLE'},
 'exit':{x:0,z:382,label:'EXIT'}
});
// Bay 2 walkable decks (real height for stretch landings and grab lips). Synced into platforms while training so
// findGrip / walkHeight / stretch aim reuse the same lip and roof rules as the main world — no duplicate physics.
const BW_FAC_DECKS=Object.freeze([
 Object.freeze({id:'b2-roof',x:3.6,z:440.6,w:5.4,d:3.8,h:3.15,side:0,need:0,bridge:false,label:'ROOF',bwFac:true}),
 Object.freeze({id:'b2-ledge',x:7.4,z:438.2,w:2.5,d:3.4,h:2.85,side:1,need:0,bridge:false,label:'LEDGE',bwFac:true})
]);
// Soft reset pad for missed stretch landings (also the Bay 2 launch pad).
const BW_FAC_PAD=Object.freeze({x:-2.0,z:444.8});
// Bay 4 practice resource nodes (synced into live `nodes` while training so gather() is real).
const BW_FAC_NODES=Object.freeze([
 Object.freeze({id:'b4-wood',type:'wood',x:5.2,z:416.6,n:4,max:4,bwFac:true}),
 Object.freeze({id:'b4-stone',type:'stone',x:5.2,z:412.2,n:4,max:4,bwFac:true}),
 Object.freeze({id:'b4-metal',type:'metal',x:1.2,z:412.6,n:3,max:3,bwFac:true})
]);
// Bay 5 claimable practice hut (synced into live plots so claim()/atBase()/build use real rules).
const BW_FAC_PLOT=Object.freeze({name:'TRAINING HUT',x:0,z:400,owned:false,bwFac:true});
// Bay 3 deep OZ-13 pool + stepping stones / banks (same depth constants as main-world pools).
const BW_FAC_POOLS=Object.freeze([Object.freeze({x:0,z:427.4,w:11.5,d:5.2,flow:0})]);
const BW_FAC_SAFE=Object.freeze([
 Object.freeze({x:-2.2,z:429.2,w:1.55,d:1.35,h:.28}),
 Object.freeze({x:.4,z:427.5,w:1.55,d:1.35,h:.28}),
 Object.freeze({x:3.6,z:425.2,w:1.7,d:1.45,h:.28}),
 Object.freeze({x:-5.4,z:427.2,w:2.1,d:1.8,h:.28}),
 Object.freeze({x:5.6,z:427.8,w:1.9,d:1.6,h:.28})
]);
// Solid colliders: perimeter, dividers with one door gap each, and bay props (kept clear of door lines).
const BW_FAC_SOLIDS=(()=>{const s=[],{x0,x1,z0,z1,wallH:h,gateW}=BW_FAC,t=.5;
 s.push({x:x0-t/2,z:(z0+z1)/2,w:t,d:z1-z0+t*2,h,kind:'wall'},{x:x1+t/2,z:(z0+z1)/2,w:t,d:z1-z0+t*2,h,kind:'wall'});
 s.push({x:0,z:z1+t/2,w:x1-x0+t*2,d:t,h,kind:'wall'},{x:0,z:z0-t/2,w:x1-x0+t*2,d:t,h,kind:'wall'});
 BW_FAC_GATES.forEach((gx,k)=>{const z=z1-(k+1)*BW_FAC.bayDepth,a=gx-gateW/2,b=gx+gateW/2;
  s.push({x:(x0+a)/2,z,w:a-x0,d:t,h,kind:'divider'},{x:(b+x1)/2,z,w:x1-b,d:t,h,kind:'divider'})});
 // Bay 2 trench: blocks walking across the gap (stretch must clear ~1.85 m); soft-reset if player falls in.
 // Leaves ~0.9 m side lanes so automated route checks can go around; players still learn the stretch for the gold roof.
 s.push({x:0,z:443.6,w:15.8,d:1.55,h:1.85,kind:'trench'});
 const prop=(x,z,w,d,h,kind)=>s.push({x,z,w,d,h,kind});
 for(const z of [453,456.5,460])prop(-7.4,z,1.6,1.6,3.1,'pod');prop(7.6,457,1.2,2.6,1.2,'console');
 // Bay 2: keep launch corridor clear; light pillars frame the stretch/grab targets.
 prop(-7.6,449.85,1.2,1.1,1.1,'crate');prop(7.6,449.85,.9,.9,4.5,'pillar');
 // Bay 3: keep pool corridor clear; light props on dry ground south of the pool.
 prop(7.4,431.2,1,1,4.5,'pillar');prop(-7.4,422.2,1,1,1.2,'crate');prop(7.2,422.5,1,1,1.3,'barrel');
 prop(-7.4,415,1.2,2.6,1.05,'bench');prop(7.5,412,1,3.2,2.6,'shelf');prop(7.5,417,1,2,1.6,'furnace');
 for(const [x,z] of [[4,399],[7,399],[4,402.5],[7,402.5]])prop(x,z,.35,.35,3.4,'post');
 prop(-7.5,385,1.5,1.5,3.6,'tank');prop(-7.5,388.5,1.5,1.5,3.6,'tank');prop(7.6,387,1,2.6,1.3,'console');prop(7.6,383,1,1.4,2.2,'generator');
 return Object.freeze(s.map(Object.freeze))})();
const bwFac={on:true,engine:null,spawns:0,lastBay:0,ui:null,loadRecovered:null,keyCache:'',dirty:true,bandDemoArmed:false,bandsCollected:false,hadGrip:false,wasFlight:false,climbing:false,pitCool:0,wasPool:false,foeId:'training-crawler',invWatch:null};
// TDZ-safe: function decls hoist, but const bwTraining/bwFac do not — early island()/chemicalAt must not throw.
function bwFacilityOn(){try{return !!(bwTraining&&bwTraining.active&&bwFac&&bwFac.on)}catch(e){return false}}
// Bay 4 craft uses real recipes inside the isolated training world (starter blueprints only).
function bwFacilityWorkshopBase(){return bwFacilityOn()&&bwFacilityBayAt(p.x,p.z)===4}
// Claimed training hut counts as base anywhere inside the facility (Bay 6 stations) and while underground under that hut.
function bwFacilityTrainingBase(){return bwFacilityOn()&&typeof base!=='undefined'&&base&&base.bwFac&&(!!underground||bwFacilityContains(p.x,p.z))}
function bwFacilityKnownRecipe(r){return bwFacilityOn()&&!!r&&(r.step||0)<=9}
function bwFacilityGridOpen(){return bwFacilityOn()}
function bwFacilityLimits(){return [BW_FAC.x0,BW_FAC.x1,BW_FAC.z0,BW_FAC.z1]}
function bwFacilityContains(x,z,pad=0){return x>=BW_FAC.x0-pad&&x<=BW_FAC.x1+pad&&z>=BW_FAC.z0-pad&&z<=BW_FAC.z1+pad}
function bwFacilityBayAt(x,z){if(!bwFacilityContains(x,z))return 0;return Math.max(1,Math.min(6,1+Math.floor((BW_FAC.z1-z)/BW_FAC.bayDepth)))}
function bwFacilityInside(r,x,z,pad=0){return Math.abs(x-r.x)<r.w/2+pad&&Math.abs(z-r.z)<r.d/2+pad}
function bwFacilityBlocked(x,z,y){
 const pad=.31;
 if(x<BW_FAC.x0+pad||x>BW_FAC.x1-pad||z<BW_FAC.z0+pad||z>BW_FAC.z1-pad)return true;
 for(const b of BW_FAC_SOLIDS)if(Math.abs(x-b.x)<b.w/2+pad&&Math.abs(z-b.z)<b.d/2+pad&&y<b.h-.05)return true;
 // Deck solids match main-world platform lips: block the volume under the walkable top.
 for(const d of BW_FAC_DECKS)if(bwFacilityInside(d,x,z,.26)&&y<d.h-.025&&y+2.1>d.h-.22)return true;
 // Player-built practice pieces (walls/furniture flagged bwFac) collide inside the facility.
 if(typeof structures!=='undefined')for(const q of structures){
  if(!q||!q.bwFac||!(q.n>0))continue;
  if(Math.abs(x-q.x)<q.w/2+pad&&Math.abs(z-q.z)<q.d/2+pad&&y<q.h-.05)return true;
 }
 if(typeof furniture!=='undefined')for(const q of furniture){
  if(!q||!q.bwFac||q.dungeon)continue;
  if(Math.abs(x-q.x)<q.w/2+pad&&Math.abs(z-q.z)<q.d/2+pad&&y<(q.h||1)-.05)return true;
 }
 return false;
}
function bwFacilityChemical(x,z,pad=0){return BW_FAC_POOLS.find(a=>bwFacilityInside(a,x,z,pad))||null}
function bwFacilityPoolShaft(x,z){return !!bwFacilityChemical(x,z)&&!BW_FAC_SAFE.some(a=>bwFacilityInside(a,x,z))}
// Push Bay 2 decks into live platforms (findGrip / walkHeight / topAt) and the gold roof into caches
// so aimAt() / route() snap to b2-roof the same way mouse and touch snap to world caches.
function bwFacilitySyncPlatforms(on){
 if(typeof platforms!=='undefined'&&Array.isArray(platforms)){
  for(let i=platforms.length-1;i>=0;i--)if(platforms[i]&&platforms[i].bwFac)platforms.splice(i,1);
  if(on)for(const d of BW_FAC_DECKS)platforms.push({x:d.x,z:d.z,w:d.w,d:d.d,h:d.h,side:d.side,need:d.need,bridge:d.bridge,bwFac:true,id:d.id});
 }
 if(typeof caches!=='undefined'&&Array.isArray(caches)){
  for(let i=caches.length-1;i>=0;i--)if(caches[i]&&caches[i].bwFac)caches.splice(i,1);
  if(on){const roof=BW_FAC_DECKS.find(d=>d.id==='b2-roof');if(roof)caches.push({x:roof.x,z:roof.z,h:roof.h,w:roof.w,d:roof.d,need:0,bwFac:true,id:'b2-roof'})}
 }
}
// Push Bay 4 gather nodes into the live nodes array so gather()/USE harvest is real.
function bwFacilitySyncNodes(on){
 if(typeof nodes==='undefined'||!Array.isArray(nodes))return;
 for(let i=nodes.length-1;i>=0;i--)if(nodes[i]&&nodes[i].bwFac)nodes.splice(i,1);
 if(on)for(const n of BW_FAC_NODES)nodes.push({id:n.id,type:n.type,x:n.x,z:n.z,n:n.n,max:n.max,bwFac:true});
}
function bwFacilityResetNodes(){
 if(typeof nodes==='undefined'||!Array.isArray(nodes))return;
 for(const n of nodes)if(n&&n.bwFac)n.n=n.max;
}
// Push Bay 5 practice hut into plots; clear training builds on leave/reset.
function bwFacilitySyncPlot(on){
 if(typeof plots!=='undefined'&&Array.isArray(plots)){
  for(let i=plots.length-1;i>=0;i--)if(plots[i]&&plots[i].bwFac)plots.splice(i,1);
  if(on)plots.push({name:BW_FAC_PLOT.name,x:BW_FAC_PLOT.x,z:BW_FAC_PLOT.z,owned:false,bwFac:true});
 }
 if(typeof structures!=='undefined'&&Array.isArray(structures)){
  for(let i=structures.length-1;i>=0;i--)if(structures[i]&&structures[i].bwFac)structures.splice(i,1);
 }
 if(typeof furniture!=='undefined'&&Array.isArray(furniture)){
  for(let i=furniture.length-1;i>=0;i--)if(furniture[i]&&furniture[i].bwFac)furniture.splice(i,1);
 }
 if(!on&&typeof base!=='undefined'&&base&&base.bwFac)base=null;
}
function bwFacilitySeedBuildStock(){
 if(typeof inv==='undefined')return;
 // Wall + hatch + two digs: 3+2+2+2 wood, 1+3+3 stone, 2 metal; leave spare for mistakes.
 inv.wood=Math.max(inv.wood||0,16);inv.stone=Math.max(inv.stone||0,12);inv.metal=Math.max(inv.metal||0,4);
 if(typeof story!=='undefined'&&story){story.gear=story.gear||{};story.gear.shovel=Math.max(story.gear.shovel||0,2);if(typeof storyUpdateTool==='function')storyUpdateTool()}
 if(typeof store==='undefined')return;
 store.wood=store.wood||0;store.stone=store.stone||0;store.metal=store.metal||0;
}
function bwFacilitySeedStationStock(){
 if(typeof inv==='undefined')return;
 // Stations + power crafts/machines: wood for rope/fuel, metal/parts/steel for cable + gen/bat/lamp.
 inv.wood=Math.max(inv.wood||0,36);inv.stone=Math.max(inv.stone||0,24);inv.metal=Math.max(inv.metal||0,14);
 inv.steel=Math.max(inv.steel||0,14);inv.parts=Math.max(inv.parts||0,12);
 inv.cable=Math.max(inv.cable||0,6);inv.fuel=Math.max(inv.fuel||0,4);inv.rope=Math.max(inv.rope||0,2);
 if(typeof story!=='undefined'&&story){story.gear=story.gear||{};story.gear.hammer=Math.max(story.gear.hammer||0,2);if(typeof storyUpdateTool==='function')storyUpdateTool()}
 // Ensure a claimed training hut exists so station range / atBase work in Bay 6.
 if(typeof plots!=='undefined'&&Array.isArray(plots)){
  let hut=plots.find(a=>a&&a.bwFac&&a.name===BW_FAC_PLOT.name);
  if(!hut){hut={name:BW_FAC_PLOT.name,x:BW_FAC_PLOT.x,z:BW_FAC_PLOT.z,owned:true,bwFac:true};plots.push(hut)}
  hut.owned=true;if(typeof base!=='undefined')base=hut;
 }
 // Seed a practice workbench so machine placement (station:workbench) works after skips.
 if(typeof furniture!=='undefined'&&Array.isArray(furniture)&&!furniture.some(b=>b&&b.kind==='workbench'&&b.bwFac)){
  const bb=BW_FAC_ANCHORS['b6-bench'];
  furniture.push({x:bb.x,z:bb.z,w:1.6,d:.85,h:1.05,kind:'workbench',dungeon:false,turn:0,bwFac:true,links:[]});
 }
}
function bwFacilityMarkBuild(b){if(b)b.bwFac=true;return b}
function bwFacilityOnClaim(){if(bwFacilityOn()&&bwFac.engine)bwFac.engine.event('claim-base')}
function bwFacilityOnPlanOpen(){if(bwFacilityOn()&&bwFac.engine)bwFac.engine.event('plan-open')}
function bwFacilityOnPlace(kind){
 if(!bwFacilityOn()||!bwFac.engine)return;
 if(kind==='wall')bwFac.engine.event('place-wall');
 if(kind==='workbench')bwFac.engine.event('place-workbench');
 if(kind==='furnace')bwFac.engine.event('place-furnace');
 if(kind==='dungeon_hatch'||kind==='dungeon_ladder')bwFac.engine.event('place-hatch');
 if(kind==='generator')bwFac.engine.event('place-generator');
 if(kind==='battery')bwFac.engine.event('place-battery');
 if(kind==='grid_light')bwFac.engine.event('place-lamp');
 if(kind==='sawmill')bwFac.engine.event('place-sawmill');
 if(kind==='crusher')bwFac.engine.event('place-crusher');
}
function bwFacilityOnCollect(output){
 if(!bwFacilityOn()||!bwFac.engine)return;
 if(output==='planks')bwFac.engine.event('collect-planks');
 if(output==='aggregate')bwFac.engine.event('collect-aggregate');
}
function bwFacilityOnStore(){if(bwFacilityOn()&&bwFac.engine)bwFac.engine.event('store-supplies')}
function bwFacilityOnCraft(id){
 if(!bwFacilityOn()||!bwFac.engine)return;
 if(id==='steel')bwFac.engine.event('craft-steel');
 if(id==='steel_axe')bwFac.engine.event('craft-steel-axe');
 if(id==='rope')bwFac.engine.event('craft-rope');
 if(id==='cable')bwFac.engine.event('craft-cable');
 if(id==='fuel')bwFac.engine.event('craft-fuel');
}
function bwFacilityOnWire(){if(bwFacilityOn()&&bwFac.engine)bwFac.engine.event('wire-grid')}
function bwFacilityOnLit(){if(bwFacilityOn()&&bwFac.engine)bwFac.engine.event('grid-lit')}
function bwFacilityOnDig(n){
 if(!bwFacilityOn()||!bwFac.engine)return;
 if(n===1)bwFac.engine.event('dig-room');
 else if(n>=2)bwFac.engine.event('dig-expand');
}
function bwFacilityOnDungeon(kind){
 if(!bwFacilityOn()||!bwFac.engine)return;
 if(kind==='enter')bwFac.engine.event('enter-dungeon');
 if(kind==='exit')bwFac.engine.event('exit-dungeon');
}
// Push Bay 3 pool + stones into the live pools/safe arrays so bwPoolGrip / ground / dryFooting reuse main-world climb-out rules.
function bwFacilitySyncPools(on){
 if(typeof pools!=='undefined'&&Array.isArray(pools)){
  for(let i=pools.length-1;i>=0;i--)if(pools[i]&&pools[i].bwFac)pools.splice(i,1);
  if(on)for(const pl of BW_FAC_POOLS)pools.push({x:pl.x,z:pl.z,w:pl.w,d:pl.d,flow:pl.flow||0,bwFac:true});
 }
 if(typeof safe!=='undefined'&&Array.isArray(safe)){
  for(let i=safe.length-1;i>=0;i--)if(safe[i]&&safe[i].bwFac)safe.splice(i,1);
  if(on)for(const s of BW_FAC_SAFE)safe.push({x:s.x,z:s.z,w:s.w,d:s.d,h:s.h,bwFac:true});
 }
}
// Training-only practice crawler on the surface combat channel (facility z>14 → combatArea surface).
function bwFacilitySyncFoe(on){
 if(typeof hostiles==='undefined'||!Array.isArray(hostiles)||typeof fighter!=='function')return;
 for(let i=hostiles.length-1;i>=0;i--)if(hostiles[i]&&hostiles[i].bwFac)hostiles.splice(i,1);
 if(!on)return;
 const a=BW_FAC_ANCHORS['b3-foe'];
 const e=fighter(bwFac.foeId,'crawler','surface',a.x,a.z,false,0);
 e.bwFac=true;e.hp=(typeof species!=='undefined'&&species.crawler?species.crawler.hp:57);hostiles.push(e);
}
function bwFacilityDeath(){
 if(typeof note==='function')note('TRAINING RESET · Try this bay again',2.4);
 if(typeof tone==='function')tone(95,.18,.08);
 if(typeof bwResetMotion==='function')bwResetMotion();
 grip=null;flight=null;charging=false;charge=0;p.hp=100;p.vx=p.vy=p.vz=0;flash=0;
 bwFac.wasPool=false;bwFac.bandsCollected=false;bwFac.bandDemoArmed=false;
 if(bwFac.engine)bwFacilitySpawn(bwFac.engine.checkpoint());
 bwFacilitySyncFoe(true);
 if(typeof sync==='function')sync();
}
// Waypoint route through the door gaps (rooms are convex rectangles; props sit clear of door lines).
// Bay 2 trench / Bay 3 pool: detour via open side lanes so floor arrows never ask the player to walk through hazards.
function bwFacilityRoute(x,z,tx,tz){
 const from=bwFacilityBayAt(x,z)||1,to=bwFacilityBayAt(tx,tz)||1,pts=[{x,z}];
 const step=to>from?1:-1;
 for(let b=from;b!==to;b+=step){const k=step>0?b:b-1,dz=BW_FAC.z1-k*BW_FAC.bayDepth,gx=BW_FAC_GATES[k-1];
  pts.push({x:gx,z:dz+step*1.2},{x:gx,z:dz-step*1.2})}
 pts.push({x:tx,z:tz});
 const hazards=[...BW_FAC_SOLIDS.filter(b=>b.kind==='trench'),...BW_FAC_POOLS];
 const out=[{x:pts[0].x,z:pts[0].z}];
 for(let i=1;i<pts.length;i++){
  const a=out[out.length-1],b=pts[i];
  let detoured=false;
  for(const hz of hazards){
   const crosses=(a.z-hz.z)*(b.z-hz.z)<0||(Math.min(a.z,b.z)<=hz.z+hz.d/2&&Math.max(a.z,b.z)>=hz.z-hz.d/2&&Math.abs(((a.x+b.x)/2)-hz.x)<hz.w/2);
   if(!crosses)continue;
   const side=(a.x+b.x)>=0?1:-1;const sx=side*(hz.w/2+.55);
   const az=hz.z+Math.sign(a.z-hz.z||1)*(hz.d/2+.4),bz=hz.z+Math.sign(b.z-hz.z||-1)*(hz.d/2+.4);
   out.push({x:sx,z:a.z},{x:sx,z:az},{x:sx,z:bz},{x:b.x,z:bz});detoured=true;break;
  }
  out.push({x:b.x,z:b.z});
 }
 return out}
function bwFacilityRouteLength(pts){let d=0;for(let i=1;i<pts.length;i++)d+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z);return d}
function bwTutTarget(){const e=bwFac.engine;if(!e)return null;const s=e.current();if(!s||!s.target)return null;
 if(s.target.type==='spot'){const a=BW_FAC_ANCHORS[s.target.anchor];return a?{kind:'spot',anchor:s.target.anchor,x:a.x,z:a.z,label:a.label,id:s.id}:null}
 return {kind:'ui',el:s.target.el,id:s.id}}
function bwFacilityKey(){if(!bwFacilityOn())return '';const e=bwFac.engine,s=e&&e.current();return 'fac:'+(s?s.id:'-')+':'+(e?e.state.status:'')+(bwFac.bandsCollected?':bc':'')}
// Camera-only cutaways. The first 14 solids are the 4 perimeter walls and 10 divider halves.
const BW_FAC_WALL_COUNT=4+2*BW_FAC_GATES.length;
const BW_FAC_GATE_FRAME=Object.freeze(BW_FAC_GATES.flatMap((gx,k)=>{
 const z=BW_FAC.z1-(k+1)*BW_FAC.bayDepth,half=BW_FAC.gateW/2;
 return [-1,1].map(side=>({x:gx+side*half,y:1.6,z,w:.24,h:3.2,d:.64,jamb:true}))
  .concat({x:gx,y:3.3,z,w:BW_FAC.gateW+.4,h:.25,d:.64});
}));
function bwFacilityCutawayMask(eye,target){
 if(!bwFacilityOn()||underground)return 0;
 let mask=0;
 // Use the normal camera-to-player sightline, or the build camera's focus when placing objects.
 for(let i=0;i<BW_FAC_WALL_COUNT;i++){
  const b=BW_FAC_SOLIDS[i];
  if(obscures(eye,target,b.x,b.h*.5,b.z,b.w+.06,b.h,b.d+.06))mask|=1<<i;
 }
 for(let i=0;i<BW_FAC_GATE_FRAME.length;i++){
  const b=BW_FAC_GATE_FRAME[i];
  if(obscures(eye,target,b.x,b.y,b.z,b.w,b.h,b.d))mask|=1<<(BW_FAC_WALL_COUNT+i);
 }
 return mask;
}
// Scenery batch (rebuilt only when the scenery key changes): industrial shell, bay identity props, gates,
// highlighted equipment, interactive Bay 1 elastic bands, world highlight on target, and floor chevrons.
function bwRenderFacility(cameraCut=0){
 const {x0,x1,z0,z1,wallH}=BW_FAC,cx=(x0+x1)/2,cz=(z0+z1)/2;
 const floor=[.15,.17,.17],wall=[.29,.31,.30],trim=[.20,.22,.22],steel=[.42,.44,.45],dark=[.08,.09,.09],gold=[2.4,1.9,.45],cyan=[.4,2.2,1.6];
 const t=bwTutTarget();
 box(cx,-.3,cz,x1-x0+1,.6,z1-z0+1,floor);
 for(let z=z0+2;z<z1;z+=4)box(cx,.005,z,x1-x0,.01,.06,[.11,.12,.12]);
 for(let x=x0+3;x<x1;x+=3)box(x,.005,cz,.06,.01,z1-z0,[.11,.12,.12]);
 for(let i=0;i<BW_FAC_SOLIDS.length;i++){
  const b=BW_FAC_SOLIDS[i];
  if(i<BW_FAC_WALL_COUNT&&(cameraCut&(1<<i)))continue;
  if(b.kind==='wall'||b.kind==='divider'){box(b.x,b.h/2,b.z,b.w,b.h,b.d,wall);box(b.x,.35,b.z,b.w+.04,.7,b.d+.04,trim);box(b.x,b.h-.15,b.z,b.w+.06,.3,b.d+.06,steel);continue}
  const bay=BW_FAC_BAYS[bwFacilityBayAt(b.x,b.z)-1]||BW_FAC_BAYS[0];
  const isHi=t&&t.kind==='spot'&&((t.anchor==='b1-console'&&b.kind==='console'&&b.z>450)||(t.anchor==='b4-bench'&&b.kind==='bench')||(t.anchor==='b6-console'&&b.kind==='console'&&b.z<395));
  if(b.kind==='pod'){box(b.x,.2,b.z,b.w,.4,b.d,steel);box(b.x,1.6,b.z,b.w*.86,2.4,b.d*.86,[.12,.26,.25]);box(b.x,2.95,b.z,b.w,.3,b.d,steel);box(b.x+.75,1.6,b.z,.05,2,.4,bay.accent)}
  else if(b.kind==='console'){box(b.x,b.h/2,b.z,b.w,b.h,b.d,isHi?[.34,.36,.24]:[.22,.24,.25]);box(b.x-b.w/2-.01,b.h*.8,b.z,.04,.4,b.d*.75,isHi?gold:bay.accent);if(isHi)box(b.x,b.h+.08,b.z,b.w+.16,.08,b.d+.16,gold)}
  else if(b.kind==='barrel'||b.kind==='tank'){box(b.x,b.h/2,b.z,b.w,b.h,b.d,b.kind==='tank'?[.30,.36,.38]:[.33,.42,.16]);box(b.x,b.h*.6,b.z,b.w+.04,.12,b.d+.04,[1.6,1.35,.25])}
  else if(b.kind==='bench'){box(b.x,b.h-.06,b.z,b.w,.12,b.d,isHi?[.62,.48,.22]:[.42,.30,.17]);for(const s of [-1,1])box(b.x,b.h/2-.06,b.z+s*(b.d/2-.12),b.w-.1,b.h-.12,.12,steel);if(isHi)box(b.x,b.h+.06,b.z,b.w+.14,.06,b.d+.14,gold)}
  else if(b.kind==='post'){box(b.x,b.h/2,b.z,b.w,b.h,b.d,[1.1,.85,.2])}
  else if(b.kind==='furnace'){box(b.x,b.h/2,b.z,b.w,b.h,b.d,[.25,.20,.18]);box(b.x-b.w/2-.01,.6,b.z,.03,.4,.7,[2.2,.8,.2])}
  else box(b.x,b.h/2,b.z,b.w,b.h,b.d,b.kind==='crate'?[.40,.31,.18]:b.kind==='generator'?[.30,.33,.22]:steel);
 }
 // Scaffold top for the construction bay and overhead trusses (industrial ceiling cue without blocking camera).
 box(5.5,3.45,400.75,3.7,.15,3.85,[1.1,.85,.2]);
 for(let z=z0+7;z<z1;z+=14)box(cx,wallH-.4,z,x1-x0,.3,.3,dark);
 // Door frames with hazard stripes (colour + shape: always a striped frame).
 BW_FAC_GATE_FRAME.forEach((b,i)=>{
  if(cameraCut&(1<<(BW_FAC_WALL_COUNT+i)))return;
  if(b.jamb){box(b.x,b.y,b.z,.22,b.h,.62,[.10,.10,.09]);for(let y=.3;y<3.2;y+=.6)box(b.x,y,b.z,b.w,.28,b.d,[1.6,1.25,.2])}
  else box(b.x,b.y,b.z,b.w,b.h,b.d,[1.6,1.25,.2]);
 });
 // Bay identity accent strips on the side walls and painted bay numbers (bars = bay number).
 for(const bay of BW_FAC_BAYS){const z=(bay.zMin+bay.zMax)/2;for(const s of [-1,1])if(!(cameraCut&(s<0?1:2)))box(s*(x1-.02),2.4,z,.04,.12,bay.zMax-bay.zMin-2,bay.accent);
  for(let i=0;i<bay.bay;i++)box(-1.5+i*.6- (bay.bay-1)*.3+1.5,.012,bay.zMax-1.2,.32,.012,.9,[1.3,1.3,1.1])}
 // Bay 1 interactive elastic band cluster (visible during b1-bands before pickup).
 if(!bwFac.bandsCollected&&t&&t.anchor==='b1-bands'){const ba=BW_FAC_ANCHORS['b1-bands'];
  for(const [dx,dz] of [[0,0],[-.55,.45],[.55,-.4]]){
   ring([ba.x+dx,.35,ba.z+dz],.32,.32,[[1,0,0],[0,0,1]],gold,.09,18);
   box(ba.x+dx,.18,ba.z+dz,.22,.22,.22,[2.5,2.0,.4]);
  }
 }
 // Bay 2 traversal kit: launch pad, trench gap, gold stretch roof, orange grab ledge (real walkable decks).
 const pad=BW_FAC_PAD,roof=BW_FAC_DECKS[0],ledge=BW_FAC_DECKS[1],trench=BW_FAC_SOLIDS.find(b=>b.kind==='trench');
 box(pad.x,.04,pad.z,2.2,.08,2.2,[.45,.55,1.85]);box(pad.x,.09,pad.z,1.55,.04,1.55,[.7,.95,2.4]);
 if(trench){box(trench.x,trench.h/2,trench.z,trench.w,trench.h,trench.d,[.12,.11,.10]);box(trench.x,.04,trench.z,trench.w,.08,trench.d+.1,[1.55,.35,.18]);
  for(let x=trench.x-trench.w/2+.4;x<trench.x+trench.w/2;x+=1.1)box(x,trench.h+.05,trench.z,.55,.08,.55,[1.7,1.2,.25])}
 box(roof.x,roof.h/2,roof.z,roof.w,roof.h,roof.d,[.34,.32,.28]);box(roof.x,roof.h+.06,roof.z,roof.w+.1,.12,roof.d+.1,t&&t.anchor==='b2-roof'?gold:[1.35,1.05,.35]);
 box(roof.x,roof.h+.16,roof.z,1.2,.08,1.2,t&&t.anchor==='b2-roof'?[2.6,2.1,.5]:[1.6,1.25,.4]);
 box(ledge.x,ledge.h/2,ledge.z,ledge.w,ledge.h,ledge.d,[.38,.28,.20]);box(ledge.x,ledge.h+.05,ledge.z,ledge.w+.08,.1,ledge.d+.08,t&&(t.anchor==='b2-ledge'||t.anchor==='b2-ledge-top')?[2.2,.85,.25]:[1.55,.55,.22]);
 // Bay 3 real OZ-13 pool, stepping stones / banks, and warning sign (damage via facility pool hooks).
 const oz=[.39,.65,.075],poolY=typeof bwPoolBottom==='number'?bwPoolBottom:-2.45,surfY=typeof bwPoolSurface==='number'?bwPoolSurface:-1.08;
 for(const pl of BW_FAC_POOLS){
  box(pl.x,(poolY-.05)/2,pl.z,pl.w,-poolY+.1,pl.d,[.10,.12,.09]);
  box(pl.x,surfY,pl.z,pl.w,.08,pl.d,oz);box(pl.x,.03,pl.z,pl.w+.15,.06,pl.d+.15,[.55,.85,.2]);
 }
 for(const s of BW_FAC_SAFE){const y=bwFacilityChemical(s.x,s.z)?poolY:0;box(s.x,(s.h+y)/2,s.z,s.w,s.h-y,s.d,[.37,.37,.31]);box(s.x,s.h+.02,s.z,s.w*.92,.04,s.d*.92,[.48,.48,.40])}
 const sg=BW_FAC_ANCHORS['b3-sign'];box(sg.x,1.1,sg.z,.12,2.2,.12,steel);box(sg.x,2.15,sg.z,.9,.7,.08,t&&t.anchor==='b3-sign'?gold:[1.8,1.5,.2]);
 if(!bwFac.bandsCollected&&t&&t.anchor==='b3-bands'){const ba=BW_FAC_ANCHORS['b3-bands'];
  for(const [dx,dz] of [[0,0],[-.5,.4],[.5,-.35]]){ring([ba.x+dx,.35,ba.z+dz],.3,.3,[[1,0,0],[0,0,1]],gold,.08,16);box(ba.x+dx,.16,ba.z+dz,.2,.2,.2,[2.5,2.0,.4])}}
 // Bay 4 gather props (visuals; harvest uses synced nodes).
 const wn=BW_FAC_ANCHORS['b4-wood'],sn=BW_FAC_ANCHORS['b4-stone'],mn=BW_FAC_ANCHORS['b4-metal'];
 box(wn.x,.55,wn.z,.7,1.1,.7,t&&t.anchor==='b4-wood'?[1.1,.55,.22]:[.48,.30,.14]);box(wn.x,1.35,wn.z,.95,.55,.95,[.22,.42,.18]);
 box(sn.x,.45,sn.z,1.1,.9,1.0,t&&t.anchor==='b4-stone'?[.72,.72,.68]:[.42,.42,.40]);
 box(mn.x,.35,mn.z,.95,.7,.85,t&&t.anchor==='b4-metal'?[.85,.55,.28]:[.45,.32,.22]);box(mn.x,.75,mn.z,.55,.15,.55,[.55,.55,.52]);
 // Bay 5 practice hut pad + claim ring (real claim uses synced plot).
 const hut=BW_FAC_PLOT;box(hut.x,.03,hut.z,5.2,.06,5.2,t&&t.anchor==='b5-hut'?[1.7,1.35,.35]:[.32,.34,.33]);
 box(hut.x,.08,hut.z,3.6,.04,3.6,[.55,.48,.28]);box(hut.x,1.1,hut.z-2.4,.2,2.2,.2,steel);box(hut.x,2.3,hut.z-2.4,1.4,.5,.08,t&&t.anchor==='b5-hut'?gold:[1.5,1.2,.35]);
 box(-4,.02,398,1.6,.04,1.6,[.36,.38,.40]);box(-4,.05,398,1.2,.02,1.2,[.24,.25,.27]);
 // Bay 6 station + power pads (real furniture / grid devices).
 const bb=BW_FAC_ANCHORS['b6-bench'],ff=BW_FAC_ANCHORS['b6-furnace'];
 box(bb.x,.04,bb.z,2.2,.08,1.6,t&&t.anchor==='b6-bench'?[1.7,1.2,.35]:[.40,.32,.18]);
 box(ff.x,.04,ff.z,1.8,.08,1.8,t&&t.anchor==='b6-furnace'?[1.8,.7,.25]:[.35,.28,.24]);
 const gg=BW_FAC_ANCHORS['b6-gen'],bt=BW_FAC_ANCHORS['b6-bat'],lp=BW_FAC_ANCHORS['b6-lamp'];
 box(gg.x,.04,gg.z,1.8,.08,1.5,t&&t.anchor==='b6-gen'?[1.5,1.6,.35]:[.32,.36,.28]);
 box(bt.x,.04,bt.z,1.5,.08,1.4,t&&t.anchor==='b6-bat'?[1.4,1.5,.9]:[.30,.34,.40]);
 box(lp.x,.04,lp.z,1.2,.08,1.2,t&&t.anchor==='b6-lamp'?[1.8,1.7,.45]:[.38,.36,.28]);
 const sw=BW_FAC_ANCHORS['b6-saw'],cr=BW_FAC_ANCHORS['b6-crush'];
 box(sw.x,.04,sw.z,2.0,.08,1.6,t&&t.anchor==='b6-saw'?[1.6,1.3,.4]:[.40,.34,.22]);
 box(cr.x,.04,cr.z,1.8,.08,1.6,t&&t.anchor==='b6-crush'?[1.5,1.2,.55]:[.36,.34,.30]);
 box(0,1.8,BW_FAC.z0+.05,3,3.6,.1,[.06,.07,.07]);box(0,3.75,BW_FAC.z0+.08,3.4,.25,.12,[.35,1.6,1.25]);
 // Active objective: beacon + floor ring on the exact target and chevrons along the routed path.
 if(t&&t.kind==='spot'&&typeof p!=='undefined'){
  ring([t.x,.06,t.z],1.25,1.25,[[1,0,0],[0,0,1]],gold,.07,28);ring([t.x,.08,t.z],.8,.8,[[1,0,0],[0,0,1]],cyan,.05,24);
  box(t.x,2.6,t.z,.12,5.2,.12,cyan);
  const pts=bwFacilityRoute(Math.round(p.x),Math.round(p.z),t.x,t.z);let carry=1.6;
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],L=Math.hypot(b.x-a.x,b.z-a.z);if(L<.01)continue;const fx=(b.x-a.x)/L,fz=(b.z-a.z)/L;
   for(let d=carry;d<L-(i===pts.length-1?1.4:0);d+=2.2){const c=[a.x+fx*d,.03,a.z+fz*d];
    for(const s of [-1,1]){const ax=-fx*.7+s*-fz*.7,az=-fz*.7+s*fx*.7,len=Math.hypot(ax,az);
     oriented(add(c,[ax/len*.28,0,az/len*.28]),[ax/len*.3,0,az/len*.3],[0,.012,0],[-az/len*.07,0,ax/len*.07],[2.2,1.7,.35])}}
   carry=Math.max(.2,(carry-L)%2.2)}
 }
}
function bwFacilityPlot(full,rect,dot,label,X,Y,g){
 const {x0,x1,z0,z1}=BW_FAC;rect(0,(z0+z1)/2,x1-x0,z1-z0,'#26343a');
 for(const b of BW_FAC_SOLIDS)rect(b.x,b.z,Math.max(b.w,.4),Math.max(b.d,.4),b.kind==='wall'||b.kind==='divider'?'#9fb3b3':b.kind==='trench'?'#7a3a28':'#5a6b6b');
 for(const pl of BW_FAC_POOLS)rect(pl.x,pl.z,pl.w,pl.d,'#5f9a28');
 for(const s of BW_FAC_SAFE)rect(s.x,s.z,s.w,s.d,'#8a8a7a');
 for(const d of BW_FAC_DECKS)rect(d.x,d.z,d.w,d.d,d.id==='b2-roof'?'#d4a84a':'#c46a32');
 for(const n of BW_FAC_NODES)rect(n.x,n.z,1.1,1.1,n.type==='wood'?'#6b3e1a':n.type==='stone'?'#8a8a84':'#8a5a32');
 rect(BW_FAC_PLOT.x,BW_FAC_PLOT.z,5.2,5.2,'#c9a24a');
 rect(BW_FAC_PAD.x,BW_FAC_PAD.z,2.2,2.2,'#6aa0ff');
 BW_FAC_GATES.forEach((gx,k)=>rect(gx,z1-(k+1)*BW_FAC.bayDepth,BW_FAC.gateW,.7,'#f2c14e'));
 if(full)for(const bay of BW_FAC_BAYS)label('BAY '+bay.bay,X(x0)+6,Y((bay.zMin+bay.zMax)/2)+4,'#c4d9df','left');
 const t=bwTutTarget();if(t&&t.kind==='spot'){
  const pts=bwFacilityRoute(p.x,p.z,t.x,t.z);g.strokeStyle='#ffd257';g.lineWidth=2;g.setLineDash([5,4]);g.beginPath();g.moveTo(X(pts[0].x),Y(pts[0].z));for(const q of pts.slice(1))g.lineTo(X(q.x),Y(q.z));g.stroke();g.setLineDash([]);
  dot(t.x,t.z,full?9:6,'#ffd257');dot(t.x,t.z,full?4:3,'#132022');if(full)label('★ '+t.label,X(t.x),Y(t.z)-12,'#ffd257')}
}
function bwFacilitySpawn(phaseId){const ph=BW_TUT_COURSE.phases.find(x=>x.id===phaseId)||BW_TUT_COURSE.phases[0],bay=BW_FAC_BAYS[ph.bay-1];
 if(typeof bwResetMotion==='function')bwResetMotion();grip=null;flight=null;charging=false;charge=0;
 p.x=bay.spawn.x;p.z=bay.spawn.z;p.y=0;p.vx=p.vy=p.vz=0;yaw=bay.spawn.yaw;p.face=yaw;pitch=.38;underground=false;bwFac.spawns++;
 bwFac.hadGrip=false;bwFac.wasFlight=false;bwFac.climbing=false;bwFac.pitCool=0;bwFac.wasPool=false;bwFac.invWatch=null;
 // Bay 2 stretch must work after skipping Bay 1 bands or replaying bay2 alone (Stage-0 reach is 10 m).
 if(ph.bay===2&&(p.bands||0)<3){p.bands=3;if(typeof sync==='function')sync()}
 if(ph.bay===3)bwFacilitySyncFoe(true);
 if(ph.bay===4){bwFacilityResetNodes();if(typeof story!=='undefined'&&story&&story.gear){delete story.gear.axe;if(typeof storyUpdateTool==='function')storyUpdateTool()}}
 if(ph.bay===5){bwFacilitySyncPlot(true);bwFacilitySeedBuildStock();if(typeof rooms!=='undefined')rooms=0;if(typeof base!=='undefined'&&base&&base.bwFac){base.owned=false;base=null}}
 if(ph.bay===6){bwFacilitySyncPlot(true);bwFacilitySeedStationStock();if(typeof rooms!=='undefined'&&rooms<1)rooms=0}
 if(typeof sceneryKey!=='undefined')sceneryKey=null;if(typeof lastMini!=='undefined')lastMini=-1}
function bwFacilitySoftResetPad(){
 if(typeof bwResetMotion==='function')bwResetMotion();grip=null;flight=null;charging=false;charge=0;
 p.x=BW_FAC_PAD.x;p.z=BW_FAC_PAD.z;p.y=0;p.vx=p.vy=p.vz=0;bwFac.pitCool=.8;bwFac.wasFlight=false;bwFac.climbing=false;bwFac.hadGrip=false;
 if(typeof note==='function')note('TRY AGAIN · Stand on the blue pad, then stretch to the gold roof',2.2);
 if(typeof tone==='function')tone(180,.1,.04);if(typeof sceneryKey!=='undefined')sceneryKey=null;
}
function bwTutOnChange(kind,info,eng){bwFac.dirty=true;if(typeof sceneryKey!=='undefined')sceneryKey=null;
 if(!bwFacilityOn())return;
 // Skipping into a new bay moves the player to that bay's checkpoint (no forced walk-back through skipped content).
 if(kind==='phase'&&info&&info.kind==='skip'&&eng)bwFacilitySpawn(eng.checkpoint());
 if(['step','phase','course-complete','course-skipped'].includes(kind)){if(typeof saveWorld==='function')saveWorld();if(typeof tone==='function')tone(kind==='step'?660:880,.12,.05)}
 if(typeof bwGuidanceChange==='function')bwGuidanceChange(kind,info)}
function bwTutNewEngine(){return bwTutCreateEngine(BW_TUT_COURSE,{anchors:BW_FAC_ANCHORS,onChange:bwTutOnChange})}
// Training payload field (only ever written to the training key (BW_TRAINING_KEY) via bwTrainingTag()).
function bwTutorialSnapshot(){return bwFac.engine?bwFac.engine.snapshot():null}
function bwTutReadSaved(){try{const raw=bwSaveRead(BW_TRAINING_KEY);if(!raw)return null;const a=JSON.parse(raw);return a&&a.training===true?(a.tutorial===undefined?null:a.tutorial):null}catch(e){return {corrupt:true}}}
// Lifecycle hooks called from tutorial/training.js (guarded by typeof so BW-TUT-01 harnesses are unaffected).
function bwFacilityEnter(resumed){bwFac.on=true;bwFac.bandDemoArmed=false;bwFac.bandsCollected=false;bwFac.hadGrip=false;bwFac.wasFlight=false;bwFac.climbing=false;bwFac.pitCool=0;bwFac.wasPool=false;bwFac.engine=bwTutNewEngine();
 const res=bwFac.engine.restore(resumed?bwTutReadSaved():null);bwFac.loadRecovered=res.recovered;
 worldTime=typeof dayLength!=='undefined'?dayLength*.04:0;
 bwFacilitySyncPlatforms(true);bwFacilitySyncPools(true);bwFacilitySyncNodes(true);bwFacilitySyncPlot(true);bwFacilitySyncFoe(true);
 bwFac.invWatch=null;
 if(!(resumed&&bwFacilityContains(p.x,p.z,-.4)&&!bwFacilityBlocked(p.x,p.z,0)))bwFacilitySpawn(bwFac.engine.checkpoint());
 if(typeof sceneryKey!=='undefined')sceneryKey=null;bwFac.dirty=true;
 if(typeof bwGuidanceShow==='function')bwGuidanceShow(true)}
function bwFacilityExit(){if(typeof bwGuidanceShow==='function')bwGuidanceShow(false);bwFacilitySyncPlatforms(false);bwFacilitySyncPools(false);bwFacilitySyncNodes(false);bwFacilitySyncPlot(false);bwFacilitySyncFoe(false);bwFac.engine=null;bwFac.bandDemoArmed=false;bwFac.bandsCollected=false;bwFac.hadGrip=false;bwFac.wasFlight=false;bwFac.climbing=false;bwFac.wasPool=false;bwFac.invWatch=null;if(typeof sceneryKey!=='undefined')sceneryKey=null}
function bwFacilityReset(){bwFac.bandDemoArmed=false;bwFac.bandsCollected=false;bwFac.hadGrip=false;bwFac.wasFlight=false;bwFac.climbing=false;bwFac.pitCool=0;bwFac.wasPool=false;bwFac.invWatch=null;bwFac.engine=bwTutNewEngine();bwFac.loadRecovered=null;worldTime=typeof dayLength!=='undefined'?dayLength*.04:0;bwFacilitySyncPlatforms(true);bwFacilitySyncPools(true);bwFacilitySyncNodes(true);bwFacilitySyncPlot(true);bwFacilitySyncFoe(true);bwFacilitySpawn('bay1');bwFac.dirty=true;if(typeof bwGuidanceShow==='function')bwGuidanceShow(true)}
// Per-update hook (first line of update()): keep the player inside the facility, fixed indoor daylight,
// evaluate objectives from real state (bands, traversal, pool escape, practice foe), refresh guidance.
function bwTrainingTick(dt){if(!bwFacilityOn()||!bwFac.engine)return;
 // While underground, real dungeon coords are outside the surface facility block — do not soft-reset.
 if(!underground&&(!bwFacilityContains(p.x,p.z)||!Number.isFinite(p.x)||!Number.isFinite(p.z)))bwFacilitySpawn(bwFac.engine.checkpoint());
 worldTime=typeof dayLength!=='undefined'?dayLength*.04:0;
 const ground=typeof walkHeight==='function'?walkHeight(p.x,p.z,p.y):0;
 const cur=bwFac.engine.current();
 const bandStep=cur&&(cur.id==='b1-bands'||cur.id==='b3-bands');
 if(bandStep){
  const ba=BW_FAC_ANCHORS[cur.id==='b3-bands'?'b3-bands':'b1-bands'];
  if(!bwFac.bandDemoArmed){bwFac.bandDemoArmed=true;bwFac.bandsCollected=false;if(cur.id==='b1-bands'&&p.hp>72){p.hp=72;if(typeof sync==='function')sync();if(typeof note==='function')note('TEST ZAP! Walk over the glowing yellow bands to heal.')}
   else if(cur.id==='b3-bands'&&p.hp>80){p.hp=Math.min(p.hp,78);if(typeof sync==='function')sync();if(typeof note==='function')note('Walk over the glowing bands to heal after the fight.')}}
  if(!bwFac.bandsCollected&&Math.hypot(p.x-ba.x,p.z-ba.z)<=1.65){
   bwFac.bandsCollected=true;p.bands=(p.bands||0)+3;p.hp=100;if(typeof sync==='function')sync();
   if(typeof note==='function')note('BANDS RECOVERED! Integrity 100% · Elastic reach boosted.');
   bwFac.engine.event('bands-heal');
  }
 }else{bwFac.bandDemoArmed=false}
 // Bay 2: accessible miss reset when stuck against the trench or below the decks.
 if(bwFac.pitCool>0)bwFac.pitCool=Math.max(0,bwFac.pitCool-dt);
 const trench=BW_FAC_SOLIDS.find(b=>b.kind==='trench');
 if(bwFac.pitCool<=0&&trench&&!flight&&!grip&&p.y<1.1&&bwFacilityInside(trench,p.x,p.z,.2))bwFacilitySoftResetPad();
 // Real traversal events from actual grab / stretch landing / climb (not placeholders).
 const inFlight=!!flight,holding=!!grip;
 if(holding&&!bwFac.hadGrip)bwFac.engine.event('grab');
 if(inFlight&&flight.visualMantle)bwFac.climbing=true;
 if(bwFac.wasFlight&&!inFlight){
  const roof=BW_FAC_DECKS[0],ledge=BW_FAC_DECKS[1];
  if(bwFac.climbing&&bwFacilityInside(ledge,p.x,p.z,.45)&&Math.abs(p.y-ledge.h)<.4)bwFac.engine.event('climb');
  else if(bwFacilityInside(roof,p.x,p.z,.4)&&Math.abs(p.y-roof.h)<.45)bwFac.engine.event('stretch-land');
  bwFac.climbing=false;
 }
 bwFac.hadGrip=holding;bwFac.wasFlight=inFlight;
 // Bay 3: deep-pool escape and practice crawler defeat from real combat/pool state.
 const trapped=typeof bwPoolTrapped==='function'?bwPoolTrapped():false;
 if(trapped)bwFac.wasPool=true;
 if(bwFac.wasPool&&!trapped&&p.y>=-.05){bwFac.engine.event('pool-escape');bwFac.wasPool=false}
 if(typeof hostiles!=='undefined'){const foe=hostiles.find(e=>e&&e.bwFac&&e.id===bwFac.foeId);if(foe&&foe.hp<=0)bwFac.engine.event('foe-down')}
 // Bay 4: real gather + craft events from inventory / gear changes (not placeholders).
 if(typeof inv!=='undefined'){
  const now={wood:inv.wood||0,stone:inv.stone||0,metal:inv.metal||0};
  if(bwFac.invWatch){
   if(now.wood>bwFac.invWatch.wood)bwFac.engine.event('gather-wood');
   if(now.stone>bwFac.invWatch.stone)bwFac.engine.event('gather-stone');
   if(now.metal>bwFac.invWatch.metal)bwFac.engine.event('gather-metal');
  }
  bwFac.invWatch=now;
 }
 if(typeof story!=='undefined'&&story&&story.gear&&(story.gear.axe||0)>=2)bwFac.engine.event('craft-axe');
 // Bay 6 power: detect two battery links and a lit grid lamp from real grid state.
 if(typeof gridProgress==='function'){const g=gridProgress();if(g&&g.links>=2&&g.generator&&g.battery&&g.grid_light)bwFacilityOnWire()}
 if(typeof furniture!=='undefined'&&furniture.some(b=>b&&b.kind==='grid_light'&&b.energized))bwFacilityOnLit();
 const running=!!((typeof keys!=='undefined'&&(keys.ShiftLeft||keys.ShiftRight))||(typeof touchRun!=='undefined'&&touchRun));
 bwFac.engine.tick(dt,{x:p.x,z:p.z,y:p.y,air:p.y-ground,yaw,running});
 const bay=bwFacilityBayAt(p.x,p.z);if(bay!==bwFac.lastBay){bwFac.lastBay=bay;bwFac.dirty=true;if(bay===3)bwFacilitySyncFoe(true);if(bay===4)bwFacilityResetNodes()}
 if(typeof bwGuidanceFrame==='function')bwGuidanceFrame()}
function bwTutEvent(name){return bwFacilityOn()&&bwFac.engine?bwFac.engine.event(name):false}
// Player-facing actions (used by the guidance UI and the ?test hook).
function bwTutLeave(opts={}){if(!bwTraining.active)return null;const resume=opts.resume!=null?!!opts.resume:!bwTraining.fromTitle;
 return bwExitTraining({discard:!!opts.discard,resume})}
function bwTutSkipStep(){return bwFac.engine?bwFac.engine.skipStep():false}
function bwTutSkipTraining(){if(!bwFac.engine)return null;bwFac.engine.skipTutorial();return bwTutLeave({resume:true})}
function bwTutReplayPhase(id){const e=bwFac.engine;if(!e)return false;const ph=id||(e.current()||e.steps[e.steps.length-1]).phase;if(!e.replayPhase(ph))return false;bwFac.bandDemoArmed=false;bwFac.bandsCollected=false;bwFacilitySpawn(ph);saveWorld();return true}
function bwTutReplayAll(){const e=bwFac.engine;if(!e)return false;e.replayTutorial();bwFac.bandDemoArmed=false;bwFac.bandsCollected=false;bwFacilitySpawn('bay1');saveWorld();return true}
function bwTutRestart(){return bwResetTraining()}
