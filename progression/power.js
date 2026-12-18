// The saved equipment owns all persistent state. Rebuild connectivity only on edits.
const gridProducts={
 sawmill:{input:'wood',output:'planks',flag:'bw2PlanksCollected'},
 crusher:{input:'stone',output:'aggregate',flag:'bw2AggregateCollected'}
};
const gridDevices=new Map(),gridCircuits=new Map(),gridNetworks=[];
function gridDevice(b){return !!b&&['generator','battery','grid_light','sawmill','crusher'].includes(b.kind)}
function gridRegion(b){
 if(!b)return null;
 if(b.region==null)return b.dungeon?'dungeon':'surface';
 return typeof b.region==='string'&&b.region.length&&Number.isFinite(b.x)&&Number.isFinite(b.z)?b.region:null;
}
function gridInReach(b){
 return gridDevice(b)&&(b.region==null||typeof bwResourceAllows==='function'&&bwResourceAllows(b))&&!!b.dungeon===underground&&Math.hypot(b.x-p.x,b.z-p.z)<=5;
}
function gridValidLink(a,b){
 return !!a&&!!b&&a!==b&&gridRegion(a)!==null&&gridRegion(a)===gridRegion(b)&&!!a.dungeon===!!b.dungeon&&Math.hypot(a.x-b.x,a.z-b.z)<=10;
}
function gridCanMove(b,x,z){
 return !gridDevice(b)||!b.links||b.links.every(id=>gridValidLink({x,z,dungeon:b.dungeon,region:b.region},gridDevices.get(id)));
}
function gridInit(){
 gridDevices.clear();
 const devices=furniture.filter(gridDevice),flags=story.flags;
 let next=Number.isSafeInteger(flags.bwNextGridId)&&flags.bwNextGridId>0?flags.bwNextGridId:1;
 for(const b of devices)if(Number.isSafeInteger(b.gridId))next=Math.max(next,b.gridId+1);
 for(const b of devices){
  if(!Number.isSafeInteger(b.gridId)||b.gridId<1||gridDevices.has(b.gridId)){b.gridId=next++;b.links=[]}
  gridDevices.set(b.gridId,b);
  if(!Array.isArray(b.links))b.links=[];
  if(b.kind==='generator')b.fuel=Number.isFinite(b.fuel)?Math.max(0,b.fuel):0;
  if(b.kind==='battery')b.energy=Number.isFinite(b.energy)?Math.min(120,Math.max(0,b.energy)):0;
  if(b.batch){
   if(!gridProducts[b.kind]||!Number.isFinite(b.batch.left))delete b.batch;
   else b.batch.left=Math.min(5,Math.max(0,b.batch.left));
  }
  // Rendering activity is derived from the current supply, never trusted from a save.
  Object.defineProperty(b,'energized',{value:false,enumerable:false,writable:true,configurable:true});
 }
 if(devices.length)flags.bwNextGridId=next;
 for(const b of devices)b.links=[...new Set(b.links)].filter(id=>{
  const other=gridDevices.get(id);
  return gridValidLink(b,other)&&other.links.includes(b.gridId);
 });
 gridRewire();
}
function gridRewire(){
 gridCircuits.clear();gridNetworks.length=0;
 for(const b of gridDevices.values()){
  if(gridCircuits.has(b))continue;
  const circuit={generator:[],battery:[],grid_light:[],processors:[]},queue=[b];
  gridCircuits.set(b,circuit);gridNetworks.push(circuit);
  for(const q of queue){
   q.energized=false;
   (gridProducts[q.kind]?circuit.processors:circuit[q.kind]).push(q);
   for(const id of q.links){
    const neighbour=gridDevices.get(id);
    if(!gridCircuits.has(neighbour)){gridCircuits.set(neighbour,circuit);queue.push(neighbour)}
   }
  }
 }
}
function gridProgress(){
 const counts={generator:0,battery:0,grid_light:0,sawmill:0,crusher:0,links:0};
 for(const b of gridDevices.values()){counts[b.kind]++;counts.links+=b.links.length/2}
 return counts;
}
function gridPowered(b){
 const c=gridCircuits.get(b);
 return !!c&&(c.generator.some(g=>sandbox||g.fuel>0)||c.battery.some(a=>a.energy>0));
}
function gridUnlinkAll(b){
 if(!gridCircuits.has(b))return;
 for(const id of b.links){
  const other=gridDevices.get(id);
  other.links=other.links.filter(n=>n!==b.gridId);
 }
 b.links=[];b.energized=false;
 gridDevices.delete(b.gridId);
 gridRewire();
}
function gridAccess(b){
 if(!gridCircuits.has(b))return 'Select a placed machine';
 if(!gridInReach(b))return 'Move within 5 m';
 // Training Bay 6 uses the real grid without the mission schematic / Tess gates.
 if(typeof bwFacilityOn=='function'&&bwFacilityOn()&&typeof bwFacilityGridOpen==='function'&&bwFacilityGridOpen())return '';
 if(!sandbox){
  if(!storyKnown({step:8})||!story.flags.bw2Regulator)return 'Recover the electrical schematic';
  if(gridProducts[b.kind]&&!storyKnown({step:9}))return 'Meet Tess at the sawmill';
 }
 return '';
}
function gridSpend(k,n){
 if(sandbox)return true;
 inv[k]??=0;store[k]??=0;
 return inv[k]+(atBase()?store[k]:0)>=n&&pay({[k]:n});
}
function gridLink(a,b){
 const issue=gridAccess(a);if(issue)return issue;
 if(!gridCircuits.has(b)||!gridValidLink(a,b))return 'Choose another machine within 10 m on this level';
 if(a.links.includes(b.gridId)){
  a.links=a.links.filter(n=>n!==b.gridId);b.links=b.links.filter(n=>n!==a.gridId);
 }else{
  if(!sandbox&&gridProducts[b.kind]&&!storyKnown({step:9}))return 'Meet Tess at the sawmill';
  if(!gridSpend('cable',1))return 'Craft cable at a workbench';
  a.links.push(b.gridId);b.links.push(a.gridId);
 }
 gridRewire();saveWorld();return '';
}
function gridRefuel(b){
 const issue=gridAccess(b);if(issue)return issue;
 if(b.kind!=='generator')return 'Select a generator';
 if(!gridSpend('fuel',1))return 'Need 1 fuel';
 b.fuel+=60;saveWorld();return '';
}
function gridStart(b){
 const issue=gridAccess(b);if(issue)return issue;
 const product=gridProducts[b.kind];if(!product)return 'Select a sawmill or crusher';
 if(b.batch)return 'Collect the current batch first';
 if(!gridPowered(b))return 'Connect to a live power source';
 if(!gridSpend(product.input,2))return 'Need 2 '+product.input;
 b.batch={left:5};saveWorld();return '';
}
function gridCollect(b){
 const issue=gridAccess(b);if(issue)return issue;
 const product=gridProducts[b.kind];if(!product||b.batch?.left!==0)return 'No finished batch';
 delete b.batch;
 inv[product.output]=(inv[product.output]||0)+2;
 if(typeof bwFacilityOn=='function'&&bwFacilityOn()&&typeof bwFacilityOnCollect==='function')bwFacilityOnCollect(product.output);
 if(!sandbox&&story.step===9&&story.accepted){
  const f=story.flags;
  f[product.flag]=Math.min(4,(f[product.flag]||0)+2);
  if(f.bw2PlanksCollected>=4&&f.bw2AggregateCollected>=4)storyClearTracking();
 }
 saveWorld();return '';
}
// Dispatch whole loads, lights first. Slice the interval at every supply or demand
// change so a fraction of fuel can never power a full frame or a second job.
function gridRun(c,remaining){
 const eps=1e-8;
 let lit=0,dirty=false;
 while(remaining>eps){
  const sources=c.generator.filter(b=>sandbox||b.fuel>0);
  const batteries=c.battery.filter(b=>b.energy>0);
  const capacity=4*(sources.length+batteries.length);
  let draw=0;
  for(const b of c.grid_light){b.energized=draw<capacity;if(b.energized)draw++}
  let step=remaining;
  for(const b of c.processors){
   b.energized=b.batch?.left>0&&draw+3<=capacity;
   if(b.energized){draw+=3;step=Math.min(step,b.batch.left)}
  }
  // Unused generators idle. Only surplus generation charges batteries.
  const charging=c.battery.filter(b=>b.energy<120);
  const running=Math.min(sources.length,Math.ceil(draw/4)+charging.length);
  let balance=4*running-draw;
  for(const b of c.generator)b.energized=false;
  for(let i=0;i<running;i++){
   sources[i].energized=true;
   if(!sandbox)step=Math.min(step,sources[i].fuel);
  }
  const rates=[];
  for(const b of c.battery){
   const rate=balance>0&&b.energy<120?Math.min(4,balance):balance<0&&b.energy>0?Math.max(-4,balance):0;
   b.energized=rate!==0;
   if(rate){
    rates.push([b,rate]);balance-=rate;
    step=Math.min(step,rate>0?(120-b.energy)/rate:b.energy/-rate);
   }
  }
  if(c.grid_light[0]?.energized&&c.generator.length&&c.battery.length)lit+=step;
  if(!sandbox)for(let i=0;i<running;i++){
   const b=sources[i];b.fuel-=step;if(b.fuel<eps){b.fuel=0;b.energized=false}
  }
  for(const [b,rate] of rates){
   b.energy+=rate*step;
   if(b.energy<eps){b.energy=0;b.energized=false}
   if(b.energy>120-eps){b.energy=120;b.energized=false}
  }
  for(const b of c.processors)if(b.energized){
   b.batch.left-=step;
   if(b.batch.left<eps){b.batch.left=0;b.energized=false;dirty=true}
  }
  remaining-=step;
 }
 // Shut off visuals immediately when the last source reaches zero on a frame boundary.
 if(!sandbox&&!c.generator.some(g=>g.fuel>0)&&!c.battery.some(a=>a.energy>0)){
  for(const b of c.grid_light)b.energized=false;
  for(const b of c.processors)b.energized=false;
 }
 return {lit,dirty};
}
function gridTick(dt){
 if(!gridDevices.size||!Number.isFinite(dt)||dt<=0)return;
 let lit=0,dirty=false;
 for(const c of gridNetworks){
  const result=gridRun(c,Math.min(.25,dt));
  if(c.grid_light[0]?.region==null||typeof bwResourceAllows==='function'&&bwResourceAllows(c.grid_light[0]))lit=Math.max(lit,result.lit);dirty=dirty||result.dirty;
 }
 const f=story.flags;
 if(lit>0&&!sandbox&&story.step===8&&story.accepted&&f.bw2Regulator&&!(f.bw2LampProof>=10)){
  f.bw2LampProof=(f.bw2LampProof||0)+lit;
  if(f.bw2LampProof>=10-1e-8){f.bw2LampProof=10;storyClearTracking();dirty=true}
 }
 if(dirty)saveWorld();
}
