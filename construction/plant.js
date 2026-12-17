// All measurements are local metres. The service face points along the planner arrow (+Z).
function plantFrame(b){
 const t=(b.turn||0)*Math.PI/2,c=Math.round(Math.cos(t)),s=Math.round(Math.sin(t));
 function at(u,y,v){return [b.x+c*u-s*v,y,b.z+s*u+c*v]}
 function part(x,y,z,w,h,d,col){box(...at(x,y,z),s?d:w,h,s?w:d,col)}
 // Cast drums around +Z, or tapered upright castings around +Y.
 function drum(x,y,z,r,len,col,upright=false,r2=r,n=10){
  const a=at(x,y,z),b=upright?at(x,y+len,z):at(x,y,z+len);
  let p=at(x+r,y,z),q=upright?at(x+r2,y+len,z):at(x+r2,y,z+len);
  for(let i=1;i<=n;i++){
   const t=i*2*Math.PI/n,c=Math.cos(t),s=Math.sin(t);
   const u=upright?at(x+r*c,y,z+r*s):at(x+r*c,y+r*s,z);
   const v=upright?at(x+r2*c,y+len,z+r2*s):at(x+r2*c,y+r2*s,z+len);
   quad(p,u,v,q,mul(col,.85+.14*c));
   tri(p,u,a,col);tri(q,v,b,col);
   p=u;q=v;
  }
 }
 return {at,part,drum};
}

// Keep complete silhouettes in static scenery and the placement preview.
// Working surfaces and indicators are added separately, without rebuilding the scenery.
function drawPlantModel(b){
 const {at,part,drum}=plantFrame(b);
 const iron=[.16,.19,.19],steel=[.5,.55,.54],rubber=[.055,.07,.073],ochre=[.87,.54,.13];
 const oxide=[.46,.17,.09],enamel=[.13,.39,.37],brass=[.63,.41,.2];
 function warning(x,y,z,w){
  const h=.055,step=w/6;
  quad(at(x,y-h,z),at(x+w,y-h,z),at(x+w,y+h,z),at(x,y+h,z),rubber);
  for(let i=0;i<5;i++){
   const a=x+i*step;
   quad(at(a,y-h,z+.004),at(a+.54*step,y-h,z+.004),at(a+1.2*step,y+h,z+.004),at(a+.66*step,y+h,z+.004),ochre);
  }
 }
 if(b.kind==='generator'){
  // Skid, external roll cage, louvred housing and a strapped fuel tank.
  part(0,.16,0,1.59,.32,.91,iron);
  part(.04,.59,-.04,1.19,.59,.65,[.29,.33,.28]);
  for(const side of [-1,1]){
   for(const end of [-1,1])part(end*.735,.64,side*.42,.08,.9,.08,ochre);
   part(0,1.09,side*.42,1.54,.08,.08,ochre);
   part(side*.735,1.09,0,.08,.08,.76,brass);
   part(side*.29,1.128,-.05,.055,.037,.66,iron);
  }
  part(0,.995,-.05,1.05,.24,.6,oxide);
  drum(-.1,1.11,-.08,.094,.07,steel,true);
  drum(.605,.8,-.22,.061,.45,iron,true);
  drum(.605,.91,-.22,.083,.22,brass,true);
  drum(-.26,.602,.27,.26,.103,steel);
  drum(-.26,.602,.37,.226,.02,rubber);
  drum(-.26,.602,.382,.07,.057,brass);
  part(.35,.606,.3,.51,.46,.11,iron);
  for(let i=0;i<4;i++)part(.35,.49+.064*i,.364,.39,.028,.04,steel);
  warning(.15,.76,.36,.4);
  // Louvres on the reverse make the air inlet visible from behind the set.
  quad(at(-.48,.39,-.368),at(.54,.39,-.368),at(.54,.77,-.368),at(-.48,.77,-.368),rubber);
  for(let i=0;i<5;i++){
   const y=.41+i*.071;
   quad(at(-.45,y,-.399),at(.51,y,-.399),at(.51,y+.042,-.37),at(-.45,y+.042,-.37),steel);
  }
 }else if(b.kind==='battery'){
  // Ribbed wet cells, copper bridge, insulated terminal boots and a charge window.
  part(0,.14,0,.89,.28,.74,rubber);
  for(const side of [-1,1]){
   part(.207*side,.52,0,.4,.59,.62,enamel);
   for(const x of [.07,.32])part(side*x,.54,0,.038,.54,.68,iron);
   drum(.275*side,.845,0,.094,.106,side===1?oxide:rubber,true);
   drum(.275*side,.946,0,.055,.054,brass,true);
   part(.09*side,.897,0,.067,.075,.14,iron);
  }
  part(0,.822,0,.9,.09,.75,iron);
  part(0,.937,0,.234,.023,.067,brass);
  part(0,.568,.331,.55,.284,.06,rubber);
  warning(-.235,.525,.365,.47);
  // Lightning stencil across the rear insulated cover.
  quad(at(-.18,.37,-.344),at(.18,.37,-.344),at(.18,.745,-.344),at(-.18,.745,-.344),iron);
  tri(at(.057,.724,-.35),at(-.11,.544,-.35),at(.004,.544,-.35),ochre);
  tri(at(-.057,.394,-.35),at(.11,.575,-.35),at(-.004,.575,-.35),ochre);
 }else if(b.kind==='grid_light'){
  // A cast base, caged opal glass and a spun reflector with a rolled lip.
  drum(0,0,0,.245,.34,iron,true,.175,8);
  drum(0,.34,0,.175,.14,brass,true,.065,8);
  drum(0,.48,0,.061,1.36,steel,true,.046,8);
  drum(0,1.78,0,.069,.13,iron,true,.19);
  drum(0,1.91,0,.131,.30,[.35,.43,.42],true);
  for(const x of [-.111,.111])for(const z of [-.111,.111])part(x,2.06,z,.024,.335,.024,iron);
  drum(0,2.2,0,.27,.038,iron,true);
  drum(0,2.238,0,.26,.11,brass,true,.071);
 }else if(b.kind==='sawmill'){
  // Wide feed bed with six steel rollers, a blade slot and a return guard.
  for(const side of [-1,1]){
   for(const end of [-1,1])part(end*.85,.45,side*.392,.115,.9,.125,iron);
   part(0,.825,side*.42,2.095,.16,.105,enamel);
   part(0,.37,side*.39,1.74,.09,.073,oxide);
   for(const x of [.51,.715,.92])drum(x*side,.88,-.37,.071,.74,steel,false,.071,8);
  }
  part(0,.62,-.01,.67,.42,.62,iron);
  for(const side of [-1,1])part(0,.897,.19*side,.91,.089,.32,steel);
  drum(0,1.104,-.019,.355,.038,steel,false,.355,18);
  drum(0,1.104,-.385,.084,.482,iron);
  drum(0,1.104,.09,.051,.036,brass);
  part(0,.956,-.4,.125,.99,.12,enamel);
  part(0,1.493,-.17,.134,.093,.58,ochre);
  part(0,1.46,0,.585,.142,.195,ochre);
  warning(-.344,.822,.478,.688);
 }else if(b.kind==='crusher'){
  // Open hopper over twin toothed rolls, belt housing and sloping discharge tray.
  for(const side of [-1,1]){
   part(.57*side,.36,0,.153,.72,1.075,iron);
   part(0,1.654,.61*side,1.585,.09,.087,steel);
   part(.746*side,1.654,0,.087,.09,1.14,steel);
   const a=at(-.45,.962,.349*side),d=at(.45,.962,.349*side);
   quad(a,d,at(.75,1.65,.608*side),at(-.75,1.65,.608*side),oxide);
   quad(at(.45*side,.962,-.349),at(.45*side,.962,.349),at(.75*side,1.65,.608),at(.75*side,1.65,-.608),brass);
   drum(.205*side,.945,-.35,.184,.7,iron);
   for(const dx of [-.095,.071])part(.205*side+dx,1.114,0,.067,.079,.639,steel);
  }
  part(0,.697,0,1.33,.52,.916,rubber);
  part(0,.91,0,1.42,.126,1,oxide);
  part(.307,.677,.47,.497,.29,.087,iron);
  warning(.086,.665,.52,.445);
  drum(-.304,.693,.457,.317,.098,steel);
  drum(-.304,.693,.556,.27,.026,iron);
  drum(-.304,.693,.577,.091,.077,brass);
  quad(at(-.48,.46,.16),at(.48,.46,.16),at(.48,.246,.673),at(-.48,.246,.673),steel);
 }
}

// Only the moving faces and luminous overlays are streamed each frame.
function drawPlantActivity(b,energized){
 const {at,drum}=plantFrame(b);
 if(b.kind==='grid_light'){
  if(energized)drum(0,1.907,0,.14,.296,[2.48,2,.98],true);
  return;
 }
 if(b.kind==='battery'){
  const x=-.21+.42*clamp((b.energy||0)/120,0,1);
  if(x>-.21)quad(at(-.21,.606,.366),at(x,.606,.366),at(x,.668,.366),at(-.21,.668,.366),[.49,1.87,1.24]);
  return;
 }
 // Flat fan vanes, saw teeth or flywheel spokes against the fixed drum.
 const saw=b.kind==='sawmill',fan=b.kind==='generator';
 if(!saw&&!fan&&b.kind!=='crusher')return;
 const x=saw ? 0 : fan ? -.26 : -.304, y=saw ? 1.104 : fan ? .602 : .693;
 const z=saw ? .024 : fan ? .394 : .586;
 const n=saw ? 15 : fan ? 6 : 5, r=saw ? .398 : fan ? .211 : .265;
 const angle=energized?now*(saw?7:fan?14:4):0;
 const point=(a,v)=>at(x+Math.cos(a)*v,y+Math.sin(a)*v,z);
 for(let i=0;i<n;i++){
  const a=angle+i*2*Math.PI/n;
  if(saw)tri(point(a,.33),point(a+.31,.33),point(a+.32,r),[.71,.73,.68]);
  else quad(point(a,.06),point(a+.58,.06),point(a+.37,r),point(a+.05,r),[.56,.43,.24]);
 }
 if(energized){
  const h=saw ? .823 : fan ? .41 : .666, u=saw ? .496 : fan ? .35 : .573;
  const v=saw ? .48 : fan ? .36 : .522;
  quad(at(u-.037,h-.04,v),at(u+.037,h-.04,v),at(u+.037,h+.04,v),at(u-.037,h+.04,v),[.54,1.91,1.14]);
 }
}

// Upload the closest three powered lamps to both the scenery and skinned mesh shaders.
const gridLightData=new Float32Array(12);
function gridLights(){
 gridLightData.fill(0);
 const lights=[];
 for(const b of gridDevices.values())if(b.kind==='grid_light'&&b.energized&&!!b.dungeon===underground){
  const d=Math.hypot(p.x-b.x,p.z-b.z);
  if(d<32)lights.push({b,d});
 }
 lights.sort((a,b)=>a.d-b.d);
 for(let i=0;i<Math.min(3,lights.length);i++){
  const {b,d}=lights[i];
  gridLightData.set([b.x,2.06,b.z,Math.min(1,(32-d)/6)],4*i);
 }
 gl.uniform4fv(uGrid,gridLightData);
}
function drawGrid(){
 for(const b of gridDevices.values()){
  if(!!b.dungeon!==underground||Math.hypot(b.x-p.x,b.z-p.z)>32)continue;
  drawPlantActivity(b,b.energized);
  for(const id of b.links){
   if(id<=b.gridId)continue;
   const other=gridDevices.get(id),live=gridPowered(b);
   // Cables leave the service terminals and follow the floor between machines.
   const a=[b.x,.47,b.z],z=[other.x,.47,other.z];
   const low=[b.x,.25,b.z],end=[other.x,.25,other.z];
   const wire=live?[.91,.47,.08]:[.088,.1,.097];
   rod(a,low,.033,wire);rod(low,end,.032,wire);rod(end,z,.033,wire);
  }
 }
}
