// Run: node tests/bw_tut_04_traversal.js
// BW-TUT-04 Bay 2 Traversal: real bounce → pad → stretch-land → grab → climb → gate,
// trench + decks, soft miss reset, platform sync, save isolation. No browser.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const ROOT=path.join(__dirname,'..');
const rd=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const trainingSrc=rd('tutorial/training.js'),objSrc=rd('tutorial/objectives.js'),facSrc=rd('tutorial/facility.js'),guideSrc=rd('tutorial/guidance.js');
let n=0;const ok=(x,m)=>{assert(x,m);n++};

// A. Course + facility geometry contract
const pure=new Function(objSrc+'\n'+facSrc+'\nreturn {BW_TUT_COURSE,bwTutFlatten,bwTutValidateCourse,BW_FAC_ANCHORS,BW_FAC_DECKS,BW_FAC_PAD,BW_FAC_SOLIDS,BW_FAC_BAYS,bwFacilityBlocked,bwFacilityInside,bwFacilityRoute,bwFacilityBayAt};')();
const bay2=pure.BW_TUT_COURSE.phases.find(p=>p.id==='bay2');
ok(bay2&&bay2.steps.map(s=>s.id).join()==='b2-jump,b2-pad,b2-stretch,b2-grab,b2-climb,b2-gate','Bay 2 teaches jump, pad, stretch, grab, climb, gate in order');
ok(bay2.steps.find(s=>s.id==='b2-stretch').success.event==='stretch-land','stretch step requires real stretch-land event');
const stretch=bay2.steps.find(s=>s.id==='b2-stretch');
ok(stretch.text.length<=54&&stretch.keys.length<=54,'b2-stretch HUD copy fits compact mobile card (≤54 chars)');
ok(bay2.steps.find(s=>s.id==='b2-grab').success.event==='grab'&&bay2.steps.find(s=>s.id==='b2-climb').success.event==='climb','grab/climb use real grip events');
ok(pure.bwTutValidateCourse(pure.BW_TUT_COURSE,id=>!!pure.BW_FAC_ANCHORS[id]).length===0,'course schema valid with new Bay 2 anchors');
ok(pure.BW_FAC_DECKS.length===2&&pure.BW_FAC_DECKS.every(d=>d.bwFac&&d.h>2.5),'two elevated Bay 2 decks for stretch landing and grab lip');
const trench=pure.BW_FAC_SOLIDS.find(b=>b.kind==='trench');
ok(trench&&trench.h>=1.6&&trench.w>12,'trench blocks walking across the stretch gap');
ok(pure.bwFacilityBlocked(0,trench.z,0)&&!pure.bwFacilityBlocked(pure.BW_FAC_PAD.x,pure.BW_FAC_PAD.z,0),'trench blocks centre; launch pad remains walkable');
ok(pure.BW_FAC_BAYS[1].spawn.z>trench.z+trench.d/2,'Bay 2 checkpoint sits on the pad side of the trench');
const roof=pure.BW_FAC_DECKS[0],ledge=pure.BW_FAC_DECKS[1];
const stretchDist=Math.hypot(roof.x-pure.BW_FAC_PAD.x,roof.z-pure.BW_FAC_PAD.z,roof.h);
ok(stretchDist<=8.5,'pad→roof 3D gap ≤8.5 m for Stage-0 (10 m) reach: '+stretchDist.toFixed(2));
ok(!pure.bwFacilityBlocked(roof.x,roof.z,0)&&pure.bwFacilityBlocked(roof.x,roof.z,roof.h-1),'roof walkable on floor approach volume, solid through deck slab');
ok(facSrc.includes('bwFacilitySyncPlatforms')&&facSrc.includes('bwFacilitySoftResetPad'),'facility syncs decks into platforms and soft-resets missed stretches');
ok(facSrc.includes('caches.push')&&facSrc.includes("id:'b2-roof'"),'gold roof syncs into caches for aimAt/route snap');
ok(facSrc.includes("event('stretch-land')")&&facSrc.includes("event('grab')")&&facSrc.includes("event('climb')"),'tick fires stretch-land / grab / climb from real flight/grip state');
ok(/KeyR.*bwFacilityOn/.test(rd('source.html'))&&rd('source.html').includes('bwFacilitySpawn'),'KeyR training guard present in source');

// B. Playable traversal loop with real modules (DOM-less)
const K={s:'ebm-blackwater-03-survival',b:'ebm-blackwater-03-sandbox',t:'ebm-blackwater-03-training'};
function makeStorage(){const m=new Map();return {get length(){return m.size},key(i){return [...m.keys()][i]||null},getItem(k){return m.has(String(k))?m.get(String(k)):null},setItem(k,v){m.set(String(k),String(v))},removeItem(k){m.delete(String(k))},clear(){m.clear()}}}
const ls=makeStorage(),ss=makeStorage();
const platforms=[],caches=[];
const dom={overlay:{style:{display:'flex'}},start:{click(){}},sandbox:{checked:false},panel:{style:{display:'none'}},fieldGuide:{open:false},inventory:{open:false},storyDialog:{open:false}};
const ctx=vm.createContext({
  console,Math,Object,Array,Set,Map,JSON,Number,String,Boolean,Date,Error,TypeError,Symbol,Reflect,RegExp,isFinite,isNaN,parseInt,parseFloat,
  Storage:{prototype:{getItem(){},setItem(){},removeItem(){},clear(){}}},
  localStorage:ls,sessionStorage:ss,keys:{},touchRun:false,platforms,caches,
  $:id=>dom[id]||null,
  playing:false,dead:false,sandbox:false,underground:false,yaw:0,pitch:.38,grip:null,flight:null,charging:false,charge:0,mapOn:false,
  p:{x:0,y:0,z:0,vx:0,vy:0,vz:0,hp:100,bands:0,face:0},
  inv:{wood:0},store:{},story:{step:0,flags:{}},
  drawn:{box:0,ring:0,oriented:0},
  box(){ctx.drawn.box++},ring(){ctx.drawn.ring++},oriented(){ctx.drawn.oriented++},add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],
  walkHeight:(x,z,y)=>{const d=platforms.find(a=>Math.abs(x-a.x)<a.w/2+.26&&Math.abs(z-a.z)<a.d/2+.26);return d&&y>=d.h-.26?d.h:0},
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
ok(vm.runInContext('platforms.some(d=>d.bwFac&&d.id==="b2-roof")&&platforms.some(d=>d.bwFac&&d.id==="b2-ledge")',ctx),'enter training syncs Bay 2 decks into platforms');
ok(vm.runInContext('caches.some(c=>c.bwFac&&c.id==="b2-roof"&&c.need===0)',ctx),'enter training syncs gold roof into caches for stretch aim');

// Skip Bay 1 to Bay 2 jump
for(let i=0;i<6;i++)vm.runInContext('bwTutSkipStep()',ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b2-jump'&&bwFacilityBayAt(p.x,p.z)===2&&p.bands>=3",ctx),'skipped into Bay 2 with practice bands for Stage-0 stretch');

vm.runInContext('p.y=1;bwTrainingTick(.1);p.y=0',ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b2-pad'",ctx),'airborne bounce completes b2-jump');

vm.runInContext('drawn={box:0,ring:0,oriented:0};bwRenderFacility()',ctx);
ok(ctx.drawn.box>120&&ctx.drawn.ring>=2,'Bay 2 pad step draws facility geometry + target rings');
vm.runInContext(`p.x=${pure.BW_FAC_PAD.x};p.z=${pure.BW_FAC_PAD.z};bwTrainingTick(.1)`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b2-stretch'",ctx),'standing on launch pad advances to stretch');

// Soft reset when pressed into the trench
vm.runInContext(`p.x=0;p.z=${trench.z};p.y=0;bwFac.pitCool=0;bwTrainingTick(.1)`,ctx);
ok(vm.runInContext(`Math.hypot(p.x-(${pure.BW_FAC_PAD.x}),p.z-(${pure.BW_FAC_PAD.z}))<0.2&&p.y===0`,ctx),'trench contact soft-resets to the launch pad');
ok(ctx.notes.some(m=>/TRY AGAIN/i.test(m)),'soft reset tells the player to retry the stretch');
ok(vm.runInContext("bwFac.engine.current().id==='b2-stretch'",ctx),'soft reset does not skip the stretch objective');

// Real stretch landing: flight ends on the gold roof
vm.runInContext(`p.x=${pure.BW_FAC_PAD.x};p.z=${pure.BW_FAC_PAD.z};p.y=0;flight={visualCharge:1,time:0,duration:1};bwFac.wasFlight=false;bwTrainingTick(.05)`,ctx);
ok(vm.runInContext('bwFac.wasFlight===true',ctx),'in-flight state tracked across ticks');
vm.runInContext(`flight=null;p.x=${roof.x};p.z=${roof.z};p.y=${roof.h};bwTrainingTick(.05)`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b2-grab'",ctx),'landing on roof fires stretch-land and advances to grab');

// Grab then climb from real grip / mantle flight
vm.runInContext(`p.x=${pure.BW_FAC_ANCHORS['b2-ledge'].x};p.z=${pure.BW_FAC_ANCHORS['b2-ledge'].z};p.y=0.4;grip={x:7,z:438,h:${ledge.h},X:6.2,Y:${ledge.h-2.5},Z:438.2,sx:-1,sz:0,ready:true};bwFac.hadGrip=false;bwTrainingTick(.05)`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b2-climb'",ctx),'acquiring a grip fires grab and advances to climb');

vm.runInContext(`grip=null;flight={visualMantle:true,time:0,duration:.5};bwFac.wasFlight=false;bwTrainingTick(.05)`,ctx);
ok(vm.runInContext('bwFac.climbing===true',ctx),'mantle flight arms climb detection');
vm.runInContext(`flight=null;p.x=${ledge.x};p.z=${ledge.z};p.y=${ledge.h};bwTrainingTick(.05)`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b2-gate'",ctx),'mantle landing on ledge fires climb and advances to gate');

vm.runInContext(`p.x=${pure.BW_FAC_ANCHORS['gate-2'].x};p.z=${pure.BW_FAC_ANCHORS['gate-2'].z};bwTrainingTick(.1)`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b3-sign'&&bwFac.engine.progress().bay===3",ctx),'reaching gate-2 completes Bay 2 Traversal and enters Bay 3');

ok(JSON.stringify([ls.getItem(K.s),ls.getItem(K.b)])===preMain,'survival & sandbox saves byte-identical during Bay 2 traversal');
vm.runInContext('bwTutLeave({resume:true})',ctx);
ok(vm.runInContext('!bwTraining.active&&!platforms.some(d=>d&&d.bwFac)&&!caches.some(c=>c&&c.bwFac)',ctx),'leaving training removes facility decks/caches');
ok(JSON.stringify([ls.getItem(K.s),ls.getItem(K.b)])===preMain,'survival & sandbox saves byte-identical after leaving');

console.log('BW-TUT-04 traversal: '+n+' assertions passed');
