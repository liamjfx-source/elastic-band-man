function openPlanner(kind='wall'){
 if(!playing||blueprint)return;
 if(grip||flight||p.y>.26){note('STAND ON THE GROUND TO BUILD');return}
 if(!underground&&p.z<=14){note('BUILD AT A SURFACE BASE OR IN YOUR DUNGEON');return}
 stopInput();$('worldPrompts').hidden=true;
 blueprint={kind,turn:0,point:null,undo:[],pitch,zoom};
 pitch=1.04;zoom=.96;
 document.body.classList.add('planning');$('planner').hidden=$('planStock').hidden=false;
 $('notice').textContent='';noteUntil=0;
 // Apply the new view immediately, including before the first tap.
 render();
}
function closePlanner(){
 if(!blueprint)return;
 cancelScene();clearTouches();
 pitch=blueprint.pitch;zoom=blueprint.zoom;arm=6.6;armTime=now;
 blueprint=null;keys={};joy=[0,0];sid=null;knob.style.transform='';
 document.body.classList.remove('planning');$('planner').hidden=$('planStock').hidden=true;
}
function planAt(cx,cy){
 // Invert the actual camera's projection onto the plane of the ground.
 const m=cameraMatrix;if(!m)return;
 const u=cx*2/canvas.clientWidth-1,v=1-cy*2/canvas.clientHeight;
 const a=m[0]-u*m[3],b=m[8]-u*m[11],c=u*m[15]-m[12];
 const d=m[1]-v*m[3],e=m[9]-v*m[11],f=v*m[15]-m[13],det=a*e-b*d;
 if(Math.abs(det)<1e-5)return;
 const x=(c*e-b*f)/det,z=(a*f-c*d)/det;
 if(!project(x,0,z))return;
 const snapped=buildingSpot(blueprint.kind,{x,z},blueprint.turn);
 blueprint.point={x:snapped.x,z:snapped.z};syncPlanner();
}
function buildDestination(){
 return base||nearest(plots,Infinity);
}
function syncPlanner(){
 stockBar();
 const {kind,point,turn,undo}=blueprint;
 const b=buildingSpot(kind,point,turn),digging=kind==='dig';
 const anchor=project(b.x,.15,b.z);
 // The centre must be visible above the toolbar before committing a placement.
 const hudTop=$('planner').getBoundingClientRect().top;
 const visible=anchor&&anchor.x>=0&&anchor.x<=innerWidth&&anchor.y>0&&anchor.y<hudTop;
 const error=buildIssue(b)||(!digging&&cameraMatrix&&!visible?'Tap ground to move':'');
 const claimFirst=needsClaim(kind);
 const claimable=claimFirst&&!underground&&nearest(plots,8);
 const dest=claimFirst&&(claimable||buildDestination());
 const cost=sandbox?'Free':Object.entries(partsForBuild[kind][4]).map(([k,n])=>n+' '+k).join(' · ');
 const hint=claimFirst?(claimable?'Claim '+titleCase(dest.name):titleCase(dest.name)+' · '+Math.round(Math.hypot(dest.x-p.x,dest.z-p.z))+' m'):
  error||(digging?'Excavate room '+(rooms+1):'Ready to place');
 const set=(id,v)=>{if($(id).textContent!==v)$(id).textContent=v};
 set('planGuide',claimFirst?(claimable?'Claim this building to start':'Build near a claimed building'):
   digging?'Adds a room below your base':'Tap to move piece  ·  Drag to look');
 set('planInfo',hint);set('planCost',cost);
 set('planRotate','Rotate 90°');
 const direction='Facing '+turn*90+'°';
 if($('planRotate').title!==direction)$('planRotate').title=direction;
 set('planPlace',claimFirst?(claimable?'Claim':'Mark base'):digging?'Dig':'Place');
 const disable=(id,v)=>{if($(id).disabled!==v)$(id).disabled=v};
 disable('planPlace',!!error&&!claimFirst);
 disable('planUndo',!undo.length);
 disable('planRotate',digging);
 $('planner').classList.toggle('invalid',!!error&&!claimFirst);
 $('planner').classList.toggle('unclaimed',claimFirst);
 for(const elem of $('planItems').children){
  const on=String(elem.dataset.piece===kind);
  if(elem.getAttribute('aria-pressed')!==on)elem.setAttribute('aria-pressed',on);
 }
 return {b,error};
}
function placeBuild(kind,point=null,turn=0){
 if(kind==='dig'||!Object.prototype.hasOwnProperty.call(partsForBuild,kind))return false;
 const b=buildingSpot(kind,point,turn),error=buildIssue(b);
 if(error){note(error);return false}
 const cost=partsForBuild[kind][4];
 const used={};
 for(const k of Object.keys(cost))used[k]=Math.min(inv[k],cost[k]);
 if(!pay(cost))return false;
 selectedTool="hammer";
 const solid=!underground&&(kind==='wall'||kind==='barricade');
 if(solid)Object.assign(b,{mat:'wood',n:3,plot:base?.name||null});
 const list=solid?structures:furniture;
 list.push(b);xp.build+=40;
 if(blueprint)blueprint.undo.push({b,list,used});
 saveWorld();tone(270,.12);
 return true;
}
$('planCancel').onclick=closePlanner;
$('planRotate').onclick=()=>{blueprint.turn=(blueprint.turn+1)%4;syncPlanner()};
$('planUndo').onclick=()=>{
 if(!blueprint?.undo.length)return;
 if(blueprint.undo[blueprint.undo.length-1].b.kind==='dig'&&underground&&p.z<219-(rooms-1)*6){
  note('STEP OUT OF THE NEW ROOM TO UNDO',2);return;
 }
 const {b,list,used}=blueprint.undo.pop();
 if(b.kind==='dig'){rooms--;xp.build-=50}
 else {
  const idx=list.indexOf(b);if(idx<0)return;
  list.splice(idx,1);xp.build-=40;
 }
 if(!sandbox)for(const [k,n] of Object.entries(partsForBuild[b.kind][4])){
  inv[k]+=used[k];store[k]+=n-used[k];
 }
 blueprint.point=b.kind==='dig'?null:{x:b.x,z:b.z};blueprint.kind=b.kind;blueprint.turn=b.turn;
 saveWorld();syncPlanner();
};
$('planPlace').onclick=()=>{
 if(!blueprint)return;
 if(needsClaim(blueprint.kind)){
  if(!nearest(plots,8)){
   const dest=buildDestination();
   pins.Blackwater={x:dest.x,z:dest.z};
   closePlanner();lastMini=-1;note('MARKED '+dest.name+' ON MAP',2);return;
  }
  claim();blueprint.point=null;syncPlanner();return;
 }
 const {kind,point,turn}=blueprint;
 if(kind==='dig'){
  const {b,error}=syncPlanner();if(error)return;
  const used={},before=rooms;
  for(const [k,n] of Object.entries(partsForBuild.dig[4]))used[k]=Math.min(inv[k],n);
  dig();if(rooms>before)blueprint.undo.push({b,used});
  syncPlanner();return;
 }
 if(syncPlanner().error||!placeBuild(kind,point,turn))return;
 const b=blueprint.undo[blueprint.undo.length-1].b;
 // Suggest an adjacent piece, staying on the same half-metre grid.
 const dx=turn%2?0:Math.ceil(b.w*2)/2,dz=turn%2?Math.ceil(b.d*2)/2:0;
 for(const step of [turn>=2?-1:1,turn>=2?1:-1]){
  const next={x:b.x+step*dx,z:b.z+step*dz};
  if(!buildIssue(buildingSpot(kind,next,turn))){blueprint.point=next;break}
 }
 syncPlanner();
};
function plannerKey(e){
 const key=e.code,actions={Escape:'planCancel',KeyB:'planCancel',KeyR:'planRotate',Enter:'planPlace',Space:'planPlace',KeyZ:'planUndo',KeyI:'planStock'};
 if(['KeyA','KeyS','KeyD','KeyW','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft'].includes(key))return false;
 e.stopImmediatePropagation();e.preventDefault();
 if(!e.repeat){
  if(actions[key])$(actions[key]).click();
  if(/^Digit[1-6]$/.test(key))$('planItems').children[Number(key[5])-1].click();
 }
 return true;
}
