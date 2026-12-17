// Run: node tests/bw_tut_09_underground.js
// BW-TUT-09 Bay 5 underground: place hatch, dig, enter, expand, exit, gate.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const ROOT=path.join(__dirname,'..');
const rd=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const trainingSrc=rd('tutorial/training.js'),objSrc=rd('tutorial/objectives.js'),facSrc=rd('tutorial/facility.js'),guideSrc=rd('tutorial/guidance.js');
let n=0;const ok=(x,m)=>{assert(x,m);n++};

const pure=new Function(objSrc+'\n'+facSrc+'\nreturn {BW_TUT_COURSE,bwTutValidateCourse,BW_FAC_ANCHORS};')();
const bay5=pure.BW_TUT_COURSE.phases.find(p=>p.id==='bay5');
ok(bay5.steps.map(s=>s.id).join().includes('b5-hatch,b5-dig,b5-enter,b5-expand,b5-surface'),'Bay 5 underground lesson order');
ok(['place-hatch','dig-room','enter-dungeon','dig-expand','exit-dungeon'].every(ev=>bay5.steps.some(s=>s.success&&s.success.event===ev)),'underground events declared');
ok(facSrc.includes('bwFacilityOnDig')&&facSrc.includes('bwFacilityOnDungeon')&&facSrc.includes('underground||bwFacilityContains'),'dig/dungeon/training-base helpers');
ok(rd('source.html').includes('bwFacilityOnDig')&&rd('source.html').includes('bwFacilityOnDungeon')&&rd('source.html').includes('bwFacilityOn()&&!underground'),'source yields facility hooks while underground');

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
  inv:{wood:0,stone:0,metal:0},store:{wood:0,stone:0,metal:0},xp:{wood:0,stone:0,metal:0,build:0,crafting:0},tool:1,
  story:{version:1,step:0,accepted:true,gear:{},flags:{},rep:0,legacyTier:1,legacyBuild:false},
  box(){},ring(){},oriented(){},add:(a,b)=>a,walkHeight:()=>0,bwPoolTrapped:()=>false,dayLength:420,worldTime:0,sceneryKey:null,lastMini:0,
  sync(){},notes:[],note(m){ctx.notes.push(m)},tone(){},storyHud(){},closePlanner(){ctx.blueprint=null},showOpponent(){},cancelScene(){},cancelHold(){},stopInput(){},bwResetMotion(){},clearWalkTask(){},
  nearest(list,r){let best=null,d=r;for(const a of list){const t=Math.hypot(ctx.p.x-a.x,ctx.p.z-a.z);if(t<=d){best=a;d=t}}return best},
  atBase(){if(ctx.bwFacilityOn&&ctx.bwFacilityOn()){if(ctx.bwFacilityTrainingBase&&ctx.bwFacilityTrainingBase())return true}return !!ctx.base&&(ctx.underground||Math.hypot(ctx.p.x-ctx.base.x,ctx.p.z-ctx.base.z)<12)},
  storyUpdateTool(){ctx.tool=Math.max(1,...Object.values(ctx.story.gear||{}))},
  storyBuildIssue(){return ''},
  claim(){const b=ctx.nearest(plots,8);if(!b)return;ctx.base=b;b.owned=true;if(typeof ctx.bwFacilityOnClaim==='function')ctx.bwFacilityOnClaim()},
  pay(cost){for(const [k,n] of Object.entries(cost)){const have=(ctx.inv[k]||0)+(ctx.atBase()?ctx.store[k]||0:0);if(have<n)return false}for(const [k,n] of Object.entries(cost)){const take=Math.min(ctx.inv[k]||0,n);ctx.inv[k]=(ctx.inv[k]||0)-take;if(ctx.atBase())ctx.store[k]=(ctx.store[k]||0)-(n-take)}return true},
  bwStartWork(){},
  placeBuild(kind,point){
    const b={x:point.x,z:point.z,w:1.6,d:1.4,h:.62,kind,plot:ctx.base?.name||null,bwFac:true,dungeon:false,turn:0};
    if(typeof ctx.bwFacilityMarkBuild==='function')ctx.bwFacilityMarkBuild(b);
    furniture.push(b);if(typeof ctx.bwFacilityOnPlace==='function')ctx.bwFacilityOnPlace(kind);return true;
  },
  dig(){
    if(!ctx.atBase()){ctx.note('base');return}
    if(ctx.rooms&&!ctx.underground){ctx.note('go under');return}
    if(!ctx.pay({wood:2,stone:3}))return;
    ctx.rooms++;if(typeof ctx.bwFacilityOnDig==='function')ctx.bwFacilityOnDig(ctx.rooms);ctx.note('DUG '+ctx.rooms);
  },
  enterDungeon(){
    const exit=ctx.underground;
    if(!exit){
      const hatch=furniture.find(b=>b.kind==='dungeon_hatch');
      if(!hatch||!ctx.rooms){ctx.note('need hatch/rooms');return false}
      ctx.underground=true;ctx.p.x=0;ctx.p.z=221;
    }else{
      ctx.underground=false;ctx.p.x=ctx.base.x;ctx.p.z=ctx.base.z;
    }
    if(typeof ctx.bwFacilityOnDungeon==='function')ctx.bwFacilityOnDungeon(exit?'exit':'enter');
    return true;
  },
  reset(){ctx.p={x:0,y:0,z:0,vx:0,vy:0,vz:0,hp:100,bands:0,face:0}},
  resetWorld(){ctx.inv={wood:0,stone:0,metal:0};ctx.store={wood:0,stone:0,metal:0};ctx.rooms=0;ctx.underground=false;ctx.story={version:1,step:0,accepted:true,gear:{},flags:{},rep:0,legacyTier:1,legacyBuild:false};ctx.base=null},
  saveWorld(){ctx.bwSaveWrite(ctx.bwSaveKey(),JSON.stringify({v:3,p:{...ctx.p},inv:{...ctx.inv},story:{...ctx.story},rooms:ctx.rooms,underground:ctx.underground,...ctx.bwTrainingTag()}))},
  loadWorld(){return false},document:{body:null,exitPointerLock(){},createElement:()=>({style:{},after(){},addEventListener(){},setAttribute(){},classList:{add(){}}})},
  setTimeout:()=>{},window:{addEventListener(){}},
});
vm.runInContext(trainingSrc+'\n'+objSrc+'\n'+facSrc+'\n'+guideSrc,ctx);
ls.setItem(K.s,JSON.stringify({v:3,p:{x:1,z:2},story:{step:1}}));
ls.setItem(K.b,JSON.stringify({v:3,sandbox:true}));
const preMain=JSON.stringify([ls.getItem(K.s),ls.getItem(K.b)]);

vm.runInContext('playing=true;bwEnterTraining()',ctx);
for(let i=0;i<24;i++)vm.runInContext('bwTutSkipStep()',ctx); // into Bay 5 claim
ok(vm.runInContext("bwFac.engine.current().id==='b5-claim'",ctx),'skipped to Bay 5 claim');
vm.runInContext('p.x=0;p.z=400;claim();bwTrainingTick(.05)',ctx);
for(let i=0;i<3;i++)vm.runInContext('bwTutSkipStep()',ctx); // build, wall, store → hatch
ok(vm.runInContext("bwFac.engine.current().id==='b5-hatch'",ctx),'at place-hatch after claim');
ok(vm.runInContext('base&&base.bwFac&&base.owned&&story.gear.shovel>=2&&inv.metal>=2',ctx),'hut claimed + shovel/metal seeded');

vm.runInContext(`p.x=${pure.BW_FAC_ANCHORS['b5-hatch'].x};p.z=${pure.BW_FAC_ANCHORS['b5-hatch'].z};placeBuild('dungeon_hatch',{x:p.x,z:p.z});bwTrainingTick(.05)`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b5-dig'&&furniture.some(f=>f.kind==='dungeon_hatch'&&f.bwFac)",ctx),'place-hatch advances');

vm.runInContext('dig();bwTrainingTick(.05)',ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b5-enter'&&rooms===1",ctx),'dig-room advances');

vm.runInContext('enterDungeon();bwTrainingTick(.05)',ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b5-expand'&&underground===true&&p.z===221",ctx),'enter-dungeon advances underground');
ok(vm.runInContext('atBase()===true',ctx),'training hut still counts as base underground');

vm.runInContext('dig();bwTrainingTick(.05)',ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b5-surface'&&rooms===2",ctx),'dig-expand advances');

vm.runInContext('enterDungeon();bwTrainingTick(.05)',ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b5-gate'&&underground===false",ctx),'exit-dungeon advances to gate');

vm.runInContext(`p.x=${pure.BW_FAC_ANCHORS['gate-5'].x};p.z=${pure.BW_FAC_ANCHORS['gate-5'].z};bwTrainingTick(.1)`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b6-bench'",ctx),'gate-5 → Bay 6');

ok(JSON.stringify([ls.getItem(K.s),ls.getItem(K.b)])===preMain,'main saves unchanged during underground');
vm.runInContext('bwTutLeave({resume:true})',ctx);
ok(JSON.stringify([ls.getItem(K.s),ls.getItem(K.b)])===preMain,'main saves unchanged after leave');

console.log('BW-TUT-09 underground: '+n+' assertions passed');
