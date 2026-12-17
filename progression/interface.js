// Scripted dialogues and mobile-safe journal.
let storyView='journal',storySpeaker=null,storyDialogue=[];
let storyTrackerCollapsed=false;try{storyTrackerCollapsed=localStorage.getItem('ebm-mission-tracker-collapsed')==='1'}catch(e){}
function storySetTrackerCollapsed(value){storyTrackerCollapsed=!!value;const b=$('missionTrackerToggle');$('missionTrackerGoals').hidden=storyTrackerCollapsed;b.textContent=storyTrackerCollapsed?'+':'−';b.setAttribute('aria-expanded',String(!storyTrackerCollapsed));b.setAttribute('aria-label',storyTrackerCollapsed?'Expand mission objectives':'Minimise mission objectives');try{localStorage.setItem('ebm-mission-tracker-collapsed',storyTrackerCollapsed?'1':'0')}catch(e){}}
function storyOpen(view='journal',npc=null){
 if(!playing||mapOn||blueprint||$('inventory').open||flight||grip)return;
 stopInput();playing=false;$('worldPrompts').hidden=true;storyView=view;storySpeaker=npc;storyDialogue=[];if(view==='talk'&&npc){const m=storyMissions[story.step];storyDialogue=[{speaker:'npc',text:m?.npc===npc.id?m.intro:story.flags[npc.id]?'Good to see you again.':'You are not alone in Blackwater.'}];}storyPaint();$('storyDialog').showModal();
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
  const next=storyButton('Click or tap to continue  ›',storyContinue,root);next.id='dialogueContinue';return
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
 $('storyTitle').textContent=storyView==='talk'?'Talking to '+storySpeaker.name:storyView==='craft'?'Crafting & blueprints':'Mission journal';
 $('storyClose').textContent=storyView==='talk'?'Leave':'Close';
 if(storyView==='talk'){storyPaintTalk(root,m);return}
 if(storyView==='journal'){
  storyElement('p','Resistance support: '+story.rep+' · '+(sandbox?'Sandbox: blueprints unlocked':'Survival'),root,'storySpeech');
  if(m){
   storyElement('h3','CURRENT · '+m.name,root);storyElement('p',story.accepted?m.objective:'Speak to '+storyContact().name+' to accept this mission.',root);
   for(const [done,label] of storyGoalRows())storyElement('p',(done?'✓ ':'○ ')+label,root);
   if(story.step===6&&story.accepted&&story.flags.bw2Notebook&&!story.flags.bw2Analysed)storyButton('Analyse notebook at research station',()=>{storyAnalyse();storyPaint()},root,!storyStation('research_station'));
   for(const e of storyEvidence)if(story.flags[e.id])storyElement('p',e.name+' · '+e.record,root,'storySpeech');
   const target=storyTarget(region())||storyTarget();storyButton('Track '+target.name+' on map',()=>{storyTrack();storyClose();note('MISSION TARGET MARKED')},root);
  }else storyElement('p','The excavation chapter is complete. Powering Up is the next planned mission.',root);
  storyButton('Crafting & blueprints',()=>{storyView='craft';storyPaint()},root);
  storyElement('h3','Completed missions',root);for(const q of storyMissions.slice(0,story.step))storyElement('p','✓ '+q.name,root);if(!story.step)storyElement('p','None yet',root);
  storyElement('h3','Upcoming chapters',root);for(const q of storyMissions.slice(story.step+1))storyElement('p',q.name,root,'storyLocked');for(const q of storyFuture)storyElement('p',q+' · planned',root,'storyLocked');return;
 }
 storyElement('p','Craft at your base. Place machines in the world; use them within 5 m. Materials come from carried supplies, then storage.',root,'storySpeech');
 storyButton('Back to journal',()=>{storyView='journal';storyPaint()},root);
 for(const r of storyRecipes){
  const row=storyElement('section','',root,'storyRecipe');storyElement('h3',r.name,row);storyElement('p',r.desc,row);
  storyElement('p',Object.entries(r.cost).map(([k,n])=>n+' '+k+' ('+(sandbox?'∞':available(k))+' available)').join(' · '),row,'storyCost');
  const issue=storyRecipeIssue(r);if(issue)storyElement('p',issue,row,'storyLocked');
  storyButton(r.machine?'Place in Build mode':r.id==='steel'?'Smelt':'Craft',()=>{if(r.machine){storyClose();openPlanner(r.machine)}else{storyCraft(r.id);storyPaint()}},row,!!issue);
 }
 storyElement('h3','Future machine blueprints',root);for(const n of ['Anvil','Sawmill','Crusher','Generator','Battery','Conveyor','CNC machine','3D printer','Excavator','Chemical reactor','Elastic synthesiser'])storyElement('p',n+' · future chapter',root,'storyLocked');
}
$('missionTrackerTitle').onclick=()=>storyOpen('journal');
$('missionTrackerToggle').onclick=()=>storySetTrackerCollapsed(!storyTrackerCollapsed);
storySetTrackerCollapsed(storyTrackerCollapsed);
$('storyClose').onclick=storyClose;$('storyDialog').oncancel=e=>{e.preventDefault();storyClose()};
$('storyJournalTab').onclick=()=>{storyView='journal';storyPaint()};$('storyCraftTab').onclick=()=>{storyView='craft';storyPaint()};
window.addEventListener('keydown',e=>{if(!$('storyDialog').open)return;e.stopImmediatePropagation();if(e.code==='Escape'){e.preventDefault();storyClose();return}if(storyView!=='talk')return;if(e.code==='Space'||e.code==='Enter'){const b=$('dialogueContinue');if(b){e.preventDefault();if(!e.repeat)b.click()}return}if(/^Digit[1-9]$/.test(e.code)){e.preventDefault();if(!e.repeat)$('storyBody').querySelector('[data-choice="'+e.code.slice(-1)+'"]')?.click()}},true);
// Temporary lightweight human meshes and physical sign boards.
function drawStoryHuman(n,protest=false){
 const x=n.x,z=n.z,c=n.coat,skin=[.55,.38,.28],pants=[.18,.20,.21],shoe=[.12,.12,.11];
 for(const side of [-1,1]){rod([x+side*.13,.12,z],[x+side*.13,.86,z],.105,pants);box(x+side*.13,.075,z+.045,.21,.15,.32,shoe)}
 box(x,1.13,z,.51,.57,.27,c);rod([x,1.36,z],[x,1.57,z],.105,skin);box(x,1.66,z,.24,.29,.23,skin);box(x,1.8,z-.025,.25,.11,.24,[.16,.13,.10]);
 for(const side of [-1,1]){rod([x+side*.27,1.32,z],[x+side*.34,protest?1.49:.93,z+.09],.075,c);rod([x+side*.34,protest?1.49:.93,z+.09],[x+side*.30,protest?1.82:.75,z+.18],.055,skin)}
 if(protest){rod([x+.3,1.62,z+.18],[x+.3,2.65,z+.18],.025,[.35,.27,.15]);box(x+.3,2.35,z+.18,1.05,.6,.055,[.74,.66,.48])}
}
function drawStoryWorld(){const e=storyActiveEvidence();if(storyEvidenceHere(e)&&Math.hypot(e.x-p.x,e.z-p.z)<25){box(e.x,.25,e.z,.7,.5,.44,[.32,.35,.33]);box(e.x,.51,e.z,.69,.06,.42,[.91,.9,.76]);box(e.x,.27,e.z+.23,.2,.11,.03,[1.8,1.35,.3]);}if(underground||p.z<=14)return;for(const n of storyContacts)if(Math.hypot(n.x-p.x,n.z-p.z)<32)drawStoryHuman(n);for(const n of storyProtesters)if(Math.hypot(n.x-p.x,n.z-p.z)<25)drawStoryHuman(n,true)}
function storyPlacards(){
 const root=$('storySigns');root.hidden=underground||p.z<=14||!playing||!!blueprint;if(root.hidden)return;
 for(let i=0;i<storyProtesters.length;i++){const n=storyProtesters[i],el=root.children[i],pt=project(n.x+.3,2.35,n.z+.18);
  const show=pt&&Math.hypot(n.x-p.x,n.z-p.z)<13&&pt.x>15&&pt.x<innerWidth-15&&pt.y>65&&pt.y<innerHeight-90;
  el.hidden=!show;if(show){el.style.left=pt.x+'px';el.style.top=pt.y+'px';el.style.fontSize=Math.max(6,Math.min(11,pt.unit*.13))+'px';el.style.maxWidth=Math.max(36,Math.min(100,pt.unit))+'px'}
 }
}
for(const n of storyProtesters)storyElement('span',n.sign,$('storySigns')).hidden=true;
