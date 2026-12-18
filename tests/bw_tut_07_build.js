// Run: node tests/bw_tut_07_build.js
// BW-TUT-07 Bay 5 Construction: claim hut, open planner, place wall, store, hatch, gate.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const ROOT=path.join(__dirname,'..');
const rd=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const trainingSrc=rd('tutorial/training.js'),objSrc=rd('tutorial/objectives.js'),facSrc=rd('tutorial/facility.js'),guideSrc=rd('tutorial/guidance.js');
let n=0;const ok=(x,m)=>{assert(x,m);n++};

const pure=new Function(objSrc+'\n'+facSrc+'\nreturn {BW_TUT_COURSE,bwTutValidateCourse,BW_FAC_ANCHORS,BW_FAC_PLOT,bwFacilityBlocked,bwFacilityContains};')();
const bay5=pure.BW_TUT_COURSE.phases.find(p=>p.id==='bay5');
ok(bay5&&bay5.steps.map(s=>s.id).join()==='b5-claim,b5-build,b5-wall,b5-store,b5-hatch,b5-dig,b5-enter,b5-expand,b5-surface,b5-gate','Bay 5 teaches claim/build plus underground hatch→dig→enter→expand→surface→gate');
ok(bay5.steps.find(s=>s.id==='b5-claim').success.event==='claim-base','claim uses real claim-base event');
ok(bay5.steps.find(s=>s.id==='b5-wall').success.event==='place-wall','wall placement uses place-wall event');
ok(bay5.steps.find(s=>s.id==='b5-hatch').success.event==='place-hatch','hatch placement uses place-hatch event');
ok(pure.bwTutValidateCourse(pure.BW_TUT_COURSE,id=>!!pure.BW_FAC_ANCHORS[id]).length===0,'course schema valid');
ok(pure.BW_FAC_PLOT.name==='TRAINING HUT'&&pure.bwFacilityContains(pure.BW_FAC_PLOT.x,pure.BW_FAC_PLOT.z),'practice hut inside facility');
ok(facSrc.includes('bwFacilitySyncPlot')&&facSrc.includes('bwFacilitySeedBuildStock'),'facility syncs plot and seeds build stock');
ok(rd('source.html').includes('bwFacilityOnClaim')&&rd('construction/controls.js').includes('bwFacilityOnPlace'),'claim/place hooks present');

const K={s:'ebm-blackwater-03-survival',b:'ebm-blackwater-03-sandbox'};
function makeStorage(){const m=new Map();return {get length(){return m.size},key(i){return [...m.keys()][i]||null},getItem(k){return m.has(String(k))?m.get(String(k)):null},setItem(k,v){m.set(String(k),String(v))},removeItem(k){m.delete(String(k))},clear(){m.clear()}}}
const ls=makeStorage(),ss=makeStorage();
const platforms=[],pools=[],safe=[],hostiles=[],nodes=[],plots=[],structures=[],furniture=[];
const inventory={open:false,showModal(){this.open=true},close(){this.open=false}};
const ctx=vm.createContext({
  console,Math,Object,Array,Set,Map,JSON,Number,String,Boolean,Date,Error,TypeError,Symbol,Reflect,RegExp,isFinite,isNaN,parseInt,parseFloat,
  Storage:{prototype:{getItem(){},setItem(){},removeItem(){},clear(){}}},
  localStorage:ls,sessionStorage:ss,keys:{},touchRun:false,platforms,pools,safe,hostiles,nodes,plots,structures,furniture,
  fighter(){return {id:'x',hp:1}},species:{crawler:{hp:1}},
  $:id=>id==='inventory'?inventory:{style:{display:'none'},textContent:'',open:false,checked:false,hidden:true,click(){},addEventListener(){},classList:{add(){},remove(){},toggle(){}},getBoundingClientRect:()=>({top:400})},
  playing:true,dead:false,sandbox:false,underground:false,yaw:0,pitch:.38,grip:null,flight:null,charging:false,charge:0,mapOn:false,flash:0,blueprint:null,base:null,rooms:0,zoom:.96,now:0,noteUntil:0,
  p:{x:0,y:0,z:0,vx:0,vy:0,vz:0,hp:100,bands:0,face:0},
  inv:{wood:0,stone:0,metal:0},store:{wood:0,stone:0,metal:0},xp:{wood:0,stone:0,metal:0,build:0,demolition:0,crafting:0},tool:1,selectedTool:'axe',
  story:{version:1,step:0,accepted:true,gear:{},flags:{},rep:0,legacyTier:1,legacyBuild:false},
  drawn:{box:0},box(){ctx.drawn.box++},ring(){},oriented(){},add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],
  walkHeight:()=>0,bwPoolTrapped:()=>false,dayLength:420,worldTime:0,sceneryKey:null,lastMini:0,
  sync(){},notes:[],note(m){ctx.notes.push(m)},tone(){},storyHud(){},closePlanner(){ctx.blueprint=null},showOpponent(){},cancelScene(){},cancelHold(){},stopInput(){},bwResetMotion(){},
  nearest(list,r){let best=null,d=r;for(const a of list){const t=Math.hypot(ctx.p.x-a.x,ctx.p.z-a.z);if(t<=d){best=a;d=t}}return best},
  claim(){const b=ctx.nearest(plots,8);if(!b){ctx.note('APPROACH');return}if(ctx.base&&ctx.base!==b)ctx.base.owned=false;ctx.base=b;b.owned=true;ctx.note('CLAIMED '+b.name);if(typeof ctx.bwFacilityOnClaim==='function')ctx.bwFacilityOnClaim();ctx.saveWorld()},
  atBase(){if(typeof ctx.bwFacilityWorkshopBase==='function'&&ctx.bwFacilityOn()&&ctx.bwFacilityWorkshopBase())return true;return !!ctx.base&&Math.hypot(ctx.p.x-ctx.base.x,ctx.p.z-ctx.base.z)<12},
  deposit(take=false){if(!ctx.atBase()){ctx.note('RETURN');return}for(const k in ctx.inv){if(take){ctx.inv[k]+=ctx.store[k];ctx.store[k]=0}else{ctx.store[k]+=ctx.inv[k];ctx.inv[k]=0}}if(!take&&typeof ctx.bwFacilityOnStore==='function')ctx.bwFacilityOnStore();ctx.saveWorld();ctx.note(take?'WITHDRAWN':'STORED')},
  openPlanner(){if(!ctx.playing||ctx.blueprint)return;ctx.blueprint={kind:'wall',turn:0,point:null,undo:[]};if(typeof ctx.bwFacilityOnPlanOpen==='function')ctx.bwFacilityOnPlanOpen()},
  placeBuild(kind,point,turn=0){const b={x:point?.x??ctx.p.x+2,z:point?.z??ctx.p.z,w:2,d:.35,h:2.8,kind,turn:turn||0,mat:'wood',n:3,plot:ctx.base?.name||null};if(typeof ctx.bwFacilityMarkBuild==='function')ctx.bwFacilityMarkBuild(b);structures.push(b);ctx.xp.build+=40;if(typeof ctx.bwFacilityOnPlace==='function')ctx.bwFacilityOnPlace(kind);ctx.saveWorld();return true},
  pay(cost){for(const k in cost){if((ctx.inv[k]||0)<cost[k])return false;ctx.inv[k]-=cost[k]}return true},
  reset(){ctx.p={x:0,y:0,z:0,vx:0,vy:0,vz:0,hp:100,bands:0,face:0}},
  resetWorld(){ctx.inv={wood:0,stone:0,metal:0};ctx.store={wood:0,stone:0,metal:0};ctx.story={version:1,step:0,accepted:true,gear:{},flags:{},rep:0,legacyTier:1,legacyBuild:false};ctx.base=null;ctx.underground=false},
  saveWorld(){const k=ctx.bwSaveKey();ctx.bwSaveWrite(k,JSON.stringify({v:3,p:{...ctx.p},inv:{...ctx.inv},story:{...ctx.story},...ctx.bwTrainingTag()}))},
  loadWorld(){return false},
  render(){},document:{body:null,exitPointerLock(){},createElement:()=>({style:{},textContent:'',appendChild(){},setAttribute(){},addEventListener(){},classList:{add(){}},after(){}}),querySelectorAll:()=>[]},
  setTimeout:()=>{},window:{addEventListener(){}},
});
vm.runInContext(trainingSrc+'\n'+objSrc+'\n'+facSrc+'\n'+guideSrc,ctx);
ls.setItem(K.s,JSON.stringify({v:3,p:{x:12,z:40,hp:88,bands:9},story:{step:2}}));
ls.setItem(K.b,JSON.stringify({v:3,sandbox:true,p:{x:-5,z:22}}));
const preMain=JSON.stringify([ls.getItem(K.s),ls.getItem(K.b)]);

vm.runInContext('playing=true;bwEnterTraining()',ctx);
ok(vm.runInContext('plots.some(a=>a.bwFac&&a.name==="TRAINING HUT")',ctx),'enter training syncs practice hut plot');

for(let i=0;i<24;i++)vm.runInContext('bwTutSkipStep()',ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b5-claim'&&bwFacilityBayAt(p.x,p.z)===5",ctx),'skipped into Bay 5 claim');
ok(vm.runInContext('inv.wood>=12&&inv.stone>=6',ctx),'Bay 5 spawn seeds build materials');

vm.runInContext(`p.x=${pure.BW_FAC_PLOT.x};p.z=${pure.BW_FAC_PLOT.z};claim();bwTrainingTick(.05)`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b5-build'&&base&&base.bwFac&&base.owned",ctx),'claim-base advances and owns hut');

vm.runInContext('openPlanner();bwTrainingTick(.05)',ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b5-wall'&&!!blueprint",ctx),'plan-open advances to wall');

vm.runInContext(`placeBuild('wall',{x:2.2,z:400},0);bwTrainingTick(.05)`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b5-store'&&structures.some(s=>s.bwFac&&s.kind==='wall')",ctx),'place-wall advances and marks bwFac wall');
ok(vm.runInContext('bwFacilityBlocked(2.2,400,1)===true',ctx),'placed wall blocks facility collision');

vm.runInContext('deposit();bwTrainingTick(.05)',ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b5-hatch'&&store.wood>0",ctx),'store-supplies advances with base storage');

// Underground lesson (BW-TUT-09) is covered by bw_tut_09_*; construction gate still reachable via skip.
for(let i=0;i<5;i++)vm.runInContext('bwTutSkipStep()',ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b5-gate'",ctx),'skip hatch→surface leaves gate step');

vm.runInContext(`p.x=${pure.BW_FAC_ANCHORS['gate-5'].x};p.z=${pure.BW_FAC_ANCHORS['gate-5'].z};bwTrainingTick(.1)`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b6-bench'&&bwFac.engine.progress().bay===6",ctx),'gate-5 → Bay 6');

ok(JSON.stringify([ls.getItem(K.s),ls.getItem(K.b)])===preMain,'survival & sandbox saves byte-identical during Bay 5');
vm.runInContext('bwTutLeave({resume:true})',ctx);
ok(vm.runInContext('!bwTraining.active&&!plots.some(a=>a&&a.bwFac)&&!structures.some(s=>s&&s.bwFac)',ctx),'leaving removes hut plot and practice walls');
ok(JSON.stringify([ls.getItem(K.s),ls.getItem(K.b)])===preMain,'survival & sandbox saves byte-identical after leaving');

console.log('BW-TUT-07 build: '+n+' assertions passed');
