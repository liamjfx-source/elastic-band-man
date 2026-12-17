// BW-31: reference-only guide. Do not touch world, input mode, or save state.
{
 const dialog=$('fieldGuide'),scroll=$('fieldGuideScroll'),draw=$('fgMapDrawing');
 const paint={
  wood:{color:'#77e697',tip:'Wood: look among the trees on both sides of the starting road. Tap a tree to gather. An axe improves the yield.'},
  stone:{color:'#e3f1f4',tip:'Stone: look for pale rocks along the road, or try the cluster around the Quarry Shaft. Tap a rock to gather. A pickaxe improves the yield.'},
  metal:{color:'#ffb36c',tip:'Scrap metal: look for scrap deposits by buildings such as the Forester Cabin, Pump Station and Workshop. Tap a deposit to gather it.'},
  parts:{color:'#e6a6ff',tip:'Parts: look just outside the Workshop, or strip scrap metal at a workbench once that blueprint is unlocked.'}
 };
 let mode='all', opener=null, inGame=false;
 const tabs=[...dialog.querySelectorAll('[data-fg-tab]')],filters=[...dialog.querySelectorAll('[data-fg-resource]')];
 const points=['FORESTER CABIN','PUMP STATION','WORKSHOP','RANGER OUTPOST','BLACKWATER FARM'];
 const labels={'FORESTER CABIN':'Cabin','PUMP STATION':'Pump Station','WORKSHOP':'Workshop','RANGER OUTPOST':'Outpost','BLACKWATER FARM':'Farm'};
 const start={x:0,z:30};
 const X=x=>180+2.38*x,Y=z=>12+(z-14)*2.2;
 function svg(tag,attr={},title=''){
  const e=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attr))e.setAttribute(k,String(v));
  if(title){const child=document.createElementNS(e.namespaceURI,'title');child.textContent=title;e.append(child)}
  draw.append(e);return e;
 }
 function rect(x,z,w,h,fill){svg('rect',{x:X(x-w/2),y:Y(z-h/2),width:2.38*w,height:2.2*h,fill});}
 function mapLabel(text,x,z,dy=0,dx=0){
  svg('text',{x:X(x)+dx,y:Y(z)+dy,'text-anchor':'middle'}).textContent=text;
 }
 function resource(n,type){
  if(n.z<=14||n.z>139||Math.abs(n.x)>68)return;
  const g=svg('circle',{cx:X(n.x),cy:Y(n.z),r:mode==='all'?3.5:5.5,fill:paint[type].color,class:'fg-marker','data-fg-node':type,'data-x':n.x,'data-z':n.z},type==='metal'?'Scrap metal':type[0].toUpperCase()+type.slice(1));
  if(type==='parts')g.setAttribute('stroke-width',2);
 }
 function redraw(){
  draw.replaceChildren();
  rect(0,76.5,136,125,'#213a2d');
  for(let x=-60;x<=60;x+=10)rect(x,76.5,.23,125,'#2f483d');
  for(let z=20;z<=130;z+=10)rect(0,z,136,.23,'#2f483d');
  for(const a of roads)rect(...a,'#596359');
  rect(0,49,7,68,'#596359');
  for(const b of plots){rect(b.x,b.z,7.6,7.6,'#111e18');rect(b.x,b.z,5.4,5.4,'#b5aa8e')}
  for(const n of nodes)if(paint[n.type]&&(mode==='all'||mode===n.type)&&(!inGame||n.n>0))resource(n,n.type);
  if(mode==='all'||mode==='parts'){
   const partSite=plots.find(q=>q.name===bwLootSites[bwLootKeys.indexOf('parts')]);
   const part=inGame?pickups.find(q=>q.assetLoot==='parts'&&!q.taken):partSite?{x:partSite.x+1.8,z:partSite.z+5.5}:null;
   if(part)resource(part,'parts');
  }
  for(const b of plots)if(points.includes(b.name))mapLabel(labels[b.name],b.x,b.z,-9);
  const quarry=sites.find(s=>s.kind==='cave');
  if(quarry){svg('rect',{x:X(quarry.x)-3,y:Y(quarry.z)-3,width:6,height:6,fill:'#f7db8c'});mapLabel('Quarry Shaft',quarry.x,quarry.z,18,12)}
  svg('path',{d:`M ${X(start.x)} ${Y(start.z)-6} l 5 9 h -10 z`,fill:'#ffe397',class:'fg-marker'});
  mapLabel('Start',start.x,start.z,-10);
  if(inGame&&!underground&&p.z>14){
   svg('circle',{cx:X(p.x),cy:Y(p.z),r:5,fill:'#6acaff',class:'fg-marker'});
   mapLabel('You',p.x,p.z,14);
  }
  $('fgMapNote').textContent=inGame?'Shows supplies still available on the surface. Blue dot: your position when above ground.':'Starting-world map. In a saved game, some spots may already be used up.';
  $('fgResourceTip').textContent=mode==='all'?'Choose Wood, Stone, Scrap metal or Parts to see where to look.':paint[mode].tip;
  $('fgMapDesc').textContent=mode==='all'?'All resource locations shown around the starting road, Workshop and Quarry Shaft.':paint[mode].tip;
 }
 function select(page){
  for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.fgTab===page));
  for(const s of dialog.querySelectorAll('[data-fg-page]'))s.hidden=s.dataset.fgPage!==page;
  scroll.scrollTop=0;if(page==='resources')redraw();
 }
 function open(button,active){
  if(dialog.open)return;
  opener=button;inGame=active;mode='all';
  for(const b of filters)b.setAttribute('aria-pressed',String(b.dataset.fgResource==='all'));
  select('start');dialog.showModal();$('fieldGuideClose').focus();
 }
 for(const b of tabs)b.addEventListener('click',()=>select(b.dataset.fgTab));
 for(const b of dialog.querySelectorAll('[data-fg-jump]'))b.addEventListener('click',()=>{
  const page=b.dataset.fgJump;select(page);tabs.find(t=>t.dataset.fgTab===page)?.focus();
 });
 for(const b of filters){
  const type=b.dataset.fgResource;if(paint[type])b.style.setProperty('--fg-color',paint[type].color);
  b.addEventListener('click',()=>{
   mode=type;for(const f of filters)f.setAttribute('aria-pressed',String(f===b));redraw();
  });
 }
 $('tutorialLaunch').addEventListener('click',e=>open(e.currentTarget,false));
 const paused=document.createElement('button');paused.type='button';paused.id='tutorialFromMenu';paused.dataset.tab='quick';paused.textContent='Tutorial';
 const sub=document.createElement('small');sub.textContent='Controls and resources';paused.append(sub);$('panelButtons').append(paused);
 paused.addEventListener('click',e=>open(e.currentTarget,true));
 $('fieldGuideClose').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{opener?.focus();opener=null});
 for(const event of ['keydown','keyup'])window.addEventListener(event,e=>{
  if(!dialog.open)return;
  if(e.code==='Escape'){e.preventDefault();if(event==='keydown')dialog.close()}
  e.stopImmediatePropagation();
 },true);
 if(new URLSearchParams(location.search).get('tutorial')==='1')open($('tutorialLaunch'),false);
}
