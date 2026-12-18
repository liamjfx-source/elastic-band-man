// Run: node tests/bw_tut_12_finale.js
// BW-TUT-12 finale: bounce + map reminder, exit complete, Enter Blackwater wiring, save isolation.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const ROOT=path.join(__dirname,'..');
const rd=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const trainingSrc=rd('tutorial/training.js'),objSrc=rd('tutorial/objectives.js'),facSrc=rd('tutorial/facility.js'),guideSrc=rd('tutorial/guidance.js');
let n=0;const ok=(x,m)=>{assert(x,m);n++};

const pure=new Function(objSrc+'\n'+facSrc+'\nreturn {BW_TUT_COURSE,bwTutValidateCourse,BW_FAC_ANCHORS};')();
const bay6=pure.BW_TUT_COURSE.phases.find(p=>p.id==='bay6');
ok(bay6.steps.map(s=>s.id).slice(-3).join()==='b6-finale-bounce,b6-finale-map,b6-exit','finale bounce → map → exit');
ok(guideSrc.includes("bwGuidanceSheet('complete')")&&guideSrc.includes('Enter Blackwater')&&guideSrc.includes('Field Guide')&&guideSrc.includes('bwTutEnterComplete'),'complete sheet + Field Guide + Enter Blackwater');
ok(pure.bwTutValidateCourse(pure.BW_TUT_COURSE,id=>!!pure.BW_FAC_ANCHORS[id]).length===0,'schema valid');

const K={s:'ebm-blackwater-03-survival',b:'ebm-blackwater-03-sandbox'};
function makeStorage(){const m=new Map();return {get length(){return m.size},key(i){return [...m.keys()][i]||null},getItem(k){return m.has(String(k))?m.get(String(k)):null},setItem(k,v){m.set(String(k),String(v))},removeItem(k){m.delete(String(k))},clear(){m.clear()}}}
const ls=makeStorage();
const platforms=[],pools=[],safe=[],hostiles=[],nodes=[],plots=[],structures=[],furniture=[];
const guidanceChanges=[];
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
  sync(){},notes:[],note(m){ctx.notes.push(m)},tone(){},storyHud(){},closePlanner(){ctx.blueprint=null},showOpponent(){},cancelScene(){},cancelHold(){},stopInput(){},bwResetMotion(){},
  nearest(){return null},atBase(){return !!ctx.base},
  reset(){ctx.p={x:0,y:0,z:0,vx:0,vy:0,vz:0,hp:100,bands:0,face:0}},
  resetWorld(){ctx.inv={wood:0,stone:0,metal:0};ctx.store={wood:0,stone:0,metal:0};ctx.story={version:1,step:0,accepted:true,gear:{},flags:{},rep:0,legacyTier:1,legacyBuild:false};ctx.base=null},
  saveWorld(){ctx.bwSaveWrite(ctx.bwSaveKey(),JSON.stringify({v:3,p:{...ctx.p},inv:{...ctx.inv},story:{...ctx.story},...ctx.bwTrainingTag()}))},
  loadWorld(){return false},document:{body:null,exitPointerLock(){},createElement:()=>({style:{},after(){},addEventListener(){},setAttribute(){},classList:{add(){}}})},
  setTimeout:()=>{},window:{addEventListener(){}},
});
vm.runInContext(trainingSrc+'\n'+objSrc+'\n'+facSrc+'\n'+guideSrc,ctx);
const origChange=ctx.bwGuidanceChange;
ctx.bwGuidanceChange=function(kind,info){guidanceChanges.push(kind);if(typeof origChange==='function')return origChange(kind,info)};

ls.setItem(K.s,JSON.stringify({v:3,p:{x:1,z:2},story:{step:1}}));
ls.setItem(K.b,JSON.stringify({v:3,sandbox:true}));
const preMain=JSON.stringify([ls.getItem(K.s),ls.getItem(K.b)]);

vm.runInContext('playing=true;bwEnterTraining()',ctx);
for(let i=0;i<50;i++)vm.runInContext('bwTutSkipStep()',ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b6-finale-bounce'",ctx),'skipped to finale bounce');

vm.runInContext('p.y=1.2;bwTrainingTick(.05);p.y=0;bwTrainingTick(.05)',ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b6-finale-map'",ctx),'airborne bounce completes finale bounce');

vm.runInContext("bwTutEvent('map-open');bwTrainingTick(.05)",ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b6-exit'",ctx),'map-open completes finale map');

vm.runInContext(`p.x=${pure.BW_FAC_ANCHORS['exit'].x};p.z=${pure.BW_FAC_ANCHORS['exit'].z};bwTrainingTick(.1)`,ctx);
ok(vm.runInContext("bwFac.engine.state.status==='complete'",ctx),'exit completes course');
ok(guidanceChanges.includes('course-complete'),'course-complete fires Enter Blackwater sheet path');

ok(JSON.stringify([ls.getItem(K.s),ls.getItem(K.b)])===preMain,'main saves unchanged during finale');
vm.runInContext('bwTutLeave({resume:true})',ctx);
ok(JSON.stringify([ls.getItem(K.s),ls.getItem(K.b)])===preMain,'main saves unchanged after Enter Blackwater leave');
ok(vm.runInContext('!bwTraining.active',ctx),'training deactivated after leave');

console.log('BW-TUT-12 finale: '+n+' assertions passed');
