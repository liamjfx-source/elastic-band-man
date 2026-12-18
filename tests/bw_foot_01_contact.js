// BW-FOOT-01: actual source helper tests, not GPU or gameplay certification.
// The QA05 constants correct mean sole height; they do not lock every footfall.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const s=fs.readFileSync(path.join(__dirname,'..','source.html'),'utf8');
const a=s.indexOf('function bwLocomotionWeight('),b=s.indexOf('   // BW-FOOT-01',a),c=s.indexOf('   // Rotate and lengthen',b);
let count=0;
function ok(v,m){assert.ok(v,m);count++;}
function near(a,b,e=1e-9){ok(Math.abs(a-b)<e,'expected '+a+' = '+b);}
ok(a>=0&&b>a&&c>b,'actual source anchors');
const {bwFootContactTarget:target,bwFootContactStep:step,bwFootContactSupported:support,bwFootContactMetres:metres,bwFootContactOrigin:origin}=new Function(s.slice(a,c)+';return {bwFootContactTarget,bwFootContactStep,bwFootContactSupported,bwFootContactMetres,bwFootContactOrigin};')();
const state=()=>({player:null,time:0,x:0,y:0,z:0,clip:'',target:0,from:0,at:0,value:0,duration:.12,ease:false});
const p=Object.freeze({x:0,y:0,z:30,vy:0,hp:100}),o=Object.freeze([0,0,30]);
for(const [name,units,oldMean] of [['idle',.0888,-.100],['walk',.0675,-.076],['run',.0302,-.034]]){
 near(target(name,true),units);near(target(name,false),0);
 near(step(state(),p,o,0,name,true,.14,true),units);
 ok(Math.abs(oldMean+metres(units,.84,0))<.001,'correct documented mean sole at stage 0');
 for(let stage=0;stage<=3;stage++)for(const sq of [-.14,0,.075,.12,.24]){
  const size=.84+.067*stage,lift=metres(units,size,sq);
  near(lift,units*1.34*size*(1-sq));
  const out=origin(o,lift);near(out[1],lift);near(out[0],0);near(out[2],30);
  // The correction translates every joint and mesh vertex by identical Y.
  const j=.60117*1.34*size*(1-sq);near(out[1]+j,o[1]+lift+j);
 }
}
for(const n of ['jump','fall','grabHold','mantle','stretchCharge','toolStroke',''])near(target(n,true),0);
ok(origin(o,0)===o,'zero correction reuses origin');
ok(support(p,0,0,false),'floor support');
ok(support({...p,y:3},3,3,false),'roof support');
for(const y of [-.2,.2,3])ok(!support({...p,y},y,0,false),'no floating support');
for(const vy of [-7,-.06,.06,7.3])ok(!support({...p,vy},0,0,false),'no air support');
ok(!support(p,0,NaN,false)&&!support(p,0,0,true)&&!support(p,-.64,0,false),'no action, invalid floor, hang lift');
for(const fps of [12.5,20,30,60,90,120]){
 const dt=1/fps;
 for(const [first,next,duration,ease] of [['idle','walk',.14,true],['walk','run',.18,true],['run','idle',.14,true],['idle','jump',.12,false],['walk','grabHold',.12,false],['run','fall',.12,false],['idle','toolStroke',.12,false]]){
  const st=state(),from=target(first,true),to=target(next,true);
  near(step(st,p,o,0,first,true,duration,ease),from);
  near(step(st,p,o,dt,next,true,duration,ease),from);
  let prev=from;
  for(let t=2*dt;t<=dt+duration+.24;t+=dt){
   const v=step(st,p,o,t,next,true,duration,ease);
   ok(v>=Math.min(from,to)-1e-10&&v<=Math.max(from,to)+1e-10,'no overshoot');
   ok(Math.abs(v-to)<=Math.abs(prev-to)+1e-10,'smooth monotone transition');
   prev=v;
  }
  near(prev,to);
  near(step(st,p,o,st.time,next,true,duration,ease),to);
 }
 // Unsupported gait (walk off a ledge before a fall clip is selected).
 const st=state();near(step(st,p,o,0,'idle',true,.12,false),.0888);
 near(step(st,p,o,dt,'idle',false,.12,false),.0888);
 for(let t=2*dt;t<=.5;t+=dt)step(st,p,o,t,'idle',false,.12,false);
 near(st.value,0);
 // Rapid retarget, pause and reset cannot carry stale lift across players/teleports.
 const r=state();step(r,p,o,0,'walk',true,.14,true);
 step(r,p,o,dt,'run',true,.18,true);const v=step(r,p,o,2*dt,'run',true,.18,true);
 near(step(r,p,o,3*dt,'jump',false,.12,false),v);
 near(step(r,p,o,3*dt,'jump',false,.12,false),v);
 near(step(r,{...p},o,4*dt,'idle',true,.14,true),.0888);
 near(step(r,p,[0,0,90],5*dt,'fall',false,.12,false),0);
 near(step(r,p,o,10,'idle',true,.14,true),.0888);
 near(step(r,p,o,1,'run',true,.18,true),.0302);
 near(step(r,p,o,NaN,'idle',true,.14,true),0);
 near(step(r,p,[NaN,0,30],2,'idle',true,.14,true),0);
}
ok(s.includes('gl.uniform3fv(locations.uOrigin,rigged?bwFootContactOrigin(origin,drawFootLift):origin);'),'actual draw origin uses correction for rig only');
ok(s.includes('origin[1]+drawFootLift+Y*(1-drawSquash)'),'equipment joint uses same correction');
ok(s.includes('drawFootLift=bwFootContactMetres(bwFootContactStep('),'real renderer uses tested helpers');
console.log('BW-FOOT-01: '+count+' focused checks passed; measured mean offsets, support gates, transition continuity, stage/squash scaling and joint parity. No GPU claim.');
