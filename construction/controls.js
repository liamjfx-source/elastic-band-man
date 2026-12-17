function openPlanner(kind=underground?'dig':'wall'){
 if(!playing||blueprint)return;
 if(grip||flight||p.y>.26){note('STAND ON THE GROUND TO BUILD');return}
 if(!underground&&p.z<=14){note('BUILD AT A SURFACE BASE OR IN YOUR DUNGEON');return}
 stopInput();$('worldPrompts').hidden=true;
 blueprint={kind,turn:0,point:null,undo:[],pitch,zoom};
 pitch=1.04;zoom=.96;
 document.body.classList.add('planning');$('planner').hidden=$('planStock').hidden=false;
 $('notice').textContent='';noteUntil=0;
 if(typeof bwFacilityOn=='function'&&bwFacilityOn()&&typeof bwFacilityOnPlanOpen==='function')bwFacilityOnPlanOpen();
 // Apply the new view immediately, including before the first tap.
 render();
}
function closePlanner(){
 if(!blueprint)return;
 cancelScene();clearTouches();
 pitch=blueprint.pitch;zoom=blueprint.zoom;arm=6.6;armTime=now;
 blueprint=null;attackPointer=null;keys={};joy=[0,0];sid=null;knob.style.transform='';
 document.body.classList.remove('planning');$('planner').hidden=$('planStock').hidden=true;
}
function buildGroundAt(cx,cy){
 // Invert the actual camera's projection onto the plane of the ground.
 const m=cameraMatrix;if(!m)return;
 const u=cx*2/canvas.clientWidth-1,v=1-cy*2/canvas.clientHeight;
 const a=m[0]-u*m[3],b=m[8]-u*m[11],c=u*m[15]-m[12];
 const d=m[1]-v*m[3],e=m[9]-v*m[11],f=v*m[15]-m[13],det=a*e-b*d;
 if(Math.abs(det)<1e-5)return;
 const x=(c*e-b*f)/det,z=(a*f-c*d)/det;
 if(!project(x,0,z))return;
 return {x,z};
}
function planAt(cx,cy,offset=null){
 const point=buildGroundAt(cx,cy);if(!point)return;
 if(offset){point.x+=offset.x;point.z+=offset.z}
 const b=buildingSpot(blueprint.kind,point,blueprint.turn,blueprint.moving);
 blueprint.point={x:b.x,z:b.z};syncPlanner();
}
// Project each piece's actual bounds so its face can be grabbed.
function hitBuildPiece(b,x,y){
 const pts=[];
 for(const dx of [-b.w/2,b.w/2])for(const dz of [-b.d/2,b.d/2])
 for(const h of [0,Math.max(.12,b.h)]){const q=project(b.x+dx,h,b.z+dz);if(q)pts.push(q)}
 if(!pts.length)return false;
 return x>=Math.min(...pts.map(q=>q.x))-6&&x<=Math.max(...pts.map(q=>q.x))+6&&
 y>=Math.min(...pts.map(q=>q.y))-6&&y<=Math.max(...pts.map(q=>q.y))+6;
}
function beginBuildDrag(x,y){
 if(!blueprint||needsClaim(blueprint.kind))return null;
 const ground=buildGroundAt(x,y);if(!ground)return null;
 const candidates=movableBuildPieces().filter(b=>hitBuildPiece(b,x,y));
 candidates.sort((a,b)=>(project(b.x,b.h/2,b.z)?.unit||0)-(project(a.x,a.h/2,a.z)?.unit||0));
 const moving=candidates[0]||null,ghost=buildingSpot(blueprint.kind,blueprint.point,blueprint.turn),b=moving||ghost;
 if(!moving&&(ghost.kind==='dig'||!hitBuildPiece(ghost,x,y)))return null;
 return {moving,offset:{x:b.x-ground.x,z:b.z-ground.z},
 previous:{kind:blueprint.kind,point:blueprint.point,turn:blueprint.turn},active:false};
}
function updateBuildDrag(d,x,y){
 if(!blueprint||!d)return;
 if(!d.active){
  d.active=true;
  if(d.moving){blueprint.moving=d.moving;blueprint.kind=d.moving.kind;blueprint.turn=d.moving.turn||0;
   blueprint.point={x:d.moving.x,z:d.moving.z}}
 }
 planAt(x,y,d.offset);
}
function endBuildDrag(d,cancel=false){
 if(!blueprint||!d?.active)return;
 if(d.moving&&!cancel){
  const {b,error}=syncPlanner();
  if(!error){
   const old={x:d.moving.x,z:d.moving.z,w:d.moving.w,d:d.moving.d,h:d.moving.h,turn:d.moving.turn};
   if(b.x!==old.x||b.z!==old.z){
    Object.assign(d.moving,b);blueprint.undo.push({moved:d.moving,old});
    sceneryKey=null;saveWorld();tone(270,.12);
   }
  }else note(error);
 }
 if(d.moving||cancel)Object.assign(blueprint,d.previous);
 delete blueprint.moving;syncPlanner();
}
function buildDestination(){
 return base||nearest(plots,Infinity);
}
function syncPlanner(){
 stockBar();
 const {kind,point,turn,undo}=blueprint;
 const moving=blueprint.moving;
 const b=buildingSpot(kind,point,turn,moving),digging=kind==='dig';
 const anchor=project(b.x,.15,b.z);
 // The centre must be visible above the toolbar before committing a placement.
 const hudTop=$('planner').getBoundingClientRect().top;
 const visible=anchor&&anchor.x>=0&&anchor.x<=innerWidth&&anchor.y>0&&anchor.y<hudTop;
 const error=buildIssue(b,moving)||(!moving&&bwDungeonKind(kind)&&!point?'Tap ground to choose the entrance location':'')||(!digging&&cameraMatrix&&!visible?'Tap ground to move':'');
 const claimFirst=needsClaim(kind);
 const claimable=claimFirst&&!underground&&nearest(plots,8);
 const dest=claimFirst&&(claimable||buildDestination());
 const cost=moving?'Free move':sandbox?'Free':Object.entries(partsForBuild[kind][4]).map(([k,n])=>n+' '+k).join(' · ');
 const lockedReason=!moving&&buildLocked(kind)?storyBuildIssue(kind,null):'';
 const hint=lockedReason|| (claimFirst?(claimable?'Claim '+titleCase(dest.name):titleCase(dest.name)+' · '+Math.round(Math.hypot(dest.x-p.x,dest.z-p.z))+' m'):
  error||(digging?(underground?'Extend +6 m · bay '+(rooms+1):'Excavate the first room'):moving?'Release to move':'Ready to place '+partsForBuild[kind][0]));
 const set=(id,v)=>{if($(id).textContent!==v)$(id).textContent=v};
 set('planGuide',claimFirst?(claimable?'Claim this building to start':'Build near a claimed building'):
   digging?(underground?'Expand the far end of the dungeon':'Start your 16 m tall dungeon'):moving?'Let go to move':bwDungeonKind(kind)?'Tap a spot at your base':'Tap ground to choose a spot');
 set('planInfo',hint);set('planCost',cost);
 set('planRotate','Rotate 90°');
 const direction='Facing '+turn*90+'°';
 if($('planRotate').title!==direction)$('planRotate').title=direction;
 set('planPlace',claimFirst?(claimable?'Claim':'Mark base'):digging?(underground?'Expand':'Dig'):'Place');
 const disable=(id,v)=>{if($(id).disabled!==v)$(id).disabled=v};
 disable('planPlace',!!moving||!!lockedReason||!!error&&!claimFirst);
 disable('planUndo',!!moving||!undo.length);
 disable('planRotate',!!moving||digging);
 $('planner').classList.toggle('invalid',!!error&&!claimFirst);
 $('planner').classList.toggle('unclaimed',claimFirst);
 syncBuildPalette();
 return {b,error};
}
function placeBuild(kind,point=null,turn=0){
 if(kind==='dig'||bwDungeonKind(kind)&&!point||!Object.prototype.hasOwnProperty.call(partsForBuild,kind))return false;
 const b=buildingSpot(kind,point,turn),error=buildIssue(b);
 if(error){note(error);return false}
 const cost=partsForBuild[kind][4];
 const used={};
 for(const k of Object.keys(cost))used[k]=Math.min(inv[k],cost[k]);
 if(!pay(cost))return false;
 selectedTool="hammer";
 const solid=!underground&&(bwWallFamily(kind)||kind==='barricade');
 const masonry=kind==='brick_wall'||kind==='doorway';
 if(solid)Object.assign(b,{mat:masonry?'stone':'wood',n:3,plot:base?.name||null});
 else if(masonry)b.mat='stone';
 if(bwDungeonKind(kind))b.plot=base.name;
 if(typeof bwFacilityOn=='function'&&bwFacilityOn()&&typeof bwFacilityMarkBuild==='function')bwFacilityMarkBuild(b);
 const list=solid?structures:furniture;
 list.push(b);if(gridDevice(b))gridInit();xp.build+=40;
 if(blueprint)blueprint.undo.push({b,list,used});
 if(typeof bwFacilityOn=='function'&&bwFacilityOn()&&typeof bwFacilityOnPlace==='function')bwFacilityOnPlace(kind);
 saveWorld();tone(270,.12);
 return true;
}
$('planCancel').onclick=closePlanner;
$('planRotate').onclick=()=>{blueprint.turn=(blueprint.turn+1)%4;syncPlanner()};
$('planUndo').onclick=()=>{
 if(!blueprint?.undo.length)return;
 const last=blueprint.undo[blueprint.undo.length-1];
 if(last.b?.batch)return note('Collect the batch before removing this machine');
 if(last.moved&&!gridCanMove(last.moved,last.old.x,last.old.z))return note('Disconnect the cable first');
 if(last.moved){blueprint.undo.pop();Object.assign(last.moved,last.old);sceneryKey=null;saveWorld();syncPlanner();return}
 if(last.b.kind==='dig'&&underground&&p.z<219-(rooms-1)*6){
  note('STEP OUT OF THE NEW ROOM TO UNDO',2);return;
 }
 const {b,list,used}=blueprint.undo.pop();
 if(b.kind==='dig'){rooms--;xp.build-=50}
 else {
  const idx=list.indexOf(b);if(idx<0)return;
  if(gridDevice(b))gridUnlinkAll(b);
  list.splice(idx,1);xp.build-=40;
 }
 if(!sandbox)for(const [k,n] of Object.entries(partsForBuild[b.kind][4])){
  inv[k]+=used[k];store[k]+=n-used[k];
 }
 blueprint.point=b.kind==='dig'?null:{x:b.x,z:b.z};blueprint.kind=b.kind;blueprint.turn=b.turn;
 saveWorld();syncPlanner();
};
$('planPlace').onclick=()=>{
 if(!blueprint||blueprint.moving)return;
 if(buildLocked(blueprint.kind)){note(storyBuildIssue(blueprint.kind,null));return}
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
 const dx=turn%2?0:b.w,dz=turn%2?b.d:0;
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
  if(key==='Digit6'&&buildGroup(blueprint.kind)==='structures')buildSelectKind('dig');
  else if(/^Digit[1-8]$/.test(key)){const kind=buildGroupKinds(buildGroup(blueprint.kind))[Number(key[5])-1];if(kind)buildSelectKind(kind)}
  if(key==='Tab'){const group=buildGroup(blueprint.kind);buildSelectGroup(({structures:'machines',machines:'dungeon',dungeon:'structures'})[group])}
 }
 return true;
}
