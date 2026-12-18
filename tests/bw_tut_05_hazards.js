// Run: node tests/bw_tut_05_hazards.js
// BW-TUT-05 Bay 3 Hazard & Combat: real OZ-13 pool, stepping stones, pool-escape,
// practice crawler defeat, band heal, gate. Soft death stays in training. No browser.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const ROOT=path.join(__dirname,'..');
const rd=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const trainingSrc=rd('tutorial/training.js'),objSrc=rd('tutorial/objectives.js'),facSrc=rd('tutorial/facility.js'),guideSrc=rd('tutorial/guidance.js');
let n=0;const ok=(x,m)=>{assert(x,m);n++};

// A. Course + geometry contract
const pure=new Function(objSrc+'\n'+facSrc+'\nreturn {BW_TUT_COURSE,bwTutFlatten,bwTutValidateCourse,BW_FAC_ANCHORS,BW_FAC_POOLS,BW_FAC_SAFE,BW_FAC_BAYS,bwFacilityBlocked,bwFacilityChemical,bwFacilityPoolShaft,bwFacilityInside,bwFacilityRoute,bwFacilityBayAt,bwFacilityContains};')();
const bay3=pure.BW_TUT_COURSE.phases.find(p=>p.id==='bay3');
ok(bay3&&bay3.steps.map(s=>s.id).join()==='b3-sign,b3-stones,b3-escape,b3-fight,b3-bands,b3-gate','Bay 3 teaches sign, stones, escape, fight, bands, gate');
ok(bay3.steps.find(s=>s.id==='b3-escape').success.event==='pool-escape','escape requires real pool-escape event');
ok(bay3.steps.find(s=>s.id==='b3-fight').success.event==='foe-down','fight requires real foe-down event');
ok(pure.bwTutValidateCourse(pure.BW_TUT_COURSE,id=>!!pure.BW_FAC_ANCHORS[id]).length===0,'course schema valid with Bay 3 anchors');
ok(pure.BW_FAC_POOLS.length===1&&pure.BW_FAC_POOLS[0].w>=10&&pure.BW_FAC_POOLS[0].d>=4,'one deep OZ-13 pool spanning Bay 3');
ok(pure.BW_FAC_SAFE.length>=4,'stepping stones and banks present');
const pool=pure.BW_FAC_POOLS[0];
ok(pure.bwFacilityChemical(-4,427.4)&&pure.bwFacilityPoolShaft(-4,427.4),'open liquid is a damaging shaft');
ok(pure.bwFacilityChemical(.4,427.5)&&!pure.bwFacilityPoolShaft(.4,427.5),'stone over liquid is not a shaft');
ok(!pure.bwFacilityPoolShaft(5.2,432.2),'warning sign sits on dry floor');
ok(facSrc.includes('bwFacilitySyncPools')&&facSrc.includes('bwFacilitySyncFoe')&&facSrc.includes('bwFacilityDeath'),'facility syncs pools/safe/foe and owns training death');
ok(facSrc.includes("event('pool-escape')")&&facSrc.includes("event('foe-down')"),'tick fires pool-escape / foe-down from real state');

// B. Playable Bay 3 loop (DOM-less)
const K={s:'ebm-blackwater-03-survival',b:'ebm-blackwater-03-sandbox',t:'ebm-blackwater-03-training'};
function makeStorage(){const m=new Map();return {get length(){return m.size},key(i){return [...m.keys()][i]||null},getItem(k){return m.has(String(k))?m.get(String(k)):null},setItem(k,v){m.set(String(k),String(v))},removeItem(k){m.delete(String(k))},clear(){m.clear()}}}
const ls=makeStorage(),ss=makeStorage();
const platforms=[],pools=[],safe=[],hostiles=[];
const species={crawler:{hp:57}};
const ctx=vm.createContext({
  console,Math,Object,Array,Set,Map,JSON,Number,String,Boolean,Date,Error,TypeError,Symbol,Reflect,RegExp,isFinite,isNaN,parseInt,parseFloat,
  Storage:{prototype:{getItem(){},setItem(){},removeItem(){},clear(){}}},
  localStorage:ls,sessionStorage:ss,keys:{},touchRun:false,platforms,pools,safe,hostiles,species,
  fighter(id,kind,area,x,z){return {id,kind,area,x,z,hp:species[kind]?species[kind].hp:40,bwFac:false}},
  $:id=>({style:{display:'none'},textContent:'',open:false,checked:false,click(){}}),
  playing:false,dead:false,sandbox:false,underground:false,yaw:0,pitch:.38,grip:null,flight:null,charging:false,charge:0,mapOn:false,flash:0,
  p:{x:0,y:0,z:0,vx:0,vy:0,vz:0,hp:100,bands:0,face:0},
  inv:{wood:0},store:{},story:{step:0,flags:{}},
  drawn:{box:0,ring:0,oriented:0},
  box(){ctx.drawn.box++},ring(){ctx.drawn.ring++},oriented(){ctx.drawn.oriented++},add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],
  walkHeight:(x,z,y)=>{const d=platforms.find(a=>Math.abs(x-a.x)<a.w/2+.26&&Math.abs(z-a.z)<a.d/2+.26);if(d&&y>=d.h-.26)return d.h;let g=0;for(const a of safe)if(Math.abs(x-a.x)<a.w/2&&Math.abs(z-a.z)<a.d/2)g=Math.max(g,a.h);return g},
  bwPoolBottom:-2.45,bwPoolSurface:-1.08,
  bwPoolTrapped(){return ctx.p.y<-.11&&ctx.bwFacilityPoolShaft(ctx.p.x,ctx.p.z)},
  dayLength:420,worldTime:0,sceneryKey:null,lastMini:0,
  syncCalls:0,sync(){ctx.syncCalls++},notes:[],note(m){ctx.notes.push(m)},tone(){},storyHud(){},closePlanner(){},showOpponent(){},cancelScene(){},cancelHold(){},stopInput(){},bwResetMotion(){},
  reset(){ctx.p={x:0,y:0,z:0,vx:0,vy:0,vz:0,hp:100,bands:0,face:0};ctx.dead=false;ctx.grip=null;ctx.flight=null},
  resetWorld(){ctx.inv={wood:0};ctx.store={};ctx.story={step:0,flags:{}};ctx.underground=false},
  saveWorld(){const k=ctx.bwSaveKey();const payload={v:3,p:{...ctx.p},inv:{...ctx.inv},story:{...ctx.story},...ctx.bwTrainingTag()};ctx.bwSaveWrite(k,JSON.stringify(payload))},
  loadWorld(){const raw=ctx.bwSaveRead(ctx.bwSaveKey());if(!raw)return false;const a=JSON.parse(raw);if(ctx.bwTraining.active&&a.training!==true)return false;if(a.p)Object.assign(ctx.p,a.p);return true},
  setTimeout:()=>{},window:{addEventListener(){}},document:{body:null,exitPointerLock(){}},
});
vm.runInContext(trainingSrc+'\n'+objSrc+'\n'+facSrc+'\n'+guideSrc,ctx);
ls.setItem(K.s,JSON.stringify({v:3,p:{x:12,z:40,hp:88,bands:9},story:{step:2}}));
ls.setItem(K.b,JSON.stringify({v:3,sandbox:true,p:{x:-5,z:22,hp:100,bands:4}}));
const preMain=JSON.stringify([ls.getItem(K.s),ls.getItem(K.b)]);

vm.runInContext('playing=false;bwEnterTraining()',ctx);
ok(vm.runInContext('pools.some(a=>a.bwFac)&&safe.some(a=>a.bwFac)',ctx),'enter training syncs Bay 3 pool and stones into pools/safe');
ok(vm.runInContext('hostiles.some(e=>e.bwFac&&e.id==="training-crawler")',ctx),'enter training spawns practice crawler');

// Skip Bay 1+2 into Bay 3 sign (12 prior steps)
for(let i=0;i<12;i++)vm.runInContext('bwTutSkipStep()',ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b3-sign'&&bwFacilityBayAt(p.x,p.z)===3",ctx),'skipped into Bay 3 at hazard checkpoint');

vm.runInContext(`p.x=${pure.BW_FAC_ANCHORS['b3-sign'].x};p.z=${pure.BW_FAC_ANCHORS['b3-sign'].z};bwTrainingTick(.1)`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b3-stones'",ctx),'reaching warning sign advances to stones');

vm.runInContext('drawn={box:0,ring:0,oriented:0};bwRenderFacility()',ctx);
ok(ctx.drawn.box>140,'Bay 3 stones step draws pool / stones / sign geometry');

vm.runInContext(`p.x=${pure.BW_FAC_ANCHORS['b3-far'].x};p.z=${pure.BW_FAC_ANCHORS['b3-far'].z};p.y=.28;bwTrainingTick(.1)`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b3-escape'",ctx),'far stone reach advances to deliberate escape');

// Fall into shaft, then climb out onto bank
vm.runInContext('p.x=-4;p.z=427.4;p.y=-1.5;bwTrainingTick(.05)',ctx);
ok(vm.runInContext('bwFac.wasPool===true',ctx),'deep pool sets wasPool while trapped');
vm.runInContext(`p.x=${pure.BW_FAC_ANCHORS['b3-bank'].x};p.z=${pure.BW_FAC_ANCHORS['b3-bank'].z};p.y=0;bwTrainingTick(.05)`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b3-fight'",ctx),'leaving the pool onto a bank fires pool-escape');

// Defeat practice crawler
vm.runInContext('const foe=hostiles.find(e=>e.bwFac);foe.hp=0;bwTrainingTick(.05)',ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b3-bands'",ctx),'foe-down advances to post-fight band heal');

vm.runInContext(`p.x=${pure.BW_FAC_ANCHORS['b3-bands'].x};p.z=${pure.BW_FAC_ANCHORS['b3-bands'].z};p.y=0;bwTrainingTick(.1)`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b3-gate'&&p.hp===100&&bwFac.bandsCollected===true",ctx),'walking over Bay 3 bands heals and advances to gate');

vm.runInContext(`p.x=${pure.BW_FAC_ANCHORS['gate-3'].x};p.z=${pure.BW_FAC_ANCHORS['gate-3'].z};bwTrainingTick(.1)`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b4-bench'&&bwFac.engine.progress().bay===4",ctx),'gate-3 completes Bay 3 and enters Bay 4');

// Training death soft-reset (does not flip dead/finish)
vm.runInContext("bwFac.engine.replayPhase('bay3');bwFacilitySpawn('bay3');p.hp=0;bwFacilityDeath()",ctx);
ok(vm.runInContext('p.hp===100&&dead===false&&bwFacilityBayAt(p.x,p.z)===3',ctx),'bwFacilityDeath restores HP at Bay 3 checkpoint without ending play');

ok(JSON.stringify([ls.getItem(K.s),ls.getItem(K.b)])===preMain,'survival & sandbox saves byte-identical during Bay 3');
vm.runInContext('bwTutLeave({resume:true})',ctx);
ok(vm.runInContext('!bwTraining.active&&!pools.some(a=>a&&a.bwFac)&&!safe.some(a=>a&&a.bwFac)&&!hostiles.some(e=>e&&e.bwFac)',ctx),'leaving training removes facility pools, stones, and practice foe');
ok(JSON.stringify([ls.getItem(K.s),ls.getItem(K.b)])===preMain,'survival & sandbox saves byte-identical after leaving');

console.log('BW-TUT-05 hazards: '+n+' assertions passed');
