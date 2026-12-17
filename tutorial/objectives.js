// BW-TUT-02 — data-driven training objective engine (pure logic, no DOM, no storage).
// One declarative course: phases (one per bay) -> steps. Each step: id, bay, title, short kid-friendly text
// (ages 7-11), requires (prerequisite step ids), target (spatial anchor or real UI button), success predicate
// (state result) or event (real action result), hint ladder (training-clock delays) and checkpoint (phase spawn).
// Completion is explicit and idempotent: only the ACTIVE step can complete, repeated or out-of-order events are
// ignored (counted), and progress is serialised into the training payload only (BW_TRAINING_KEY).
const BW_TUT_COURSE=Object.freeze({id:'bw-tut-orientation-r1',version:1,phases:[
 {id:'bay1',bay:1,title:'Bay 1 · Containment',steps:[
  {id:'b1-look',title:'Look around',text:'Drag the screen to look around.',keys:'Drag with the mouse to look around.',
   success:{type:'look',rad:1.2},hints:[{after:6,text:'Put a finger on an empty part of the screen and slide it sideways.'},{after:16,text:'Slide slowly left or right. The camera turns with you.'},{after:30,text:'Still stuck? Tap SKIP to move on.',offerSkip:true}]},
  {id:'b1-walk',title:'Walk to the ring',text:'Use the stick to walk into the green ring.',keys:'Press W A S D to walk into the green ring.',
   target:{type:'spot',anchor:'b1-ring'},success:{type:'reach',r:1.5},hints:[{after:8,text:'Follow the yellow arrow at the top of the card.'},{after:20,text:'Push the stick toward the glowing ring and keep going.'},{after:40,text:'Tap SKIP if you want to move on.',offerSkip:true}]},
  {id:'b1-map',title:'Open the map',text:'Tap MAP to see where you are.',keys:'Press M to open the map.',
   target:{type:'ui',el:['mapToggle','mini']},success:{type:'event',event:'map-open'},hints:[{after:6,text:'The MAP button is glowing at the top right.'},{after:18,text:'Your arrow is cyan. The gold ring shows where to go.'},{after:35,text:'Tap SKIP to carry on.',offerSkip:true}]},
  {id:'b1-gate',title:'Go to Bay 2',text:'Follow the yellow arrows through the open door.',keys:'Follow the yellow arrows through the open door.',
   target:{type:'spot',anchor:'gate-1'},success:{type:'reach',r:1.8},hints:[{after:10,text:'The open door has yellow and black stripes.'},{after:25,text:'Open the map to see the gold ring.'},{after:45,text:'Tap SKIP to jump ahead.',offerSkip:true}]}
 ]},
 {id:'bay2',bay:2,title:'Bay 2 · Traversal',steps:[
  {id:'b2-jump',title:'Bounce!',text:'Tap BOUNCE to jump.',keys:'Press Space to jump.',
   success:{type:'event',event:'jump'},hints:[{after:6,text:'BOUNCE is the round button at the bottom right.'},{after:18,text:'Double-tap the screen to bounce too.'},{after:35,text:'Tap SKIP to move on.',offerSkip:true}]},
  {id:'b2-pad',title:'Reach the jump pad',text:'Walk onto the glowing pad.',keys:'Walk onto the glowing pad.',
   target:{type:'spot',anchor:'b2-pad'},success:{type:'reach',r:1.5},hints:[{after:10,text:'Follow the yellow floor arrows.'},{after:25,text:'Open the map. The gold ring is the pad.'},{after:45,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b2-gate',title:'Go to Bay 3',text:'Go through the next striped door.',keys:'Go through the next striped door.',
   target:{type:'spot',anchor:'gate-2'},success:{type:'reach',r:1.8},hints:[{after:10,text:'The door is on the other side this time.'},{after:25,text:'Follow the yellow arrows around the wall.'},{after:45,text:'Tap SKIP to jump ahead.',offerSkip:true}]}
 ]},
 {id:'bay3',bay:3,title:'Bay 3 · Hazards',steps:[
  {id:'b3-sign',title:'Find the warning sign',text:'Green goo is dangerous. Walk to the yellow sign.',keys:'Green goo is dangerous. Walk to the yellow sign.',
   target:{type:'spot',anchor:'b3-sign'},success:{type:'reach',r:1.6},hints:[{after:10,text:'Go around the green patch, not through it.'},{after:25,text:'This practice goo is painted on. Real goo hurts!'},{after:45,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b3-gate',title:'Go to Bay 4',text:'Head for the next striped door.',keys:'Head for the next striped door.',
   target:{type:'spot',anchor:'gate-3'},success:{type:'reach',r:1.8},hints:[{after:10,text:'Follow the yellow arrows.'},{after:25,text:'Open the map to check the way.'},{after:45,text:'Tap SKIP to jump ahead.',offerSkip:true}]}
 ]},
 {id:'bay4',bay:4,title:'Bay 4 · Workshop',steps:[
  {id:'b4-bench',title:'Visit the workbench',text:'Walk up to the workbench.',keys:'Walk up to the workbench.',
   target:{type:'spot',anchor:'b4-bench'},success:{type:'reach',r:2.2},hints:[{after:10,text:'The bench is by the left wall.'},{after:25,text:'Tools are made here later in training.'},{after:45,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b4-gate',title:'Go to Bay 5',text:'Go through the next striped door.',keys:'Go through the next striped door.',
   target:{type:'spot',anchor:'gate-4'},success:{type:'reach',r:1.8},hints:[{after:10,text:'Follow the yellow arrows.'},{after:25,text:'Open the map to check the way.'},{after:45,text:'Tap SKIP to jump ahead.',offerSkip:true}]}
 ]},
 {id:'bay5',bay:5,title:'Bay 5 · Build & Dig',steps:[
  {id:'b5-hatch',title:'Stand on the hatch',text:'Stand on the square metal hatch.',keys:'Stand on the square metal hatch.',
   target:{type:'spot',anchor:'b5-hatch'},success:{type:'reach',r:1.3},hints:[{after:10,text:'The hatch is near the left side.'},{after:25,text:'Digging and building come later in training.'},{after:45,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b5-gate',title:'Go to Bay 6',text:'Go through the last striped door.',keys:'Go through the last striped door.',
   target:{type:'spot',anchor:'gate-5'},success:{type:'reach',r:1.8},hints:[{after:10,text:'Follow the yellow arrows.'},{after:25,text:'Open the map to check the way.'},{after:45,text:'Tap SKIP to jump ahead.',offerSkip:true}]}
 ]},
 {id:'bay6',bay:6,title:'Bay 6 · Industrial Lab',steps:[
  {id:'b6-console',title:'Check the console',text:'Walk up to the glowing console.',keys:'Walk up to the glowing console.',
   target:{type:'spot',anchor:'b6-console'},success:{type:'reach',r:2.2},hints:[{after:10,text:'The console is by the right wall.'},{after:25,text:'Machines and power come later in training.'},{after:45,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b6-exit',title:'Reach the exit',text:'Walk to the big exit door. Well done!',keys:'Walk to the big exit door. Well done!',
   target:{type:'spot',anchor:'exit'},success:{type:'reach',r:1.8},hints:[{after:10,text:'The exit is at the far end of the lab.'},{after:25,text:'Follow the yellow arrows.'},{after:45,text:'Tap SKIP to finish.',offerSkip:true}]}
 ]}
]});
// Fill implicit sequential prerequisites (each step requires the one before it) without mutating the frozen data.
function bwTutFlatten(course){const out=[];let prev=null;
 course.phases.forEach((ph,pi)=>ph.steps.forEach((s,si)=>{out.push({...s,requires:s.requires||(prev?[prev]:[]),phase:ph.id,phaseIndex:pi,bay:ph.bay,stepInPhase:si,stepsInPhase:ph.steps.length});prev=s.id}));return out}
// Schema check used by tests and on engine creation (bad data never reaches players silently).
function bwTutValidateCourse(course,anchorOk=()=>true){const errs=[],ids=new Set();
 if(!course||typeof course.id!=='string'||!Array.isArray(course.phases)||!course.phases.length)return ['course shape'];
 for(const ph of course.phases){if(!ph.id||!Number.isInteger(ph.bay)||!Array.isArray(ph.steps)||!ph.steps.length)errs.push('phase '+ph.id);
  for(const s of ph.steps||[]){
   if(!s.id||ids.has(s.id))errs.push('duplicate/missing id '+s.id);ids.add(s.id);
   if(!s.title||!s.text||s.text.length>70)errs.push('text '+s.id);
   if(!s.success||!['look','reach','event'].includes(s.success.type))errs.push('success '+s.id);
   if(s.success&&s.success.type==='reach'&&!(s.target&&s.target.type==='spot'&&anchorOk(s.target.anchor)))errs.push('anchor '+s.id);
   if(s.success&&s.success.type==='event'&&typeof s.success.event!=='string')errs.push('event '+s.id);
   if(!Array.isArray(s.hints)||!s.hints.length||s.hints.some((h,i)=>!(h.after>0)||!h.text||(i&&h.after<=s.hints[i-1].after)))errs.push('hints '+s.id);
  }}
 for(const s of bwTutFlatten(course))for(const r of s.requires)if(!ids.has(r))errs.push('requires '+s.id+'->'+r);
 return errs}
function bwTutAngle(a){a=(a+Math.PI)%(Math.PI*2);if(a<0)a+=Math.PI*2;return a-Math.PI}
function bwTutCreateEngine(course=BW_TUT_COURSE,opts={}){
 const steps=bwTutFlatten(course),byId=new Map(steps.map(s=>[s.id,s]));
 const anchors=opts.anchors||{};
 const emit=(kind,info)=>{st.version++;if(opts.onChange)opts.onChange(kind,info,api)};
 let st;
 function fresh(){return {status:'active',idx:0,done:new Set(),skipped:new Set(),hintLevel:0,stepT:0,clock:0,look:0,lastYaw:null,ignored:0,events:0,recovered:null,version:(st&&st.version||0)+1,completedAt:null,manualHints:0,failures:0}}
 st=fresh();
 const finished=id=>st.done.has(id)||st.skipped.has(id);
 const ready=s=>s.requires.every(finished);
 function nextIdx(from){for(let i=from;i<steps.length;i++)if(!finished(steps[i].id)&&ready(steps[i]))return i;
  for(let i=0;i<steps.length;i++)if(!finished(steps[i].id)&&ready(steps[i]))return i;return -1}
 function enterStep(i){st.idx=i;st.hintLevel=0;st.stepT=0;st.look=0;st.lastYaw=null}
 function advance(kind,id){const i=nextIdx(st.idx+1);
  if(i<0){st.status='complete';st.completedAt=st.clock;emit('course-complete',{id});return}
  const phaseChanged=steps[i].phase!==steps[st.idx].phase;enterStep(i);emit(phaseChanged?'phase':'step',{id,kind,next:steps[i].id})}
 function current(){return st.status==='active'?steps[st.idx]:null}
 function finish(how){const s=current();if(!s)return false;(how==='skip'?st.skipped:st.done).add(s.id);advance(how,s.id);return true}
 function anchorOf(s){return s&&s.target&&s.target.type==='spot'?anchors[s.target.anchor]||null:null}
 const api={course,steps,
  get state(){return st},
  current,anchorOf,
  phase(){const s=current()||steps[steps.length-1];return course.phases[s.phaseIndex]},
  progress(){const total=steps.length,done=steps.filter(s=>finished(s.id)).length,s=current();
   return {done,total,status:st.status,step:s&&s.id,phase:s&&s.phase,bay:s?s.bay:6,stepInPhase:s?s.stepInPhase+1:0,stepsInPhase:s?s.stepsInPhase:0,
    checklist:s?steps.filter(x=>x.phase===s.phase).map(x=>({id:x.id,title:x.title,state:x.id===s.id?'active':st.done.has(x.id)?'done':st.skipped.has(x.id)?'skipped':'todo'})):[]}},
  // Training-clock tick: evaluates ONLY the active step's success predicate against real game state.
  tick(dt,ctx){if(st.status!=='active')return false;dt=Math.max(0,Math.min(.5,+dt||0));st.clock+=dt;st.stepT+=dt;
   const s=current(),ok=s.success;
   if(ctx&&Number.isFinite(ctx.yaw)){if(st.lastYaw!=null)st.look+=Math.abs(bwTutAngle(ctx.yaw-st.lastYaw));st.lastYaw=ctx.yaw}
   const lvl=s.hints.filter(h=>st.stepT>=h.after).length;if(lvl>st.hintLevel){st.hintLevel=lvl;emit('hint',{id:s.id,level:lvl,auto:true})}
   if(ok.type==='look'&&st.look>=ok.rad)return finish('done');
   if(ok.type==='reach'&&ctx){const a=anchorOf(s);if(a&&Math.hypot(ctx.x-a.x,ctx.z-a.z)<=ok.r)return finish('done')}
   if(ok.type==='event'&&ok.event==='jump'&&ctx&&ctx.air>.55)return finish('done');
   return false},
  // Real action events (map opened, bounce result...). Idempotent: only the active step's event counts.
  event(name){st.events++;const s=current();if(s&&s.success.type==='event'&&s.success.event===name)return finish('done');st.ignored++;return false},
  fail(){const s=current();if(!s)return false;st.failures++;if(st.hintLevel<s.hints.length){st.hintLevel++;emit('hint',{id:s.id,level:st.hintLevel,auto:false})}return true},
  requestHint(){const s=current();if(!s)return null;st.manualHints++;if(st.hintLevel<s.hints.length)st.hintLevel++;emit('hint',{id:s.id,level:st.hintLevel,manual:true});return api.hint()},
  hint(){const s=current();if(!s||!st.hintLevel)return null;return s.hints[Math.min(st.hintLevel,s.hints.length)-1]},
  skipStep(){return finish('skip')},
  skipTutorial(){if(st.status!=='active')return false;for(const s of steps)if(!finished(s.id))st.skipped.add(s.id);st.status='skipped';emit('course-skipped',{});return true},
  replayPhase(phaseId){const ph=course.phases.find(x=>x.id===phaseId);if(!ph)return false;
   for(const s of ph.steps){st.done.delete(s.id);st.skipped.delete(s.id)}st.status='active';st.completedAt=null;enterStep(steps.findIndex(s=>s.phase===phaseId));emit('replay',{phase:phaseId});return true},
  replayTutorial(){const v=st.version;st=fresh();st.version=v;emit('replay',{phase:'all'});return true},
  restart(){const v=st.version;st=fresh();st.version=v;emit('restart',{});return true},
  checkpoint(){const s=current()||steps[steps.length-1];return s.phase},
  snapshot(){return {v:1,course:course.id,status:st.status,step:(current()||{}).id||null,done:steps.filter(s=>st.done.has(s.id)).map(s=>s.id),skipped:steps.filter(s=>st.skipped.has(s.id)).map(s=>s.id),checkpoint:api.checkpoint()}},
  // Restore from a training payload. Corrupt / unknown course / unknown step ids fall back safely; never throws.
  restore(snap){const v=st.version;st=fresh();st.version=v;
   if(snap==null){return {ok:true,recovered:null}}
   if(typeof snap!=='object'||Array.isArray(snap)||snap.v!==1){st.recovered='corrupt';emit('restore',{recovered:'corrupt'});return {ok:false,recovered:'corrupt'}}
   if(snap.course!==course.id){st.recovered='course';emit('restore',{recovered:'course'});return {ok:false,recovered:'course'}}
   const list=x=>Array.isArray(x)?x.filter(id=>typeof id==='string'&&byId.has(id)):[];
   const dropped=(Array.isArray(snap.done)?snap.done.length:0)+(Array.isArray(snap.skipped)?snap.skipped.length:0)-list(snap.done).length-list(snap.skipped).length;
   list(snap.done).forEach(id=>st.done.add(id));list(snap.skipped).forEach(id=>{if(!st.done.has(id))st.skipped.add(id)});
   const badList=(snap.done!=null&&!Array.isArray(snap.done))||(snap.skipped!=null&&!Array.isArray(snap.skipped));
   let rec=dropped>0||badList?'ids':null;
   if(snap.status==='complete'||snap.status==='skipped'){if(steps.every(s=>finished(s.id))){st.status=snap.status;st.idx=steps.length-1}else rec='status'}
   if(st.status==='active'){
    const want=typeof snap.step==='string'&&byId.has(snap.step)?steps.findIndex(s=>s.id===snap.step):-1;
    if(snap.step!=null&&want<0)rec='step';
    const i=want>=0&&!finished(snap.step)&&ready(steps[want])?want:nextIdx(0);
    if(i<0){st.status='complete';st.idx=steps.length-1}else enterStep(i);
   }
   st.recovered=rec;emit('restore',{recovered:rec});return {ok:!rec,recovered:rec}}
 };
 return api;
}
