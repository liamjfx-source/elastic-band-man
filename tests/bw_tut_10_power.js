// Run: node tests/bw_tut_10_power.js
// BW-TUT-10 Bay 6 power: rope/cable/fuel, gen/bat/lamp, wire, fuel+light.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const ROOT=path.join(__dirname,'..');
const rd=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const trainingSrc=rd('tutorial/training.js'),objSrc=rd('tutorial/objectives.js'),facSrc=rd('tutorial/facility.js'),guideSrc=rd('tutorial/guidance.js');
const powerSrc=rd('progression/power.js');
let n=0;const ok=(x,m)=>{assert(x,m);n++};

const pure=new Function(objSrc+'\n'+facSrc+'\nreturn {BW_TUT_COURSE,bwTutValidateCourse,BW_FAC_ANCHORS};')();
const bay6=pure.BW_TUT_COURSE.phases.find(p=>p.id==='bay6');
ok(bay6.steps.map(s=>s.id).join().includes('b6-rope,b6-cable,b6-fuel,b6-gen,b6-bat,b6-lamp,b6-wire,b6-run'),'Bay 6 power lesson order');
ok(facSrc.includes('bwFacilityGridOpen')&&facSrc.includes('place-generator')&&facSrc.includes('grid-lit'),'power helpers present');
ok(rd('progression/power.js').includes('bwFacilityGridOpen'),'gridAccess training bypass');
ok(pure.bwTutValidateCourse(pure.BW_TUT_COURSE,id=>!!pure.BW_FAC_ANCHORS[id]).length===0,'schema valid');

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
  inv:{wood:0,stone:0,metal:0,steel:0,parts:0,rope:0,cable:0,fuel:0},store:{wood:0,stone:0,metal:0,steel:0,parts:0,rope:0,cable:0,fuel:0},
  xp:{wood:0,stone:0,metal:0,build:0,crafting:0},tool:1,
  story:{version:1,step:0,accepted:true,gear:{},flags:{},rep:0,legacyTier:1,legacyBuild:false},
  box(){},ring(){},oriented(){},add:(a,b)=>a,walkHeight:()=>0,bwPoolTrapped:()=>false,dayLength:420,worldTime:0,sceneryKey:null,lastMini:0,
  sync(){},notes:[],note(m){ctx.notes.push(m)},tone(){},storyHud(){},closePlanner(){ctx.blueprint=null},showOpponent(){},cancelScene(){},cancelHold(){},stopInput(){},bwResetMotion(){},
  nearest(list,r){let best=null,d=r;for(const a of list){const t=Math.hypot(ctx.p.x-a.x,ctx.p.z-a.z);if(t<=d){best=a;d=t}}return best},
  atBase(){if(ctx.bwFacilityOn&&ctx.bwFacilityOn()){if(ctx.bwFacilityTrainingBase&&ctx.bwFacilityTrainingBase())return true}return !!ctx.base},
  storyUpdateTool(){ctx.tool=Math.max(1,...Object.values(ctx.story.gear||{}))},
  storyStation(kind){return ctx.atBase()&&furniture.some(b=>b.kind===kind&&Math.hypot(ctx.p.x-b.x,ctx.p.z-b.z)<=5)},
  storyKnown(r){return ctx.bwFacilityKnownRecipe(r)},
  pay(cost){for(const [k,n] of Object.entries(cost)){const have=(ctx.inv[k]||0)+(ctx.atBase()?ctx.store[k]||0:0);if(have<n)return false}for(const [k,n] of Object.entries(cost)){const take=Math.min(ctx.inv[k]||0,n);ctx.inv[k]=(ctx.inv[k]||0)-take;if(ctx.atBase())ctx.store[k]=(ctx.store[k]||0)-(n-take)}return true},
  storyCraft(id){
    const recipes={
      rope:{id:'rope',step:8,station:'workbench',output:{rope:2},cost:{wood:1}},
      cable:{id:'cable',step:8,station:'workbench',output:{cable:2},cost:{metal:1,rope:1}},
      fuel:{id:'fuel',step:8,station:'workbench',output:{fuel:2},cost:{wood:2}},
      steel:{id:'steel',step:4,station:'furnace',output:{steel:2},cost:{metal:2,wood:1}},
      steel_axe:{id:'steel_axe',step:4,gear:'axe',tier:3,station:'workbench',cost:{steel:2,wood:1}},
    };
    const r=recipes[id];if(!r)return false;if(!ctx.storyKnown(r)||!ctx.atBase()||(r.station&&!ctx.storyStation(r.station)))return false;
    if(!ctx.pay(r.cost))return false;if(r.gear)ctx.story.gear[r.gear]=Math.max(ctx.story.gear[r.gear]||0,r.tier);
    if(r.output)for(const [k,v] of Object.entries(r.output))ctx.inv[k]=(ctx.inv[k]||0)+v;
    ctx.storyUpdateTool();if(typeof ctx.bwFacilityOnCraft==='function')ctx.bwFacilityOnCraft(r.id);return true;
  },
  placeBuild(kind,point){
    const b={x:point.x,z:point.z,w:1.5,d:1,h:1.2,kind,bwFac:true,dungeon:false,links:[],fuel:0,energy:0};
    if(typeof ctx.bwFacilityMarkBuild==='function')ctx.bwFacilityMarkBuild(b);
    furniture.push(b);if(typeof ctx.gridInit==='function')ctx.gridInit();
    if(typeof ctx.bwFacilityOnPlace==='function')ctx.bwFacilityOnPlace(kind);return true;
  },
  reset(){ctx.p={x:0,y:0,z:0,vx:0,vy:0,vz:0,hp:100,bands:0,face:0}},
  resetWorld(){ctx.inv={wood:0,stone:0,metal:0,steel:0,parts:0,rope:0,cable:0,fuel:0};ctx.store={wood:0,stone:0,metal:0,steel:0,parts:0,rope:0,cable:0,fuel:0};ctx.story={version:1,step:0,accepted:true,gear:{},flags:{},rep:0,legacyTier:1,legacyBuild:false};ctx.base=null;furniture.length=0},
  saveWorld(){ctx.bwSaveWrite(ctx.bwSaveKey(),JSON.stringify({v:3,p:{...ctx.p},inv:{...ctx.inv},story:{...ctx.story},...ctx.bwTrainingTag()}))},
  loadWorld(){return false},document:{body:null,exitPointerLock(){},createElement:()=>({style:{},after(){},addEventListener(){},setAttribute(){},classList:{add(){}}})},
  setTimeout:()=>{},window:{addEventListener(){}},
});
vm.runInContext(trainingSrc+'\n'+objSrc+'\n'+facSrc+'\n'+guideSrc+'\n'+powerSrc,ctx);
ls.setItem(K.s,JSON.stringify({v:3,p:{x:1,z:2},story:{step:1}}));
ls.setItem(K.b,JSON.stringify({v:3,sandbox:true}));
const preMain=JSON.stringify([ls.getItem(K.s),ls.getItem(K.b)]);

vm.runInContext('playing=true;bwEnterTraining()',ctx);
for(let i=0;i<38;i++)vm.runInContext('bwTutSkipStep()',ctx); // through steel axe → rope
ok(vm.runInContext("bwFac.engine.current().id==='b6-rope'",ctx),'skipped to braid rope');

// Ensure workbench exists near player for station crafts.
vm.runInContext(`p.x=${pure.BW_FAC_ANCHORS['b6-bench'].x};p.z=${pure.BW_FAC_ANCHORS['b6-bench'].z};placeBuild('workbench',{x:p.x,z:p.z});`,ctx);
vm.runInContext('storyCraft("rope");bwTrainingTick(.05)',ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b6-cable'&&inv.rope>=2",ctx),'craft-rope advances');
vm.runInContext('storyCraft("cable");bwTrainingTick(.05)',ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b6-fuel'&&inv.cable>=2",ctx),'craft-cable advances');
vm.runInContext('storyCraft("fuel");bwTrainingTick(.05)',ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b6-gen'&&inv.fuel>=2",ctx),'craft-fuel advances');

vm.runInContext(`p.x=${pure.BW_FAC_ANCHORS['b6-gen'].x};p.z=${pure.BW_FAC_ANCHORS['b6-gen'].z};placeBuild('generator',{x:p.x,z:p.z});bwTrainingTick(.05)`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b6-bat'",ctx),'place-generator advances');
vm.runInContext(`p.x=${pure.BW_FAC_ANCHORS['b6-bat'].x};p.z=${pure.BW_FAC_ANCHORS['b6-bat'].z};placeBuild('battery',{x:p.x,z:p.z});bwTrainingTick(.05)`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b6-lamp'",ctx),'place-battery advances');
vm.runInContext(`p.x=${pure.BW_FAC_ANCHORS['b6-lamp'].x};p.z=${pure.BW_FAC_ANCHORS['b6-lamp'].z};placeBuild('grid_light',{x:p.x,z:p.z});bwTrainingTick(.05)`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b6-wire'",ctx),'place-lamp advances');

vm.runInContext(`(()=>{
  const bat=furniture.find(b=>b.kind==='battery'),gen=furniture.find(b=>b.kind==='generator'),lamp=furniture.find(b=>b.kind==='grid_light');
  p.x=bat.x;p.z=bat.z;
  const e1=gridLink(bat,gen),e2=gridLink(bat,lamp);
  return e1+e2;
})()`,ctx);
vm.runInContext('bwTrainingTick(.05)',ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b6-run'&&gridProgress().links>=2",ctx),'wire-grid advances');

vm.runInContext(`(()=>{
  const gen=furniture.find(b=>b.kind==='generator');
  p.x=gen.x;p.z=gen.z;gridRefuel(gen);gridTick(.2);bwTrainingTick(.05);
})()`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b6-saw'&&furniture.some(b=>b.kind==='grid_light'&&b.energized)",ctx),'grid-lit advances to industry');

ok(JSON.stringify([ls.getItem(K.s),ls.getItem(K.b)])===preMain,'main saves unchanged during power');
vm.runInContext('bwTutLeave({resume:true})',ctx);
ok(JSON.stringify([ls.getItem(K.s),ls.getItem(K.b)])===preMain,'main saves unchanged after leave');

console.log('BW-TUT-10 power: '+n+' assertions passed');
