// BW-BASE-01. Optional adapter installed after progression in the test assembly.
const bwBaseEditor=(()=>{
 const tones={raw:null,sage:[.25,.39,.32],blue:[.19,.34,.43],red:[.52,.23,.17]};
 const finishes=['plain','timber','stone'],fittings=['crate','bench','cupboard'];
 const text=value=>typeof value==='string'?Array.from(value.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').trim()).slice(0,20).join(''):'';
 function read(b,v=b.decor||{}){
  const crate=b.kind==='crate';
  return {finish:!crate&&finishes.includes(v.finish)?v.finish:'plain',
   tone:typeof v.tone==='string'&&Object.prototype.hasOwnProperty.call(tones,v.tone)?v.tone:'raw',
   fitting:crate&&fittings.includes(v.fitting)?v.fitting:'crate',label:text(v.label)};
 }
 function quote(b,d){
  const old=read(b),cost={};
  if(d.finish!==old.finish&&d.finish!=='plain')cost[d.finish==='stone'?'stone':'wood']=1;
  if((d.fitting!==old.fitting&&d.fitting!=='crate')||(b.kind!=='crate'&&d.label&&!old.label))cost.wood=(cost.wood||0)+1;
  return cost;
 }
 const available=()=>!bwTraining.active&&(sandbox||atBase());
 function pieces(){
  return available()?movableBuildPieces().filter(b=>['wall','brick_wall','crate'].includes(b.kind)&&
   (sandbox||underground||Math.hypot(b.x-base.x,b.z-base.z)<=12)):[];
 }
 function apply(b,values){
  if(!pieces().includes(b))return false;
  const decor=read(b,values);
  if(!pay(quote(b,decor)))return false;
  // Legacy crates without rotation would otherwise be replaced by a prop at close range.
  if(b.kind==='crate'&&b.turn==null)b.turn=0;
  b.decor=decor;sceneryKey=null;saveWorld();return true;
 }
 function open(){
  if(!available()){note('Return to your claimed base');return false}
  storyOpen('base_editor');
  if(!$('storyDialog').open||storyView!=='base_editor')return false;
  const root=$('storyBody'),dialog=$('storyDialog');
  $('storyTabs').hidden=true;
  function list(){
   root.replaceChildren();$('storyTitle').textContent='Customise base';
   const items=pieces().sort((a,b)=>distance(a)-distance(b));
   function distance(b){return Math.hypot(b.x-p.x,b.z-p.z)}
   storyElement('p',items.length?'Choose a piece within 7 m.':'Build a wall or crate, then stand near it.',root,'storySpeech');
   for(const b of items){
    const d=read(b);
    const title=partsForBuild[b.kind][0]+(d.label?' · '+d.label:'');
    const btn=storyButton(title+' · '+distance(b).toFixed(1)+' m',()=>edit(b),root);
    btn.style.cssText='display:block;width:100%;min-height:44px;margin:6px 0;overflow-wrap:anywhere';
    storyElement('small',Math.abs(b.x-p.x).toFixed(1)+' m '+(b.x<p.x?'west':'east')+' · '+Math.abs(b.z-p.z).toFixed(1)+' m '+(b.z<p.z?'north':'south'),root);
   }
   dialog.scrollTop=0;
  }
  function edit(b){
   root.replaceChildren();$('storyTitle').textContent=partsForBuild[b.kind][0];
   const current=read(b),crate=b.kind==='crate';
   function field(id,title,value,options){
    const label=storyElement('label',title,root);
    label.style.cssText='display:block;margin:10px 0;color:#e1eadf';
    const control=storyElement(options?'select':'input','',label);
    control.style.cssText='display:block;box-sizing:border-box;width:100%;margin-top:4px;padding:8px;font:16px system-ui;background:#182723;color:#f3f6e8;border:1px solid #728b80;border-radius:8px;min-height:44px;touch-action:manipulation';
    control.id=id;
    // Keep typing, arrow navigation and the space bar out of game shortcuts.
    for(const key of ['keydown','keyup'])control.addEventListener(key,e=>e.stopPropagation());
    if(options)for(const name of options)storyElement('option',name[0].toUpperCase()+name.slice(1),control).value=name;
    else control.maxLength=20;
    control.value=value;control.oninput=preview;control.onchange=preview;
    return control;
   }
   const material=crate?null:field('bwFinish','Cladding',current.finish,finishes);
   const shape=crate?field('bwFitting','Storage furniture',current.fitting,fittings):null;
   const tone=field('bwTone','Paint',current.tone,Object.keys(tones));
   const label=field('bwLabel',crate?'Storage label':'Sign · leave blank to remove',current.label);
   const values=()=>read(b,{finish:material?.value,fitting:shape?.value,tone:tone.value,label:label.value});
   storyElement('small',crate?'Labels help sort your base. Storage stays shared.':'Cladding leaves wall strength unchanged.',root);
   const price=storyElement('p','',root,'storySpeech');
   const confirm=storyButton('Apply',()=>{
    if(!dialog.open||storyView!=='base_editor'||!root.contains(confirm))return;
    if(!apply(b,values())){price.textContent='Check your supplies and move closer.';return}
    storyClose();note('Base updated');
   },root);
   storyButton('Back',list,root);
   function preview(){
    const cost=Object.entries(quote(b,values()));
    confirm.disabled=!sandbox&&cost.some(([k,n])=>(inv[k]||0)+(atBase()?store[k]||0:0)<n);
    price.textContent=sandbox||!cost.length?'Free':(confirm.disabled?'Missing supplies · ':'Cost · ')+cost.map(([k,n])=>n+' '+k).join(' + ');
   }
   preview();dialog.scrollTop=0;
  }
  list();return true;
 }
 // Rasterise short labels once into horizontal runs. The quads are depth tested
 // with the wall and reused by the scenery cache. No per-frame DOM markers.
 const strips=new Map();
 function lettering(label){
  if(strips.has(label))return strips.get(label);
  const panel=document.createElement('canvas');
  panel.width=112;panel.height=12;
  const ctx=panel.getContext('2d',{willReadFrequently:true});
  if(!ctx)return [];
  ctx.fillStyle='#fff';ctx.font='bold 10px sans-serif';ctx.textAlign='center';
  ctx.fillText(label,56,9,108);
  const pixels=ctx.getImageData(0,0,112,12).data,runs=[];
  for(let y=0;y<12;y++){
   let start=-1;
   for(let x=0;x<=112;x++){
    if(x<112&&pixels[(112*y+x)*4+3]>103){if(start<0)start=x}
    else if(start>=0){runs.push([start-56,x-56,6-y]);start=-1}
   }
  }
  if(strips.size>=48)strips.delete(strips.keys().next().value);
  strips.set(label,runs);return runs;
 }
 function draw(b,h,preview,original){
  if(!b.decor||!['wall','brick_wall','crate'].includes(b.kind)||h<=0)return original(b,h,preview);
  const {finish,tone,fitting,label}=read(b),crate=b.kind==='crate';
  const {width:w,depth:d,c,s,base:y}=bwModuleFrame(b);
  const point=(u,j,v)=>[b.x+c*u-s*v,y+j,b.z+s*u+c*v];
  const block=(u,j,v,W,H,D,col)=>box(...point(u,j,v),s?D:W,H,s?W:D,col);
  const brass=[.66,.51,.31],dark=[.14,.11,.09],tint=tones[tone],wood=tint||[.43,.29,.17];
  if(crate&&(fitting!=='crate'||tint)){
   const bench=fitting==='bench';
   block(0,h*.46,0,w-.06,h*.87,d-.06,wood);
   block(0,h*.94,0,w,.12*h,d,bench?[.26,.29,.22]:wood);
   for(const side of [-1,1]){
    block(side*w*.42,h*.46,0,.072,h*.9,d-.015,dark);
    if(fitting==='cupboard'){
     block(side*w*.18,h*.45,d/2-.012,.34*w,.71*h,.02,wood.map(v=>v*.81));
     block(side*.075,h*.45,d/2,.04,.09,.03,brass);
    }else if(bench)block(0,h*.48,side*(d/2-.02),w-.07,h*.06,.04,brass);
   }
  }else{
   original(b,h,preview);
   if(!crate&&(finish!=='plain'||tint)){
    const color=tint||(finish==='stone'?[.46,.45,.41]:wood);
    const count=finish==='timber'?7:finish==='stone'?5:1;
    for(const side of [-1,1])for(let i=0;i<count;i++){
     const vertical=finish==='timber',W=vertical?w/count:w,H=vertical?h:h/count;
     block(vertical?(i+.5)*W-w/2:0,vertical?h/2:(i+.5)*H,side*(d/2+.012),W-.014,H-.014,.024,color.map(v=>v*(1-.07*(i%2))));
    }
   }
  }
  if(!label||preview)return;
  const scale=w/128,centre=h*(crate ? .67 : .58);
  for(const side of [-1,1]){
   block(0,centre,side*(d/2+.058),w*.93,scale*17,.045,dark);
   const at=(u,v)=>point(side*u*scale,centre+v*scale,side*(d/2+.085));
   for(const [l,r,t] of lettering(label))quad(at(l,t-1),at(r,t-1),at(r,t),at(l,t),[1,.91,.68]);
  }
 }
 function install(){
  kitButton('base','Customise base',()=>{$('closePanel').click();open()},'Walls, signs and furniture');
  const original=drawConstruction;
  drawConstruction=(b,h=b.h,preview=false)=>draw(b,h,preview,original);
 }
 return {read,quote,apply,open,pieces,install};
})();
if(typeof kitButton==='function')bwBaseEditor.install();
