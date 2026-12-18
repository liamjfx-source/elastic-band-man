// BW-TUT-02 / BW-TUT-03 — guidance UI: objective card + progress + checklist, direction arrow, on-target pulse /
// off-screen edge cue, real-button glow, hint toast/button, prominent PLAY TUTORIAL main-menu button, game-menu entry,
// Bay 1 completion banner, and in-training Leave / Restart / Skip / Replay controls. Mobile-first: >=44 px targets,
// icon + text (never colour alone), no strobing (one slow pulse, disabled for prefers-reduced-motion), never covers controls.
const BW_GUIDE_CSS='body.bw-training #missionTracker,body.bw-training #zone,body.bw-training #hint{display:none!important}'+
/* Compact guidance card: short instruction + ≥44px actions; checklist stays collapsed unless opened. */
'#bwTutCard{position:absolute;z-index:2;left:max(8px,env(safe-area-inset-left));top:max(72px,env(safe-area-inset-top) + 56px);width:min(220px,calc(100vw - 148px));max-height:min(42vh,280px);overflow:auto;box-sizing:border-box;background:#071312f0;border:2px solid #f2c14e;border-radius:10px;padding:6px 8px;color:#fff8e6;font:13px/1.25 system-ui,sans-serif;box-shadow:0 3px 12px #000a;pointer-events:none}'+
'#bwTutCard[hidden],#bwTutSheet[hidden],#bwTutPulse[hidden],#bwTutEdge[hidden]{display:none!important}'+
'#bwTutHead{pointer-events:auto;display:flex;align-items:center;gap:6px;width:100%;min-height:40px;padding:0;background:none;border:0;color:inherit;text-align:left;font:inherit;touch-action:manipulation}'+
'#bwTutBay{flex:none;background:#f2c14e;color:#111;border-radius:6px;padding:2px 6px;font:800 11px system-ui}'+
'#bwTutTitle{flex:1;min-width:0;font-weight:800;font-size:13px;line-height:1.15;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#bwTutArrow{flex:none;width:28px;height:28px;transition:transform .12s linear}'+
'#bwTutStep{font-size:11px;color:#cfe3dc;margin:1px 0 2px}#bwTutDots{letter-spacing:1px}'+
'#bwTutText{font-size:14px;font-weight:700;line-height:1.2;margin:2px 0 4px;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}'+
'#bwTutHint{font-size:12px;color:#111;background:#ffe28a;border-radius:6px;padding:4px 6px;margin:0 0 4px}#bwTutHint[hidden],#bwTutList[hidden]{display:none}'+
'#bwTutList{list-style:none;margin:0 0 4px;padding:0;font-size:12px;display:grid;gap:1px;max-height:7.5em;overflow:auto}#bwTutList li.done{color:#a9e6b0}#bwTutList li.active{color:#ffe28a;font-weight:700}#bwTutList li.skipped{color:#b9c4c0}'+
'#bwTutBtns{display:flex;gap:5px;pointer-events:auto}#bwTutBtns button,#bwTutSheet button{min-height:44px;min-width:44px;padding:5px 8px;font:800 12px system-ui;border-radius:8px;touch-action:manipulation;background:#14302c;color:#fff;border:2px solid #9fd8c8}'+
'#bwTutBtns button{flex:1}#bwTutBtns button.bw-offer{background:#f2c14e;color:#111;border-color:#fff}'+
'#bwTutPulse{position:absolute;z-index:1;width:48px;height:48px;margin:-24px 0 0 -24px;border:3px solid #ffd257;border-radius:50%;pointer-events:none;box-shadow:0 0 0 2px #000a;animation:bwTutPulse 2.4s ease-in-out infinite}'+
'#bwTutPulse b{position:absolute;left:50%;top:100%;transform:translateX(-50%);margin-top:3px;background:#071312e8;color:#ffd257;font:800 10px system-ui;padding:2px 4px;border-radius:4px;white-space:nowrap}'+
'#bwTutEdge{position:absolute;z-index:1;width:44px;height:44px;margin:-22px 0 0 -22px;pointer-events:none;filter:drop-shadow(0 2px 3px #000)}'+
'@keyframes bwTutPulse{0%,100%{transform:scale(.85);opacity:.95}50%{transform:scale(1.1);opacity:.6}}'+
'.bw-tut-glow{outline:4px solid #ffd257!important;outline-offset:2px;box-shadow:0 0 0 7px #0009!important;animation:bwTutGlow 2.4s ease-in-out infinite}@keyframes bwTutGlow{50%{outline-color:#fff4c2}}'+
'@media (prefers-reduced-motion:reduce){#bwTutPulse,.bw-tut-glow{animation:none}#bwTutArrow{transition:none}}'+
'#bwTutSheet{position:absolute;inset:0;z-index:5;display:flex;align-items:center;justify-content:center;background:#000b;padding:12px}'+
'#bwTutSheet>div{width:min(340px,100%);max-height:100%;overflow:auto;background:#0b1a18;border:2px solid #f2c14e;border-radius:12px;padding:10px;display:grid;gap:7px;color:#fff8e6;font:14px/1.3 system-ui}'+
'#bwTutSheet h3{margin:0;font-size:16px}#bwTutSheet p{margin:0;font-size:13px;color:#d8e6e0}#bwTutSheet button.bw-danger{border-color:#ff9a7a;background:#3a1712}#bwTutSheet button.bw-primary{background:#f2c14e;color:#111;border-color:#fff}'+
'#trainingLaunch{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:48px;min-width:190px;padding:10px 20px;margin:8px 4px 0;background:#f2c14e;color:#111;border:2px solid #fff8e6;border-radius:10px;font:900 15px/1.1 system-ui,sans-serif;letter-spacing:.08em;box-shadow:0 4px 16px #000b;cursor:pointer;touch-action:manipulation}'+
'#trainingLaunch:active{background:#ffe28a}#bwTrainingMenu{margin-top:8px}#bwTrainingMenu button{width:100%;min-height:44px}'+
'@media (max-width:430px){#bwTutCard{top:max(68px,env(safe-area-inset-top) + 48px);width:min(200px,calc(100vw - 132px));max-height:min(36vh,220px);padding:5px 7px}#bwTutStep{display:none}#bwTutText{font-size:13px;-webkit-line-clamp:2}#bwTutBtns button{font-size:11px;padding:4px 6px}}'+
'@media (max-height:500px){#bwTutCard{top:max(52px,env(safe-area-inset-top) + 36px);width:min(240px,38vw);max-height:min(48vh,200px);padding:4px 6px}#bwTutText{font-size:13px;margin-bottom:2px;-webkit-line-clamp:2}#bwTutHint{font-size:11px;padding:3px 5px}#bwTutStep{display:none}#trainingLaunch{min-height:44px;padding:8px 16px;margin-top:6px;font-size:14px}}';
const bwGuide={ready:false,shown:false,lastPos:0,version:-1,hintShown:null,sheetWasPlaying:false,el:{}};
const BW_TUT_ARROW='<svg viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="16" fill="#071312" stroke="#ffd257" stroke-width="2"/><path d="M17 5 L26 22 L17 18 L8 22 Z" fill="#ffd257" stroke="#000" stroke-width="1.2"/></svg>';
function bwGuidanceTouch(){try{return matchMedia('(hover:none)').matches||navigator.maxTouchPoints>0}catch(e){return true}}
function bwGuidanceInit(){if(bwGuide.ready||typeof document==='undefined'||!document.body||!$('overlay'))return bwGuide.ready;
 const st=document.createElement('style');st.id='bwTutStyle';st.textContent=BW_GUIDE_CSS;document.head.append(st);
 const card=document.createElement('section');card.id='bwTutCard';card.hidden=true;card.setAttribute('aria-label','Training objective');
 card.innerHTML='<button type="button" id="bwTutHead" aria-expanded="false" aria-controls="bwTutList"><span id="bwTutBay">BAY 1</span><span id="bwTutTitle"></span><span id="bwTutArrow" title="Direction to goal">'+BW_TUT_ARROW+'</span></button>'+
  '<div id="bwTutStep"></div><div id="bwTutText" aria-live="polite"></div><ul id="bwTutList" hidden></ul><div id="bwTutHint" role="status" hidden></div>'+
  '<div id="bwTutBtns"><button type="button" id="bwTutHintBtn" aria-label="Show a hint">💡 HINT</button><button type="button" id="bwTutSkipBtn" aria-label="Skip this step">⏭ SKIP</button><button type="button" id="bwTutMenuBtn" aria-label="Training options: leave, restart, replay">☰ MENU</button></div>';
 const pulse=document.createElement('div');pulse.id='bwTutPulse';pulse.hidden=true;pulse.innerHTML='<b></b>';
 const edge=document.createElement('div');edge.id='bwTutEdge';edge.hidden=true;edge.innerHTML=BW_TUT_ARROW.replace('viewBox="0 0 34 34"','viewBox="0 0 34 34" width="44" height="44"');
 const sheet=document.createElement('div');sheet.id='bwTutSheet';sheet.hidden=true;sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-labelledby','bwTutSheetTitle');sheet.innerHTML='<div></div>';
 document.body.append(card,pulse,edge,sheet);
 const startBtn=$('start'),L=startBtn&&startBtn.parentNode;if(L){const b=document.createElement('button');b.type='button';b.id='trainingLaunch';b.textContent='▶ PLAY TUTORIAL';b.setAttribute('aria-label','Play interactive 3D Training Facility tutorial');b.title='Launch the interactive 3D Blackwater Training Facility. Your saves stay safe.';startBtn.after(b);b.addEventListener('click',()=>{if(!bwTraining.active)bwEnterTraining()})}
 const vo=$('viewOptions');if(vo){const d=document.createElement('div');d.id='bwTrainingMenu';d.innerHTML='<button type="button" id="trainingMenuBtn">🎯 Play 3D Training</button>';vo.after(d);
  $('trainingMenuBtn').addEventListener('click',()=>{if(bwTraining.active){$('panel').style.display='none';playing=true;bwGuidanceSheet('menu')}else bwEnterTraining()})}
 const menuBtn=$('menu');if(menuBtn)menuBtn.addEventListener('click',()=>{const b=$('trainingMenuBtn');if(b)b.textContent=bwTraining.active?'🚪 Training options':'🎯 Play 3D Training'});
 $('bwTutHead').addEventListener('click',()=>{const l=$('bwTutList');l.hidden=!l.hidden;$('bwTutHead').setAttribute('aria-expanded',String(!l.hidden))});
 $('bwTutHintBtn').addEventListener('click',()=>{if(bwFac.engine){bwFac.engine.requestHint();bwGuidanceRender(true)}});
 $('bwTutSkipBtn').addEventListener('click',()=>{if(!bwFac.engine)return;if(bwFac.engine.state.status!=='active'){bwGuidanceSheet(bwFac.engine.state.status==='complete'||bwFac.engine.state.status==='skipped'?'complete':'menu');return}bwTutSkipStep();bwGuidanceRender(true)});
 $('bwTutMenuBtn').addEventListener('click',()=>bwGuidanceSheet('menu'));
 for(const id of ['mapToggle','mini'])if($(id))$(id).addEventListener('click',()=>bwTutEvent('map-open'));
 window.addEventListener('keydown',e=>{if(e.code==='KeyM'&&!e.repeat)bwTutEvent('map-open')});
 // Bag / Inventory open completes the Bay 4 bag objective (openInventory pauses playing).
 const wrapBag=()=>{if(typeof openInventory!=='function'||openInventory.__bwTut)return;const orig=openInventory;const wrapped=function(){const before=$('inventory')&&$('inventory').open;orig.apply(this,arguments);if($('inventory')&&$('inventory').open&&!before)bwTutEvent('bag-open')};wrapped.__bwTut=true;openInventory=wrapped};
 wrapBag();
 bwGuide.ready=true;return true}
function bwGuidanceShow(on){if(!bwGuidanceInit())return;bwGuide.shown=!!on;document.body.classList.toggle('bw-training',!!on);
 $('bwTutCard').hidden=!on;$('bwTutPulse').hidden=true;$('bwTutEdge').hidden=true;bwGuidanceSheet(null);bwGuidanceGlow(null);bwGuide.version=-1;bwGuide.hintShown=null;if(on)bwGuidanceRender(true)}
function bwGuidanceChange(kind,info){if(!bwGuide.shown)return;bwGuidanceRender(false);
 if(kind==='phase'&&info&&info.phase==='bay1'&&info.kind==='done')bwGuidanceSheet('bay1-done');
 if(kind==='course-complete'||kind==='course-skipped')bwGuidanceSheet('complete')}
function bwGuidanceGlow(ids){for(const e of document.querySelectorAll('.bw-tut-glow'))if(!ids||!ids.includes(e.id))e.classList.remove('bw-tut-glow');
 if(ids){const vis=ids.map(id=>$(id)).filter(e=>e&&e.offsetParent!==null);const pick=vis[0];if(pick)pick.classList.add('bw-tut-glow')}}
function bwGuidanceRender(force){if(!bwGuide.ready||!bwGuide.shown||!bwFac.engine)return;const e=bwFac.engine;
 if(!force&&e.state.version===bwGuide.version&&!bwFac.dirty)return;bwGuide.version=e.state.version;bwFac.dirty=false;
 const pr=e.progress(),s=e.current(),ph=e.phase(),bay=BW_FAC_BAYS[(s?s.bay:6)-1];
 $('bwTutBay').textContent='BAY '+bay.bay;
 if(!s){$('bwTutTitle').textContent='Training complete!';$('bwTutStep').textContent='All '+pr.total+' steps · '+pr.done+' done';
  $('bwTutText').textContent='Great work! Enter Blackwater or replay any bay. Your saves stayed safe.';$('bwTutHint').hidden=true;$('bwTutList').replaceChildren();
  $('bwTutSkipBtn').textContent='🏁 FINISH';$('bwTutSkipBtn').setAttribute('aria-label','Finish training and Enter Blackwater');bwGuidanceGlow(null);return}
 $('bwTutSkipBtn').textContent='⏭ SKIP';$('bwTutSkipBtn').setAttribute('aria-label','Skip this step');
 $('bwTutTitle').textContent=bay.name;
 $('bwTutStep').innerHTML='';const dots=document.createElement('span');dots.id='bwTutDots';dots.textContent=pr.checklist.map(c=>c.state==='done'?'●':c.state==='skipped'?'◌':c.state==='active'?'◉':'○').join('');
 $('bwTutStep').append('Step '+pr.stepInPhase+' of '+pr.stepsInPhase+' · '+pr.done+'/'+pr.total+' total  ',dots);
 $('bwTutText').textContent=(bwGuidanceTouch()?s.text:s.keys||s.text);
 const list=$('bwTutList');list.replaceChildren(...pr.checklist.map(c=>{const li=document.createElement('li');li.className=c.state;li.textContent=(c.state==='done'?'✓ ':c.state==='skipped'?'↷ ':c.state==='active'?'▶ ':'○ ')+c.title+(c.state==='skipped'?' (skipped)':'');return li}));
 const h=e.hint();$('bwTutHint').hidden=!h;if(h)$('bwTutHint').textContent='💡 '+h.text;
 $('bwTutSkipBtn').classList.toggle('bw-offer',!!(h&&h.offerSkip));
 const glowIds=s.target&&s.target.type==='ui'?s.target.el:(s.id==='b1-run'?['runToggle']:null);
 bwGuidanceGlow(glowIds)}
// Position-only refresh: card arrow rotation, on-target pulse or off-screen edge arrow.
function bwGuidanceFrame(force){if(!bwGuide.ready||!bwGuide.shown)return;const t0=typeof performance!=='undefined'?performance.now():0;
 bwGuidanceRender(false);if(!force&&t0-bwGuide.lastPos<50)return;bwGuide.lastPos=t0;
 const t=bwTutTarget(),arrow=$('bwTutArrow'),pulse=$('bwTutPulse'),edge=$('bwTutEdge');
 if(!t||t.kind!=='spot'){arrow.style.visibility='hidden';pulse.hidden=true;edge.hidden=true;return}
 const pts=bwFacilityRoute(p.x,p.z,t.x,t.z),nx=pts[1]||t;
 const rel=bwTutAngle(Math.atan2(nx.x-p.x,-(nx.z-p.z))-yaw);arrow.style.visibility='visible';arrow.style.transform='rotate('+rel.toFixed(3)+'rad)';
 const W=innerWidth,H=innerHeight,s=typeof project==='function'?project(t.x,.6,t.z):null,m=34;
 if(s&&s.x>m&&s.x<W-m&&s.y>m&&s.y<H-m){pulse.hidden=false;edge.hidden=true;pulse.style.left=s.x.toFixed(1)+'px';pulse.style.top=s.y.toFixed(1)+'px';pulse.firstChild.textContent='★ '+t.label;return}
 pulse.hidden=true;edge.hidden=false;const ang=bwTutAngle(Math.atan2(t.x-p.x,-(t.z-p.z))-yaw),dx=Math.sin(ang),dy=-Math.cos(ang);
 const k=Math.min((W/2-30)/Math.max(.001,Math.abs(dx)),(H/2-30)/Math.max(.001,Math.abs(dy)));
 edge.style.left=(W/2+dx*k).toFixed(1)+'px';edge.style.top=(H/2+dy*k).toFixed(1)+'px';edge.style.transform='rotate('+ang.toFixed(3)+'rad)'}
// Options / confirm sheet. Leave keeps progress by default; discard is a separate, explicit choice.
function bwGuidanceSheet(kind){if(!bwGuide.ready)return;const sh=$('bwTutSheet');
 if(!kind){if(!sh.hidden&&bwGuide.sheetWasPlaying&&bwTraining.active)playing=true;sh.hidden=true;bwGuide.sheetWasPlaying=false;return}
 if(sh.hidden){bwGuide.sheetWasPlaying=playing;if(typeof stopInput==='function')stopInput();playing=false}
 const box=sh.firstChild,e=bwFac.engine,done=e&&e.state.status!=='active';
 const B=(id,label,cls,fn)=>{const b=document.createElement('button');b.type='button';b.id=id;b.textContent=label;if(cls)b.className=cls;b.addEventListener('click',fn);return b};
 const head=(t,p)=>{const h=document.createElement('h3');h.id='bwTutSheetTitle';h.textContent=t;const q=document.createElement('p');q.textContent=p;return [h,q]};
 if(kind==='bay1-done')box.replaceChildren(...head('🎉 Bay 1 Complete — Awakening!','You mastered camera look, movement, sprinting, healing bands, and the facility map. Your Blackwater saves stay untouched.'),
  B('bwTutNextBay','▶ Continue to Bay 2 (Traversal)','bw-primary',()=>bwGuidanceSheet(null)),
  B('bwTutEnterFromBay1','🏁 Leave Training & Enter Blackwater','',()=>{bwGuidanceSheet(null);bwTutLeave({resume:true})}),
  B('bwTutReplayBay1','🔁 Replay Bay 1','',()=>{bwGuidanceSheet(null);bwTutReplayPhase('bay1')}));
 else if(kind==='complete')box.replaceChildren(...head('🏁 Training complete — Enter Blackwater','You finished the Training Facility. Nothing was written to your Blackwater survival or sandbox saves. Use the map gold marker, mission tracker, and Field Guide out in the world. Replay training any time from the title or MENU.'),
  B('bwTutEnterComplete','🏁 Enter Blackwater','bw-primary',()=>{bwGuidanceSheet(null);bwTutLeave({resume:true})}),
  B('bwTutReplayFromComplete','⏮ Replay whole training','',()=>{bwGuidanceSheet(null);bwTutReplayAll()}),
  B('bwTutReplayBayComplete','🔁 Replay this bay','',()=>{bwGuidanceSheet(null);bwTutReplayPhase()}),
  B('bwTutStayComplete','✖ Stay in training a moment','',()=>bwGuidanceSheet(null)));
 else if(kind==='menu')box.replaceChildren(...head(done?'Training complete':'Training options','Your Blackwater saves are never changed by training.'),
  B('bwTutEnterBw',done?'🏁 Enter Blackwater':'🚪 Leave training (keep progress)','bw-primary',()=>{bwGuidanceSheet(null);bwTutLeave(done?{resume:true}:{})}),
  B('bwTutReplayBay','🔁 Replay this bay','',()=>{bwGuidanceSheet(null);bwTutReplayPhase()}),
  B('bwTutReplayAll','⏮ Replay whole training','',()=>{bwGuidanceSheet(null);bwTutReplayAll()}),
  B('bwTutSkipAll','⏩ Skip training · go to Blackwater','',()=>bwGuidanceSheet('skip')),
  B('bwTutRestart','♻ Restart training (erase progress)','bw-danger',()=>bwGuidanceSheet('restart')),
  B('bwTutDiscard','🗑 Leave and erase training progress','bw-danger',()=>bwGuidanceSheet('discard')),
  B('bwTutClose','✖ Back to training','',()=>bwGuidanceSheet(null)));
 else if(kind==='restart')box.replaceChildren(...head('Restart training?','Training progress will be erased. Your Blackwater saves stay safe.'),
  B('bwTutRestartYes','♻ Yes, restart','bw-danger',()=>{bwGuidanceSheet(null);bwTutRestart()}),B('bwTutNo','✖ No, go back','bw-primary',()=>bwGuidanceSheet('menu')));
 else if(kind==='discard')box.replaceChildren(...head('Erase training progress?','You will leave training. Your Blackwater saves stay safe.'),
  B('bwTutDiscardYes','🗑 Yes, erase and leave','bw-danger',()=>{bwGuidanceSheet(null);bwTutLeave({discard:true})}),B('bwTutNo','✖ No, go back','bw-primary',()=>bwGuidanceSheet('menu')));
 else if(kind==='skip')box.replaceChildren(...head('Skip training?','You can replay training any time from the title or game menu.'),
  B('bwTutSkipYes','⏩ Yes, go to Blackwater','bw-primary',()=>{bwGuidanceSheet(null);bwTutSkipTraining()}),B('bwTutNo','✖ No, go back','',()=>bwGuidanceSheet('menu')));
 sh.hidden=false;const first=box.querySelector('button');if(first&&first.focus)first.focus()}
if(typeof document!=='undefined')setTimeout(()=>{try{bwGuidanceInit()}catch(e){}},0);
if(typeof location!=='undefined'&&typeof URLSearchParams!=='undefined'&&new URLSearchParams(location.search).has('test'))window.__bwTut={
 get engine(){return bwFac.engine},get progress(){return bwFac.engine?bwFac.engine.progress():null},get target(){return bwTutTarget()},
 get facility(){return {on:bwFacilityOn(),bay:bwFacilityBayAt(p.x,p.z),spawns:bwFac.spawns,recovered:bwFac.loadRecovered,limits:bwFacilityLimits(),bandsCollected:bwFac.bandsCollected}},
 frame:()=>bwGuidanceFrame(true),sheet:bwGuidanceSheet,leave:bwTutLeave,skipStep:bwTutSkipStep,replayPhase:bwTutReplayPhase,replayAll:bwTutReplayAll,restart:bwTutRestart,event:bwTutEvent,
 anchors:BW_FAC_ANCHORS,bays:BW_FAC_BAYS,route:bwFacilityRoute,blocked:bwFacilityBlocked};
