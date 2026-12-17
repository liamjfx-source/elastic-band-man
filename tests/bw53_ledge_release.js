const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'../source.html'),'utf8');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i+1);assert(i>=0&&j>i);return src.slice(i,j)};
const code=cut('let bwReleaseVisual=null;','function bwElasticShape')+cut('function grapple(){','function holdGrip')+cut('function bwResetMotion(){','function bwLandingShape');
const api=new Function(code+`
 let p={x:0,y:3,z:0,vx:0,vy:0,vz:0},grip=null,flight=null,charging=false,playing=true,worldTime=0,now=0,support=0,pool=false,groundY=0,nextGrip=null;
 let bwBounceAir=false,bwLandingAt=-Infinity,bwLandingAmount=0,bwHurtVisual={},bwHurtFrame=0;
 const bwNewHurtVisual=()=>({}),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),ground=()=>groundY,walkHeight=()=>support,bwPoolTrapped=()=>pool,clearWalkTask=()=>{},findGrip=()=>nextGrip,note=()=>{},tone=()=>{},maxReach=()=>6;
 return {set(v){if('p' in v)p=v.p;if('grip' in v)grip=v.grip;if('flight' in v)flight=v.flight;if('charging' in v)charging=v.charging;if('playing' in v)playing=v.playing;if('worldTime' in v)worldTime=v.worldTime;if('now' in v)now=v.now;if('support' in v)support=v.support;if('pool' in v)pool=v.pool;if('groundY' in v)groundY=v.groundY;if('nextGrip' in v)nextGrip=v.nextGrip},look:bwPlayerLookY,release:grapple,land:bwLand,reset:bwResetMotion,clear:bwClearReleaseVisual,get(){return {p,grip,visual:bwReleaseVisual}},offset:bwReleaseOffset};
`)();
let n=0;function check(v,m){assert(v,m);n++}const close=(a,b)=>Math.abs(a-b)<1e-8;
const pAt=y=>({x:0,y,z:0,vx:2,vy:-1,vz:3});
function setup(y,d=0,g=0){const p=pAt(y);api.reset();api.set({p,grip:{X:d,Y:y,Z:0},flight:null,charging:false,playing:true,worldTime:1,now:1,support:g,pool:false,groundY:g,nextGrip:null});return p;}
let maxStep=0,maxBaselinePop=0;
for(const hz of [12.5,15,20,30,60,120])for(const y of [.18,.5,1,3,8])for(const d of [0,.4,1.1,2.6,2.7,3]){
 const p=setup(y,d);const expected=Math.min(.64,Math.max(0,y-.12))*Math.max(0,1-d/2.7),before=api.look();
 check(close(before,y-expected),'hold matches shipped formula');
 api.release();const after=api.look();maxBaselinePop=Math.max(maxBaselinePop,y-before);
 check(close(before,after),'no release-origin pop at same physics position');
 check(api.get().grip===null&&p.x===0&&p.y===y&&p.z===0&&p.vx===0&&p.vy===0&&p.vz===0,'original release physics preserved');
 let prev=after;
 for(let i=1;i<=Math.ceil(.25*hz);i++){api.set({worldTime:1+i/hz});const v=api.look();maxStep=Math.max(maxStep,v-prev);check(v>=prev-1e-8&&v<=y+1e-8,'bounded monotone offset decay');prev=v;}
 check(close(api.look(),y),'fully decayed by .25s');
}
setup(3);api.release();api.set({worldTime:1.08});const frozen=api.look();api.set({now:600,playing:false});check(close(api.look(),frozen),'paused world clock freezes correction');api.set({now:601,playing:true,worldTime:1.21});check(close(api.look(),3),'resume and decay');
let p=setup(3);api.release();p.y=.08;api.set({support:0,worldTime:1.03});check(api.look()>=-1e-8,'no below-floor origin');api.land(0);check(close(api.look(),.08)&&api.get().visual===null,'even low impact landing clears');
p=setup(3);api.release();api.set({pool:true});check(close(api.look(),3),'pool suppresses offset');
setup(3);api.release();api.set({nextGrip:{X:0,Y:3,Z:0}});api.release();check(api.get().grip!==null&&api.get().visual===null&&close(api.look(),2.36),'regrab resets and restores original hang');
setup(3);api.release();api.set({flight:{visualMantle:true,time:.1,y:3}});check(close(api.look(),2.68),'mantle uses original curve');
setup(3);api.release();api.set({charging:true});check(close(api.look(),3),'charging suppresses offset');
setup(3);api.release();api.reset();check(close(api.look(),3)&&api.get().visual===null,'reset clears correction');
setup(3);api.release();api.set({p:pAt(3)});check(close(api.look(),3),'new player cannot inherit correction');
setup(3);api.release();api.set({worldTime:.5});check(close(api.look(),3),'rewound clock cannot revive offset');
for(const anchor of ['function unstick(){bwClearReleaseVisual();','function leaveSite(){bwClearReleaseVisual();','if(!site)return false;bwClearReleaseVisual();','function loadWorld(){bwClearReleaseVisual();','function finish(won){bwClearReleaseVisual();',"if(e.code==='KeyR'&&playing){bwClearReleaseVisual();"])check(src.includes(anchor),'explicit transition cleanup: '+anchor);
check((src.match(/bwPlayerLookY\(\)/g)||[]).length===4,'mesh and equipment share render origin');
console.log('BW-53:',n,'focused assertions passed; baseline same-frame pop up to',maxBaselinePop.toFixed(3),'m, candidate same-frame pop 0m, largest sampled decay step',maxStep.toFixed(3),'m (fixed-position harness, 12.5–120Hz).');
