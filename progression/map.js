// Mission contact navigation. Marker coordinates use the same transform as the map.
function storyMapPoint(x,y,w,h,full){
 const dx=x-w/2,dy=y-h/2;
 const radius=Math.max(1,Math.min(w,h)/2-13);
 const distance=Math.hypot(dx,dy);
 if(full||distance<=radius)return {x,y,off:false,angle:Math.atan2(dy,dx)};
 return {x:w/2+dx*radius/distance,y:h/2+dy*radius/distance,off:true,angle:Math.atan2(dy,dx)};
}
function storyMapHit(contacts,X,Y,x,y,radius=20){
 let nearest=null,best=radius;
 for(const n of contacts){const d=Math.hypot(X(n.x)-x,Y(n.z)-y);if(d<=best){nearest=n;best=d}}
 return nearest;
}
function storyMapIcon(g,pt,active,full){
 const {x,y,off,angle}=pt,r=active?(full?10:8):(full?8:5);
 g.save();g.translate(x,y);
 if(off){
  g.rotate(angle);g.fillStyle='#ffdb65';g.strokeStyle='#241b10';g.lineWidth=2;
  g.beginPath();g.moveTo(10,0);g.lineTo(-5,-7);g.lineTo(-2,0);g.lineTo(-5,7);g.closePath();g.fill();g.stroke();
 }else if(active){
  g.fillStyle='#ffda62';g.strokeStyle='#241b10';g.lineWidth=2.5;
  g.beginPath();g.moveTo(0,-r);g.lineTo(r,0);g.lineTo(0,r);g.lineTo(-r,0);g.closePath();g.fill();g.stroke();
  g.fillStyle='#201a12';g.font='bold '+(full?14:11)+'px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('!',0,.5);
 }else{
  g.fillStyle='#6cbdff';g.strokeStyle='#09253e';g.lineWidth=2;
  g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fill();g.stroke();
  g.fillStyle='#102c44';g.beginPath();g.arc(0,-r*.28,r*.27,0,Math.PI*2);g.fill();
  g.beginPath();g.ellipse(0,r*.36,r*.45,r*.27,0,0,Math.PI*2);g.fill();
 }
 g.restore();
}
function storyMapContacts(g,X,Y,w,h,full,player,contacts,target,manual,label,project){
 const point=(x,z)=>project?project(x,z):{x:X(x),y:Y(z)};
 // Draw contact icons after resources and waypoint; mission icon remains topmost.
 for(const n of contacts){
  if(n.id===target?.id)continue;
  const pos=point(n.x,n.z),pt=storyMapPoint(pos.x,pos.y,w,h,full);
  if(pt.off)continue;
  storyMapIcon(g,pt,false,full);
  if(full)label(n.name,pt.x,pt.y-12,'#a9ddff');
 }
 if(!target)return;
 const pos=point(target.x,target.z),pt=storyMapPoint(pos.x,pos.y,w,h,full);
 if(!manual){
  g.save();g.strokeStyle='#ffda6299';g.lineWidth=full?2:1.5;g.setLineDash([4,4]);
  const from=point(player.x,player.z);g.beginPath();g.moveTo(from.x,from.y);g.lineTo(pt.x,pt.y);g.stroke();g.restore();
 }
 storyMapIcon(g,pt,true,full);
 if(full)label('! '+target.name,pt.x,pt.y-15,'#ffde70');
}
