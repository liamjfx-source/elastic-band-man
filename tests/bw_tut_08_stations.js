// Run: node tests/bw_tut_08_stations.js
// BW-TUT-08 Bay 6: place workbench + furnace, refine steel, steel axe, console, exit.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const ROOT=path.join(__dirname,'..');
const rd=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const trainingSrc=rd('tutorial/training.js'),objSrc=rd('tutorial/objectives.js'),facSrc=rd('tutorial/facility.js'),guideSrc=rd('tutorial/guidance.js');
let n=0;const ok=(x,m)=>{assert(x,m);n++};

const pure=new Function(objSrc+'\n'+facSrc+'\nreturn {BW_TUT_COURSE,bwTutValidateCourse,BW_FAC_ANCHORS,bwFacilityContains,bwFacilityBlocked};')();
const bay6=pure.BW_TUT_COURSE.phases.find(p=>p.id==='bay6');
ok(bay6&&bay6.steps.map(s=>s.id).slice(0,4).join()==='b6-bench,b6-furnace,b6-steel,b6-axe','Bay 6 station lesson prefix');
ok(bay6.steps.some(s=>s.id==='b6-rope')&&bay6.steps.some(s=>s.id==='b6-exit'),'Bay 6 continues into power then exit');
ok(pure.bwTutValidateCourse(pure.BW_TUT_COURSE,id=>!!pure.BW_FAC_ANCHORS[id]).length===0,'schema valid');
ok(facSrc.includes('bwFacilitySeedStationStock')&&facSrc.includes('bwFacilityOnCraft')&&facSrc.includes('bwFacilityTrainingBase'),'station helpers present');
ok(rd('source.html').includes('bwFacilityTrainingBase')&&rd('progression/story.js').includes('bwFacilityOnCraft'),'atBase/craft hooks');

const K={s:'ebm-blackwater-03-survival',b:'ebm-blackwater-03-sandbox'};
function makeStorage(){const m=new Map();return {get length(){return m.size},key(i){return [...m.keys()][i]||null},getItem(k){return m.has(String(k))?m.get(String(k)):null},setItem(k,v){m.set(String(k),String(v))},removeItem(k){m.delete(String(k))},clear(){m.clear()}}}
const ls=makeStorage();
const platforms=[],pools=[],safe=[],hostiles=[],nodes=[],plots=[],structures=[],furniture=[];
const ctx=vm.createContext({
  console,Math,Object,Array,Set,Map,JSON,Number,String,Boolean,Date,Error,TypeError,Symbol,Reflect,RegExp,isFinite,isNaN,parseInt,parseFloat,
  Storage:{prototype:{getItem(){},setItem(){},removeItem(){},clear(){}}},
  localStorage:ls,sessionStorage:ls,keys:{},touchRun:false,platforms,pools,safe,hostiles,nodes,plots,structures,furniture,
  fighter(){return {hp:1}},species:{crawler:{hp:1}},
  $:()=>({style:{display:'none'},textContent:'',open:false,checked:false,hidden:true,click(){},addEventListener(){},classList:{add(){},remove(){},toggle(){}},getBoundingClientRect:()=>({top:400})}),
  playing:true,dead:false,sandbox:false,underground:false,yaw:0,pitch:.38,grip:null,flight:null,charging:false,charge:0,mapOn:false,blueprint:null,base:null,rooms:0,
  p:{x:0,y:0,z:0,vx:0,vy:0,vz:0,hp:100,bands:0,face:0},
  inv:{wood:0,stone:0,metal:0,steel:0},store:{wood:0,stone:0,metal:0,steel:0},xp:{wood:0,stone:0,metal:0,build:0,crafting:0},tool:1,
  story:{version:1,step:0,accepted:true,gear:{},flags:{},rep:0,legacyTier:1,legacyBuild:false},
  box(){},ring(){},oriented(){},add:(a,b)=>a,walkHeight:()=>0,bwPoolTrapped:()=>false,dayLength:420,worldTime:0,sceneryKey:null,lastMini:0,
  sync(){},notes:[],note(m){ctx.notes.push(m)},tone(){},storyHud(){},closePlanner(){ctx.blueprint=null},showOpponent(){},cancelScene(){},cancelHold(){},stopInput(){},bwResetMotion(){},
  nearest(list,r){let best=null,d=r;for(const a of list){const t=Math.hypot(ctx.p.x-a.x,ctx.p.z-a.z);if(t<=d){best=a;d=t}}return best},
  atBase(){if(ctx.bwFacilityOn&&ctx.bwFacilityOn()){if(ctx.bwFacilityWorkshopBase&&ctx.bwFacilityWorkshopBase())return true;if(ctx.bwFacilityTrainingBase&&ctx.bwFacilityTrainingBase())return true}return !!ctx.base&&Math.hypot(ctx.p.x-ctx.base.x,ctx.p.z-ctx.base.z)<12},
  storyUpdateTool(){ctx.tool=Math.max(1,...Object.values(ctx.story.gear||{}))},
  storyStation(kind){return ctx.atBase()&&furniture.some(b=>b.kind===kind&&Math.hypot(ctx.p.x-b.x,ctx.p.z-b.z)<=5)},
  storyKnown(r){return ctx.bwFacilityKnownRecipe(r)},
  storyCraft(id){
    const recipes={steel:{id:'steel',step:4,station:'furnace',output:{steel:2},cost:{metal:2,wood:1},name:'Refine steel'},steel_axe:{id:'steel_axe',step:4,gear:'axe',tier:3,station:'workbench',cost:{steel:2,wood:1},name:'Steel axe'}};
    const r=recipes[id];if(!r)return false;if(!ctx.storyKnown(r)){ctx.note('locked');return false}if(!ctx.atBase()){ctx.note('base');return false}
    if(r.station&&!ctx.storyStation(r.station)){ctx.note('station');return false}
    for(const [k,v] of Object.entries(r.cost))if((ctx.inv[k]||0)<v){ctx.note('need');return false}
    for(const [k,v] of Object.entries(r.cost))ctx.inv[k]-=v;if(r.gear)ctx.story.gear[r.gear]=Math.max(ctx.story.gear[r.gear]||0,r.tier);
    if(r.output)for(const [k,v] of Object.entries(r.output))ctx.inv[k]=(ctx.inv[k]||0)+v;
    ctx.storyUpdateTool();if(typeof ctx.bwFacilityOnCraft==='function')ctx.bwFacilityOnCraft(r.id);ctx.note('CRAFTED '+r.name);return true;
  },
  placeBuild(kind,point){const b={x:point.x,z:point.z,w:1.5,d:1,h:1.2,kind,bwFac:true};if(typeof ctx.bwFacilityMarkBuild==='function')ctx.bwFacilityMarkBuild(b);furniture.push(b);if(typeof ctx.bwFacilityOnPlace==='function')ctx.bwFacilityOnPlace(kind);return true},
  reset(){ctx.p={x:0,y:0,z:0,vx:0,vy:0,vz:0,hp:100,bands:0,face:0}},
  resetWorld(){ctx.inv={wood:0,stone:0,metal:0,steel:0};ctx.store={wood:0,stone:0,metal:0,steel:0};ctx.story={version:1,step:0,accepted:true,gear:{},flags:{},rep:0,legacyTier:1,legacyBuild:false};ctx.base=null},
  saveWorld(){ctx.bwSaveWrite(ctx.bwSaveKey(),JSON.stringify({v:3,p:{...ctx.p},inv:{...ctx.inv},story:{...ctx.story},...ctx.bwTrainingTag()}))},
  loadWorld(){return false},document:{body:null,exitPointerLock(){},createElement:()=>({style:{},after(){},addEventListener(){},setAttribute(){},classList:{add(){}}})},
  setTimeout:()=>{},window:{addEventListener(){}},
});
vm.runInContext(trainingSrc+'\n'+objSrc+'\n'+facSrc+'\n'+guideSrc,ctx);
ls.setItem(K.s,JSON.stringify({v:3,p:{x:1,z:2},story:{step:1}}));
ls.setItem(K.b,JSON.stringify({v:3,sandbox:true}));
const preMain=JSON.stringify([ls.getItem(K.s),ls.getItem(K.b)]);

vm.runInContext('playing=true;bwEnterTraining()',ctx);
for(let i=0;i<34;i++)vm.runInContext('bwTutSkipStep()',ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b6-bench'&&bwFacilityBayAt(p.x,p.z)===6",ctx),'skipped into Bay 6 workbench');
ok(vm.runInContext('base&&base.bwFac&&story.gear.hammer>=2&&inv.metal>=6',ctx),'Bay 6 seeds hut claim, hammer, metals');
ok(vm.runInContext("!furniture.some(b=>b.bwFac&&b.kind==='workbench')",ctx),'marked bench placement starts empty');


vm.runInContext(`p.x=${pure.BW_FAC_ANCHORS['b6-bench'].x};p.z=${pure.BW_FAC_ANCHORS['b6-bench'].z};placeBuild('workbench',{x:p.x,z:p.z});bwTrainingTick(.05)`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b6-furnace'",ctx),'place-workbench advances');

vm.runInContext(`p.x=${pure.BW_FAC_ANCHORS['b6-furnace'].x};p.z=${pure.BW_FAC_ANCHORS['b6-furnace'].z};placeBuild('furnace',{x:p.x,z:p.z});bwTrainingTick(.05)`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b6-steel'",ctx),'place-furnace advances');

vm.runInContext('storyCraft("steel");bwTrainingTick(.05)',ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b6-axe'&&inv.steel>=2",ctx),'craft-steel advances');

vm.runInContext(`p.x=${pure.BW_FAC_ANCHORS['b6-bench'].x};p.z=${pure.BW_FAC_ANCHORS['b6-bench'].z};storyCraft("steel_axe");bwTrainingTick(.05)`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b6-rope'&&story.gear.axe===3",ctx),'craft-steel-axe advances to power lesson');

// Power lesson covered by bw_tut_10_*; skip to exit for station suite completion.
while(vm.runInContext("bwFac.engine.current()&&bwFac.engine.current().id!=='b6-exit'",ctx))vm.runInContext('bwTutSkipStep()',ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b6-exit'",ctx),'skipped power lesson to exit');

vm.runInContext(`p.x=${pure.BW_FAC_ANCHORS['exit'].x};p.z=${pure.BW_FAC_ANCHORS['exit'].z};bwTrainingTick(.1)`,ctx);
ok(vm.runInContext("bwFac.engine.state.status==='complete'",ctx),'exit completes training course');

ok(JSON.stringify([ls.getItem(K.s),ls.getItem(K.b)])===preMain,'main saves unchanged during Bay 6');
vm.runInContext('bwTutLeave({resume:true})',ctx);
ok(JSON.stringify([ls.getItem(K.s),ls.getItem(K.b)])===preMain,'main saves unchanged after leave');

vm.runInContext("playing=true;bwEnterTraining();for(let i=0;i<35;i++)bwTutSkipStep()",ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b6-furnace'&&furniture.filter(b=>b.bwFac&&b.kind==='workbench').length===1",ctx),'skip supplies exactly one fallback workbench');
vm.runInContext("bwTutReplayPhase('bay6')",ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b6-bench'&&!furniture.some(b=>b.bwFac&&b.kind==='workbench')",ctx),'Bay 6 replay clears the placement again');
console.log('BW-TUT-08 stations: '+n+' assertions passed');
