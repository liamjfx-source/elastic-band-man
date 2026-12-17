// Run: node tests/bw_tut_11_industry.js
// BW-TUT-11 Bay 6 industry: sawmill/crusher place, batch, collect.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const ROOT=path.join(__dirname,'..');
const rd=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const trainingSrc=rd('tutorial/training.js'),objSrc=rd('tutorial/objectives.js'),facSrc=rd('tutorial/facility.js'),guideSrc=rd('tutorial/guidance.js');
const powerSrc=rd('progression/power.js');
let n=0;const ok=(x,m)=>{assert(x,m);n++};

const pure=new Function(objSrc+'\n'+facSrc+'\nreturn {BW_TUT_COURSE,bwTutValidateCourse,BW_FAC_ANCHORS};')();
const bay6=pure.BW_TUT_COURSE.phases.find(p=>p.id==='bay6');
ok(bay6.steps.map(s=>s.id).join().includes('b6-saw,b6-planks,b6-crush,b6-aggregate'),'Bay 6 industry lesson order');
ok(facSrc.includes('place-sawmill')&&facSrc.includes('bwFacilityOnCollect')&&facSrc.includes('(r.step||0)<=9'),'industry helpers');
ok(rd('progression/power.js').includes('bwFacilityOnCollect'),'gridCollect training hook');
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
  inv:{wood:40,stone:30,metal:14,steel:14,parts:12,rope:0,cable:4,fuel:4,planks:0,aggregate:0},
  store:{wood:0,stone:0,metal:0,steel:0,parts:0,rope:0,cable:0,fuel:0,planks:0,aggregate:0},
  xp:{wood:0,stone:0,metal:0,build:0,crafting:0},tool:1,
  story:{version:1,step:0,accepted:true,gear:{hammer:2},flags:{},rep:0,legacyTier:1,legacyBuild:false},
  box(){},ring(){},oriented(){},add:(a,b)=>a,walkHeight:()=>0,bwPoolTrapped:()=>false,dayLength:420,worldTime:0,sceneryKey:null,lastMini:0,
  sync(){},notes:[],note(m){ctx.notes.push(m)},tone(){},storyHud(){},closePlanner(){ctx.blueprint=null},showOpponent(){},cancelScene(){},cancelHold(){},stopInput(){},bwResetMotion(){},
  nearest(list,r){let best=null,d=r;for(const a of list){const t=Math.hypot(ctx.p.x-a.x,ctx.p.z-a.z);if(t<=d){best=a;d=t}}return best},
  atBase(){return !!(ctx.bwFacilityOn&&ctx.bwFacilityOn()&&ctx.base&&ctx.base.bwFac)},
  storyUpdateTool(){},storyKnown(r){return ctx.bwFacilityKnownRecipe(r)},
  pay(cost){for(const [k,n] of Object.entries(cost))if((ctx.inv[k]||0)<n)return false;for(const [k,n] of Object.entries(cost))ctx.inv[k]-=n;return true},
  placeBuild(kind,point){
    const b={x:point.x,z:point.z,w:1.5,d:1,h:1.2,kind,bwFac:true,dungeon:false,links:[],fuel:0,energy:0};
    if(typeof ctx.bwFacilityMarkBuild==='function')ctx.bwFacilityMarkBuild(b);
    furniture.push(b);if(typeof ctx.gridInit==='function')ctx.gridInit();
    if(typeof ctx.bwFacilityOnPlace==='function')ctx.bwFacilityOnPlace(kind);return true;
  },
  reset(){ctx.p={x:0,y:0,z:0,vx:0,vy:0,vz:0,hp:100,bands:0,face:0}},
  resetWorld(){furniture.length=0;ctx.base=null},
  saveWorld(){ctx.bwSaveWrite(ctx.bwSaveKey(),JSON.stringify({v:3,p:{...ctx.p},inv:{...ctx.inv},story:{...ctx.story},...ctx.bwTrainingTag()}))},
  loadWorld(){return false},document:{body:null,exitPointerLock(){},createElement:()=>({style:{},after(){},addEventListener(){},setAttribute(){},classList:{add(){}}})},
  setTimeout:()=>{},window:{addEventListener(){}},
});
vm.runInContext(trainingSrc+'\n'+objSrc+'\n'+facSrc+'\n'+guideSrc+'\n'+powerSrc,ctx);
ls.setItem(K.s,JSON.stringify({v:3,p:{x:1,z:2},story:{step:1}}));
ls.setItem(K.b,JSON.stringify({v:3,sandbox:true}));
const preMain=JSON.stringify([ls.getItem(K.s),ls.getItem(K.b)]);

vm.runInContext('playing=true;bwEnterTraining()',ctx);
for(let i=0;i<46;i++)vm.runInContext('bwTutSkipStep()',ctx); // through grid-lit → saw
ok(vm.runInContext("bwFac.engine.current().id==='b6-saw'",ctx),'skipped to sawmill');

// Seed a fueled wired power core (gen+bat+lamp) then place/run industry.
vm.runInContext(`(()=>{
  const g=BW_FAC_ANCHORS['b6-gen'],b=BW_FAC_ANCHORS['b6-bat'],l=BW_FAC_ANCHORS['b6-lamp'];
  placeBuild('generator',{x:g.x,z:g.z});placeBuild('battery',{x:b.x,z:b.z});placeBuild('grid_light',{x:l.x,z:l.z});
  const gen=furniture.find(x=>x.kind==='generator'),bat=furniture.find(x=>x.kind==='battery'),lamp=furniture.find(x=>x.kind==='grid_light');
  p.x=bat.x;p.z=bat.z;gridLink(bat,gen);gridLink(bat,lamp);gridRefuel(gen);
})()`,ctx);

vm.runInContext(`p.x=${pure.BW_FAC_ANCHORS['b6-saw'].x};p.z=${pure.BW_FAC_ANCHORS['b6-saw'].z};placeBuild('sawmill',{x:p.x,z:p.z});bwTrainingTick(.05)`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b6-planks'",ctx),'place-sawmill advances');

vm.runInContext(`(()=>{
  const saw=furniture.find(x=>x.kind==='sawmill'),bat=furniture.find(x=>x.kind==='battery');
  p.x=bat.x;p.z=bat.z;gridLink(bat,saw);
  p.x=saw.x;p.z=saw.z;gridStart(saw);
  for(let i=0;i<30;i++)gridTick(.2);
  gridCollect(saw);bwTrainingTick(.05);
})()`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b6-crush'&&inv.planks>=2",ctx),'collect-planks advances');

vm.runInContext(`p.x=${pure.BW_FAC_ANCHORS['b6-crush'].x};p.z=${pure.BW_FAC_ANCHORS['b6-crush'].z};placeBuild('crusher',{x:p.x,z:p.z});bwTrainingTick(.05)`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b6-aggregate'",ctx),'place-crusher advances');

vm.runInContext(`(()=>{
  const crush=furniture.find(x=>x.kind==='crusher'),bat=furniture.find(x=>x.kind==='battery');
  p.x=bat.x;p.z=bat.z;gridLink(bat,crush);
  p.x=crush.x;p.z=crush.z;gridStart(crush);
  for(let i=0;i<30;i++)gridTick(.2);
  gridCollect(crush);bwTrainingTick(.05);
})()`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b6-finale-bounce'&&inv.aggregate>=2",ctx),'collect-aggregate advances to finale');

ok(JSON.stringify([ls.getItem(K.s),ls.getItem(K.b)])===preMain,'main saves unchanged during industry');
vm.runInContext('bwTutLeave({resume:true})',ctx);
ok(JSON.stringify([ls.getItem(K.s),ls.getItem(K.b)])===preMain,'main saves unchanged after leave');

console.log('BW-TUT-11 industry: '+n+' assertions passed');
