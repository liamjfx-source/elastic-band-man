// BW-TUT-02 / BW-TUT-03 — Blackwater Training Facility: six connected bays in their own coordinate block.
// The block (x -9..9, z 380..464) is >240 m beyond the surface (z<=138) and >155 m beyond the dungeon (z<=224),
// i.e. past the 125 m camera far plane, so no main-world geometry is visible. While training is active the
// source.html hooks (limits/blocked/region/renderSurvival/plotMap/scenery key/update) route to this module;
// outside training every hook is a no-op, so survival/sandbox geometry, collision and saves are untouched.
const BW_FAC=Object.freeze({x0:-9,x1:9,z0:380,z1:464,bayDepth:14,wallH:8,gateW:3.4});
const BW_FAC_GATES=Object.freeze([4.5,-4.5,4.5,-4.5,4.5]); // door centre x in divider k (between bay k and k+1)
const BW_FAC_BAYS=Object.freeze([
 {bay:1,id:'containment',name:'Containment',accent:[.35,1.6,1.25]},
 {bay:2,id:'traversal',name:'Traversal',accent:[1.7,1.25,.35]},
 {bay:3,id:'hazard',name:'Hazard & Combat',accent:[.75,1.9,.35]},
 {bay:4,id:'workshop',name:'Workshop',accent:[1.6,.85,.35]},
 {bay:5,id:'construction',name:'Construction & Underground',accent:[1.2,1.2,1.35]},
 {bay:6,id:'lab',name:'Industrial Lab',accent:[.55,.9,1.9]}
].map((b,i)=>Object.freeze({...b,zMax:BW_FAC.z1-i*BW_FAC.bayDepth,zMin:BW_FAC.z1-(i+1)*BW_FAC.bayDepth,
 // Spawn/checkpoint: bay 1 at the far wall, later bays just inside the door they are entered from.
 spawn:i===0?{x:0,z:BW_FAC.z1-3,yaw:0}:{x:BW_FAC_GATES[i-1],z:BW_FAC.z1-i*BW_FAC.bayDepth-6,yaw:0}})));
const BW_FAC_ANCHORS=Object.freeze({
 'b1-ring':{x:0,z:455,label:'RING'},
 'b1-console':{x:6.1,z:457,label:'CONSOLE'},
 'b1-bands':{x:-3.2,z:454,label:'BANDS'},
 'gate-1':{x:4.5,z:448.4,label:'DOOR'},
 'b2-pad':{x:-3,z:441,label:'PAD'},
 'gate-2':{x:-4.5,z:434.4,label:'DOOR'},
 'b3-sign':{x:3,z:428,label:'SIGN'},
 'gate-3':{x:4.5,z:420.4,label:'DOOR'},
 'b4-bench':{x:-5.2,z:415,label:'BENCH'},
 'gate-4':{x:-4.5,z:406.4,label:'DOOR'},
 'b5-hatch':{x:-4,z:398,label:'HATCH'},
 'gate-5':{x:4.5,z:392.4,label:'DOOR'},
 'b6-console':{x:5.2,z:387,label:'CONSOLE'},
 'exit':{x:0,z:382,label:'EXIT'}
});
// Solid colliders: perimeter, dividers with one door gap each, and bay props (kept clear of door lines).
const BW_FAC_SOLIDS=(()=>{const s=[],{x0,x1,z0,z1,wallH:h,gateW}=BW_FAC,t=.5;
 s.push({x:x0-t/2,z:(z0+z1)/2,w:t,d:z1-z0+t*2,h,kind:'wall'},{x:x1+t/2,z:(z0+z1)/2,w:t,d:z1-z0+t*2,h,kind:'wall'});
 s.push({x:0,z:z1+t/2,w:x1-x0+t*2,d:t,h,kind:'wall'},{x:0,z:z0-t/2,w:x1-x0+t*2,d:t,h,kind:'wall'});
 BW_FAC_GATES.forEach((gx,k)=>{const z=z1-(k+1)*BW_FAC.bayDepth,a=gx-gateW/2,b=gx+gateW/2;
  s.push({x:(x0+a)/2,z,w:a-x0,d:t,h,kind:'divider'},{x:(b+x1)/2,z,w:x1-b,d:t,h,kind:'divider'})});
 const prop=(x,z,w,d,h,kind)=>s.push({x,z,w,d,h,kind});
 for(const z of [453,456.5,460])prop(-7.4,z,1.6,1.6,3.1,'pod');prop(7.6,457,1.2,2.6,1.2,'console');
 prop(-7,439,1.6,1.6,1.2,'crate');prop(-7,440.8,1.6,1.6,1.2,'crate');prop(7.2,444,1.4,1.4,2.4,'crate');prop(7.6,438.5,1,1,4.5,'pillar');
 prop(7.3,425.5,1,1,1.3,'barrel');prop(7.3,427,1,1,1.3,'barrel');prop(-7.6,431,1,1,4.5,'pillar');
 prop(-7.4,415,1.2,2.6,1.05,'bench');prop(7.5,412,1,3.2,2.6,'shelf');prop(7.5,417,1,2,1.6,'furnace');
 for(const [x,z] of [[4,399],[7,399],[4,402.5],[7,402.5]])prop(x,z,.35,.35,3.4,'post');
 prop(-7.5,385,1.5,1.5,3.6,'tank');prop(-7.5,388.5,1.5,1.5,3.6,'tank');prop(7.6,387,1,2.6,1.3,'console');prop(7.6,383,1,1.4,2.2,'generator');
 return Object.freeze(s.map(Object.freeze))})();
const bwFac={on:true,engine:null,spawns:0,lastBay:0,ui:null,loadRecovered:null,keyCache:'',dirty:true,bandDemoArmed:false,bandsCollected:false};
function bwFacilityOn(){return typeof bwTraining!=='undefined'&&bwTraining.active&&bwFac.on}
function bwFacilityLimits(){return [BW_FAC.x0,BW_FAC.x1,BW_FAC.z0,BW_FAC.z1]}
function bwFacilityContains(x,z,pad=0){return x>=BW_FAC.x0-pad&&x<=BW_FAC.x1+pad&&z>=BW_FAC.z0-pad&&z<=BW_FAC.z1+pad}
function bwFacilityBayAt(x,z){if(!bwFacilityContains(x,z))return 0;return Math.max(1,Math.min(6,1+Math.floor((BW_FAC.z1-z)/BW_FAC.bayDepth)))}
function bwFacilityBlocked(x,z,y){
 const pad=.31;
 if(x<BW_FAC.x0+pad||x>BW_FAC.x1-pad||z<BW_FAC.z0+pad||z>BW_FAC.z1-pad)return true;
 for(const b of BW_FAC_SOLIDS)if(Math.abs(x-b.x)<b.w/2+pad&&Math.abs(z-b.z)<b.d/2+pad&&y<b.h-.05)return true;
 return false;
}
// Waypoint route through the door gaps (rooms are convex rectangles; props sit clear of door lines).
function bwFacilityRoute(x,z,tx,tz){
 const from=bwFacilityBayAt(x,z)||1,to=bwFacilityBayAt(tx,tz)||1,pts=[{x,z}];
 const step=to>from?1:-1;
 for(let b=from;b!==to;b+=step){const k=step>0?b:b-1,dz=BW_FAC.z1-k*BW_FAC.bayDepth,gx=BW_FAC_GATES[k-1];
  pts.push({x:gx,z:dz+step*1.2},{x:gx,z:dz-step*1.2})}
 pts.push({x:tx,z:tz});return pts}
function bwFacilityRouteLength(pts){let d=0;for(let i=1;i<pts.length;i++)d+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z);return d}
function bwTutTarget(){const e=bwFac.engine;if(!e)return null;const s=e.current();if(!s||!s.target)return null;
 if(s.target.type==='spot'){const a=BW_FAC_ANCHORS[s.target.anchor];return a?{kind:'spot',anchor:s.target.anchor,x:a.x,z:a.z,label:a.label,id:s.id}:null}
 return {kind:'ui',el:s.target.el,id:s.id}}
function bwFacilityKey(){if(!bwFacilityOn())return '';const e=bwFac.engine,s=e&&e.current();return 'fac:'+(s?s.id:'-')+':'+(e?e.state.status:'')+(bwFac.bandsCollected?':bc':'')}
// Scenery batch (rebuilt only when the scenery key changes): industrial shell, bay identity props, gates,
// highlighted equipment, interactive Bay 1 elastic bands, world highlight on target, and floor chevrons.
function bwRenderFacility(){
 const {x0,x1,z0,z1,wallH}=BW_FAC,cx=(x0+x1)/2,cz=(z0+z1)/2;
 const floor=[.15,.17,.17],wall=[.29,.31,.30],trim=[.20,.22,.22],steel=[.42,.44,.45],dark=[.08,.09,.09],gold=[2.4,1.9,.45],cyan=[.4,2.2,1.6];
 const t=bwTutTarget();
 box(cx,-.3,cz,x1-x0+1,.6,z1-z0+1,floor);
 for(let z=z0+2;z<z1;z+=4)box(cx,.005,z,x1-x0,.01,.06,[.11,.12,.12]);
 for(let x=x0+3;x<x1;x+=3)box(x,.005,cz,.06,.01,z1-z0,[.11,.12,.12]);
 for(const b of BW_FAC_SOLIDS){
  if(b.kind==='wall'||b.kind==='divider'){box(b.x,b.h/2,b.z,b.w,b.h,b.d,wall);box(b.x,.35,b.z,b.w+.04,.7,b.d+.04,trim);box(b.x,b.h-.15,b.z,b.w+.06,.3,b.d+.06,steel);continue}
  const bay=BW_FAC_BAYS[bwFacilityBayAt(b.x,b.z)-1]||BW_FAC_BAYS[0];
  const isHi=t&&t.kind==='spot'&&((t.anchor==='b1-console'&&b.kind==='console'&&b.z>450)||(t.anchor==='b4-bench'&&b.kind==='bench')||(t.anchor==='b6-console'&&b.kind==='console'&&b.z<395));
  if(b.kind==='pod'){box(b.x,.2,b.z,b.w,.4,b.d,steel);box(b.x,1.6,b.z,b.w*.86,2.4,b.d*.86,[.12,.26,.25]);box(b.x,2.95,b.z,b.w,.3,b.d,steel);box(b.x+.75,1.6,b.z,.05,2,.4,bay.accent)}
  else if(b.kind==='console'){box(b.x,b.h/2,b.z,b.w,b.h,b.d,isHi?[.34,.36,.24]:[.22,.24,.25]);box(b.x-b.w/2-.01,b.h*.8,b.z,.04,.4,b.d*.75,isHi?gold:bay.accent);if(isHi)box(b.x,b.h+.08,b.z,b.w+.16,.08,b.d+.16,gold)}
  else if(b.kind==='barrel'||b.kind==='tank'){box(b.x,b.h/2,b.z,b.w,b.h,b.d,b.kind==='tank'?[.30,.36,.38]:[.33,.42,.16]);box(b.x,b.h*.6,b.z,b.w+.04,.12,b.d+.04,[1.6,1.35,.25])}
  else if(b.kind==='bench'){box(b.x,b.h-.06,b.z,b.w,.12,b.d,isHi?[.62,.48,.22]:[.42,.30,.17]);for(const s of [-1,1])box(b.x,b.h/2-.06,b.z+s*(b.d/2-.12),b.w-.1,b.h-.12,.12,steel);if(isHi)box(b.x,b.h+.06,b.z,b.w+.14,.06,b.d+.14,gold)}
  else if(b.kind==='post'){box(b.x,b.h/2,b.z,b.w,b.h,b.d,[1.1,.85,.2])}
  else if(b.kind==='furnace'){box(b.x,b.h/2,b.z,b.w,b.h,b.d,[.25,.20,.18]);box(b.x-b.w/2-.01,.6,b.z,.03,.4,.7,[2.2,.8,.2])}
  else box(b.x,b.h/2,b.z,b.w,b.h,b.d,b.kind==='crate'?[.40,.31,.18]:b.kind==='generator'?[.30,.33,.22]:steel);
 }
 // Scaffold top for the construction bay and overhead trusses (industrial ceiling cue without blocking camera).
 box(5.5,3.45,400.75,3.7,.15,3.85,[1.1,.85,.2]);
 for(let z=z0+7;z<z1;z+=14)box(cx,wallH-.4,z,x1-x0,.3,.3,dark);
 // Door frames with hazard stripes (colour + shape: always a striped frame).
 BW_FAC_GATES.forEach((gx,k)=>{const z=z1-(k+1)*BW_FAC.bayDepth,half=BW_FAC.gateW/2;
  for(const s of [-1,1]){box(gx+s*half,1.6,z,.22,3.2,.62,[.10,.10,.09]);for(let y=.3;y<3.2;y+=.6)box(gx+s*half,y,z,.24,.28,.64,[1.6,1.25,.2])}
  box(gx,3.3,z,BW_FAC.gateW+.4,.25,.64,[1.6,1.25,.2])});
 // Bay identity accent strips on the side walls and painted bay numbers (bars = bay number).
 for(const bay of BW_FAC_BAYS){const z=(bay.zMin+bay.zMax)/2;for(const s of [-1,1])box(s*(x1-.02),2.4,z,.04,.12,bay.zMax-bay.zMin-2,bay.accent);
  for(let i=0;i<bay.bay;i++)box(-1.5+i*.6- (bay.bay-1)*.3+1.5,.012,bay.zMax-1.2,.32,.012,.9,[1.3,1.3,1.1])}
 // Bay 1 interactive elastic band cluster (visible during b1-bands before pickup).
 if(!bwFac.bandsCollected&&t&&t.anchor==='b1-bands'){const ba=BW_FAC_ANCHORS['b1-bands'];
  for(const [dx,dz] of [[0,0],[-.55,.45],[.55,-.4]]){
   ring([ba.x+dx,.35,ba.z+dz],.32,.32,[[1,0,0],[0,0,1]],gold,.09,18);
   box(ba.x+dx,.18,ba.z+dz,.22,.22,.22,[2.5,2.0,.4]);
  }
 }
 // Bay 3 practice hazard: painted, non-damaging (real OZ-13 behaviour is taught in BW-TUT-05).
 box(-2,.012,425.5,4,.012,3,[.45,1.5,.25]);box(3,1.1,428.6,.12,2.2,.12,steel);box(3,2.15,428.6,.9,.7,.08,[1.8,1.5,.2]);
 box(-4,.02,398,1.6,.04,1.6,[.36,.38,.40]);box(-4,.05,398,1.2,.02,1.2,[.24,.25,.27]);
 box(-3,.02,441,2,.04,2,[.5,.4,1.6]);
 box(0,1.8,BW_FAC.z0+.05,3,3.6,.1,[.06,.07,.07]);box(0,3.75,BW_FAC.z0+.08,3.4,.25,.12,[.35,1.6,1.25]);
 // Active objective: beacon + floor ring on the exact target and chevrons along the routed path.
 if(t&&t.kind==='spot'&&typeof p!=='undefined'){
  ring([t.x,.06,t.z],1.25,1.25,[[1,0,0],[0,0,1]],gold,.07,28);ring([t.x,.08,t.z],.8,.8,[[1,0,0],[0,0,1]],cyan,.05,24);
  box(t.x,2.6,t.z,.12,5.2,.12,cyan);
  const pts=bwFacilityRoute(Math.round(p.x),Math.round(p.z),t.x,t.z);let carry=1.6;
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],L=Math.hypot(b.x-a.x,b.z-a.z);if(L<.01)continue;const fx=(b.x-a.x)/L,fz=(b.z-a.z)/L;
   for(let d=carry;d<L-(i===pts.length-1?1.4:0);d+=2.2){const c=[a.x+fx*d,.03,a.z+fz*d];
    for(const s of [-1,1]){const ax=-fx*.7+s*-fz*.7,az=-fz*.7+s*fx*.7,len=Math.hypot(ax,az);
     oriented(add(c,[ax/len*.28,0,az/len*.28]),[ax/len*.3,0,az/len*.3],[0,.012,0],[-az/len*.07,0,ax/len*.07],[2.2,1.7,.35])}}
   carry=Math.max(.2,(carry-L)%2.2)}
 }
}
function bwFacilityPlot(full,rect,dot,label,X,Y,g){
 const {x0,x1,z0,z1}=BW_FAC;rect(0,(z0+z1)/2,x1-x0,z1-z0,'#26343a');
 for(const b of BW_FAC_SOLIDS)rect(b.x,b.z,Math.max(b.w,.4),Math.max(b.d,.4),b.kind==='wall'||b.kind==='divider'?'#9fb3b3':'#5a6b6b');
 BW_FAC_GATES.forEach((gx,k)=>rect(gx,z1-(k+1)*BW_FAC.bayDepth,BW_FAC.gateW,.7,'#f2c14e'));
 if(full)for(const bay of BW_FAC_BAYS)label('BAY '+bay.bay,X(x0)+6,Y((bay.zMin+bay.zMax)/2)+4,'#c4d9df','left');
 const t=bwTutTarget();if(t&&t.kind==='spot'){
  const pts=bwFacilityRoute(p.x,p.z,t.x,t.z);g.strokeStyle='#ffd257';g.lineWidth=2;g.setLineDash([5,4]);g.beginPath();g.moveTo(X(pts[0].x),Y(pts[0].z));for(const q of pts.slice(1))g.lineTo(X(q.x),Y(q.z));g.stroke();g.setLineDash([]);
  dot(t.x,t.z,full?9:6,'#ffd257');dot(t.x,t.z,full?4:3,'#132022');if(full)label('★ '+t.label,X(t.x),Y(t.z)-12,'#ffd257')}
}
function bwFacilitySpawn(phaseId){const ph=BW_TUT_COURSE.phases.find(x=>x.id===phaseId)||BW_TUT_COURSE.phases[0],bay=BW_FAC_BAYS[ph.bay-1];
 if(typeof bwResetMotion==='function')bwResetMotion();grip=null;flight=null;charging=false;charge=0;
 p.x=bay.spawn.x;p.z=bay.spawn.z;p.y=0;p.vx=p.vy=p.vz=0;yaw=bay.spawn.yaw;p.face=yaw;pitch=.38;underground=false;bwFac.spawns++;
 if(typeof sceneryKey!=='undefined')sceneryKey=null;if(typeof lastMini!=='undefined')lastMini=-1}
function bwTutOnChange(kind,info,eng){bwFac.dirty=true;if(typeof sceneryKey!=='undefined')sceneryKey=null;
 if(!bwFacilityOn())return;
 // Skipping into a new bay moves the player to that bay's checkpoint (no forced walk-back through skipped content).
 if(kind==='phase'&&info&&info.kind==='skip'&&eng)bwFacilitySpawn(eng.checkpoint());
 if(['step','phase','course-complete','course-skipped'].includes(kind)){if(typeof saveWorld==='function')saveWorld();if(typeof tone==='function')tone(kind==='step'?660:880,.12,.05)}
 if(typeof bwGuidanceChange==='function')bwGuidanceChange(kind,info)}
function bwTutNewEngine(){return bwTutCreateEngine(BW_TUT_COURSE,{anchors:BW_FAC_ANCHORS,onChange:bwTutOnChange})}
// Training payload field (only ever written to the training key (BW_TRAINING_KEY) via bwTrainingTag()).
function bwTutorialSnapshot(){return bwFac.engine?bwFac.engine.snapshot():null}
function bwTutReadSaved(){try{const raw=bwSaveRead(BW_TRAINING_KEY);if(!raw)return null;const a=JSON.parse(raw);return a&&a.training===true?(a.tutorial===undefined?null:a.tutorial):null}catch(e){return {corrupt:true}}}
// Lifecycle hooks called from tutorial/training.js (guarded by typeof so BW-TUT-01 harnesses are unaffected).
function bwFacilityEnter(resumed){bwFac.on=true;bwFac.bandDemoArmed=false;bwFac.bandsCollected=false;bwFac.engine=bwTutNewEngine();
 const res=bwFac.engine.restore(resumed?bwTutReadSaved():null);bwFac.loadRecovered=res.recovered;
 worldTime=typeof dayLength!=='undefined'?dayLength*.04:0;
 if(!(resumed&&bwFacilityContains(p.x,p.z,-.4)&&!bwFacilityBlocked(p.x,p.z,0)))bwFacilitySpawn(bwFac.engine.checkpoint());
 if(typeof sceneryKey!=='undefined')sceneryKey=null;bwFac.dirty=true;
 if(typeof bwGuidanceShow==='function')bwGuidanceShow(true)}
function bwFacilityExit(){if(typeof bwGuidanceShow==='function')bwGuidanceShow(false);bwFac.engine=null;bwFac.bandDemoArmed=false;bwFac.bandsCollected=false;if(typeof sceneryKey!=='undefined')sceneryKey=null}
function bwFacilityReset(){bwFac.bandDemoArmed=false;bwFac.bandsCollected=false;bwFac.engine=bwTutNewEngine();bwFac.loadRecovered=null;worldTime=typeof dayLength!=='undefined'?dayLength*.04:0;bwFacilitySpawn('bay1');bwFac.dirty=true;if(typeof bwGuidanceShow==='function')bwGuidanceShow(true)}
// Per-update hook (first line of update()): keep the player inside the facility, fixed indoor daylight,
// evaluate the active objective against real state, handle Bay 1 Awakening band/heal demo, and refresh guidance.
function bwTrainingTick(dt){if(!bwFacilityOn()||!bwFac.engine)return;
 if(!bwFacilityContains(p.x,p.z)||!Number.isFinite(p.x)||!Number.isFinite(p.z))bwFacilitySpawn(bwFac.engine.checkpoint());
 worldTime=typeof dayLength!=='undefined'?dayLength*.04:0;
 const ground=typeof walkHeight==='function'?walkHeight(p.x,p.z,p.y):0;
 const cur=bwFac.engine.current();
 if(cur&&cur.id==='b1-bands'){
  if(!bwFac.bandDemoArmed){bwFac.bandDemoArmed=true;bwFac.bandsCollected=false;if(p.hp>72){p.hp=72;if(typeof sync==='function')sync();if(typeof note==='function')note('TEST ZAP! Walk over the glowing yellow bands to heal.')}}
  const ba=BW_FAC_ANCHORS['b1-bands'];
  if(!bwFac.bandsCollected&&Math.hypot(p.x-ba.x,p.z-ba.z)<=1.65){
   bwFac.bandsCollected=true;p.bands=(p.bands||0)+3;p.hp=100;if(typeof sync==='function')sync();
   if(typeof note==='function')note('BANDS RECOVERED! Integrity 100% · Elastic reach boosted.');
   bwFac.engine.event('bands-heal');
  }
 }else{bwFac.bandDemoArmed=false}
 const running=!!((typeof keys!=='undefined'&&(keys.ShiftLeft||keys.ShiftRight))||(typeof touchRun!=='undefined'&&touchRun));
 bwFac.engine.tick(dt,{x:p.x,z:p.z,y:p.y,air:p.y-ground,yaw,running});
 const bay=bwFacilityBayAt(p.x,p.z);if(bay!==bwFac.lastBay){bwFac.lastBay=bay;bwFac.dirty=true}
 if(typeof bwGuidanceFrame==='function')bwGuidanceFrame()}
function bwTutEvent(name){return bwFacilityOn()&&bwFac.engine?bwFac.engine.event(name):false}
// Player-facing actions (used by the guidance UI and the ?test hook).
function bwTutLeave(opts={}){if(!bwTraining.active)return null;const resume=opts.resume!=null?!!opts.resume:!bwTraining.fromTitle;
 return bwExitTraining({discard:!!opts.discard,resume})}
function bwTutSkipStep(){return bwFac.engine?bwFac.engine.skipStep():false}
function bwTutSkipTraining(){if(!bwFac.engine)return null;bwFac.engine.skipTutorial();return bwTutLeave({resume:true})}
function bwTutReplayPhase(id){const e=bwFac.engine;if(!e)return false;const ph=id||(e.current()||e.steps[e.steps.length-1]).phase;if(!e.replayPhase(ph))return false;bwFac.bandDemoArmed=false;bwFac.bandsCollected=false;bwFacilitySpawn(ph);saveWorld();return true}
function bwTutReplayAll(){const e=bwFac.engine;if(!e)return false;e.replayTutorial();bwFac.bandDemoArmed=false;bwFac.bandsCollected=false;bwFacilitySpawn('bay1');saveWorld();return true}
function bwTutRestart(){return bwResetTraining()}
