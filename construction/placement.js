// Snap the requested position just once. The preview and saved collider use
// the same centre, rotation and dimensions, even against a room boundary.
function buildingSpot(kind, point, turn=0, moving=null){
 const [,width,depth,h]=partsForBuild[kind], swap=turn%2;
 const snap=v=>Math.round(v*2)/2;
 const indoors=!underground && plots.some(a=>Math.abs(p.x-a.x)<3.5 && Math.abs(p.z-a.z)<3.5);
 const range=underground?2:indoors?1.5:2.5;
 const b={
  x:snap(point?.x??(p.x+Math.sin(yaw)*range)),
  z:snap(point?.z??(p.z-Math.cos(yaw)*range)),
  w:swap?depth:width,d:swap?width:depth,h,kind,dungeon:underground,turn
 };
 return point&&kind!=='dig'&&!bwDungeonKind(kind)?snapMatchingPiece(b,point,moving):b;
}
// Only player-built objects, not the original building shells.
function movableBuildPieces(){
 return [...furniture,...structures].filter(q=>q.kind!=='dig'&&Object.prototype.hasOwnProperty.call(partsForBuild,q.kind)&&
  !!q.dungeon===underground&&(q.n==null||q.n>0)&&Math.hypot(q.x-p.x,q.z-p.z)<=7);
}
function snapMatchingPiece(b,point,moving){
 let best=null,dist=b.kind==='light'?.33:b.kind==='crate'?.65:.85;
 for(const q of movableBuildPieces()){
  if(q===moving||(q.kind!==b.kind&&!(bwWallFamily(q.kind)&&bwWallFamily(b.kind))))continue;
  const long=bwWallFamily(b.kind)||b.kind==='barricade';
  if(long&&(q.turn||0)%2!==b.turn%2)continue;
  const offsets=[];
  if(!long||b.turn%2===0)for(const sign of [-1,1])offsets.push([sign*(q.w+b.w)/2,0]);
  if(!long||b.turn%2===1)for(const sign of [-1,1])offsets.push([0,sign*(q.d+b.d)/2]);
  for(const [dx,dz] of offsets){
   const x=q.x+dx,z=q.z+dz,d=Math.hypot(point.x-x,point.z-z);
   if(d<dist){best={x,z};dist=d}
  }
 }
 return best?{...b,...best}:b;
}
function needsClaim(kind){
 return !atBase() && !(sandbox && !underground && p.z>14 && kind!=='dig'&&!bwDungeonKind(kind));
}
function buildIssue(b,moving=null){
 const {x,z,w,d,h,kind}=b, floor=kind==='floor';
 if(!underground && p.z<=14)return 'Return to the surface';
 if(needsClaim(kind))return 'Move near a building';
 const storyError=storyBuildIssue(kind,moving);if(storyError)return storyError;
 if(kind==='dig'){
  if(rooms>=12)return 'All 12 rooms dug';
  if(rooms&&!underground)return 'Enter dungeon to expand';
 }else{
  if(bwDungeonKind(kind)){
   if(underground)return 'Place the entrance at your surface base';
   if(!base||Math.hypot(x-base.x,z-base.z)>11)return 'Place inside your base area';
   if(bwDungeonEntrance()&&bwDungeonEntrance()!==moving)return 'Already placed · drag it to move';
   if(chemicalAt(x,z,.9)||beams.some(q=>inside(b,q.x,q.z,.8)))return 'Keep the entrance clear of hazards';
  }
  if(!Number.isFinite(x)||!Number.isFinite(z))return 'Tap the ground';
  if(moving&&!gridCanMove(moving,x,z))return 'Cable limit 10 m · disconnect first';
  if(Math.hypot(x-p.x,z-p.z)>7)return 'Move closer';
  // Training Bay 6 stations sit beyond the usual 12 m hut radius; claimed training hut covers the whole facility.
  if(!sandbox && !underground){
   const trainYard=typeof bwFacilityOn=='function'&&bwFacilityOn()&&base&&base.bwFac&&typeof bwFacilityContains==='function'&&bwFacilityContains(x,z);
   if(!trainYard && Math.hypot(x-base.x,z-base.z)>12)return 'Outside base';
  }
  if(outside(x-w/2,z-d/2)||outside(x+w/2,z+d/2))return 'Outside boundary';
  // Flush edges are legal. A floor and the objects above it occupy different layers.
  const overlaps=q=>Math.abs(x-q.x)<(w+q.w)/2-.001 && Math.abs(z-q.z)<(d+q.d)/2-.001;
  if(!floor&&!underground&&[...storyContacts,...storyProtesters].some(n=>inside(b,n.x,n.z,.7)))return 'Keep people clear';
  if(!floor && inside(b,p.x,p.z,.4))return 'Too close to you';
  if(!floor && (underground?(inside(b,0,221,.6)||inside(b,bwDungeonExit.x,bwDungeonExit.z,.72)):inside(b,0,30,.7)))return 'Keep spawn clear';
  if(furniture.some(q=>q!==moving && !!q.dungeon===underground && floor===(q.kind==='floor') && overlaps(q)))return 'Space occupied';
  if(!underground){
   if(!floor){
    // Include the actual arrival positions used by leaveSite, enterDungeon,
    // death, respawn and the two doorway crossing animations.
    if(sites.some(s=>Math.abs(x-s.x)<w/2+1.65 && Math.abs(z-s.z-1.5)<d/2+2))return 'Keep entrance clear';
    for(const a of plots){
     const door=a===cabinPlot && cabinActive()?cabinDoor():{x:a.x,z:a.z+4};
     if(Math.abs(x-door.x)<w/2+.8 && Math.abs(z-door.z)<d/2+1.9)return 'Keep doorway clear';
     if(inside(b,a.x,a.z,.46)||inside(b,a.x,a.z+2,.46))return 'Keep spawn clear';
     if(a.owned && overlaps({x:a.x-2,z:a.z,w:1.2,d:.65}))return 'Keep storage clear';
    }
    if(storyEvidence.some(e=>e.zone==='surface'&&!story.flags[e.id]&&inside(b,e.x,e.z,.55)))return 'Keep evidence clear';
    if(pickups.some(r=>!r.taken && r.y<h+.6 && inside(b,r.x,r.z,.28)))return 'Collect supplies first';
   }
   if(blocks.some(overlaps))return 'Space occupied';
   if(bwRoadUtilities.poles.some(overlaps))return 'Keep utility pole clear';
   for(const q of structures){
    if(q===moving || q.n<=0 || (floor && (bwWallFamily(q.kind)||q.kind==='barricade')))continue;
    const part=cabinCollider(q);
    if(!overlaps(part))continue;
    if(q.kind!=='roof')return 'Space occupied';
    // At a sloping eave the lower end of a wall can clip even if the centre fits.
    if(q.plot===cabinPlot.name && cabinActive()){
     const left=Math.max(x-w/2,q.x-q.w/2), right=Math.min(x+w/2,q.x+q.w/2);
     if(h>Math.min(cabinCollider(q,left).y,cabinCollider(q,right).y))return 'Roof too low';
    }else if(h>part.y)return 'Roof too low';
   }
   if(nodes.some(n=>n.n>0 && inside(b,n.x,n.z,n.type==='wood' && !cutLogs.has(n) ? .22 : .54)))return 'Gather resource first';
   if(thickets.some(n=>inside(b,n.x,n.z,.24)))return 'Tree in the way';
  }
 }
 if(!sandbox&&!moving){
  const useStorage=atBase();
  for(const [key,count] of Object.entries(partsForBuild[kind][4])){
   const need=count-(inv[key]||0)-(useStorage?store[key]||0:0);
   if(need>0)return 'Need '+need+' more '+key;
  }
 }
 return '';
}
