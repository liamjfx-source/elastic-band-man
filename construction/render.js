
// The same timber faces and fixings are used in preview, outdoors and underground.
function deckHeight(x,z){
 // Match the raised timber and worn cabin floorboards under the tile.
 if(underground)return .095;
 const room=plots.find(a=>Math.abs(x-a.x)<4&&Math.abs(z-a.z)<4);
 return room===cabinPlot&&cabinActive() ? .23 : room ? .17 : .12;
}
// BW-28B: one atlas and the existing cached scenery buffer, not one draw call per wall.
// Imported GLB positions are normalized by bwParseGLB; fit to the saved footprint.
const bwModuleData=new Map();
let bwModulesReady=false,bwModuleError='';
function bwModuleUV(tile,u,v){
 const fit=n=>Math.max(.5,Math.min(507.5,n*508));
 return [((tile%2)*512+2+fit(u))/1024,(Math.floor(tile/2)*512+2+fit(v))/1024];
}
function bwModuleVertex(q,a,u,y,v,tu,tv,tile){
 const uv=bwModuleUV(tile,tu,tv);
 mesh.push(q.x+a.c*u-a.s*v,a.base+y,q.z+a.s*u+a.c*v,uv[0],uv[1],64);
}
function bwModuleWall(q,h){
 if(!bwModulesReady||!(h>0)||!(bwWallFamily(q.kind)||q.kind==='partition'||!q.kind))return false;
 if(q.kind==='doorway')return bwModuleDoor(q,h);
 const brick=q.kind==='brick_wall'||q.mat==='stone',name=brick?'brick-wall':'timber-wall';
 const asset=bwModuleData.get(name);if(!asset)return false;
 const a=bwModuleFrame(q),size=Math.max(...asset.span);
 const sx=a.width*size/asset.span[0],sy=h*size/asset.span[1],sz=a.depth*size/asset.span[2];
 for(const part of asset.parts)for(const i of part.idx){
  const j=i*3,k=i*2;
  bwModuleVertex(q,a,part.pos[j]*sx,part.pos[j+1]*sy,part.pos[j+2]*sz,part.uv[k],part.uv[k+1],brick?0:1);
 }
 return true;
}
function bwModuleDoor(q,h){
 const a=bwModuleFrame(q);
 // Same three exact cuboids drive collision, fallback/preview, shadow and visual mesh.
 for(const seg of bwDoorSegments(q,h)){
  const u0=seg.u-seg.localW/2,u1=seg.u+seg.localW/2,y0=seg.localY,y1=y0+seg.h,v0=-a.depth/2,v1=a.depth/2;
  const pts=[[u0,y0,v0],[u1,y0,v0],[u0,y1,v0],[u1,y1,v0],[u0,y0,v1],[u1,y0,v1],[u0,y1,v1],[u1,y1,v1]];
  for(const [ids,axis] of [[[0,1,3,2],0],[[4,6,7,5],0],[[0,4,5,1],2],[[2,3,7,6],2],[[0,2,6,4],1],[[1,5,7,3],1]]){
   for(const i of [ids[0],ids[1],ids[2],ids[0],ids[2],ids[3]]){
    const [u,y,v]=pts[i],span=Math.max(a.width,q.h),tu=axis===1?(u+(v+a.depth/2)*(u>seg.u?1:-1))/span+.5:u/span+.5,tv=axis===2?.5+v/span:1-y/q.h;
    bwModuleVertex(q,a,u,y,v,tu,tv,2);
   }
  }
 }
 return true;
}
async function bwModuleBitmap(asset){
 const mat=asset.j.materials?.[asset.parts[0].material]?.pbrMetallicRoughness,tex=asset.j.textures?.[mat?.baseColorTexture?.index],img=asset.j.images?.[tex?.source],view=asset.j.bufferViews?.[img?.bufferView];
 if(!view||view.buffer!==0)throw Error('Embedded module colour texture missing');
 return createImageBitmap(new Blob([asset.bin.slice(view.byteOffset||0,(view.byteOffset||0)+view.byteLength)],{type:img.mimeType||'image/jpeg'}));
}
// Extend the edge texels into the two-pixel gutters; no new textures or draw calls.
function bwModuleGutter(ctx,canvas,x,y){
 // Scaling a one-pixel strip with smoothing can blend its transparent neighbours.
 const smooth=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;
 try{
 for(const [sx,dx] of [[x+2,x],[x+509,x+510]])ctx.drawImage(canvas,sx,y+2,1,508,dx,y+2,2,508);
 for(const [sy,dy] of [[y+2,y],[y+509,y+510]])ctx.drawImage(canvas,x+2,sy,508,1,x+2,dy,508,2);
 for(const [sx,dx] of [[x+2,x],[x+509,x+510]])for(const [sy,dy] of [[y+2,y],[y+509,y+510]])ctx.drawImage(canvas,sx,sy,1,1,dx,dy,2,2);
 }finally{ctx.imageSmoothingEnabled=smooth;}
}
async function bwInitModules(){
 const images=[];
 try{
  const root='assets/modular/';
  for(const [name,expected] of [['brick-wall',[2,3,.25]],['timber-wall',[2,3,.18]]]){
   const r=await fetch(root+name+'.glb');if(!r.ok)throw Error('Module asset unavailable');
   const a=bwParseGLB(await r.arrayBuffer());
   if(a.span.some((v,i)=>Math.abs(v-expected[i])>.025)||a.parts.some(p=>!p.uv.length||p.uv.some(v=>!Number.isFinite(v))))throw Error('Module dimensions or UV invalid');
   bwModuleData.set(name,a);images.push(await bwModuleBitmap(a));
  }
  const door=await fetch(root+'brick-planar.jpg');if(!door.ok)throw Error('Door texture unavailable');images.push(await createImageBitmap(await door.blob()));
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;const ctx=canvas.getContext('2d');
  for(let i=0;i<images.length;i++){const x=(i%2)*512,y=Math.floor(i/2)*512;ctx.drawImage(images[i],x+2,y+2,508,508);bwModuleGutter(ctx,canvas,x,y);}
  const oldProgram=gl.getParameter(gl.CURRENT_PROGRAM),oldActive=gl.getParameter(gl.ACTIVE_TEXTURE);
  gl.activeTexture(gl.TEXTURE0+5);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.useProgram(pr);gl.uniform1i(gl.getUniformLocation(pr,'modularArt'),5);gl.useProgram(oldProgram);gl.activeTexture(oldActive);
  bwModulesReady=true;bwRevision++;sceneryKey=null;
 }catch(e){bwModuleData.clear();bwModuleError=e.message||'Module load failed';}
 finally{for(const img of images)img.close();}
}
function drawDungeonExit(){
 const z=bwDungeonExit.z,rail=[.58,.48,.24],cue=[2.45,1.63,.29];
 box(0,.023,z-.45,1.9,.043,1.25,[.21,.25,.23]);
 for(const a of [-1,1])box(a*.43,bwDungeonHeight/2,z,.085,bwDungeonHeight,.11,rail);
 for(let y=.28;y<bwDungeonHeight;y+=.36)box(0,y,z,.86,.064,.10,(Math.round(y/.36)%4)?rail:cue);
 for(const a of [-1,1])box(a*.81,1.48,z,.13,2.96,.12,cue);
 box(0,2.8,z,1.71,.11,.15,cue);
}
function drawConstruction(b,h=b.h,preview=false){
 if(gridDevice(b))return drawPlantModel(b);
 if(!preview&&bwModuleWall(b,h))return;
 if(b.kind==='doorway'){for(const a of bwDoorSegments(b,h))box(a.x,a.y+a.h/2,a.z,a.w,a.h,a.d,[.49,.32,.25]);return;}
 if(b.kind==='brick_wall'){box(b.x,h/2,b.z,b.w,h,b.d,[.49,.32,.25]);return;}
 const {x,z,kind}=b,t=(b.turn||0)*Math.PI/2,c=Math.round(Math.cos(t)),s=Math.round(Math.sin(t));
 const at=(u,y,v)=>[x+c*u-s*v,y,z+s*u+c*v];
 const boxAt=(u,y,v,w,H,d,color)=>box(...at(u,y,v),s?d:w,H,s?w:d,color);
 const planks=[.44,.303,.17],trim=[.27,.17,.096],top=[.59,.411,.22];
 if(bwDungeonKind(kind)){
  const glow=[2.55,1.68,.27],edge=[.38,.35,.22],y=deckHeight(x,z);
  const a=bwModuleFrame(b);
  boxAt(0,y+.06,0,a.width,.13,a.depth,edge);
  boxAt(0,y+.135,0,a.width-.20,.06,a.depth-.20,[.069,.11,.103]);
  for(const sign of [-1,1]){
   boxAt(sign*(a.width/2-.07),y+.14,0,.12,.07,a.depth,glow);
   boxAt(0,y+.14,sign*(a.depth/2-.07),a.width,.07,.12,glow);
  }
  if(kind==='dungeon_ladder'){
   for(const side of [-1,1])boxAt(side*.37,.86,-.42,.09,1.28,.13,glow);
   for(let i=0;i<5;i++)boxAt(0,.34+i*.25,-.42,.76,.068,.115,edge);
  }else{
   // Raised, angled hatch lid with a readable silver pull handle and bright lip.
   const t0=at(0,y+.16,-.48),t1=at(0,.68,-.18),center=mul(add(t0,t1),.5);
   oriented(center,[a.c*.61,0,a.s*.61],mul(sub(t1,t0),.5),[a.s*.037,0,-a.c*.037],edge);
   boxAt(0,.62,-.16,.30,.07,.14,[1.12,1.15,1.04]);
   boxAt(0,.70,-.18,1.22,.068,.085,glow);
  }
 }else if(kind==='workbench'){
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
 drawConstruction(b,b.h,true);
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
