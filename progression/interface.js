// Scripted dialogues and mobile-safe journal.
let storyView='journal',storySpeaker=null,storyLine='';
function storyOpen(view='journal',npc=null){
 if(!playing||mapOn||blueprint||$('inventory').open||flight||grip)return;
 stopInput();playing=false;$('worldPrompts').hidden=true;storyView=view;storySpeaker=npc;storyLine='';storyPaint();$('storyDialog').showModal();
}
function storyClose(){if(!$('storyDialog').open)return;$('storyDialog').close();playing=true;lastMini=-1}
function storyElement(tag,value,parent,cls=''){const el=document.createElement(tag);if(cls)el.className=cls;el.textContent=value;parent.append(el);return el}
function storyButton(label,fn,parent,disabled=false){const b=storyElement('button',label,parent);b.type='button';b.disabled=disabled;b.onclick=fn;return b}
function storyTalk(n){if(!n||Math.hypot(n.x-p.x,n.z-p.z)>3.5||underground)return note('MOVE CLOSER TO TALK');storyOpen('talk',n)}
function storyPaint(){
 const root=$('storyBody');root.replaceChildren();const m=storyMissions[story.step];
 $('storyTitle').textContent=storyView==='talk'?storySpeaker.name+' · '+storySpeaker.role:storyView==='craft'?'Crafting & blueprints':'Mission journal';
 if(storyView==='talk'){
  const n=storySpeaker;
  storyElement('p',storyLine||(m?.npc===n.id?m.intro:story.flags[n.id]?'Good to see you again.':'You are not alone in Blackwater.'),root,'storySpeech');
  for(const [question,answer] of (m?.npc===n.id&&m.lines?m.lines:n.lines))storyButton(question,()=>{story.flags[n.id]=true;saveWorld();storyLine=answer;storyPaint()},root);
  if(m?.npc===n.id){
   storyElement('h3',m.name,root);storyElement('p',m.objective,root);
   storyButton(!story.accepted?'Accept mission':m.need()?'Complete mission':'Requirements not met',()=>{
    const completing=story.accepted;const reply=m.reply;if(storyQuestAction(n.id)){storyLine=completing?reply:m.intro;storyPaint()}
   },root,story.accepted&&!m.need());
  }
  storyButton('Open mission journal',()=>{storyView='journal';storyPaint()},root);return;
 }
 if(storyView==='journal'){
  storyElement('p','Resistance support: '+story.rep+' · '+(sandbox?'Sandbox: blueprints unlocked':'Survival'),root,'storySpeech');
  if(m){
   storyElement('h3','CURRENT · '+m.name,root);storyElement('p',story.accepted?m.objective:'Speak to '+storyContact().name+' to accept this mission.',root);
   if(story.step===0)storyElement('p','Bands: '+Math.min(p.bands,3)+' / 3',root);
   if(story.step===2)storyElement('p','Base: '+(base?.name||'Not claimed')+' · Wood '+storyOwned('wood')+'/4 · Stone '+storyOwned('stone')+'/3',root);
   if(story.step===3)storyElement('p','Starter tools: '+['axe','pickaxe','hammer','shovel'].filter(k=>story.gear[k]).length+'/4 · Workbench: '+(storyMachineExists('workbench')?'Built':'Not built'),root);
   if(story.step===4)storyElement('p','Furnace: '+(storyMachineExists('furnace')?'Built':'Not built')+' · Steel tools: '+['axe','pickaxe'].filter(k=>story.gear[k]>=3).length+'/2',root);
   for(const [done,label] of storyEvidenceChecklist())storyElement('p',(done?'✓ ':'○ ')+label,root);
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
  storyButton(r.machine?'Place in Build mode':r.output?'Smelt':'Craft',()=>{if(r.machine){storyClose();openPlanner(r.machine)}else{storyCraft(r.id);storyPaint()}},row,!!issue);
 }
 storyElement('h3','Future machine blueprints',root);for(const n of ['Anvil','Sawmill','Crusher','Generator','Battery','Conveyor','CNC machine','3D printer','Excavator','Chemical reactor','Elastic synthesiser'])storyElement('p',n+' · future chapter',root,'storyLocked');
}
$('storyClose').onclick=storyClose;$('storyDialog').oncancel=e=>{e.preventDefault();storyClose()};
$('storyJournalTab').onclick=()=>{storyView='journal';storyPaint()};$('storyCraftTab').onclick=()=>{storyView='craft';storyPaint()};
window.addEventListener('keydown',e=>{if(!$('storyDialog').open)return;e.stopImmediatePropagation();if(e.code==='Escape'){e.preventDefault();storyClose()}},true);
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
