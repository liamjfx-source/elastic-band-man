// BW-TUT-01 bounded browser smoke: real assembled docs/Blackwater.html?test, headless Chrome + SwiftShader, disposable context.
// Run: python3 assemble.py, serve the repo root, then
//   GAME_URL=http://127.0.0.1:3521/docs/Blackwater.html PLAYWRIGHT_MODULE=<path to playwright> node tests/bw_tut_01_browser.cjs [width height]
// Seeds real survival+sandbox saves through the game, runs a full training session (autosave, death, Erase Save,
// raw Storage attacks, reset, exit, title sandbox selection + checkbox flips, real paused-menu entry/exit +
// immediate pagehide, map/inventory overlay closure, sessionStorage non-interference, post-exit localStorage ops,
// and corrupt training payload recovery) and proves every non-training localStorage key is byte-identical.
'use strict';
const { chromium } = require(process.env.PLAYWRIGHT_MODULE||'playwright');
const URL0=process.env.GAME_URL||'http://127.0.0.1:3521/docs/Blackwater.html';
const W=+(process.argv[2]||390),H=+(process.argv[3]||844);
let pass=0,fail=0;const check=(id,okv,msg)=>{okv?pass++:fail++;console.log((okv?'PASS ':'FAIL ')+id+' '+msg)};
const HARD=setTimeout(()=>{console.error('HARD TIMEOUT 400 s');process.exit(2)},400000);
(async()=>{
 const t0=Date.now();
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const ctx=await browser.newContext({viewport:{width:W,height:H},hasTouch:true,isMobile:true});const page=await ctx.newPage();
 const errors=[],consoleErr=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')consoleErr.push(m.text())});
 await page.addInitScript("const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>cb.name==='tick'?0:raf(cb);");
 await page.goto(URL0+'?test');await page.waitForSelector('#start',{timeout:120000});
 await page.waitForFunction("__ebm.modular.ready && meshyPlayer.ready && meshyCabin.ready && bwAssets.size + bwErrors.size >= bwFiles.size",null,{timeout:180000});
 const ev=s=>page.evaluate(s);
 console.log('INFO load '+((Date.now()-t0)/1000).toFixed(1)+' s viewport '+W+'x'+H+' SwiftShader');
 check('S0',await ev("!!__ebm.training && __ebm.training.state.active===false && __ebm.training.state.key==='ebm-blackwater-03-survival' && !Object.keys(localStorage).some(k=>k.startsWith('ebm-blackwater-03-'))"),'training API present, inactive, disposable profile has no Blackwater saves (pre-existing keys: '+await ev("Object.keys(localStorage).join(',')||'none'")+')');
 // Real fixtures from the real game: survival then sandbox session, back to title.
 await ev("$('sandbox').checked=false");await page.click('#start');
 await ev("quality=.65;now=15;update(0);render();inv.wood=7;inv.metal=3;xp.wood=40;story.flags.bwTutFixture=true;saveWorld();playing=false;$('overlay').style.display='flex'");
 await ev("$('sandbox').checked=true");await page.click('#start');
 await ev("update(0);inv.wood=41;saveWorld();playing=false;$('overlay').style.display='flex';$('sandbox').checked=false;sandbox=false");
 const snap="JSON.stringify(Object.fromEntries(Object.keys(localStorage).sort().filter(k=>k!=='ebm-blackwater-03-training').map(k=>[k,localStorage.getItem(k)])))";
 const before=await ev(snap);const b=JSON.parse(before);
 check('S1',!!b['ebm-blackwater-03-survival']&&!!b['ebm-blackwater-03-sandbox'],'real survival ('+b['ebm-blackwater-03-survival'].length+' B) and sandbox ('+b['ebm-blackwater-03-sandbox'].length+' B) fixtures written by the game');
 check('S2',await ev("__ebm.training.enter()===true && playing && __ebm.training.state.active && sandbox===false && inv.wood===0 && __ebm.training.state.key==='ebm-blackwater-03-training'"),'enter training: fresh isolated world on training key');
 const tr=Date.now();
 await ev("for(let i=0;i<10;i++)render();inv.wood=99;story.flags.trainingOnly=true;saveWorld();for(let i=0;i<3125;i++)update(.04)");
 console.log('INFO 125 s of update() incl. 12 autosave ticks in '+((Date.now()-tr)/1000).toFixed(1)+' s');
 check('S3',await ev("gl.getError()===0"),'training frames rendered with gl.getError()===0');
 await ev("saveActiveSession();p.hp=0;finish(false)");await page.click('#start');
 check('S4',await ev("playing&&__ebm.training.state.active&&inv.wood===99&&p.hp===100"),'death + Play Again stays in training checkpoint');
 await ev("playing=false;$('overlay').style.display='flex';window.confirm=()=>true;$('sandbox').checked=false");await page.click('#newWorld');
 await ev("$('sandbox').checked=true");await page.click('#newWorld');await ev("$('sandbox').checked=false;$('start').click()");
 await ev("localStorage.setItem('ebm-blackwater-03-survival','HACK');localStorage.removeItem('ebm-blackwater-03-sandbox');localStorage.clear()");
 check('S5',await ev("__ebm.training.state.rejected.length>=5 && /Training is active/.test($('intro').textContent)"),'real Erase Save buttons and raw Storage writes refused: '+await ev("__ebm.training.state.rejected.map(r=>r.op+':'+r.key).join(', ')"));
 await ev("__ebm.training.reset();saveWorld()");
 const audit=await ev("JSON.stringify(__ebm.training.exit())");
 const after=await ev(snap);
 check('S6',after===before,'all non-training localStorage keys byte-identical after full training session ('+Object.keys(b).join(', ')+')');
 check('S7',JSON.parse(audit).unchanged===true,'runtime exit audit '+audit);
 await ev("$('sandbox').checked=false");
 check('S8',await ev("__ebm.training.exit({resume:true})===null"),'exit when inactive is a no-op');
 await ev("__ebm.training.enter()");await ev("__ebm.training.exit({resume:true})");await ev("update(0);render()");
 check('S9',await ev("playing&&!__ebm.training.state.active&&sandbox===false&&inv.wood===7&&story.flags.bwTutFixture===true&&!story.flags.trainingOnly&&gl.getError()===0"),'complete/skip resumes the existing survival save with no training leakage');
 check('S10',(await ev("localStorage.getItem('ebm-blackwater-03-survival')"))===b['ebm-blackwater-03-survival'],'survival bytes unchanged at resume');

 // S11 (Fix 1): Title sandbox selected before Start + checkbox flipped during training
 await ev("playing=false;$('overlay').style.display='flex';sandbox=false;$('sandbox').checked=true");
 await ev("__ebm.training.enter()");
 const s11Enter=await ev("__ebm.training.state.fromTitle===true && __ebm.training.state.titleSandbox===true && __ebm.training.state.activeSandbox===false && __ebm.training.state.resumeSandbox===true && sandbox===false");
 await ev("$('sandbox').checked=false"); // flip during training
 await ev("__ebm.training.exit({resume:true});update(0)");
 const s11Exit=await ev("playing && !__ebm.training.state.active && sandbox===true && $('sandbox').checked===true && inv.wood===41");
 check('S11',s11Enter&&s11Exit&&((await ev(snap))===before),'Fix(1) title sandbox before Start + checkbox flip during training restores checkbox and resumes Sandbox');

 // S12 (Fix 2): Real paused menu entry and exit-without-resume + immediate pagehide
 await ev("playing=false;$('overlay').style.display='flex';$('sandbox').checked=false");
 await page.click('#start');
 await page.click('#menu');
 const pausedOpen1=await ev("!playing && $('panel').style.display==='flex'");
 await ev("__ebm.training.enter()");
 const pausedClosed1=await ev("playing && __ebm.training.state.active && $('panel').style.display==='none' && __ebm.training.state.fromTitle===false && __ebm.training.state.activeSandbox===false");
 await ev("inv.wood=77");
 await page.click('#menu');
 const pausedOpen2=await ev("!playing && $('panel').style.display==='flex'");
 await ev("__ebm.training.exit()");
 const pausedClosed2=await ev("!playing && !__ebm.training.state.active && $('panel').style.display==='none' && inv.wood===0");
 await ev("window.dispatchEvent(new Event('pagehide'))");
 check('S12',pausedOpen1&&pausedClosed1&&pausedOpen2&&pausedClosed2&&((await ev(snap))===before),'Fix(2) real paused menu entry/exit closes #panel and immediate pagehide cannot overwrite main save');

 // S13 (Fix 2): Real Map, Inventory & StoryDialog overlays closed on exit-without-resume + immediate pagehide
 await ev("__ebm.training.enter()");
 await page.click('#mini');
 const mapOpened=await ev("mapOn===true && $('atlas').open===true && !playing");
 await ev("__ebm.training.exit();window.dispatchEvent(new Event('pagehide'))");
 const mapClosed=await ev("!mapOn && !$('atlas').open && !playing");
 await ev("__ebm.training.enter()");
 await page.keyboard.press('KeyI');
 const invOpened=await ev("$('inventory').open===true && !playing");
 await ev("__ebm.training.exit();window.dispatchEvent(new Event('pagehide'))");
 const invClosed=await ev("!$('inventory').open && !playing");
 await ev("__ebm.training.enter();storyOpen('journal')");
 const dlgOpened=await ev("$('storyDialog').open===true && !playing");
 await ev("__ebm.training.exit();window.dispatchEvent(new Event('pagehide'))");
 const dlgClosed=await ev("!$('storyDialog').open && !playing");
 check('S13',mapOpened&&mapClosed&&invOpened&&invClosed&&dlgOpened&&dlgClosed&&((await ev(snap))===before),'Fix(2) real Map, Inventory and StoryDialog overlays closed on exit and immediate pagehide leaves main saves byte-identical');

 // S14 (Fix 3): sessionStorage untouched during training, normal localStorage works after exit, corrupt training handled safely
 await ev("__ebm.training.enter()");
 const ssOk=await ev("(()=>{sessionStorage.setItem('ebm-blackwater-03-survival','ss-ok');const v=sessionStorage.getItem('ebm-blackwater-03-survival');sessionStorage.clear();return v==='ss-ok'&&sessionStorage.length===0})()");
 await ev("__ebm.training.exit()");
 const lsPostOk=await ev("(()=>{localStorage.setItem('ebm-browser-post-exit','ok');const v=localStorage.getItem('ebm-browser-post-exit');localStorage.removeItem('ebm-browser-post-exit');return v==='ok'&&localStorage.getItem('ebm-browser-post-exit')===null})()");
 await ev("localStorage.setItem('ebm-blackwater-03-training','{corrupt')");
 const corruptOk=await ev("__ebm.training.enter()===true && __ebm.training.state.corruptCount>=1 && inv.wood===0 && playing===true");
 await ev("__ebm.training.exit()");
 check('S14',ssOk&&lsPostOk&&corruptOk&&((await ev(snap))===before),'Fix(3) sessionStorage unblocked, post-exit localStorage normal, corrupt training payload recovered safely');

 check('S15',errors.length===0,'page errors: '+errors.length+(errors.length?' '+errors.slice(0,3).join(' | '):''));
 check('S16',consoleErr.length===0,'console errors: '+consoleErr.length+(consoleErr.length?' '+consoleErr.slice(0,3).join(' | '):''));
 if(process.env.SCREENSHOT_DIR)await page.screenshot({path:process.env.SCREENSHOT_DIR+'/bw-tut-01-resume-'+W+'x'+H+'.png'});
 await browser.close();clearTimeout(HARD);
 console.log('SUMMARY pass='+pass+' fail='+fail+' wall='+((Date.now()-t0)/1000).toFixed(1)+'s');process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(3)});
