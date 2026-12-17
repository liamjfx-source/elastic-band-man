// Scripted dialogues and mobile-safe journal.
let storyView='journal',storySpeaker=null,storyDialogue=[];
let storyTrackerCollapsed=true;try{const saved=localStorage.getItem('ebm-mission-tracker-simple');if(saved!==null)storyTrackerCollapsed=saved==='1'}catch(e){}
function storySetTrackerCollapsed(value){storyTrackerCollapsed=!!value;const b=$('missionTrackerToggle');$('missionTrackerGoals').hidden=storyTrackerCollapsed;$('missionTrackerNext').hidden=!storyTrackerCollapsed;b.textContent=storyTrackerCollapsed?'+':'−';b.setAttribute('aria-expanded',String(!storyTrackerCollapsed));b.setAttribute('aria-label',storyTrackerCollapsed?'Expand mission objectives':'Minimise mission objectives');try{localStorage.setItem('ebm-mission-tracker-simple',storyTrackerCollapsed?'1':'0')}catch(e){}}
function storyOpen(view='journal',npc=null){
 if(!playing||mapOn||blueprint||$('inventory').open||flight||grip)return;
 stopInput();playing=false;$('worldPrompts').hidden=true;storyView=view;storySpeaker=npc;storyDialogue=[];if(view==='talk'&&npc){const m=storyMissions[story.step];storyDialogue=[{speaker:'npc',text:m?.npc===npc.id?m.intro:story.flags[npc.id]?'Good to see you again.':'You are not alone in Blackwater.'}];}storyPaint();$('storyDialog').showModal();$('storyDialog').scrollTop=0;
}
function storyClose(){if(!$('storyDialog').open)return;$('storyDialog').close();storyDialogue=[];playing=true;lastMini=-1;storyHud()}
function storyElement(tag,value,parent,cls=''){const el=document.createElement(tag);if(cls)el.className=cls;el.textContent=value;parent.append(el);return el}
function storyButton(label,fn,parent,disabled=false){const b=storyElement('button',label,parent);b.type='button';b.disabled=disabled;b.onclick=fn;return b}
function storyTalk(n){if(!n||Math.hypot(n.x-p.x,n.z-p.z)>3.5||underground)return note('MOVE CLOSER TO TALK');storyOpen('talk',n)}
// One utterance at a time; the journal remains a separate view.
function storyChoose(n,question,answer){
 story.flags[n.id]=true;saveWorld();
 storyDialogue=[{speaker:'player',text:question},{speaker:'npc',text:answer}];storyPaint();
}
function storyQuestChoice(n){
 const m=storyMissions[story.step];if(!m||m.npc!==n.id)return;
 if(!story.accepted){if(storyQuestAction(n.id)){storyDialogue=[{speaker:'player',text:"I'll help."},{speaker:'npc',text:m.objective},{speaker:'system',text:'Mission started: '+m.name}];storyPaint()}return}
 if(!m.need()){
  const remaining=storyGoalRows().slice(0,-1).filter(([done])=>!done).map(([,label])=>label);
  storyChoose(n,'What do I still need to do?',remaining.length?'Still to do: '+remaining.join('; ')+'.':m.objective);return
 }
 if(storyQuestAction(n.id)){storyDialogue=[{speaker:'player',text:"I've done what you asked."},{speaker:'npc',text:m.reply},{speaker:'system',text:'Mission complete: '+m.name}];storyPaint()}
}
function storyContinue(){if(storyView!=='talk'||!storyDialogue.length)return;storyDialogue.shift();storyPaint()}
function storyPaintTalk(root,m){
 const n=storySpeaker;
 if(storyDialogue.length){
  const line=storyDialogue[0],frame=storyElement('div','',root,'dialogueFrame '+line.speaker);
  const icon=storyElement('div',line.speaker==='npc'?n.name.split(' ').map(x=>x[0]).join(''):line.speaker==='player'?'E':'✓',frame,'dialoguePortrait');
  icon.setAttribute('aria-hidden','true');
  if(line.speaker==='npc')icon.style.setProperty('--coat','rgb('+n.coat.map(v=>Math.round(v*255)).join(',')+')');
  const words=storyElement('div','',frame,'dialogueWords');
  storyElement('h3',line.speaker==='npc'?n.name:line.speaker==='player'?'Elastic Band Man':'Mission journal',words);
  storyElement('p',line.text,words);
  const next=storyButton('Next  ›',storyContinue,root);next.id='dialogueContinue';return
 }
 const label=storyElement('p','Choose a response',root,'dialoguePrompt');
 const options=[];if(m?.npc===n.id)options.push([!story.accepted?"I'll help. (Start mission)":m.need()?"I've completed the task.":"What do I still need to do?",()=>storyQuestChoice(n)]);
 for(const [question,answer] of (m?.npc===n.id&&m.lines?m.lines:n.lines))options.push([question,()=>storyChoose(n,question,answer)]);
 options.push(['Open mission journal',()=>{storyView='journal';storyPaint()}],['Goodbye.',storyClose]);
 for(const [i,[caption,fn]] of options.entries()){const b=storyButton((i+1)+'.  '+caption,fn,root);b.className='dialogueChoice';b.dataset.choice=String(i+1)}
}
function storyPaint(){
 const root=$('storyBody'),dialog=$('storyDialog');root.replaceChildren();const m=storyMissions[story.step];
 dialog.classList.toggle('talkMode',storyView==='talk');$('storyTabs').hidden=storyView==='talk';
 $('storyTitle').textContent=storyView==='talk'?'Talking to '+storySpeaker.name:storyView==='craft'?'Make things':storyView==='grid'?'Power & machines':'Missions';
 $('storyClose').textContent=storyView==='talk'?'Leave':'Close';
 if(storyView==='talk'){storyPaintTalk(root,m);return}
 if(storyView==='grid'){gridPaint(root);return}
 if(storyView==='journal'){
  storyElement('p',sandbox?'Explore and build freely.':'Follow the steps below.',root,'storySpeech');
  if(m){
   storyElement('h3','CURRENT · '+m.name,root);storyElement('p',story.accepted?m.objective:'Speak to '+storyContact().name+' to accept this mission.',root);
   for(const [done,label] of storyGoalRows())storyElement('p',(done?'✓ ':'○ ')+label,root);
   if(story.step===6&&story.accepted&&story.flags.bw2Notebook&&!story.flags.bw2Analysed)storyButton('Analyse notebook at research station',()=>{storyAnalyse();storyPaint()},root,!storyStation('research_station'));
   for(const e of storyEvidence)if(story.flags[e.id])storyElement('p',e.name+' · '+e.record,root,'storySpeech');
   const target=storyTarget(region())||storyTarget();storyButton('Track '+target.name+' on map',()=>{storyTrack();storyClose();note('MISSION TARGET MARKED')},root);
  }else storyElement('p','The lights are on. Your workshop is ready to expand.',root);
  storyButton('Crafting & blueprints',()=>{storyView='craft';storyPaint()},root);
  const history=storyElement('details','',root);storyElement('summary','Completed missions ('+story.step+')',history);for(const q of storyMissions.slice(0,story.step))storyElement('p','✓ '+q.name,history);if(!story.step)storyElement('p','None yet',history);return;
 }
 storyElement('p','Make tools at your base. Choose an item below.',root,'storySpeech');
 storyButton('Back to journal',()=>{storyView='journal';storyPaint()},root);
 const known=storyRecipes.filter(storyKnown);
 // Keep new blueprints close to the top without hiding earlier tools and repairs.
 if(!sandbox&&story.step>=8)known.sort((a,b)=>Number(b.step===story.step)-Number(a.step===story.step));
 if(!known.length)storyElement('p','Follow your missions to learn how to make tools.',root,'storySpeech');
 for(const r of known){
  const row=storyElement('section','',root,'storyRecipe');storyElement('h3',r.name,row);storyElement('p',r.desc,row);
  storyElement('p',Object.entries(r.cost).map(([k,n])=>n+' '+k+' ('+(sandbox?'∞':available(k))+' available)').join(' · '),row,'storyCost');
  const issue=storyRecipeIssue(r);if(issue)storyElement('p',issue,row,'storyLocked');
  storyButton(r.machine?'Build':'Make',()=>{if(r.machine){storyClose();openPlanner(r.machine)}else{storyCraft(r.id);storyPaint()}},row,!!issue);
 }
 const locked=storyRecipes.filter(r=>!storyKnown(r));if(locked.length){const later=storyElement('details','',root);storyElement('summary','Locked recipes ('+locked.length+')',later);for(const r of locked)storyElement('p',r.name+' — '+storyRecipeIssue(r),later,'storyLocked')}
}
$('missionTrackerTitle').onclick=()=>storyOpen('journal');
$('missionTrackerToggle').onclick=()=>storySetTrackerCollapsed(!storyTrackerCollapsed);
storySetTrackerCollapsed(storyTrackerCollapsed);
$('storyClose').onclick=storyClose;$('storyDialog').oncancel=e=>{e.preventDefault();storyClose()};
$('storyJournalTab').onclick=()=>{storyView='journal';storyPaint()};$('storyCraftTab').onclick=()=>{storyView='craft';storyPaint()};
window.addEventListener('keydown',e=>{if(!$('storyDialog').open)return;e.stopImmediatePropagation();if(e.code==='Escape'){e.preventDefault();storyClose();return}if(storyView!=='talk')return;if(e.code==='Space'||e.code==='Enter'){const b=$('dialogueContinue');if(b){e.preventDefault();if(!e.repeat)b.click()}return}if(/^Digit[1-9]$/.test(e.code)){e.preventDefault();if(!e.repeat)$('storyBody').querySelector('[data-choice="'+e.code.slice(-1)+'"]')?.click()}},true);
// BW-48: the NPC clock only advances on visible rendered frames.
let bwNpcClock=0,bwNpcFrameTime=null;
const bwNpcTalkWeights=new Map();
function bwNpcFrame(t,speaker){
 const dt=bwNpcFrameTime===null?0:Math.min(.05,Math.max(0,(t-bwNpcFrameTime)/1000));
 bwNpcClock+=dt;bwNpcFrameTime=t;
 for(const [n,w] of bwNpcTalkWeights)if(n!==speaker){
  const weight=Math.max(0,w-dt/.35);
  if(weight===0)bwNpcTalkWeights.delete(n);else bwNpcTalkWeights.set(n,weight);
 }
 if(speaker)bwNpcTalkWeights.set(speaker,Math.min(1,(bwNpcTalkWeights.get(speaker)||0)+dt/.25));
}
// BW-30: subtle idle and sign lift. The sign board, grip and both printed
// faces share one world-space vertical displacement; no camera-facing text.
function bwContactMotion(n,t,protest=false){
 const phase=n.x*.41+n.z*.29;
 const breath=Math.sin(t*2.1+phase)*.018;
 const lift=protest?.075*(.5+.5*Math.sin(t*2.8+phase)):0;
 const gesture=protest?0:.055*Math.sin(t*1.6+phase);
 return {breath,lift,gesture};
}
function drawStoryHuman(n,protest=false,t=now,talk=0){
 const x=n.x,z=n.z,c=n.coat,skin=[.55,.38,.28],pants=[.18,.20,.21],shoe=[.12,.12,.11];
 const {breath,lift,gesture}=bwContactMotion(n,t,protest);
 const beat=protest?0:talk*talk*(3-2*talk)*(.5+.5*Math.sin(t*5));
 const nod=-.012*beat;
 for(const side of [-1,1]){rod([x+side*.13,.12,z],[x+side*.13,.86,z],.105,pants);box(x+side*.13,.075,z+.045,.21,.15,.32,shoe)}
 box(x,1.13+breath,z,.51,.57,.27,c);rod([x,1.36+breath,z],[x,1.57+breath+nod,z],.105,skin);box(x,1.66+breath+nod,z,.24,.29,.23,skin);box(x,1.8+breath+nod,z-.025,.25,.11,.24,[.16,.13,.10]);
 for(const side of [-1,1]){
  const hold=protest?(side===1?lift:lift*.65):gesture*side;
  const stroke=side===1?beat:0;
  const elbow=[x+side*.34,(protest?1.49:.93)+hold+.055*stroke,z+.09+.035*stroke];
  rod([x+side*.27,1.32+breath,z],elbow,.075,c);
  rod(elbow,[x+side*.30,(protest?1.82:.75)+hold+.16*stroke,z+.18+.10*stroke],.055,skin);
 }
 if(protest){const y=2.35+lift;rod([x+.3,1.62+lift,z+.18],[x+.3,2.65+lift,z+.18],.025,[.35,.27,.15]);box(x+.3,y,z+.18,1.05,.6,.055,[.74,.66,.48]);drawProtestPlacard(protestSigns.indexOf(n.sign),x+.3,y,z+.18,1.05,.6,.055)}
}
function drawStoryWorld(){const e=storyActiveEvidence();if(storyEvidenceHere(e)&&Math.hypot(e.x-p.x,e.z-p.z)<25){box(e.x,.25,e.z,.7,.5,.44,[.32,.35,.33]);box(e.x,.51,e.z,.69,.06,.42,[.91,.9,.76]);box(e.x,.27,e.z+.23,.2,.11,.03,[1.8,1.35,.3]);}if(underground||p.z<=14)return;for(const n of storyContacts)if(Math.hypot(n.x-p.x,n.z-p.z)<32)drawStoryHuman(n,false,bwNpcClock,bwNpcTalkWeights.get(n)||0);for(const n of storyProtesters)if(Math.hypot(n.x-p.x,n.z-p.z)<25)drawStoryHuman(n,true,bwNpcClock)}

