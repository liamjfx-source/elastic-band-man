// BW-TUT-01 — Blackwater Training Facility isolation and lifecycle.
// Primary guard: every Blackwater save read/write/delete goes through bwSaveKey/bwSaveRead/bwSaveWrite/bwSaveRemove.
// While training is active the only writable save key is ebm-blackwater-03-training; survival, sandbox
// and any other ebm-blackwater-03-* key are refused by the scoped API (primary) AND by a best-effort
// localStorage-only Storage.prototype guard (defence in depth, never a security boundary).
// Main save payloads are unchanged byte-for-byte (no schema migration); only training payloads carry training:true.
const BW_SAVE_PREFIX='ebm-blackwater-03-',BW_TRAINING_KEY=BW_SAVE_PREFIX+'training';
const bwTraining={active:false,prevSandbox:false,fromTitle:false,titleSandbox:false,activeSandbox:false,resumeSandbox:false,entries:0,rejected:[],snapshot:null,audit:null,guarded:false,guardError:null,corruptCount:0};
function bwStore(){try{return typeof localStorage!=='undefined'?localStorage:null}catch(e){return null}}
function bwMainSaveKey(isSandbox){return BW_SAVE_PREFIX+(isSandbox?'sandbox':'survival')}
function bwSaveKey(isSandbox){return bwTraining.active?BW_TRAINING_KEY:bwMainSaveKey(isSandbox)}
function bwIsProtectedKey(key){key=String(key);return key.startsWith(BW_SAVE_PREFIX)&&key!==BW_TRAINING_KEY}
// Training may only touch its own key; normal play may never write the training key (it can still discard it).
function bwSaveAllowed(op,key){key=String(key);if(bwTraining.active)return !bwIsProtectedKey(key);return !(op==='set'&&key===BW_TRAINING_KEY)}
function bwReject(op,key){bwTraining.rejected.push({op,key:String(key)});if(bwTraining.rejected.length>20)bwTraining.rejected.shift();return false}
function bwIsPlainObj(v){return !!v&&typeof v==='object'&&!Array.isArray(v)}
// Training-only payload check so corrupt training saves fail cleanly before loadWorld mutates globals; main load path is untouched.
function bwValidateTrainingPayload(raw){
 if(typeof raw!=='string'||!raw)return false;
 try{
  const a=JSON.parse(raw);
  if(!bwIsPlainObj(a)||a.training!==true||a.sandbox!==false)return false;
  if(!bwIsPlainObj(a.inv)||!bwIsPlainObj(a.store)||!bwIsPlainObj(a.xp))return false;
  if(!Array.isArray(a.nodes)||!Array.isArray(a.structures))return false;
  if(!bwIsPlainObj(a.p)||!Number.isFinite(a.p.x)||!Number.isFinite(a.p.z)||!Number.isFinite(a.p.hp)||!Number.isFinite(a.p.bands))return false;
  if(a.furniture!=null&&!Array.isArray(a.furniture))return false;
  if(a.pickups!=null&&!Array.isArray(a.pickups))return false;
  if(a.discoveries!=null&&!Array.isArray(a.discoveries))return false;
  if(a.story!=null&&!bwIsPlainObj(a.story))return false;
  return true;
 }catch(e){return false}
}
function bwSaveWrite(key,value,storage=bwStore()){if(!bwSaveAllowed('set',key))return bwReject('set',key);if(!storage)return false;storage.setItem(key,value);return true}
function bwSaveRead(key,storage=bwStore()){
 if(!bwSaveAllowed('get',key)){bwReject('get',key);return null}
 const raw=storage?storage.getItem(key):null;
 if(raw!=null&&bwTraining.active&&String(key)===BW_TRAINING_KEY&&!bwValidateTrainingPayload(raw)){
  bwTraining.corruptCount++;return null;
 }
 return raw;
}
function bwSaveRemove(key,storage=bwStore()){if(!bwSaveAllowed('remove',key))return bwReject('remove',key);if(!storage)return false;storage.removeItem(key);return true}
// Payload tag: main saves get nothing extra (byte-identical schema); training saves are marked and never load as main.
function bwTrainingTag(){if(!bwTraining.active)return {};const tut=typeof bwTutorialSnapshot==='function'?bwTutorialSnapshot():null;return tut?{training:true,tutorial:tut}:{training:true}}
function bwSaveMatches(a){return !!a&&!!a.training===bwTraining.active}
function bwMethodWritable(obj,prop){
 if(!obj||Object.isFrozen(obj))return false;
 let cur=obj;
 while(cur){
  const d=Object.getOwnPropertyDescriptor(cur,prop);
  if(d)return typeof d.value==='function'&&!!d.writable;
  cur=Object.getPrototypeOf(cur);
 }
 return false;
}
// Defence in depth (not a security boundary): refuse protected-key writes on localStorage (never sessionStorage)
// while training is active. Validates writability up front and rolls back on any failure so partial init cannot occur.
function bwGuardStorage(proto=typeof Storage!=='undefined'?Storage.prototype:null,target=null){
 if(!proto){bwTraining.guarded=false;bwTraining.guardError='no-proto';return false}
 if(proto.__bwTrainingGuard){bwTraining.guarded=true;bwTraining.guardError=null;return true}
 if(!Object.isExtensible(proto)||!bwMethodWritable(proto,'setItem')||!bwMethodWritable(proto,'removeItem')||!bwMethodWritable(proto,'clear')){
  bwTraining.guarded=false;bwTraining.guardError='non-writable-proto';return false;
 }
 const set=proto.setItem,remove=proto.removeItem,clear=proto.clear;
 const isTarget=s=>{const ls=target||bwStore();return !!ls&&s===ls};
 const wSet=function(k,v){if(bwTraining.active&&isTarget(this)&&bwIsProtectedKey(k))return void bwReject('setItem',k);return set.call(this,k,v)};
 const wRem=function(k){if(bwTraining.active&&isTarget(this)&&bwIsProtectedKey(k))return void bwReject('removeItem',k);return remove.call(this,k)};
 const wClr=function(){if(bwTraining.active&&isTarget(this))return void bwReject('clear','*');return clear.call(this)};
 try{
  proto.setItem=wSet;proto.removeItem=wRem;proto.clear=wClr;
  if(proto.setItem!==wSet||proto.removeItem!==wRem||proto.clear!==wClr)throw Error('partial-install');
  Object.defineProperty(proto,'__bwTrainingGuard',{value:true});
  bwTraining.guarded=true;bwTraining.guardError=null;return true;
 }catch(e){
  try{proto.setItem=set}catch{}try{proto.removeItem=remove}catch{}try{proto.clear=clear}catch{}
  bwTraining.guarded=false;bwTraining.guardError=String(e&&e.message||e||'install-failed');return false;
 }
}
function bwProtectedSnapshot(storage=bwStore()){const out={};if(!storage)return out;
 for(let i=0;i<storage.length;i++){const k=storage.key(i);if(k!=null&&bwIsProtectedKey(k))out[k]=storage.getItem(k)}
 for(const k of [bwMainSaveKey(false),bwMainSaveKey(true)])if(!(k in out))out[k]=storage.getItem(k);return out}
function bwSnapshotDiff(a,b){return [...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>(a[k]??null)!==(b[k]??null)).sort()}
// Close every save-triggering overlay/dialog/panel and clear pending walk/attack/gesture/input state.
// Used on BOTH training entry and exit so pagehide/visibilitychange after exit-without-resume cannot save reset globals.
function bwClearTrainingUI(){
 if(typeof closePlanner==='function')closePlanner();
 if(typeof showOpponent==='function')showOpponent(null);
 if(typeof stopInput==='function')stopInput();
 else{
  if(typeof cancelScene==='function')cancelScene();
  if(typeof cancelHold==='function')cancelHold();
  if(typeof clearTouches==='function')clearTouches();
  if(typeof keys!=='undefined')keys={};
  if(typeof joy!=='undefined')joy=[0,0];
  if(typeof sid!=='undefined')sid=null;
  if(typeof knob!=='undefined'&&knob&&knob.style)knob.style.transform='';
 }
 if(typeof clearWalkTask==='function')clearWalkTask();
 if(typeof clearFoeSelection==='function')clearFoeSelection();
 if(typeof attackPointer!=='undefined')attackPointer=null;
 if(typeof runPointer!=='undefined')runPointer=null;
 if(typeof touchRun!=='undefined')touchRun=false;
 if(typeof $==='function'){
  const rt=$('runToggle');if(rt&&rt.setAttribute)rt.setAttribute('aria-pressed','false');
  const pn=$('panel');if(pn&&pn.style)pn.style.display='none';
  for(const id of ['atlas','storyDialog','inventory','fieldGuide']){
   const d=$(id);if(d&&d.open){if(typeof d.close==='function')d.close();else d.open=false}
  }
  const wp=$('worldPrompts');if(wp)wp.hidden=true;
 }
 if(typeof mapOn!=='undefined')mapOn=false;
 if(typeof storyDialogue!=='undefined')storyDialogue=[];
 if(typeof storySpeaker!=='undefined')storySpeaker=null;
 if(typeof gridSelected!=='undefined'){gridSelected=null;gridMessage='';gridConfirm=false}
 if(typeof charging!=='undefined'){charging=false;charge=0}
 if(typeof grip!=='undefined')grip=null;
 if(typeof flight!=='undefined')flight=null;
 if(typeof aimPoint!=='undefined')aimPoint=null;
 if(typeof fightLift!=='undefined')fightLift=0;
 if(typeof document!=='undefined'&&document.exitPointerLock)document.exitPointerLock();
 if(typeof playing!=='undefined')playing=false;
}
// Pure state transitions (Node-tested). Activation never touches main state; deactivation audits it.
// mode may be a boolean (activeSandbox) or {fromTitle, titleSandbox, activeSandbox}.
function bwTrainingActivate(mode,storage=bwStore()){if(bwTraining.active)return false;bwGuardStorage(undefined,storage);
 const obj=mode&&typeof mode==='object';
 const fromTitle=obj?!!mode.fromTitle:false;
 const activeSandbox=obj?!!mode.activeSandbox:!!mode;
 const titleSandbox=obj?!!mode.titleSandbox:activeSandbox;
 const resumeSandbox=fromTitle?titleSandbox:activeSandbox;
 bwTraining.snapshot=bwProtectedSnapshot(storage);
 bwTraining.fromTitle=fromTitle;bwTraining.titleSandbox=titleSandbox;bwTraining.activeSandbox=activeSandbox;
 bwTraining.resumeSandbox=resumeSandbox;bwTraining.prevSandbox=resumeSandbox;
 bwTraining.active=true;bwTraining.entries++;bwTraining.audit=null;return true}
function bwTrainingDeactivate(storage=bwStore()){if(!bwTraining.active)return null;bwTraining.active=false;
 const changed=bwSnapshotDiff(bwTraining.snapshot||{},bwProtectedSnapshot(storage));bwTraining.audit={changed,unchanged:!changed.length};bwTraining.snapshot=null;return bwTraining.audit}
// Game lifecycle. Entry saves any running/paused Blackwater session first (normal, unguarded), captures
// title vs active mode, closes all overlays/pending gestures, then swaps globals for a fresh/resumed training world.
function bwEnterTraining(){if(bwTraining.active)return false;
 if(typeof saveActiveSession==='function')saveActiveSession();
 const fromTitle=!playing&&(!$('overlay')||$('overlay').style.display!=='none');
 const titleSandbox=!!($('sandbox')&&$('sandbox').checked);
 const activeSandbox=!!sandbox;
 bwClearTrainingUI();
 bwTrainingActivate({fromTitle,titleSandbox,activeSandbox});
 reset();sandbox=false;resetWorld();const resumed=loadWorld();if(!resumed){reset();resetWorld()}
 if(typeof bwFacilityEnter==='function')bwFacilityEnter(resumed); // BW-TUT-02 facility + objective engine
 playing=true;$('overlay').style.display='none';lastMini=-1;storyHud();
 note(resumed?'TRAINING RESUMED · BLACKWATER SAVE UNTOUCHED':'TRAINING FACILITY · BLACKWATER SAVE UNTOUCHED',4);return true}
// Exit: keep (default) or discard training progress, close all save-triggering overlays/pending gestures,
// restore both sandbox variable and title checkbox explicitly, and wipe training globals.
// resume:true then runs the normal Start flow: new game if no save, otherwise the existing save unchanged.
function bwExitTraining(opts={}){if(!bwTraining.active)return null;
 bwClearTrainingUI();
 if(opts.discard)bwSaveRemove(BW_TRAINING_KEY);else saveWorld();
 const audit=bwTrainingDeactivate();
 if(typeof bwFacilityExit==='function')bwFacilityExit();
 const targetSandbox=bwTraining.resumeSandbox;
 sandbox=targetSandbox;if($('sandbox'))$('sandbox').checked=targetSandbox;
 reset();resetWorld();
 $('overlay').style.display='flex';if(opts.resume)$('start').click();return audit}
// Reset only the training world/checkpoint; never touches Blackwater saves.
function bwResetTraining(){if(!bwTraining.active)return bwSaveRemove(BW_TRAINING_KEY);
 const wasPlaying=playing;
 bwClearTrainingUI();
 bwSaveRemove(BW_TRAINING_KEY);reset();sandbox=false;resetWorld();
 if(typeof bwFacilityReset==='function')bwFacilityReset();
 if(wasPlaying){playing=true;$('overlay').style.display='none';lastMini=-1;storyHud()}note('TRAINING RESET',2);return true}
