// BW-TUT-02 browser proof on the REAL assembled docs/Blackwater.html?test (headless Chrome + SwiftShader, disposable context).
// Run: python3 assemble.py, serve the repo root, then
//   GAME_URL=http://127.0.0.1:3521/docs/Blackwater.html PLAYWRIGHT_MODULE=<playwright(-core)> CHROME_PATH=<chrome> \
//   SHOT_DIR=/workspace/blackwater/tut-screenshots node tests/bw_tut_02_browser.cjs [width height]
// Seeds real survival+sandbox saves through the game, enters training through the real TRAINING button, checks the
// facility + guidance HUD layout (no overflow, >=44 px targets, no overlap with stick/action buttons), advances real
// objectives (keyboard walk, real MAP button, real Space bounce), hint/skip/menu sheet, checkpoint resume, corrupt
// step recovery, restart, leave+discard, pause-menu entry/exit, and proves non-training saves are byte-identical.
'use strict';
const { chromium } = require(process.env.PLAYWRIGHT_MODULE||'playwright');
const URL0=process.env.GAME_URL||'http://127.0.0.1:3521/docs/Blackwater.html';
const W=+(process.argv[2]||390),H=+(process.argv[3]||844),SHOT=process.env.SHOT_DIR||'';
let pass=0,fail=0;const check=(id,okv,msg)=>{okv?pass++:fail++;console.log((okv?'PASS ':'FAIL ')+id+' '+msg)};
const HARD=setTimeout(()=>{console.error('HARD TIMEOUT 400 s');process.exit(2)},400000);
const LAYOUT="(()=>{const vw=innerWidth,vh=innerHeight,R=id=>{const e=document.getElementById(id);if(!e||e.offsetParent===null)return null;const r=e.getBoundingClientRect();return r.width&&r.height?r:null};"+
 "const ids=['bwTutCard','bwTutArrow','bwTutHintBtn','bwTutSkipBtn','bwTutMenuBtn','bwTutHead'],out={};for(const id of ids)out[id]=R(id);"+
 "const inside=r=>r&&r.left>=0&&r.top>=0&&r.right<=vw+.5&&r.bottom<=vh+.5;const hit=(a,b)=>a&&b&&a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;"+
 "const card=out.bwTutCard,blockers=['stick','bounce','smart','runToggle','mini','menu','mapToggle','buildQuick','inventoryQuick','use','health'].map(id=>[id,R(id)]).filter(x=>x[1]);"+
 "return {missing:ids.filter(id=>!out[id]),inView:ids.every(id=>inside(out[id])),small:['bwTutHintBtn','bwTutSkipBtn','bwTutMenuBtn','bwTutHead'].filter(id=>out[id]&&(out[id].height<44||out[id].width<44)),"+
 "overlap:blockers.filter(x=>hit(card,x[1])).map(x=>x[0]),overflow:[...document.querySelectorAll('#bwTutCard *')].filter(e=>e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).overflow!=='visible').length,"+
 "card:card&&[Math.round(card.left),Math.round(card.top),Math.round(card.width),Math.round(card.height)],docOverflow:document.documentElement.scrollWidth>vw}})()";
(async()=>{
 const t0=Date.now();
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const ctx=await browser.newContext({viewport:{width:W,height:H},hasTouch:true,isMobile:true});const page=await ctx.newPage();
 const errors=[],consoleErr=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')consoleErr.push(m.text())});
 await page.addInitScript("const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>cb.name==='tick'?0:raf(cb);");
 await page.goto(URL0+'?test');await page.waitForSelector('#start',{timeout:120000});
 await page.waitForFunction("__ebm.modular.ready && meshyPlayer.ready && meshyCabin.ready && bwAssets.size + bwErrors.size >= bwFiles.size && !!document.getElementById('trainingLaunch')",null,{timeout:180000});
 const ev=s=>page.evaluate(s);
 const frames=n=>ev("for(let i=0;i<"+n+";i++){update(.04);render()}__bwTut.frame();gl.getError()");
 console.log('INFO load '+((Date.now()-t0)/1000).toFixed(1)+' s viewport '+W+'x'+H+' SwiftShader');
 await ev("$('sandbox').checked=false");await page.click('#start');
 await ev("quality=.65;now=15;update(0);render();inv.wood=7;inv.metal=3;xp.wood=40;story.flags.bwTut02Fixture=true;saveWorld();playing=false;$('overlay').style.display='flex'");
 await ev("$('sandbox').checked=true");await page.click('#start');
 await ev("update(0);inv.wood=41;saveWorld();playing=false;$('overlay').style.display='flex';$('sandbox').checked=false;sandbox=false");
 const snap="JSON.stringify(Object.fromEntries(Object.keys(localStorage).sort().filter(k=>k!=='ebm-blackwater-03-training').map(k=>[k,localStorage.getItem(k)])))";
 const before=await ev(snap);const b=JSON.parse(before);
 check('T0',!!b['ebm-blackwater-03-survival']&&!!b['ebm-blackwater-03-sandbox'],'real survival ('+b['ebm-blackwater-03-survival'].length+' B) and sandbox ('+b['ebm-blackwater-03-sandbox'].length+' B) fixtures');
 const tb=await ev("(()=>{const r=$('trainingLaunch').getBoundingClientRect();return {h:r.height,w:r.width,vis:$('trainingLaunch').offsetParent!==null}})()");
 check('T1',tb.vis&&tb.h>=44,'title TRAINING button visible, '+Math.round(tb.w)+'x'+Math.round(tb.h)+' px');
 await page.click('#trainingLaunch');
 const st1=await ev("JSON.stringify({a:__ebm.training.state.active,f:__bwTut.facility,s:__bwTut.progress.step,x:+p.x.toFixed(2),z:+p.z.toFixed(2),key:__ebm.training.state.key,cls:document.body.classList.contains('bw-training'),ov:$('overlay').style.display,region:region()})");
 const s1=JSON.parse(st1);
 check('T2',s1.a&&s1.f.on&&s1.f.bay===1&&s1.s==='b1-look'&&s1.key==='ebm-blackwater-03-training'&&s1.cls&&s1.ov==='none'&&s1.region==='Training Facility','real TRAINING button enters isolated facility: '+st1);
 const g0=await frames(8);
 check('T3',g0===0,'facility frames render with gl.getError()===0, scenery '+await ev("sceneryCount")+' floats');
 const lay=await ev(LAYOUT);
 check('T4',!lay.missing.length&&lay.inView&&!lay.small.length&&!lay.docOverflow&&!lay.overflow,'guidance HUD (card, arrow, hint, skip, menu) visible in viewport, >=44px targets, no overflow; card '+JSON.stringify(lay.card)+(lay.missing.length?' missing '+lay.missing:'')+(lay.small.length?' small '+lay.small:''));
 check('T5',!lay.overlap.length,'card does not cover stick/action/menu/map/health controls'+(lay.overlap.length?' overlaps '+lay.overlap:''));
 await page.mouse.move(W*.6,H*.45);await page.mouse.down();for(let i=1;i<=12;i++)await page.mouse.move(W*.6+i*14,H*.45);await page.mouse.up();
 await frames(3);let look=await ev("__bwTut.progress.step");let lookHow='real drag';
 if(look==='b1-look'){lookHow='yaw sweep (drag not delivered headless)';await ev("for(let i=0;i<20;i++){yaw+=.08;update(.04)}");look=await ev("__bwTut.progress.step")}
 check('T6',look==='b1-walk','look step completed via '+lookHow);
 await ev("yaw=0");
 await page.keyboard.down('KeyW');let walked=0;for(let i=0;i<40&&(await ev("__bwTut.progress.step"))==='b1-walk';i++){await ev("for(let j=0;j<4;j++)update(.04)");walked++}await page.keyboard.up('KeyW');
 const w2=await ev("JSON.stringify({s:__bwTut.progress.step,z:+p.z.toFixed(2),saved:JSON.parse(localStorage.getItem('ebm-blackwater-03-training')||'{}').tutorial})");
 check('T7',JSON.parse(w2).s==='b1-map'&&JSON.parse(w2).saved&&JSON.parse(w2).saved.step==='b1-map','walked with W into the ring ('+walked*4+' updates); checkpoint saved to training key: '+w2);
 await frames(2);
 const glow=await ev("[...document.querySelectorAll('.bw-tut-glow')].map(e=>e.id).join(',')");
 check('T8',/mapToggle|mini/.test(glow),'UI objective highlights the real map button: '+glow);
 await page.click('#bwTutHintBtn');const hint=await ev("$('bwTutHint').hidden?'':$('bwTutHint').textContent");
 check('T9',hint.length>5,'manual HINT shows contextual hint: '+hint);
 await page.click('#bwTutSkipBtn');await frames(1);
 check('T10',await ev("__bwTut.progress.step==='b1-gate' && __bwTut.engine.state.skipped.has('b1-map')"),'SKIP button skips the map step');
 await ev("__bwTut.replayPhase('bay1');__bwTut.engine.skipStep();__bwTut.engine.skipStep()");
 check('T11',await ev("__bwTut.progress.step==='b1-map' && __bwTut.facility.bay===1"),'Replay bay returns to Bay 1 checkpoint (look/walk skipped to reach map step again)');
 await frames(4);
 const mapBtn=await ev("$('mapToggle').offsetParent!==null?'#mapToggle':'#mini'");await page.click(mapBtn);
 const m=await ev("JSON.stringify({s:__bwTut.progress.step,map:mapOn,area:$('mapArea').textContent})");
 await ev("if(mapOn)toggleAtlas()");await frames(2);
 check('T12',JSON.parse(m).s==='b1-gate','real '+mapBtn+' click completes UI objective; map shows '+m);
 await page.click('#bwTutSkipBtn');await frames(1);
 await page.keyboard.press('Space');let jumped=false;for(let i=0;i<20&&!jumped;i++){await ev("for(let j=0;j<3;j++)update(.04)");jumped=await ev("__bwTut.progress.step!=='b2-jump'")}
 check('T13',jumped&&await ev("__bwTut.progress.step==='b2-pad' && __bwTut.facility.bay===2"),'skipping the Bay 1 door step moved the player to the Bay 2 checkpoint; real Space bounce completes the jump step (result-based)');
 const scenery=await frames(2);check('T14',scenery===0,'route chevrons/target re-render after step change, gl ok, target '+await ev("JSON.stringify(__bwTut.target)"));
 if(SHOT){await page.screenshot({path:SHOT+'/bw_tut_02_'+W+'x'+H+'.png'});console.log('INFO screenshot '+SHOT+'/bw_tut_02_'+W+'x'+H+'.png')}
 await page.click('#bwTutMenuBtn');const sheet=await ev("[...document.querySelectorAll('#bwTutSheet button')].map(b=>b.id+':'+Math.round(b.getBoundingClientRect().height)).join(',')");
 check('T15',/bwTutEnterBw/.test(sheet)&&/bwTutDiscard/.test(sheet)&&/bwTutRestart/.test(sheet)&&sheet.split(',').every(x=>+x.split(':')[1]>=44)&&await ev("!playing"),'menu sheet pauses play: '+sheet);
 await page.click('#bwTutEnterBw');
 check('T16',await ev("!__ebm.training.state.active && !playing && $('overlay').style.display==='flex' && $('bwTutCard').hidden && !document.body.classList.contains('bw-training') && region()!=='Training Facility' && !__bwTut.facility.on && __ebm.training.state.audit.unchanged===true"),'Leave (keep) closes HUD, returns to title, audit unchanged');
 check('T17',(await ev(snap))===before,'non-training saves byte-identical after first session');
 await page.click('#trainingLaunch');await frames(2);
 check('T18',await ev("__ebm.training.state.active && __bwTut.progress.step==='b2-pad' && __bwTut.facility.recovered===null && __bwTut.facility.bay===2"),'re-entry resumes checkpoint (Bay 2, b2-pad): '+await ev("JSON.stringify(__bwTut.facility)"));
 await ev("__bwTut.leave()");
 await ev("(()=>{const a=JSON.parse(localStorage.getItem('ebm-blackwater-03-training'));a.tutorial.step='bogus-step';a.tutorial.done.push('zz-unknown');localStorage.setItem('ebm-blackwater-03-training',JSON.stringify(a))})()");
 await page.click('#trainingLaunch');await frames(1);
 check('T19',await ev("__ebm.training.state.active && ['step','ids'].includes(__bwTut.facility.recovered) && __bwTut.progress.step==='b2-pad' && !__bwTut.engine.state.done.has('zz-unknown')"),'corrupt/unknown step ids recover to first unfinished step: '+await ev("__bwTut.facility.recovered"));
 await page.click('#bwTutMenuBtn');await page.click('#bwTutRestart');await page.click('#bwTutRestartYes');await frames(1);
 check('T20',await ev("__ebm.training.state.active && playing && __bwTut.progress.step==='b1-look' && __bwTut.facility.bay===1 && $('bwTutSheet').hidden"),'Restart (confirmed) erases training progress and respawns in Bay 1');
 await page.click('#bwTutMenuBtn');await page.click('#bwTutDiscard');await page.click('#bwTutDiscardYes');
 check('T21',await ev("!__ebm.training.state.active && localStorage.getItem('ebm-blackwater-03-training')===null"),'Leave + erase removes only the training key');
 check('T22',(await ev(snap))===before,'non-training saves byte-identical after restart/discard');
 await ev("$('sandbox').checked=false");await page.click('#start');await frames(1);
 await page.click('#menu');await page.click('#trainingMenuBtn');const preMain=await ev(snap);await frames(2);
 check('T23',await ev("__ebm.training.state.active && __ebm.training.state.fromTitle===false && $('panel').style.display==='none' && __bwTut.facility.on && inv.wood===0"),'game-menu Training button enters facility from a running game (fresh isolated world)');
 await page.click('#bwTutMenuBtn');await page.click('#bwTutEnterBw');await frames(2);
 check('T24',await ev("!__ebm.training.state.active && playing && sandbox===false && inv.wood===7 && story.flags.bwTut02Fixture===true && region()!=='Training Facility' && p.z<200 && gl.getError()===0"),'Leave resumes the original survival game, no inventory transfer, back in the main world');
 await ev("playing=false;$('overlay').style.display='flex'");
 const endSnap=await ev(snap);check('T25',endSnap===preMain&&JSON.parse(endSnap)['ebm-blackwater-03-sandbox']===b['ebm-blackwater-03-sandbox'],'pause-menu session: all non-training saves byte-identical from the moment training was entered (the normal pre-entry saveActiveSession of the running game is the only main write) to after Leave/resume');
 check('T26',errors.length===0,'page errors: '+errors.length+(errors.length?' '+errors.slice(0,3).join(' | '):''));
 check('T27',consoleErr.length===0,'console errors: '+consoleErr.length+(consoleErr.length?' '+consoleErr.slice(0,3).join(' | '):''));
 console.log('SUMMARY pass='+pass+' fail='+fail+' wall='+((Date.now()-t0)/1000).toFixed(1)+'s');
 await browser.close();clearTimeout(HARD);process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
