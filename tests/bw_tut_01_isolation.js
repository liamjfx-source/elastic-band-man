// Run node tests/bw_tut_01_isolation.js
// BW-TUT-01 training isolation: executes the VERBATIM source.html save/load/reset/finish/start/newWorld/
// saveActiveSession/autosave code plus tutorial/training.js against disposable in-memory Storage fixtures.
// No browser, network or real profile. World geometry/story/grid helpers are small disclosed stubs.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const ROOT=path.join(__dirname,'..');
const src=fs.readFileSync(path.join(ROOT,'source.html'),'utf8');
const trainingSrc=fs.readFileSync(path.join(ROOT,'tutorial','training.js'),'utf8');
let n=0;const ok=(x,m)=>{assert(x,m);n++};
const sha=s=>s==null?'(absent)':crypto.createHash('sha256').update(s).digest('hex').slice(0,16);
const between=(a,b,from=0)=>{const i=src.indexOf(a,from),j=src.indexOf(b,i+a.length);assert(i>=0&&j>i,'anchor '+a);return src.slice(i,j)};

// ---------- A. static guard inventory over every assembled runtime source ----------
const runtime=['source.html',...['pieces.js','placement.js','stock.js','controls.js','plant.js','render.js','loader.html','interface.html'].map(f=>'construction/'+f),
 ...['story.js','power.js','grid.js','interface.js','map.js'].map(f=>'progression/'+f),...['guide.html','guide.js'].map(f=>'tutorial/'+f)];
const files=Object.fromEntries(runtime.map(f=>[f,fs.readFileSync(path.join(ROOT,f),'utf8')]));
for(const [f,t] of Object.entries(files))ok(!t.includes('ebm-blackwater-03-'),f+' has no raw Blackwater save key (only tutorial/training.js owns keys)');
const rawStorage=[];for(const [f,t] of Object.entries(files))for(const m of t.matchAll(/localStorage\.(setItem|removeItem|clear|getItem)\(([^,)]*)/g))rawStorage.push(f+':'+m[1]+':'+m[2]);
ok(rawStorage.every(x=>/'ebm-camera'|'ebm-mission-tracker-simple'/.test(x)),'only UI preference keys use raw localStorage: '+rawStorage.join(' | '));
ok(!/sessionStorage|indexedDB/.test(Object.values(files).join('\n')),'no alternate persistent store');
const saveSites={};for(const [f,t] of Object.entries(files)){const c=(t.match(/\bsaveWorld\(\)/g)||[]).length;if(c)saveSites[f]=c}
ok(Object.keys(saveSites).length>=6,'saveWorld call-site inventory found');
ok(src.includes('function saveWorld(){try{bwSaveWrite(bwSaveKey(sandbox),JSON.stringify({expanded:true,'),'saveWorld writes only via bwSaveWrite(bwSaveKey(sandbox))');
ok(src.includes('pickups:pickups.map(b=>({...b})),...bwTrainingTag()}))}catch(e){}}'),'saveWorld tags only training payloads');
ok(src.includes('function loadWorld(){try{let raw=bwSaveRead(bwSaveKey(sandbox));if(!raw)return false;let a=JSON.parse(raw);if(a.sandbox!==sandbox||!bwSaveMatches(a))return false;'),'loadWorld reads only via bwSaveRead and rejects cross-mode payloads');
ok(src.includes("if(!bwSaveRemove(bwMainSaveKey($('sandbox').checked)))"),'title Erase Save routed through bwSaveRemove');
ok(src.includes("sandbox=bwTraining.active?false:$('sandbox').checked;"),'Start keeps sandbox off inside training');
ok(src.split('@@TRAINING_JS@@').length===2,'single training assembly hook');
ok(fs.readFileSync(path.join(ROOT,'assemble.py'),'utf8').includes("('@@TRAINING_JS@@','training.js')"),'assemble.py inlines tutorial/training.js');
ok(!/<\/script>|@@/.test(trainingSrc),'training.js safe for the loader script wrapper');

// ---------- verbatim game slices ----------
const saveLoadSrc=between('function saveWorld(){','function resetWorld(){');
const resetWorldSrc=between('function resetWorld(){','function updateSurvivalHUD(');
const resetSrc=between('function reset(){','reset();function note(');
const finishSrc=between('function finish(won){',"$('start').onclick=");
const startSrc=between("$('start').onclick=",'function damage(v)');
const activeSrc=between('function saveActiveSession(){',"window.addEventListener('pagehide'");
const auto=src.match(/if\(playing&&!grip&&Math\.floor\(now\)%10===0&&Math\.floor\(now-dt\)%10!==0\)saveWorld\(\);/);ok(!!auto,'autosave timer statement found');
// The pre-BW-TUT-01 saveWorld, reconstructed by undoing exactly the two routing edits.
const origSave=saveLoadSrc.slice(0,saveLoadSrc.indexOf('function loadWorld(')).replace('function saveWorld(){try{bwSaveWrite(bwSaveKey(sandbox),',"function saveWorldOrig(){try{localStorage.setItem('ebm-blackwater-03-'+(sandbox?'sandbox':'survival'),").replace(',...bwTrainingTag()}))}catch(e){}}','}))}catch(e){}}');
ok(origSave.includes('saveWorldOrig')&&!origSave.includes('bwTrainingTag'),'original saveWorld reconstructed');

function makeStorageClass(){return class Storage{constructor(){this._m=new Map()}get length(){return this._m.size}key(i){return [...this._m.keys()][i]??null}
 getItem(k){k=String(k);return this._m.has(k)?this._m.get(k):null}setItem(k,v){this._m.set(String(k),String(v))}removeItem(k){this._m.delete(String(k))}clear(){this._m.clear()}}}
const STUBS=String.raw`
let sandbox=false,inv,store,xp,tool,story,rooms=0,base=null,structures=[],furniture=[],worldTime=0,discoveries=new Set(),zoneEntry='lab',enemyHP=100,enemySurface={x:30,z:75,hp:100},hostiles=[],p,yaw=0,pitch=.38,arm=6.6,charge=0,charging=false,flash=0,keys={},joy=[0,0],touchRun=false,fightLift=0,grip=null,flight=null,aimPoint=null,underground=false,checkpoint=false,playing=false,lastMini=0,dead=false,mapOn=false,now=0,ac=null,pins={};
const pickups=[],notes=[],els={};
const $=id=>els[id]||(els[id]={id,style:{display:id==='overlay'?'flex':''},checked:false,open:false,textContent:'',setAttribute(){},click(){if(this.onclick)this.onclick()}});
const document={exitPointerLock(){}},window={},confirm=()=>true;
const plots=[{name:'Pump House',x:6,z:42,owned:false},{name:'Depot',x:-22,z:64,owned:false}];
const initialNodes=[6,6,4],nodes=initialNodes.map(v=>({n:v,max:v,type:'wood'}));
const initialStructures=[{plot:'Pump House',kind:'wall',x:6,z:42}],additions=[],surfaceBounds={half:100,end:220};
const initialPickups=[{x:1,z:31,taken:false},{x:3,z:33,taken:false,material:'wood'},{cache:1,x:120,z:80,material:'metal',taken:false}];
const storyContacts=[{x:4,z:20}];
function note(s){notes.push(s)}function tone(){}function storyHud(){}function closePlanner(){}function showOpponent(){}function cancelScene(){}function cancelHold(){}function bwResetMotion(){}function bwStock(){}function fitRooms(){}
function walkHeight(){return 0}function blocked(){return false}function chemicalAt(){return false}function unstick(){}function gridInit(){}
function storyReset(){story={step:0,accepted:false,flags:{}}}function storyLoad(a){story=JSON.parse(JSON.stringify(a.story||{step:0,accepted:false,flags:{}}))}
function resetEncounters(h){hostiles=[{id:'crawler',hp:(h&&h.crawler)??60},{id:'stalker',hp:(h&&h.stalker)??80}]}
`;
function makeGame(seed={}){
 const Storage=makeStorageClass(),localStorage=new Storage();for(const [k,v] of Object.entries(seed))localStorage.setItem(k,v);
 const body=STUBS+trainingSrc+'\n'+resetSrc+'\n'+resetWorldSrc+'\n'+saveLoadSrc+'\n'+origSave+'\n'+finishSrc+'\n'+startSrc+'\n'+activeSrc+
  '\nfunction autosaveTo(t1,dt){for(let t=now;t<t1-1e-9;){t+=dt;now=t;'+auto[0]+'}}\nreset();resetWorld();\nreturn {run:code=>eval(code),Storage,localStorage};';
 return new Function('Storage','localStorage',body)(Storage,localStorage);
}
const K={s:'ebm-blackwater-03-survival',x:'ebm-blackwater-03-sandbox',t:'ebm-blackwater-03-training'};
const dump=g=>{const o={};const L=g.localStorage;for(let i=0;i<L.length;i++){const k=L.key(i);o[k]=L.getItem(k)}return o};
const playMain=(g,isSandbox,tag)=>g.run("$('sandbox').checked="+isSandbox+";$('start').click();inv.wood="+(isSandbox?40:7)+";inv.metal=2;store.stone=9;xp.wood=40;tool+=1;story.step=3;story.flags."+tag+"=true;base=plots[0];plots[0].owned=true;p.x=5.5;p.z=43;p.hp=73;p.bands=5;worldTime=321.5;discoveries.add('lab');rooms=1;furniture.push({kind:'bench',x:2,z:3});nodes[1].n=2;hostiles[0].hp=12;saveWorld();playing=false;");

// ---------- B. disposable fixtures produced by the real save code in normal play ----------
const g0=makeGame();ok(g0.run('bwTraining.active===false&&bwSaveKey(false)===BW_SAVE_PREFIX+"survival"&&bwSaveKey(true)===BW_SAVE_PREFIX+"sandbox"'),'normal keys unchanged');
ok(g0.Storage.prototype.__bwTrainingGuard===undefined,'no storage guard installed during normal play');
playMain(g0,false,'mainOnly');playMain(g0,true,'sandboxOnly');
const FIX=dump(g0);ok(FIX[K.s]&&FIX[K.x]&&!FIX[K.t],'survival+sandbox fixtures written, no training key');
ok(!('training' in JSON.parse(FIX[K.s]))&&!('training' in JSON.parse(FIX[K.x])),'main payloads carry no training field');
FIX['ebm-camera']='{"speed":"1","reverse":false,"zoom":1}';FIX['ebm-mission-tracker-simple']='1';
const LEGACY=JSON.stringify({sandbox:false,inv:{wood:3,stone:1,metal:0},store:{wood:0,stone:0,metal:0},xp:{wood:5,stone:0,metal:0,build:0,demolition:0},tool:1,rooms:0,base:null,nodes:[6,5,4],structures:[],furniture:[],worldTime:12,discoveries:[],p:{x:1,z:30,hp:80,bands:3},underground:false});

// Byte-identical schema: new saveWorld == reconstructed original saveWorld outside training.
for(const sb of [false,true]){const g=makeGame();playMain(g,sb,'schema');const k=sb?K.x:K.s;
 const a=g.run("saveWorld();localStorage.getItem('"+k+"')");g.run("localStorage.removeItem('"+k+"');saveWorldOrig()");const b=g.run("localStorage.getItem('"+k+"')");
 ok(a===b&&a.length>200,(sb?'sandbox':'survival')+' payload byte-identical to pre-BW-TUT-01 saveWorld ('+a.length+' bytes)');}

// ---------- C. full training session against each disposable fixture ----------
function trainingSession(seed,label){
 const g=makeGame(seed),before=dump(g),log=[];
 ok(g.run('bwEnterTraining()')===true,label+': enter');ok(g.run('bwEnterTraining()')===false,label+': double enter ignored');
 ok(g.Storage.prototype.__bwTrainingGuard===true,label+': storage guard installed on entry');
 ok(g.run("bwTraining.active&&playing&&sandbox===false&&bwSaveKey(true)===BW_TRAINING_KEY&&bwSaveKey(false)===BW_TRAINING_KEY&&inv.wood===0&&story.step===0&&base===null&&p.hp===100"),label+': fresh isolated training world, main progression not loaded');
 g.run("inv.wood=99;inv.stone=50;inv.metal=31;store.metal=8;xp.build=500;tool=4;story.step=9;story.flags.trainingOnly=true;base=plots[1];plots[1].owned=true;p.hp=40;p.bands=12;rooms=2;underground=true;structures.push({plot:'Depot',kind:'roof',x:-22,z:64});furniture.push({kind:'generator',x:1,z:2,fuel:60});discoveries.add('training-bay');nodes[0].n=0;saveWorld()");
 const t1=g.run('localStorage.getItem(BW_TRAINING_KEY)');const a1=JSON.parse(t1);
 ok(a1.training===true&&a1.sandbox===false&&a1.inv.wood===99&&a1.story.flags.trainingOnly===true,label+': training payload on its own key');
 g.run('now=0;autosaveTo(125,.04)');ok(g.run("localStorage.getItem(BW_TRAINING_KEY)")===t1,label+': 12 autosave ticks rewrote only the training key');
 g.run("mapOn=true;saveActiveSession();mapOn=false");g.run("p.hp=0;finish(false)");ok(g.run("dead===true&&playing===false&&JSON.parse(localStorage.getItem(BW_TRAINING_KEY)).p.hp===0"),label+': training death saved to training key only');
 g.run("$('start').click()");ok(g.run("playing&&bwTraining.active&&sandbox===false&&inv.wood===99&&p.hp===100&&p.x===plots[1].x&&p.z===plots[1].z+2"),label+': restart after death resumes training checkpoint only');
 g.run("$('sandbox').checked=true");g.run("$('newWorld').click()");g.run("$('sandbox').checked=false");g.run("$('newWorld').click()");
 ok(/Training is active/.test(g.run("$('intro').textContent")),label+': title Erase Save refused in training');
 g.run("localStorage.setItem('ebm-blackwater-03-survival','HACK');localStorage.setItem('ebm-blackwater-03-sandbox','HACK');localStorage.setItem('ebm-blackwater-03-v2','HACK');localStorage.removeItem('ebm-blackwater-03-survival');localStorage.removeItem('ebm-blackwater-03-sandbox');localStorage.clear()");
 ok(g.run("bwSaveWrite(bwMainSaveKey(false),'x')===false&&bwSaveWrite(bwMainSaveKey(true),'x')===false&&bwSaveRemove(bwMainSaveKey(false))===false&&bwSaveRead(bwMainSaveKey(false))===null&&bwSaveRead(bwMainSaveKey(true))===null"),label+': guarded API refuses main-key read/write/delete');
 ok(g.run("localStorage.getItem(BW_TRAINING_KEY)")!==null,label+': clear() refused (training key survived)');
 g.run("localStorage.setItem('ebm-camera','{\"speed\":\"1.5\"}')");ok(g.run("localStorage.getItem('ebm-camera')")==='{"speed":"1.5"}',label+': UI preference writes still allowed');
 g.run("localStorage.setItem('ebm-camera',"+JSON.stringify(seed['ebm-camera']??'')+")");if(!('ebm-camera' in seed))g.run("localStorage.removeItem('ebm-camera')");
 const rej=g.run('bwTraining.rejected.map(r=>r.op+":"+r.key)');ok(['setItem:ebm-blackwater-03-survival','setItem:ebm-blackwater-03-sandbox','setItem:ebm-blackwater-03-v2','removeItem:ebm-blackwater-03-survival','removeItem:ebm-blackwater-03-sandbox','clear:*','remove:ebm-blackwater-03-sandbox','remove:ebm-blackwater-03-survival'].every(x=>rej.includes(x)),label+': every rejected attempt recorded');
 g.run("finish(true)");g.run("$('start').click()");g.run("p.x=2;saveWorld();bwResetTraining()");
 ok(g.run("localStorage.getItem(BW_TRAINING_KEY)===null&&inv.wood===0&&story.step===0&&base===null&&bwTraining.active"),label+': training reset clears only training state');
 g.run("inv.wood=5;story.flags.trainingOnly=true;saveWorld()");const kept=g.run('localStorage.getItem(BW_TRAINING_KEY)');
 const audit=g.run('bwExitTraining()');ok(audit&&audit.unchanged===true&&audit.changed.length===0,label+': exit audit reports protected keys unchanged');
 ok(g.run("!bwTraining.active&&!playing&&sandbox===false&&inv.wood===0&&story.flags.trainingOnly===undefined&&bwSaveKey(false)===BW_SAVE_PREFIX+'survival'"),label+': exit restores title context without training globals');
 const after=dump(g);delete after[K.t];
 for(const k of new Set([...Object.keys(before),...Object.keys(after)]))ok(before[k]===after[k],label+': '+k+' byte-identical '+sha(before[k])+' -> '+sha(after[k]));
 ok(g.run('localStorage.getItem(BW_TRAINING_KEY)')===kept,label+': training progress kept on its own key');
 ok(g.run('bwSaveWrite(BW_TRAINING_KEY,"x")')===false,label+': normal play cannot write the training key');
 g.run('bwEnterTraining()');ok(g.run('inv.wood===5&&story.flags.trainingOnly===true'),label+': re-entry resumes training progress');
 g.run('bwExitTraining({discard:true})');ok(g.run('localStorage.getItem(BW_TRAINING_KEY)')===null,label+': discard removes only the training key');
 g.run('bwEnterTraining()');ok(g.run('inv.wood===0&&!story.flags.trainingOnly'),label+': replay after discard starts fresh');
 const kept2=dump(g);delete kept2[K.t];for(const k of Object.keys(before))ok(before[k]===kept2[k],label+': '+k+' still identical after replay');
 return {g,before,training:kept};
}
const fixtures={full:FIX,empty:{},legacy:{[K.s]:LEGACY,'ebm-camera':FIX['ebm-camera']},sandboxOnly:{[K.x]:FIX[K.x]}};
const results={};for(const [name,seed] of Object.entries(fixtures))results[name]=trainingSession(seed,name);
ok(Object.keys(dump(results.empty.g)).filter(k=>k!==K.t).length===0,'empty profile: training created no Blackwater save');

// ---------- D. completion paths: resume existing game unchanged / new-game flow ----------
{const g=results.full.g;g.run("$('sandbox').checked=false");g.run('bwExitTraining({resume:true})');
 ok(g.run("playing&&!bwTraining.active&&sandbox===false&&inv.wood===7&&story.flags.mainOnly===true&&p.hp===73&&base&&base.name==='Pump House'"),'complete/skip resumes existing survival save');
 ok(g.run("localStorage.getItem('ebm-blackwater-03-survival')")===FIX[K.s],'resume itself did not rewrite the survival save');
 g.run('saveWorld()');ok(!('training' in JSON.parse(g.run("localStorage.getItem('ebm-blackwater-03-survival')"))),'post-training main save has no training tag');}
{const g=makeGame(FIX);g.run("$('sandbox').checked=true;$('start').click();playing=false;$('overlay').style.display='flex'");g.run('bwEnterTraining()');
 ok(g.run('sandbox===false&&bwTraining.prevSandbox===true'),'sandbox session enters survival-rules training');
 g.run('inv.wood=1;saveWorld();bwExitTraining({resume:true})');ok(g.run("sandbox===true&&inv.wood===40&&story.flags.sandboxOnly===true&&tool===9"),'exit returns to sandbox save');
 ok(g.run("localStorage.getItem('ebm-blackwater-03-sandbox')")===FIX[K.x],'sandbox save byte-identical after sandbox->training->sandbox');}
{const g=results.empty.g;g.run('bwExitTraining({resume:true})');ok(g.run("playing&&!bwTraining.active&&inv.wood===0&&story.step===0"),'no save: complete/skip starts normal new-game flow');}
{const g=makeGame(FIX);g.run("$('sandbox').checked=false;$('start').click();playing=false");g.run('bwEnterTraining()');ok(g.run("inv.wood===0"),'entering mid-session (after normal pre-save) gives fresh training');
 g.run('bwExitTraining()');ok(g.run("JSON.parse(localStorage.getItem('ebm-blackwater-03-survival')).inv.wood===7"),'mid-session entry kept survival progress');}

// ---------- E. cross-mode payload rejection ----------
{const g=makeGame({[K.s]:results.full.training});g.run("$('sandbox').checked=false;$('start').click()");
 ok(g.run('inv.wood===0&&story.flags.trainingOnly===undefined'),'training payload placed in survival key is refused by loadWorld');}
{const g=makeGame({[K.t]:FIX[K.s],[K.s]:FIX[K.s]});ok(g.run('bwEnterTraining()===true&&inv.wood===0&&story.step===0'),'main payload placed in training key is refused inside training');}
{const g=makeGame(FIX);g.run("$('sandbox').checked=false;$('newWorld').click()");ok(g.run("localStorage.getItem('ebm-blackwater-03-survival')")===null&&g.run("localStorage.getItem('ebm-blackwater-03-sandbox')")===FIX[K.x],'normal Erase Save still deletes only the selected main save');}

// ---------- F. determinism ----------
const r1=trainingSession(FIX,'determinism-a').training,r2=trainingSession(FIX,'determinism-b').training;ok(r1===r2,'identical scripted training produces identical training payload '+sha(r1));

console.log('BW-TUT-01 isolation: saveWorld call sites',JSON.stringify(saveSites));
console.log('BW-TUT-01 isolation: fixtures survival',sha(FIX[K.s]),FIX[K.s].length+'B','sandbox',sha(FIX[K.x]),FIX[K.x].length+'B','legacy',sha(LEGACY),LEGACY.length+'B');
console.log('BW-TUT-01 isolation:',n,'assertions passed');
