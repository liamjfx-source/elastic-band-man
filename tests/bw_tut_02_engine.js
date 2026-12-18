// Run node tests/bw_tut_02_engine.js
// BW-TUT-02: training facility shell (6 bays), data-driven objective engine and save isolation.
// Executes tutorial/objectives.js + facility.js + guidance.js (DOM-less) with tutorial/training.js and the VERBATIM
// source.html reset/resetWorld/saveWorld/loadWorld/finish/Start/saveActiveSession code against disposable in-memory
// Storage fixtures. Game-world helpers reuse the BW-TUT-01 disclosed stubs verbatim (extracted from
// tests/bw_tut_01_isolation.js) plus tiny render stubs. No browser, network or real profile.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ROOT=path.join(__dirname,'..');
const rd=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const src=rd('source.html'),trainingSrc=rd('tutorial/training.js'),objSrc=rd('tutorial/objectives.js'),facSrc=rd('tutorial/facility.js'),guideSrc=rd('tutorial/guidance.js'),asm=rd('assemble.py');
let n=0;const ok=(x,m)=>{assert(x,m);n++};
const between=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i+a.length);assert(i>=0&&j>i,'anchor '+a);return src.slice(i,j)};

// ---------- A. static wiring ----------
for(const [f,t] of [['objectives.js',objSrc],['facility.js',facSrc],['guidance.js',guideSrc]]){
 ok(!t.includes('ebm-blackwater-03-'),f+' has no raw Blackwater save key');
 ok(!/localStorage|sessionStorage|indexedDB/.test(t),f+' never touches storage directly (training payload only via bwTrainingTag/bwSaveRead)');
 ok(!/<\/script>|@@/.test(t),f+' safe for the loader script wrapper');
}
ok(src.split('@@TRAINING_FACILITY_JS@@').length===2&&src.indexOf('@@TRAINING_FACILITY_JS@@')>src.indexOf('@@TRAINING_JS@@'),'single facility assembly hook after training.js');
ok(/\['objectives\.js','facility\.js','guidance\.js'\]/.test(asm)&&asm.includes("('@@TRAINING_JS@@','training.js')"),'assemble.py inlines objectives/facility/guidance and keeps the BW-TUT-01 hook');
 const hooks=[
 ["function limits(){\n if(typeof bwFacilityOn=='function'&&bwFacilityOn()&&!underground)return bwFacilityLimits();",'limits'],
 ["if(typeof bwFacilityOn=='function'&&bwFacilityOn()&&!underground)return bwFacilityBlocked(x,z,y);",'blocked'],
 ["try{if(typeof bwFacilityOn=='function'&&bwFacilityOn()&&!underground)return bwFacilityChemical(x,z,pad)}catch(e){}",'chemicalAt'],
 ["try{if(typeof bwFacilityOn=='function'&&bwFacilityOn()&&!underground)return bwFacilityPoolShaft(x,z)}catch(e){}",'bwPoolShaft'],
 ["function atBase(){if(typeof bwFacilityOn=='function'&&bwFacilityOn()){if(typeof bwFacilityWorkshopBase==='function'&&bwFacilityWorkshopBase())return true;if(typeof bwFacilityTrainingBase==='function'&&bwFacilityTrainingBase())return true}",'atBase'],
 ["if(typeof bwFacilityOn=='function'&&bwFacilityOn()&&typeof bwFacilityOnClaim==='function')bwFacilityOnClaim();",'claim'],
 ["if(!take&&typeof bwFacilityOn=='function'&&bwFacilityOn()&&typeof bwFacilityOnStore==='function')bwFacilityOnStore();",'deposit'],
 ["if(typeof bwFacilityOn=='function'&&bwFacilityOn()&&typeof bwFacilityOnDig==='function')bwFacilityOnDig(rooms);",'dig'],
 ["if(typeof bwFacilityOn=='function'&&bwFacilityOn()&&typeof bwFacilityOnDungeon==='function')bwFacilityOnDungeon(exit?'exit':'enter');",'enterDungeon'],
 ["function region(){return underground?'Dungeon':typeof bwFacilityOn=='function'&&bwFacilityOn()?'Training Facility':",'region'],
 ["function renderSurvival(hiddenTrees=[],facilityCut=0){if(typeof bwFacilityOn=='function'&&bwFacilityOn()&&!underground){bwRenderFacility(facilityCut);return}if(underground){",'renderSurvival'],
 ["let key=[typeof bwFacilityKey=='function'?bwFacilityKey():'',facilityCut,!!blueprint,",'scenery key'],
 ["function update(dt){if(!playing)return;if(typeof bwTrainingTick=='function')bwTrainingTick(dt);if(!playing)return;",'update tick'],
 ["const [left,right,top,bottom]=fac?bwFacilityLimits():underground?",'plotMap bounds'],
 ["if(fac)bwFacilityPlot(full,rect,dot,label,X,Y,g);\n else if(surface){",'plotMap draw']];
for(const [h,name] of hooks)ok(src.split(h).length===2,'source hook present once and typeof-guarded: '+name);
ok((src.match(/bwFacility|bwTrainingTick|bwRenderFacility/g)||[]).length===57,'PH');

ok(rd('progression/story.js').includes("bwFacilityKnownRecipe"),'storyKnown allows starter recipes while training');
ok(rd('progression/story.js').includes('bwFacilityOnCraft'),'storyCraft emits training craft events');
ok(rd('construction/controls.js').includes('bwFacilityOnPlanOpen')&&rd('construction/controls.js').includes('bwFacilityOnPlace'),'planner/placeBuild training events hooked');
ok(src.includes("bwFacilityDeath")&&src.includes("typeof bwFacilityOn=='function'&&bwFacilityOn()&&typeof bwFacilityDeath==='function'"),'training death intercepts finish(false)');
for(const h of ["if(typeof bwFacilityEnter==='function')bwFacilityEnter(resumed);","if(typeof bwFacilityExit==='function')bwFacilityExit();","if(typeof bwFacilityReset==='function')bwFacilityReset();","typeof bwTutorialSnapshot==='function'?bwTutorialSnapshot():null"])ok(trainingSrc.includes(h),'training.js hook guarded: '+h.slice(0,40));

// ---------- module sandbox (pure) ----------
const pure=new Function(objSrc+'\n'+facSrc+'\nreturn {BW_TUT_COURSE,bwTutFlatten,bwTutValidateCourse,bwTutCreateEngine,bwTutAngle,BW_FAC,BW_FAC_GATES,BW_FAC_BAYS,BW_FAC_ANCHORS,BW_FAC_SOLIDS,bwFacilityBlocked,bwFacilityBayAt,bwFacilityRoute,bwFacilityContains,bwFacilityRouteLength};')();
const {BW_TUT_COURSE:C,BW_FAC:F,BW_FAC_BAYS:BAYS,BW_FAC_ANCHORS:ANC,BW_FAC_GATES:GATES,BW_FAC_SOLIDS:SOL}=pure;

// ---------- B. 6-bay facility shell ----------
ok(BAYS.length===6&&BAYS.map(b=>b.id).join()==='containment,traversal,hazard,workshop,construction,lab','six bays in order: Containment, Traversal, Hazard/Combat, Workshop, Construction/Underground, Industrial Lab');
ok(BAYS.every((b,i)=>b.bay===i+1&&b.zMax-b.zMin===F.bayDepth&&(i===0?b.zMax===F.z1:b.zMax===BAYS[i-1].zMin))&&BAYS[5].zMin===F.z0,'bay bounds are contiguous and deterministic');
ok(Object.isFrozen(BAYS)&&Object.isFrozen(ANC)&&Object.isFrozen(SOL)&&Object.isFrozen(F)&&BAYS.every(Object.isFrozen),'facility data frozen');
for(const b of BAYS){ok(pure.bwFacilityBayAt(b.spawn.x,b.spawn.z)===b.bay&&!pure.bwFacilityBlocked(b.spawn.x,b.spawn.z,0),'bay '+b.bay+' spawn/checkpoint inside its bay and walkable');}
for(const [id,a] of Object.entries(ANC))ok(pure.bwFacilityContains(a.x,a.z)&&!pure.bwFacilityBlocked(a.x,a.z,0),'anchor '+id+' inside facility and reachable');
const steps=pure.bwTutFlatten(C);
for(const s of steps)if(s.target&&s.target.type==='spot'){const a=ANC[s.target.anchor];ok(/^gate-/.test(s.target.anchor)?pure.bwFacilityBayAt(a.x,a.z)===s.bay+1:pure.bwFacilityBayAt(a.x,a.z)===s.bay,'step '+s.id+' target lies in bay '+s.bay+(/^gate-/.test(s.target.anchor)?' (door goal just inside bay '+(s.bay+1)+')':''))}
for(let k=1;k<=5;k++){const z=F.z1-k*F.bayDepth;let open=[];for(let x=F.x0+.4;x<=F.x1-.4;x+=.05)if(!pure.bwFacilityBlocked(x,z,0))open.push(x);
 const w=open.length?open[open.length-1]-open[0]:0;ok(open.length&&Math.abs((open[0]+open[open.length-1])/2-GATES[k-1])<.1&&w>2.5&&w<F.gateW,'divider '+k+' has exactly one door gap at x='+GATES[k-1]+' (walkable width '+w.toFixed(2)+' m)');
 ok(pure.bwFacilityBlocked(-GATES[k-1],z,0),'divider '+k+' is solid away from its door');}
ok([[F.x0-1,420],[F.x1+1,420],[0,F.z0-1],[0,F.z1+1],[0,30],[0,-50],[0,221]].every(([x,z])=>pure.bwFacilityBlocked(x,z,0)),'perimeter and every main-world coordinate are blocked inside training');
let routes=0;for(const b of BAYS)for(const [id,a] of Object.entries(ANC)){const pts=pure.bwFacilityRoute(b.spawn.x,b.spawn.z,a.x,a.z);let clear=true;
 for(let i=1;i<pts.length;i++){const L=Math.hypot(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z);for(let d=0;d<=L;d+=.1){const t=L?d/L:0;if(pure.bwFacilityBlocked(pts[i-1].x+(pts[i].x-pts[i-1].x)*t,pts[i-1].z+(pts[i].z-pts[i-1].z)*t,0))clear=false}}
 assert(clear,'route bay '+b.bay+' -> '+id);routes++}
ok(routes===6*Object.keys(ANC).length,'all '+routes+' spawn->anchor routes walk around walls through door gaps');
const far=+src.match(/far=(\d+);return/)[1],sb=src.match(/surfaceBounds=\{half:(\d+),end:(\d+)\}/),dz=+src.match(/bwDungeonExit=Object\.freeze\(\{x:0,z:([\d.]+)\}\)/)[1];
const lim=between('function limits(){','function outside(');
ok(far===125&&+sb[2]===138&&dz>220,'parsed far plane '+far+', surface end '+sb[2]+', dungeon exit z '+dz);
ok(F.z0-(+sb[2])>far&&F.z0-(dz+1)>far,'facility starts '+(F.z0-sb[2])+' m past the surface and '+(F.z0-dz-1).toFixed(1)+' m past the dungeon (> '+far+' m far plane): main world never visible');
ok(/return \[-14,14,-96,12\]/.test(lim)&&F.z0>12&&Math.abs(F.x0)<=+sb[1],'facility does not overlap lab/caves/annex limits');

// ---------- C. course schema ----------
ok(pure.bwTutValidateCourse(C,id=>!!ANC[id]).length===0,'course schema valid: '+pure.bwTutValidateCourse(C,id=>!!ANC[id]).join(';'));
ok(C.phases.length===6&&C.phases.every((ph,i)=>ph.bay===i+1),'one phase per bay, in bay order');
ok(steps.length===53&&steps.every(s=>s.text.length<=70&&s.title.length<=24&&/^[A-Z]/.test(s.text)),'53 steps with short instructions for ages 7-11');
ok(steps.every((s,i)=>i===0?s.requires.length===0:s.requires[0]===steps[i-1].id),'implicit sequential prerequisites');
ok(steps.some(s=>s.target&&s.target.type==='ui')&&steps.some(s=>s.success.type==='event')&&steps.some(s=>s.success.type==='look'),'UI objectives distinguished from spatial targets; look/reach/event predicates all used');
const bad=JSON.parse(JSON.stringify(C));bad.phases[0].steps[1].id='b1-look';bad.phases[1].steps[1].target.anchor='nowhere';bad.phases[2].steps[0].requires=['ghost'];bad.phases[3].steps[0].hints=[{after:5,text:'a'},{after:2,text:'b'}];
const be=pure.bwTutValidateCourse(bad,id=>!!ANC[id]);ok(be.some(e=>/duplicate/.test(e))&&be.some(e=>/anchor/.test(e))&&be.some(e=>/requires/.test(e))&&be.some(e=>/hints/.test(e)),'schema rejects duplicate ids, missing anchors, unknown prerequisites and non-increasing hint delays');

// ---------- D. objective state machine ----------
const changes=[];const mk=()=>pure.bwTutCreateEngine(C,{anchors:ANC,onChange:(k,i)=>changes.push(k)});
let e=mk();const at=(id)=>({x:ANC[id].x,z:ANC[id].z,y:0,air:0,yaw:0});
ok(e.current().id==='b1-look'&&e.progress().done===0&&e.progress().total===53&&e.progress().bay===1,'fresh engine at Bay 1 step 1');
ok(e.event('map-open')===false&&e.event('jump')===false&&e.state.ignored===2,'wrong action events ignored and counted');
ok(e.tick(.1,at('b2-pad'))===false&&e.current().id==='b1-look','standing on a later target does not complete an earlier step (out-of-order)');
for(let i=0;i<5;i++)e.tick(.1,{x:0,z:461,air:0,yaw:i*.2});ok(e.current().id==='b1-look','0.8 rad of camera turn is not enough');
e.tick(.1,{x:0,z:461,air:0,yaw:1.25});ok(e.current().id==='b1-walk','camera turn >= 1.2 rad completes look step');
ok(e.tick(.1,{x:0,z:458,air:0,yaw:0})===false,'outside ring radius: not complete');
ok(e.tick(.1,at('b2-pad'))===false&&e.current().id==='b1-walk','reaching a future target still ignored');
ok(e.tick(.1,{x:.5,z:455.8,air:0,yaw:0})===true&&e.current().id==='b1-run','entering ring completes walk step');
ok(e.tick(.1,{x:6.1,z:457,air:0,yaw:0,running:false})===false&&e.current().id==='b1-run','walking to console without running does not complete run step');
ok(e.tick(.1,{x:6.1,z:457,air:0,yaw:0,running:true})===true&&e.current().id==='b1-bands','running to highlighted console completes run step');
ok(e.event('bands-heal')===true&&e.current().id==='b1-map','collecting bands & healing completes bands step');
ok(e.tick(.1,{x:0,z:455,air:.9,yaw:0})===false,'a jump does not complete the map step');
ok(e.event('map-open')===true&&e.current().id==='b1-gate','real map-open event completes UI step');
ok(e.event('map-open')===false&&e.current().id==='b1-gate','double tap / repeated event is idempotent');
ok(e.hint()===null&&e.state.hintLevel===0,'no hint before first delay');
for(let i=0;i<20;i++)e.tick(.5,at('b1-ring'));ok(e.state.hintLevel===1&&e.hint().text===e.current().hints[0].text,'hint 1 after '+e.current().hints[0].after+' s inactivity');
for(let i=0;i<30;i++)e.tick(.5,at('b1-ring'));ok(e.state.hintLevel===2,'hint 2 after '+e.current().hints[1].after+' s');
ok(e.requestHint().offerSkip===true&&e.state.hintLevel===3,'manual hint escalates to the skip offer');
e.requestHint();ok(e.state.hintLevel===3&&e.state.manualHints===2,'manual hint capped at ladder length');
e.skipStep();ok(e.state.hintLevel===0&&e.current().id==='b2-jump'&&e.state.skipped.has('b1-gate'),'skip step resets hint ladder and advances to next phase');
ok(changes.includes('phase')&&changes.includes('hint')&&changes.includes('step'),'onChange events emitted: '+[...new Set(changes)].join(','));
e.fail();ok(e.state.hintLevel===1&&e.state.failures===1,'failure escalates hint');
ok(e.tick(.1,{x:4.5,z:444,air:.3,yaw:0})===false&&e.tick(.1,{x:4.5,z:444,air:.7,yaw:0})===true&&e.current().id==='b2-pad','jump result (air > 0.55 m) completes jump step');
ok(e.tick(1,at('b2-pad'))&&e.current().id==='b2-stretch','pad reached advances to stretch');
ok(e.event('stretch-land')&&e.current().id==='b2-grab','stretch-land advances to grab');
ok(e.event('grab')&&e.current().id==='b2-climb','grab advances to climb');
ok(e.event('climb')&&e.current().id==='b2-gate','climb advances to Bay 2 gate');
const snapA=e.snapshot();ok(snapA.step==='b2-gate'&&snapA.done.join()==='b1-look,b1-walk,b1-run,b1-bands,b1-map,b2-jump,b2-pad,b2-stretch,b2-grab,b2-climb'&&snapA.skipped.join()==='b1-gate'&&snapA.checkpoint==='bay2','snapshot: '+JSON.stringify(snapA));
ok(e.replayPhase('bay1')&&e.current().id==='b1-look'&&!e.state.skipped.has('b1-gate')&&e.state.done.has('b2-jump'),'replay phase resets only Bay 1');
e.tick(.1,{yaw:0,x:0,z:461});e.tick(.1,{yaw:1.3,x:0,z:461});e.tick(.1,at('b1-ring'));e.tick(.1,{...at('b1-console'),running:true});e.event('bands-heal');e.event('map-open');e.tick(.1,at('gate-1'));
ok(e.current().id==='b2-gate','after replaying Bay 1, engine skips already-done Bay 2 steps and resumes at b2-gate');
ok(e.replayPhase('nope')===false,'unknown phase replay refused');
const finishAll=en=>{let guard=0;while(en.current()&&guard++<80){const s=en.current();if(s.success.type==='look'){en.tick(.1,{yaw:0,x:0,z:0});en.tick(.1,{yaw:1.3,x:0,z:0})}else if(s.success.type==='event'){if(s.success.event==='jump')en.tick(.1,{x:0,z:0,air:1,yaw:0});else en.event(s.success.event)}else if(s.success.type==='run-reach')en.tick(.1,{...at(s.target.anchor),running:true});else en.tick(.1,at(s.target.anchor))}};
finishAll(e);ok(e.state.status==='complete'&&e.current()===null&&e.progress().done===53&&changes.includes('course-complete'),'course completes end-to-end through real predicates');
ok(e.event('map-open')===false&&e.tick(1,at('exit'))===false&&e.skipStep()===false,'events/skip after completion are no-ops');
ok(e.snapshot().status==='complete','completed snapshot');
ok(e.replayTutorial()&&e.current().id==='b1-look'&&e.progress().done===0,'replay whole tutorial');
ok(e.skipTutorial()&&e.state.status==='skipped'&&e.progress().done===53&&e.skipTutorial()===false,'skip tutorial marks all steps skipped (once)');
ok(e.restart()&&e.current().id==='b1-look'&&e.state.status==='active','restart gives fresh engine');
const r1=mk();ok(r1.restore(snapA).recovered===null&&r1.current().id==='b2-gate'&&r1.state.skipped.has('b1-gate'),'restore round-trip');
const cases=[['garbage string','corrupt','b1-look'],[[1,2],'corrupt','b1-look'],[{v:2},'corrupt','b1-look'],[{...snapA,course:'old-course'},'course','b1-look'],
 [{...snapA,step:'zz-bogus'},'step','b2-gate'],[{...snapA,done:[...snapA.done,'ghost',7]},'ids','b2-gate'],[{...snapA,done:'nope'},'ids','b1-look'],
 [{...snapA,status:'complete'},'status','b2-gate'],[{...snapA,step:'b1-walk'},null,'b2-gate']];
for(const [snap,rec,step] of cases){const x=mk();let res;assert.doesNotThrow(()=>{res=x.restore(snap)});ok(res.recovered===rec&&x.current().id===step,'restore '+JSON.stringify(snap).slice(0,60)+' -> recovered '+rec+', step '+step+' (got '+res.recovered+','+(x.current()||{}).id+')')}
const full=mk();finishAll(full);const r2=mk();ok(r2.restore(full.snapshot()).recovered===null&&r2.state.status==='complete','restore completed course');
ok(pure.bwTutAngle(Math.PI*3)>=-Math.PI&&pure.bwTutAngle(Math.PI*3)<=Math.PI&&Math.abs(pure.bwTutAngle(.3-2*Math.PI)-.3)<1e-9,'angle wrap');

// ---------- E. integrated save isolation with verbatim game code ----------
const BT=String.fromCharCode(96),t01=rd('tests/bw_tut_01_isolation.js');
const stubs=t01.slice(t01.indexOf('const STUBS=String.raw'+BT)+('const STUBS=String.raw'+BT).length,t01.indexOf(BT+';\nfunction makeGame'));
ok(stubs.includes('function walkHeight(){return 0}')&&stubs.length>2000,'reusing BW-TUT-01 disclosed stubs verbatim ('+stubs.length+' chars)');
const EXTRA="\nconst dayLength=220;let sceneryKey='x',drawn={box:0,ring:0,oriented:0};function box(){drawn.box++}function ring(){drawn.ring++}function oriented(){drawn.oriented++}function add(a,b){return [a[0]+b[0],a[1]+b[1],a[2]+b[2]]}\n";
const saveLoadSrc=between('function saveWorld(){','function resetWorld(){'),resetWorldSrc=between('function resetWorld(){','function updateSurvivalHUD('),resetSrc=between('function reset(){','reset();function note('),
 finishSrc=between('function finish(won){',"$('start').onclick="),startSrc=between("$('start').onclick=",'function damage(v)'),activeSrc=between('function saveActiveSession(){',"window.addEventListener('pagehide'");
const origSave=saveLoadSrc.slice(0,saveLoadSrc.indexOf('function loadWorld(')).replace('function saveWorld(){try{bwSaveWrite(bwSaveKey(sandbox),',"function saveWorldOrig(){try{localStorage.setItem('ebm-blackwater-03-'+(sandbox?'sandbox':'survival'),").replace(',...bwTrainingTag()}))}catch(e){}}','}))}catch(e){}}');
function makeStorage(){return class Storage{constructor(){this._m=new Map()}get length(){return this._m.size}key(i){return [...this._m.keys()][i]??null}getItem(k){k=String(k);return this._m.has(k)?this._m.get(k):null}setItem(k,v){this._m.set(String(k),String(v))}removeItem(k){this._m.delete(String(k))}clear(){this._m.clear()}}}
function makeGame(seed={}){const Storage=makeStorage(),localStorage=new Storage(),sessionStorage=new Storage();for(const [k,v] of Object.entries(seed))localStorage.setItem(k,v);
 const body=stubs+EXTRA+trainingSrc+'\n'+objSrc+'\n'+facSrc+'\n'+guideSrc+'\n'+resetSrc+'\n'+resetWorldSrc+'\n'+saveLoadSrc+'\n'+origSave+'\n'+finishSrc+'\n'+startSrc+'\n'+activeSrc+'\nreset();resetWorld();\nreturn {run:code=>eval(code),localStorage};';
 return new Function('Storage','localStorage','sessionStorage',body)(Storage,localStorage,sessionStorage)}
const K={s:'ebm-blackwater-03-survival',x:'ebm-blackwater-03-sandbox',t:'ebm-blackwater-03-training'};
const dump=g=>{const o={},L=g.localStorage;for(let i=0;i<L.length;i++){const k=L.key(i);if(k!==K.t)o[k]=L.getItem(k)}return JSON.stringify(Object.keys(o).sort().map(k=>[k,o[k]]))};
const g=makeGame();
g.run("$('sandbox').checked=false;$('start').click();inv.wood=7;story.flags.mainOnly=true;p.x=5;p.z=43;saveWorld();playing=false;$('overlay').style.display='flex'");
g.run("$('sandbox').checked=true;$('start').click();inv.wood=40;saveWorld();playing=false;$('overlay').style.display='flex';$('sandbox').checked=false;sandbox=false");
const main0=dump(g);ok(main0.includes(K.s)&&main0.includes(K.x),'disposable survival + sandbox fixtures');
ok(g.run('bwFacilityOn()')===false&&g.run("bwTrainingTag()").training===undefined,'facility off and no training tag outside training');
ok(g.run('bwEnterTraining()')===true&&g.run('bwFacilityOn()&&bwFac.engine.current().id')==='b1-look'&&g.run('bwFacilityBayAt(p.x,p.z)')===1,'enter: facility on, fresh engine, spawned in Bay 1');
ok(g.run('inv.wood===0&&!story.flags.mainOnly&&sandbox===false'),'training world isolated from main inventory/story');
g.run("for(let i=0;i<5;i++){yaw=i*.4;bwTrainingTick(.04)}");ok(g.run("bwFac.engine.current().id")==='b1-walk','tick drives look step from real yaw');
g.run("p.x=0;p.z=455;bwTrainingTick(.04)");ok(g.run("bwFac.engine.current().id")==='b1-run','tick drives reach step from real position');
const t1=JSON.parse(g.run("localStorage.getItem('"+K.t+"')"));ok(t1.training===true&&t1.tutorial&&t1.tutorial.step==='b1-run'&&t1.tutorial.checkpoint==='bay1','step completion checkpoints into ebm-blackwater-03-training: '+JSON.stringify(t1.tutorial));
ok(dump(g)===main0,'main saves byte-identical after objective checkpoints');
g.run("p.x=6.1;p.z=457;keys.ShiftLeft=true;bwTrainingTick(.04);keys.ShiftLeft=false;bwTrainingTick(.04);p.x=-3.2;p.z=454;bwTrainingTick(.04);bwTutEvent('map-open');bwTutEvent('map-open')");ok(g.run("bwFac.engine.current().id")==='b1-gate','bwTutEvent idempotent');
g.run("p.x=0;p.z=30;p.y=0;bwTrainingTick(.04)");ok(g.run("bwFacilityContains(p.x,p.z)&&bwFacilityBayAt(p.x,p.z)===1&&bwFac.spawns===2"),'escaping to a main-world coordinate (e.g. R-reset) respawns at the training checkpoint');
g.run("bwTutSkipStep()");ok(g.run("bwFac.engine.current().id==='b2-jump'&&bwFacilityBayAt(p.x,p.z)===2"),'skip into next bay moves player to Bay 2 checkpoint');
g.run("inv.wood=55;story.flags.trainingOnly=true;saveWorld()");
g.run("p.y=1;bwTrainingTick(.04);p.y=0");ok(g.run("bwFac.engine.current().id")==='b2-pad','jump result completes Bay 2 jump');
ok(g.run("worldTime===dayLength*.04"),'fixed indoor daylight only in training world');
ok(dump(g)===main0,'main saves byte-identical mid-session');
const audit=g.run('bwTutLeave()');ok(audit&&audit.unchanged===true&&g.run("!bwTraining.active&&!bwFacilityOn()&&bwFac.engine===null&&!playing&&$('overlay').style.display==='flex'"),'leave (keep) from title returns to title, audit clean');
ok(g.run("inv.wood===0&&!story.flags.trainingOnly&&bwTrainingTag().tutorial===undefined"),'training globals wiped, no tutorial tag on main payloads');
ok(dump(g)===main0,'main saves byte-identical after leave');
ok(JSON.parse(g.run("localStorage.getItem('"+K.t+"')")).tutorial.step==='b2-pad','training progress kept by default');
g.run("$('sandbox').checked=false;$('start').click()");g.run("saveWorld()");
ok(!g.run("localStorage.getItem('"+K.s+"')").includes('tutorial')&&!g.run("localStorage.getItem('"+K.s+"')").includes('"training"'),'main payload never carries tutorial/training fields');
g.run("globalThis.__a=localStorage.getItem('"+K.s+"');saveWorldOrig();globalThis.__b=localStorage.getItem('"+K.s+"')");ok(g.run("__a===__b"),'normal saveWorld byte-identical to pre-BW-TUT original');
g.run("playing=false;$('overlay').style.display='flex'");const main1=dump(g);
ok(g.run('bwEnterTraining()')&&g.run("bwFac.engine.current().id")==='b2-pad'&&g.run("inv.wood===55&&story.flags.trainingOnly===true&&bwFac.loadRecovered===null"),'re-entry resumes training world + objective checkpoint');
g.run("bwTutLeave()");g.run("const a=JSON.parse(localStorage.getItem('"+K.t+"'));a.tutorial={v:1,course:'"+C.id+"',step:'zz',done:['b1-look','???'],skipped:5};localStorage.setItem('"+K.t+"',JSON.stringify(a))");
ok(g.run('bwEnterTraining()')&&g.run("bwFac.loadRecovered")!==null&&g.run("bwFac.engine.current().id")==='b1-walk'&&g.run("inv.wood===55"),'unknown step ids recover gracefully (world kept, engine at first unfinished step): '+g.run("bwFac.loadRecovered"));
g.run("bwTutLeave()");g.run("const a=JSON.parse(localStorage.getItem('"+K.t+"'));a.tutorial='bad';localStorage.setItem('"+K.t+"',JSON.stringify(a))");
ok(g.run('bwEnterTraining()')&&g.run("bwFac.loadRecovered")==='corrupt'&&g.run("bwFac.engine.current().id")==='b1-look','corrupt tutorial payload -> fresh course');
g.run("bwTutLeave()");g.run("localStorage.setItem('"+K.t+"','{not json')");
ok(g.run('bwEnterTraining()')&&g.run("bwFac.engine.current().id")==='b1-look'&&g.run("bwTraining.corruptCount")>=1&&g.run("inv.wood===0"),'corrupt whole training payload -> clean training session (BW-TUT-01 validator)');
ok(dump(g)===main1,'main saves byte-identical through corrupt-recovery flows');
g.run("p.x=0;p.z=455;for(let i=0;i<3;i++){yaw=i*.7;bwTrainingTick(.04)}bwTrainingTick(.04)");ok(g.run("bwFac.engine.current().id")==='b1-run','progress before restart');
ok(g.run("bwTutReplayAll()&&bwFac.engine.current().id==='b1-look'&&bwFacilityBayAt(p.x,p.z)===1"),'replay whole training respawns Bay 1');
g.run("for(let i=0;i<6;i++)bwTutSkipStep()");ok(g.run("bwTutReplayPhase()&&bwFac.engine.current().id==='b2-jump'"),'replay current bay');
g.run("inv.wood=9;saveWorld()");ok(g.run("bwTutRestart()")===true&&g.run("bwFac.engine.current().id==='b1-look'&&inv.wood===0&&bwTraining.active&&localStorage.getItem('"+K.t+"')===null"),'restart erases training key + world and respawns Bay 1');
g.run("bwTutSkipStep();saveWorld()");ok(g.run("bwTutLeave({discard:true})").unchanged===true&&g.run("localStorage.getItem('"+K.t+"')===null"),'leave + discard removes only the training key');
ok(dump(g)===main1,'main saves byte-identical after restart/discard');
g.run("$('sandbox').checked=false;$('start').click()");g.run("bwEnterTraining()");const preMain=dump(g);
ok(g.run("bwTraining.fromTitle===false&&bwFacilityOn()"),'entered from running game');
g.run("bwTutSkipTraining()");ok(g.run("!bwTraining.active&&playing&&sandbox===false&&inv.wood===7&&story.flags.mainOnly===true"),'skip training resumes the original survival game, no inventory transfer');
ok(JSON.parse(g.run("localStorage.getItem('"+K.t+"')")).tutorial.status==='skipped','skip recorded only in training payload');
ok(dump(g)===preMain,'main saves byte-identical across skip-training');
g.run("playing=false;$('overlay').style.display='flex';$('sandbox').checked=true;sandbox=false");g.run("bwEnterTraining()");
g.run("p.hp=0;finish(false);$('start').click()");ok(g.run("bwTraining.active&&playing&&bwFacilityOn()&&sandbox===false"),'death + Play Again stays in training');
g.run("bwTrainingTick(.04)");ok(g.run("bwFacilityContains(p.x,p.z)"),'after Play Again the player is inside the facility');
g.run("bwTutLeave()");ok(g.run("sandbox===true&&$('sandbox').checked===true&&!bwFacilityOn()"),'leave restores title sandbox selection');
ok(dump(g)===preMain,'main saves byte-identical after sandbox-origin training + death');
// ---------- F. render + guidance smoke ----------
const h=makeGame();h.run("bwEnterTraining()");h.run("drawn={box:0,ring:0,oriented:0};bwRenderFacility()");const d1=JSON.parse(h.run("JSON.stringify(drawn)"));
h.run("bwTutSkipStep();drawn={box:0,ring:0,oriented:0};bwRenderFacility()");const d2=JSON.parse(h.run("JSON.stringify(drawn)"));
ok(d1.box>150&&d1.ring===0&&d2.ring===2&&d2.oriented>=4,'scenery: shell geometry; target ring + route chevrons only for spatial objectives '+JSON.stringify(d1)+' -> '+JSON.stringify(d2));
const k1=h.run("bwFacilityKey()");h.run("sceneryKey='x';bwTutSkipStep()");ok(k1!==h.run("bwFacilityKey()")&&h.run("sceneryKey")===null,'scenery key changes per step (stale markers removed)');
h.run("bwTutLeave()");ok(h.run("bwFacilityKey()")===''&&h.run("bwGuide.ready")===false,'facility key empty after exit; guidance stays inert without a DOM');
console.log('BW-TUT-02 engine: '+n+' assertions passed');
