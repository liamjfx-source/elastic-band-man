
// The same timber faces and fixings are used in preview, outdoors and underground.
function deckHeight(x,z){
 // Match the raised timber and worn cabin floorboards under the tile.
 if(underground)return .095;
 const room=plots.find(a=>Math.abs(x-a.x)<4&&Math.abs(z-a.z)<4);
 return room===cabinPlot&&cabinActive() ? .23 : room ? .17 : .12;
}
function drawConstruction(b,h=b.h){
 const {x,z,kind}=b,t=(b.turn||0)*Math.PI/2,c=Math.round(Math.cos(t)),s=Math.round(Math.sin(t));
 const at=(u,y,v)=>[x+c*u-s*v,y,z+s*u+c*v];
 const boxAt=(u,y,v,w,H,d,color)=>box(...at(u,y,v),s?d:w,H,s?w:d,color);
 const planks=[.44,.303,.17],trim=[.27,.17,.096],top=[.59,.411,.22];
 if(kind==='workbench'){
  boxAt(0,.94,0,1.6,.18,.85,top);for(const x of [-.65,.65])for(const z of [-.29,.29])boxAt(x,.44,z,.15,.88,.15,trim);
  boxAt(0,.32,0,1.38,.10,.68,planks);boxAt(.45,1.08,0,.28,.15,.3,metal);
 }else if(kind==='furnace'){
  boxAt(0,.7,0,1.15,1.4,1.15,[.32,.31,.28]);boxAt(0,.65,.59,.58,.48,.04,[.14,.12,.10]);boxAt(0,.58,.62,.39,.18,.04,[1.7,.57,.14]);boxAt(.3,1.3,-.25,.26,.3,.27,metal);
 }else if(kind==='research_station'){
  boxAt(0,.53,0,1.45,1.06,.8,[.24,.29,.30]);boxAt(0,1.08,0,1.45,.12,.8,metal);boxAt(.28,1.22,-.18,.5,.35,.17,[.13,.17,.16]);boxAt(.28,1.23,-.085,.42,.26,.02,[.32,1.25,.8]);boxAt(-.35,1.19,.04,.34,.1,.38,[.73,.71,.62]);
 }else if(kind==='light'){
  boxAt(0,.08,0,.38,.16,.38,metal);
  rod(at(0,0,0),at(0,h-.28,0),.057,metal);
  boxAt(0,h-.19,0,.43,.31,.27,trim);
  boxAt(0,h-.19,.14,.36,.23,.03,[2.2,1.8,.82]);
  boxAt(0,h-.015,0,.54,.06,.39,metal);
 }else if(kind==='crate'){
  boxAt(0,h/2,0,1.18,h,1.18,planks);
  for(const j of [-1,0,1])boxAt(0,h,j*.39,1.19,.07,.37,top);
  for(const a of [-1,1]){
   boxAt(.44*a,h/2,0,.078,h+.06,1.2,metal);
   boxAt(0,h/2,.57*a,.38,.15,.065,trim);
  }
 }else if(kind==='floor'){
  const height=deckHeight(x,z);
  for(let k=0;k<8;k++)boxAt(0,height/2,(k-3.5)*.25,2,height,.236,k%2?planks:mul(planks,.92));
 }else{
  const depth=kind==='wall'?.35:.5;
  const courses=kind==='wall'?10:4;
  for(let k=0;k<courses;k++)boxAt(0,(k+.5)*h/courses,0,2,h/courses*.94,depth*.81,k%2?planks:mul(planks,.87));
  for(const a of [-1,1]){
   boxAt(.83*a,h/2,0,.15,h,depth,trim);
   for(const j of [.18,.82])boxAt(.83*a,j*h,0,.065,.061,depth+.024,metal);
   if(kind==='barricade')rod(at(-.79,.08,a*.21),at(.79,h-.08,a*.21),.059,top);
  }
 }
}
const ghostBuffer=gl.createBuffer();
function drawPlanner(){
 const {b,error}=syncPlanner();
 if(b.kind==='dig'||needsClaim(b.kind))return;
 const {x,z,w,d}=b,grid=deckHeight(x,z)+.025;
 const saved=mesh;mesh=[];
 const valid=error?[2.66,.42,.28]:[.47,2.65,1.64],mark=mul(valid,.77);
 // A fine ground grid surrounds the snapped anchor. Brighter edges show the occupied extent.
 for(let i=-2;i<=2;i++){
  box(x+i,grid,z,.013,.006,4,mark);
  box(x,grid,z+i,4,.006,.013,mark);
 }
 drawConstruction(b);
 for(let j=3;j<mesh.length;j+=6){
  const tone=.45+Math.min(.52,mesh[j]);
  for(let k=0;k<3;k++)mesh[j+k]=valid[k]*tone;
 }
 const boundary=mesh.length;
 for(const a of [-1,1]){
  box(x,grid+.025,z+a*d/2,w+.04,.036,.047,valid);
  box(x+a*w/2,grid+.025,z,.047,.036,d+.04,valid);
 }
 const angle=b.turn*Math.PI/2,l=(b.turn%2?w:d)/2;
 const pointer=(u,v)=>[x+u*Math.cos(angle)-v*Math.sin(angle),grid+.035,z+u*Math.sin(angle)+v*Math.cos(angle)];
 for(const j of [-1,1])rod(pointer(0,l+.46),pointer(.19*j,l+.23),.033,valid);
 gl.bindBuffer(gl.ARRAY_BUFFER,ghostBuffer);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh),gl.STREAM_DRAW);
 gl.enable(gl.BLEND);gl.blendColor(0,0,0,.43);
 gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA);
 draw(ghostBuffer,boundary);
 gl.disable(gl.BLEND);
 // Even if an obstruction hides the preview, show the exact footprint in red.
 gl.disable(gl.DEPTH_TEST);
 gl.drawArrays(gl.TRIANGLES,boundary/6,(mesh.length-boundary)/6);
 gl.enable(gl.DEPTH_TEST);
 mesh=saved;
}

// Show a roofless floor plan near the builder. Physics keep the actual roof.
function plotOpen(name){
 const b=plots.find(a=>a.name===name);
 return b&&Math.abs(p.x-b.x)<5.6&&Math.abs(p.z-b.z)<5.6;
}
function constructionCamera(){
 const front=[Math.sin(yaw),0,-Math.cos(yaw)];
 const flat=innerHeight<500;
 const target=add([p.x,.35,p.z],mul(front,flat?1.35:1.5));
 const offset=mul(front,-Math.cos(pitch));offset[1]=Math.sin(pitch);
 arm=underground?7.8:Math.max(9,Math.min(12,4.9*innerHeight/innerWidth));armTime=now;
 const eye=add(target,mul(offset,arm));
 if(interior){
  cutX=Math.abs(eye[0]-interior.x)>3.45?Math.sign(eye[0]-interior.x):0;
  cutZ=Math.abs(eye[2]-interior.z)>3.45?Math.sign(eye[2]-interior.z):0;
 }
 return {target,eye};
}
