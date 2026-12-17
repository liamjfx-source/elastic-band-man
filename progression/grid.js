// Electricity controls share the journal pause. The simulation only runs back in the world.
let gridSelected=null,gridMessage='',gridConfirm=false;
function gridName(b){return partsForBuild[b.kind][0]+' #'+b.gridId}
function gridNearby(){return nearest(furniture.filter(gridInReach),5)}
function gridOpen(b){
 if(!gridInReach(b))return note('Move within 5 m of the machine');
 gridSelected=b;gridMessage='';gridConfirm=false;storyOpen('grid');
}
function gridStatus(b){
 if(b.kind==='generator')return (sandbox?'Unlimited fuel':Math.ceil(b.fuel)+' s fuel')+' · '+(b.energized?'Running':!sandbox&&!b.fuel?'Empty':'Standby');
 if(b.kind==='battery')return Math.round(b.energy)+' / 120 stored · '+Math.round(b.energy/1.2)+'%';
 if(b.kind==='grid_light')return (b.energized?'Lit':'Dark')+' · Draws 1 power';
 if(!b.batch)return 'Idle';
 if(!b.batch.left)return 'Ready to collect';
 return (b.energized?'Running':'Queued')+' · '+b.batch.left.toFixed(1)+' s left';
}
function gridPaint(root){
 const near=furniture.filter(gridInReach).sort((a,b)=>Math.hypot(p.x-a.x,p.z-a.z)-Math.hypot(p.x-b.x,p.z-b.z));
 if(!near.includes(gridSelected)){gridSelected=near[0];gridMessage='';gridConfirm=false}
 const b=gridSelected;
 if(!b){
  storyElement('p','Tap a machine to use it, or come within 5 m. Find generators in Build → Machines and batteries under Power.',root,'storySpeech');
  storyButton('Browse blueprints',()=>{storyView='craft';storyPaint()},root);return;
 }
 const stock=k=>sandbox?'∞':available(k);
 const change=(fn,success)=>{
  const error=fn();gridMessage=error||success;gridConfirm=false;storyPaint();
 };
 const action=(id,label,fn,success,disabled=false)=>{
  const button=storyButton(label,()=>change(fn,success),root,disabled);
  button.dataset.gridAction=id;return button;
 };
 const nav=storyElement('div','',root,'gridPick');
 for(const device of near){
  const btn=storyButton(gridName(device),()=>{gridSelected=device;gridConfirm=false;gridMessage='';storyPaint()},nav);
  btn.setAttribute('aria-pressed',String(device===b));
 }
 storyElement('h3',gridName(b)+' · '+gridStatus(b),root);
 if(b.kind==='battery'){
  const meter=storyElement('progress','',root);meter.max=120;meter.value=b.energy;
  meter.setAttribute('aria-label','Stored energy');
 }
 const message=storyElement('p',gridMessage||'Close to run the grid. Power and production pause in menus.',root,'storySpeech');
 message.setAttribute('role','status');
 if(b.kind==='generator'){
  storyElement('p','Supplies 4 power. Only burns fuel under load.',root);
  if(!sandbox&&!stock('fuel'))storyElement('p','Make fuel from wood at the workbench.',root,'storyCost');
  if(!sandbox)action('refuel','Add 1 fuel · +60 s ('+stock('fuel')+' available)',()=>gridRefuel(b),'Added 60 seconds of fuel.',!stock('fuel'));
 }else if(b.kind==='battery'){
  storyElement('p','Stores spare power and supplies up to 4 when demand rises.',root);
 }else if(gridProducts[b.kind]){
  const {input,output}=gridProducts[b.kind],issue=gridAccess(b);
  storyElement('p','2 '+input+' → 2 '+output+' · 3 power for 5 seconds.',root);
  if(issue)storyElement('p',issue,root,'storyCost');
  else if(b.batch?.left===0)action('collect','Collect 2 '+output,()=>gridCollect(b),'Collected 2 '+output+'.');
  else if(b.batch)storyElement('p','Close this panel to run the batch. If it stalls, check the cables and fuel.',root,'storyCost');
  else{
   if(!gridPowered(b))storyElement('p','Connect to a live power source first.',root,'storyCost');
   action('start','Start batch · 2 '+input+' ('+stock(input)+' available)',()=>gridStart(b),'Batch loaded. Close the panel to run it.',!gridPowered(b)||(!sandbox&&stock(input)<2));
  }
 }
 storyElement('h3','Cables · '+stock('cable')+' available',root);
 const targets=[...gridDevices.values()].filter(q=>gridValidLink(b,q));
 if(!targets.length)storyElement('p','Place another machine within 10 m on the same level.',root);
 for(const q of targets){
  const linked=b.links.includes(q.gridId);
  const name=gridName(q),dist=Math.hypot(q.x-b.x,q.z-b.z).toFixed(1);
  const button=storyButton((linked?'Disconnect ':'Connect ')+name+' · '+dist+' m',
    ()=>change(()=>gridLink(b,q),(linked?'Disconnected ':'Connected ')+name+'. Close to resume.'),root,!linked&&!stock('cable'));
  button.dataset.connect=q.gridId;button.classList.toggle('gridLinked',linked);
 }
 storyElement('p','Each link costs 1 cable. Disconnecting loses the cable. Make more at your workbench.',root,'storyCost');
 if(gridConfirm){
  storyButton('Confirm removal · lose fuel, charge and cables',()=>{
   if(!gridInReach(b)||b.batch||!furniture.includes(b))return;
   gridUnlinkAll(b);furniture.splice(furniture.indexOf(b),1);xp.demolition+=20;
   sceneryKey=null;saveWorld();storyClose();note('Removed '+gridName(b));
  },root);
  storyButton('Keep machine',()=>{gridConfirm=false;storyPaint()},root);
 }else storyButton(b.batch?'Collect before dismantling':'Dismantle machine…',()=>{gridConfirm=true;storyPaint()},root,!!b.batch);
}
$('storyGridTab').onclick=()=>{gridSelected=gridNearby();gridConfirm=false;gridMessage='';storyView='grid';storyPaint();$('storyDialog').scrollTop=0};
