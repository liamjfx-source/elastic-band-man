const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'../source.html'),'utf8');
const cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,a);return s.slice(i,j)};
const candidate=cut(src,'let bwFallState=','  const ext=gl.getExtension');
const gait=cut(src,'function bwLocomotionName','   // Rotate and lengthen');
const body=cut(src,'function moveBody(dt)','// BW-34: plain bodies');
const land=cut(src,'function bwLand(impact)','// BW-33: animate Stretch');
const selectOld="let name=grip?'grabHold':flight?.visualMantle?'mantle':charging?'stretchCharge':work?'toolStroke':((flight&&(!flight.high||bwRigStretch()))||bwBounceAir)?'jump':gait;";
const before=cut(src,'function animate(','  const ext=gl.getExtension').replace('let name=bwAirPose(gait,work);',selectOld).replace("const blend=name==='fall'?{duration:.18,ease:true}:lastClip==='fall'&&bwLocomotionName(name)?{duration:.16,ease:true}:bwLocomotionBlend(lastClip,name);","const blend=bwLocomotionBlend(lastClip,name);").replace("['mantle','stretchCharge','toolStroke','fall']","['mantle','stretchCharge','toolStroke']").replace("name==='fall'?bwFallPhase(p.vy):","");
function fixture(after){
 const code=gait+body+land+(after?candidate:before);
 return new Function(code+`
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),bwRigStretch=()=>charging||flight?.visualCharge!=null,poseGrab=()=>{},locations={uBones:0};
 const gl={uniformMatrix4fv:(l,t,m)=>{if(!m.every(Number.isFinite))throw Error('nonfinite pose')}};
 const pose=new Float32Array(416),previousPose=new Float32Array(416);
 const clips=Object.fromEntries(['idle','walk','run','jump'].map((n,i)=>[n,{duration:1,count:3,data:new Float32Array(1248).map((_,j)=>i+j/1248)}]));
 let bwGait={player:null,speed:0,name:'idle',at:0,time:0,x:0,z:0},bwGaitBlend=.12,bwGaitEase=false,lastClip='',clipTime=0,lastTime=0,blendStart=-1;
 let p={x:0,y:0,z:0,vx:0,vy:0,vz:0},worldTime=0,now=0,playing=true,grip=null,flight=null,charging=false,charge=.3,bwBounceAir=false,bwLandingAt=-Infinity,bwLandingAmount=0,geometry='flat';
 const bwPoolSurface=-1.08,bwPoolShaft=(x,z)=>geometry==='pool'&&x>0;
 const walkHeight=(x,z,y)=>geometry==='stairs'?Math.max(0,1.5-x*.25):geometry==='ledge'&&x<0&&y>=2.74?3:geometry==='pool'&&x>0?-2.45:0;
 const blocked=(x,z,y)=>geometry==='crate'&&Math.abs(x)<.6&&y<.85;
 const limits=()=>[-40,40,-40,40];
 return {setup(cfg){p={x:0,y:0,z:0,vx:0,vy:0,vz:0,...cfg.p};geometry=cfg.geometry||'flat';bwBounceAir=!!cfg.bounce;worldTime=now=0;playing=true;grip=flight=null;charging=false;lastClip='';lastTime=0;blendStart=-1;clipTime=0;bwGait={player:null,speed:0,name:'idle',at:0,time:0,x:0,z:0};},set(cfg){if('grip'in cfg)grip=cfg.grip;if('flight'in cfg)flight=cfg.flight;if('charging'in cfg)charging=cfg.charging;if('playing'in cfg)playing=cfg.playing;if('bounce'in cfg)bwBounceAir=cfg.bounce;if(cfg.p)Object.assign(p,cfg.p)},frame(dt,work=null,physics=true){if(playing){worldTime+=dt;now+=dt;if(physics){const n=Math.max(1,Math.ceil(dt/.04));for(let i=0;i<n;i++)moveBody(dt/n)}}animate(now,Math.hypot(p.vx,p.vz),work,[p.x,p.y,p.z],0,1);return {clip:lastClip,p:{...p},bounce:bwBounceAir,supported:p.y<=walkHeight(p.x,p.z,p.y)+.05||blocked(p.x,p.z,p.y-.18),submerged:p.y<bwPoolSurface+.14&&bwPoolShaft(p.x,p.z),landing:bwLandingAmount,blend:bwGaitBlend,ease:bwGaitEase}},phase(v){return typeof bwFallPhase==='function'?bwFallPhase(v):null}};
 `)();
}
let n=0;function check(v,m){assert(v,m);n++}
const a=fixture(false),b=fixture(true);
function pair(cfg,dt,frames,command){a.setup(cfg);b.setup(cfg);const before=[],after=[];for(let i=0;i<frames;i++){const change=command?.(i);if(change){a.set(change);b.set(change)}const x=a.frame(dt),y=b.frame(dt);before.push(x);after.push(y);check(JSON.stringify(x.p)===JSON.stringify(y.p)&&x.bounce===y.bounce&&x.landing===y.landing,'physics/landing trace identical');if(y.clip==='fall')check(!y.supported&&!y.submerged&&y.p.vy<-1,'fall only in unsupported dry descent');}return {before,after}}
let falls=0,frozen=0;
for(const hz of [12.5,15,20,30,60,120]){
 const dt=1/hz;
 for(const speed of [0,5.8,8.3]){
  const r=pair({p:{x:speed?-.5:1,y:3,vx:speed},geometry:speed?'ledge':'flat'},dt,Math.ceil(1.5*hz));
  check(r.before.every(x=>x.clip!=='fall'),'baseline no fall state');
  check(r.after.some(x=>x.clip==='fall'),'ordinary drop enters fall');check(r.after.at(-1).clip!=='fall','landed exits fall');falls++;
 }
 const stair=pair({p:{x:0,y:1.5,vx:2},geometry:'stairs'},dt,Math.ceil(1.5*hz));check(stair.after.every(x=>x.clip!=='fall'&&x.clip!=='jump'),'no stair flicker');
 const crate=pair({p:{x:0,y:1.2,vy:-2},geometry:'crate',bounce:true},dt,Math.ceil(1.4*hz));check(crate.before.at(-1).clip==='jump'&&crate.before.at(-1).bounce,'baseline frozen jump on crate reproduced');check(crate.after.at(-1).clip==='idle'&&crate.after.at(-1).bounce,'candidate visual only recovery');frozen++;
 const step=pair({p:{x:0,y:1.0,vy:0},geometry:'crate',bounce:true},dt,Math.ceil(1.5*hz),i=>i===Math.ceil(.3*hz)?{p:{vx:3}}:null);check(step.after.some(x=>x.clip==='fall'),'stale bounce step-off becomes natural fall');check(step.after.at(-1).clip!=='fall','landed after step-off');
 const jump=pair({p:{y:0,vy:7.3},bounce:true},dt,Math.ceil(1.5*hz));check(jump.after.some(x=>x.clip==='jump'),'normal jump preserved');check(jump.after.every(x=>x.clip!=='fall'),'normal jump not relabelled');
 const pool=pair({p:{x:1,y:1,vy:-2},geometry:'pool'},dt,Math.ceil(1.5*hz));check(pool.after.some(x=>x.submerged),'pool fixture entered liquid');check(pool.after.every(x=>!x.submerged||x.clip!=='fall'),'no submerged fall');
}
b.setup({p:{y:4,vy:-3}});b.frame(.04,null,false);b.frame(.04,null,false);let r=b.frame(.04,null,false);check(r.clip==='fall'&&r.blend===.18&&r.ease,'fall uses eased entry');
b.set({grip:{}});check(b.frame(.01,null,false).clip==='grabHold','grab precedence');b.set({grip:null,flight:{visualMantle:true,time:.1,duration:.5}});check(b.frame(.01,null,false).clip==='mantle','mantle precedence');b.set({flight:null,charging:true});check(b.frame(.01,null,false).clip==='stretchCharge','charge precedence');b.set({charging:false});check(b.frame(.01,{lift:.5,impact:0},false).clip==='toolStroke','work precedence');b.set({flight:{high:false,time:.2,duration:1}});check(b.frame(.01,null,false).clip==='jump','stretch flight precedence');
b.set({flight:null,p:{y:4,vy:-3}});check(b.frame(.01,null,false).clip!=='fall','dwell reset after action');
check(b.phase(-1)===.78&&Math.abs(b.phase(-9)-.92)<1e-8&&Math.abs(b.phase(-40)-.92)<1e-8,'late recovery sample bounded');
console.log('BW-54:',n,'assertions; '+falls+' ordinary falls and '+frozen+' stale-bounce crate cases reproduced; physics and landing traces identical; synthetic clip matrices, stub geometry, actual animate/moveBody/landing helpers.');
