// Run: node tests/bw_tut_03_playable.js
// BW-TUT-03 Playable Release Slice: PLAY TUTORIAL button, Awakening loop (look, walk, run to highlighted console,
// controlled HP demo + band heal, map marker, gate -> Bay 1 celebration), Leave -> main game, byte-identical saves.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const ROOT=path.join(__dirname,'..');
const rd=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const trainingSrc=rd('tutorial/training.js'),objSrc=rd('tutorial/objectives.js'),facSrc=rd('tutorial/facility.js'),guideSrc=rd('tutorial/guidance.js');
let n=0;const ok=(x,m)=>{assert(x,m);n++};

// A. Prominent PLAY TUTORIAL main-menu button & Bay 1 celebration contract
ok(guideSrc.includes("b.id='trainingLaunch'")&&guideSrc.includes('PLAY TUTORIAL'),'main-menu button has id=trainingLaunch and PLAY TUTORIAL label');
ok(guideSrc.includes('min-height:48px')&&guideSrc.includes('#f2c14e'),'PLAY TUTORIAL button has >=48px touch target and high-contrast gold styling');
ok(!guideSrc.includes('fieldGuide.showModal'),'PLAY TUTORIAL launches 3D training facility, never text Field Guide');
ok(guideSrc.includes("kind==='bay1-done'")&&guideSrc.includes('bwTutNextBay')&&guideSrc.includes('bwTutEnterFromBay1'),'Bay 1 completion banner offers Continue to Bay 2 and Leave Training & Enter Blackwater');
ok(facSrc.includes("'b1-console'")&&facSrc.includes("'b1-bands'")&&facSrc.includes('isHi'),'facility defines Bay 1 console & bands anchors and 3D equipment highlight');

// B. Full Awakening gameplay loop with real training.js + objectives.js + facility.js + guidance.js
const K={s:'ebm-blackwater-03-survival',b:'ebm-blackwater-03-sandbox',t:'ebm-blackwater-03-training'};
function makeStorage(){const m=new Map();return {get length(){return m.size},key(i){return [...m.keys()][i]||null},getItem(k){return m.has(String(k))?m.get(String(k)):null},setItem(k,v){m.set(String(k),String(v))},removeItem(k){m.delete(String(k))},clear(){m.clear()}}}
const ls=makeStorage(),ss=makeStorage();
const dom={overlay:{style:{display:'flex'}},start:{click(){}},sandbox:{checked:false},panel:{style:{display:'none'}},fieldGuide:{open:false},inventory:{open:false},storyDialog:{open:false}};
const ctx=vm.createContext({
  console,Math,Object,Array,Set,Map,JSON,Number,String,Boolean,Date,Error,TypeError,Symbol,Reflect,RegExp,isFinite,isNaN,parseInt,parseFloat,
  Storage:{prototype:{getItem(){},setItem(){},removeItem(){},clear(){}}},
  localStorage:ls,sessionStorage:ss,keys:{},touchRun:false,
  $:id=>dom[id]||null,
  playing:false,dead:false,sandbox:false,underground:false,yaw:0,pitch:.38,grip:null,flight:null,charging:false,charge:0,mapOn:false,
  p:{x:0,y:0,z:0,vx:0,vy:0,vz:0,hp:100,bands:0,face:0},
  inv:{wood:0},store:{},story:{step:0,flags:{}},
  drawn:{box:0,ring:0,oriented:0},
  box(){ctx.drawn.box++},ring(){ctx.drawn.ring++},oriented(){ctx.drawn.oriented++},add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],
  walkHeight:()=>0,dayLength:420,worldTime:0,sceneryKey:null,lastMini:0,
  syncCalls:0,sync(){ctx.syncCalls++},notes:[],note(m){ctx.notes.push(m)},tone(){},storyHud(){},closePlanner(){},showOpponent(){},cancelScene(){},cancelHold(){},stopInput(){},bwResetMotion(){},
  reset(){ctx.p={x:0,y:0,z:0,vx:0,vy:0,vz:0,hp:100,bands:0,face:0};ctx.dead=false},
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
ok(vm.runInContext("bwTraining.active&&bwFacilityOn()&&bwFac.engine.current().id==='b1-look'",ctx),'entered training at Bay 1 b1-look');

vm.runInContext('yaw=0;bwTrainingTick(.1);yaw=1.4;bwTrainingTick(.1)',ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b1-walk'",ctx),'camera look advances to b1-walk');

vm.runInContext('drawn={box:0,ring:0,oriented:0};bwRenderFacility()',ctx);
ok(ctx.drawn.ring>=2&&ctx.drawn.oriented>=4,'b1-walk draws target rings and 3D floor arrows');
vm.runInContext('p.x=0;p.z=455;bwTrainingTick(.1)',ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b1-run'",ctx),'walking to ring advances to b1-run');

vm.runInContext('drawn={box:0,ring:0,oriented:0};bwRenderFacility()',ctx);
ok(ctx.drawn.box>150&&ctx.drawn.oriented>=4,'b1-run highlights console and renders floor arrows');
vm.runInContext('p.x=6.1;p.z=457;keys.ShiftLeft=false;bwTrainingTick(.1)',ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b1-run'",ctx),'reaching console without Run does not complete b1-run');
vm.runInContext('keys.ShiftLeft=true;bwTrainingTick(.1);keys.ShiftLeft=false',ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b1-bands'",ctx),'running to highlighted console advances to b1-bands');

vm.runInContext('p.hp=100;p.bands=0;bwTrainingTick(.1)',ctx);
ok(vm.runInContext('p.hp===72',ctx),'entering b1-bands triggers safe controlled health demo (100 -> 72)');
vm.runInContext('drawn={box:0,ring:0,oriented:0};bwRenderFacility()',ctx);
ok(ctx.drawn.ring>=5,'b1-bands renders 3 glowing 3D elastic band rings + target rings');
vm.runInContext('p.x=-3.2;p.z=454;bwTrainingTick(.1)',ctx);
ok(vm.runInContext("p.hp===100&&p.bands===3&&bwFac.bandsCollected===true&&bwFac.engine.current().id==='b1-map'",ctx),'walking over bands heals to 100%, adds 3 bands, advances to b1-map');

vm.runInContext("bwTutEvent('map-open')",ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b1-gate'",ctx),'map-open advances to b1-gate');

vm.runInContext('p.x=4.5;p.z=448.4;bwTrainingTick(.1)',ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b2-jump'&&bwFac.engine.progress().bay===2&&bwFac.engine.progress().done===6",ctx),'reaching gate-1 completes Bay 1 Awakening (6/6) and enters Bay 2');

ok(!!ls.getItem(K.t),'training save persisted under separate training key');
ok(JSON.stringify([ls.getItem(K.s),ls.getItem(K.b)])===preMain,'survival & sandbox saves byte-identical during training');

vm.runInContext('bwTutLeave({resume:true})',ctx);
ok(vm.runInContext('!bwTraining.active&&!bwFacilityOn()',ctx),'leaving training exits facility cleanly');
ok(JSON.stringify([ls.getItem(K.s),ls.getItem(K.b)])===preMain,'survival & sandbox saves byte-identical after leaving training');

console.log('BW-TUT-03 playable: '+n+' assertions passed');
