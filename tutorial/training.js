// BW-TUT-01 — Blackwater Training Facility isolation and lifecycle.
// Every Blackwater save read/write/delete goes through bwSaveKey/bwSaveRead/bwSaveWrite/bwSaveRemove.
// While training is active the only writable save key is ebm-blackwater-03-training; survival, sandbox
// and any other ebm-blackwater-03-* key are refused here AND by a Storage guard installed on first entry,
// so no autosave, finish, craft, placement, power, story or pagehide path can touch them.
// Main save payloads are unchanged byte-for-byte (no schema migration); only training payloads carry training:true.
const BW_SAVE_PREFIX='ebm-blackwater-03-',BW_TRAINING_KEY=BW_SAVE_PREFIX+'training';
const bwTraining={active:false,prevSandbox:false,entries:0,rejected:[],snapshot:null,audit:null,guarded:false};
function bwStore(){try{return typeof localStorage!=='undefined'?localStorage:null}catch(e){return null}}
function bwMainSaveKey(isSandbox){return BW_SAVE_PREFIX+(isSandbox?'sandbox':'survival')}
function bwSaveKey(isSandbox){return bwTraining.active?BW_TRAINING_KEY:bwMainSaveKey(isSandbox)}
function bwIsProtectedKey(key){key=String(key);return key.startsWith(BW_SAVE_PREFIX)&&key!==BW_TRAINING_KEY}
// Training may only touch its own key; normal play may never write the training key (it can still discard it).
function bwSaveAllowed(op,key){key=String(key);if(bwTraining.active)return !bwIsProtectedKey(key);return !(op==='set'&&key===BW_TRAINING_KEY)}
function bwReject(op,key){bwTraining.rejected.push({op,key:String(key)});if(bwTraining.rejected.length>20)bwTraining.rejected.shift();return false}
function bwSaveWrite(key,value,storage=bwStore()){if(!bwSaveAllowed('set',key))return bwReject('set',key);if(!storage)return false;storage.setItem(key,value);return true}
function bwSaveRead(key,storage=bwStore()){if(!bwSaveAllowed('get',key)){bwReject('get',key);return null}return storage?storage.getItem(key):null}
function bwSaveRemove(key,storage=bwStore()){if(!bwSaveAllowed('remove',key))return bwReject('remove',key);if(!storage)return false;storage.removeItem(key);return true}
// Payload tag: main saves get nothing extra (byte-identical schema); training saves are marked and never load as main.
function bwTrainingTag(){return bwTraining.active?{training:true}:{}}
function bwSaveMatches(a){return !!a&&!!a.training===bwTraining.active}
// Defence in depth: refuse protected-key writes from ANY code path (including future ones) while training is active.
function bwGuardStorage(proto=typeof Storage!=='undefined'?Storage.prototype:null){
 if(!proto)return false;if(proto.__bwTrainingGuard){bwTraining.guarded=true;return true}
 const set=proto.setItem,remove=proto.removeItem,clear=proto.clear;
 proto.setItem=function(k,v){if(bwTraining.active&&bwIsProtectedKey(k))return void bwReject('setItem',k);return set.call(this,k,v)};
 proto.removeItem=function(k){if(bwTraining.active&&bwIsProtectedKey(k))return void bwReject('removeItem',k);return remove.call(this,k)};
 proto.clear=function(){if(bwTraining.active)return void bwReject('clear','*');return clear.call(this)};
 Object.defineProperty(proto,'__bwTrainingGuard',{value:true});bwTraining.guarded=true;return true;
}
function bwProtectedSnapshot(storage=bwStore()){const out={};if(!storage)return out;
 for(let i=0;i<storage.length;i++){const k=storage.key(i);if(k!=null&&bwIsProtectedKey(k))out[k]=storage.getItem(k)}
 for(const k of [bwMainSaveKey(false),bwMainSaveKey(true)])if(!(k in out))out[k]=storage.getItem(k);return out}
function bwSnapshotDiff(a,b){return [...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>(a[k]??null)!==(b[k]??null)).sort()}
// Pure state transitions (Node-tested). Activation never touches main state; deactivation audits it.
function bwTrainingActivate(prevSandbox,storage=bwStore()){if(bwTraining.active)return false;bwGuardStorage();
 bwTraining.snapshot=bwProtectedSnapshot(storage);bwTraining.prevSandbox=!!prevSandbox;bwTraining.active=true;bwTraining.entries++;bwTraining.audit=null;return true}
function bwTrainingDeactivate(storage=bwStore()){if(!bwTraining.active)return null;bwTraining.active=false;
 const changed=bwSnapshotDiff(bwTraining.snapshot||{},bwProtectedSnapshot(storage));bwTraining.audit={changed,unchanged:!changed.length};bwTraining.snapshot=null;return bwTraining.audit}
// Game lifecycle. Entry saves any running Blackwater session first (normal, unguarded), then swaps every
// runtime global for a fresh/resumed training world via the existing reset()/resetWorld()/loadWorld().
function bwEnterTraining(){if(bwTraining.active)return false;
 if(typeof saveActiveSession==='function')saveActiveSession();
 closePlanner();showOpponent(null);cancelScene();cancelHold();playing=false;
 bwTrainingActivate(sandbox);reset();sandbox=false;resetWorld();const resumed=loadWorld();
 playing=true;$('overlay').style.display='none';lastMini=-1;storyHud();
 note(resumed?'TRAINING RESUMED · BLACKWATER SAVE UNTOUCHED':'TRAINING FACILITY · BLACKWATER SAVE UNTOUCHED',4);return true}
// Exit: keep (default) or discard training progress, restore the title selection and wipe training globals.
// resume:true then runs the normal Start flow: new game if no save, otherwise the existing save unchanged.
function bwExitTraining(opts={}){if(!bwTraining.active)return null;
 closePlanner();showOpponent(null);cancelScene();cancelHold();playing=false;
 if(opts.discard)bwSaveRemove(BW_TRAINING_KEY);else saveWorld();
 const audit=bwTrainingDeactivate();sandbox=bwTraining.prevSandbox;reset();resetWorld();
 $('overlay').style.display='flex';if(opts.resume)$('start').click();return audit}
// Reset only the training world/checkpoint; never touches Blackwater saves.
function bwResetTraining(){if(!bwTraining.active)return bwSaveRemove(BW_TRAINING_KEY);
 bwSaveRemove(BW_TRAINING_KEY);reset();resetWorld();if(playing){lastMini=-1;storyHud()}note('TRAINING RESET',2);return true}
