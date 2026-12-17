// BW-TUT-01 bounded browser smoke: real assembled docs/Blackwater.html?test, headless Chrome + SwiftShader, disposable context.
// Run: python3 assemble.py, serve the repo root, then
//   GAME_URL=http://127.0.0.1:3521/docs/Blackwater.html PLAYWRIGHT_MODULE=<path to playwright> node tests/bw_tut_01_browser.cjs [width height]
// Seeds real survival+sandbox saves through the game, runs a full training session (autosave, death, Erase Save,
// raw Storage attacks, reset, exit) and proves every non-training localStorage key is byte-identical.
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
 await ev("update(0);inv.wood=41;saveWorld();playing=false;$('overlay').style.display='flex';$('sandbox').checked=false");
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
 check('S11',errors.length===0,'page errors: '+errors.length+(errors.length?' '+errors.slice(0,3).join(' | '):''));
 check('S12',consoleErr.length===0,'console errors: '+consoleErr.length+(consoleErr.length?' '+consoleErr.slice(0,3).join(' | '):''));
 if(process.env.SCREENSHOT_DIR)await page.screenshot({path:process.env.SCREENSHOT_DIR+'/bw-tut-01-resume-'+W+'x'+H+'.png'});
 await browser.close();clearTimeout(HARD);
 console.log('SUMMARY pass='+pass+' fail='+fail+' wall='+((Date.now()-t0)/1000).toFixed(1)+'s');process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(3)});
