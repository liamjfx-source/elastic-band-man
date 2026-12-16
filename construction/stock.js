// Read the original save's live counters. Costs and transfers use the same storage rules.
const resourceNames={wood:'Wood',stone:'Stone',metal:'Metal',rope:'Rope',cloth:'Cloth',fuel:'Fuel',chemical:'Chemical',parts:'Parts',seeds:'Seeds',steel:'Steel'};
const materialPaths={
 wood:'M4 11l11-8a4 4 0 0 1 5 6L10 19 M10 19a4.9 4.9 0 1 1-6-8 4.9 4.9 0 0 1 6 8 M8 15a1.3 1.3 0 1 0-2 1 M12 10l5-4',
 stone:'M2 16l4-9 8-4 6 6 2 8-8 4-10-1z M6 7l5 4 9-2 M11 11l3 10 M2 16l9-5',
 metal:'M2 13l11-7 7 1 2 5-11 7-9-1z M2 13l8 1 10-7 M10 14l1 5',
 bag:'M8 6V4q0-2 4-2t4 2v2 M4 11q0-5 5-5h6q5 0 5 5v8q0 3-3 3H7q-3 0-3-3z M8 21v-6h8v6 M9 10h6',
 build:'M5 3h9l6 6-3 3-4-3-9 12-2-2 9-12-3-2-3 1z',
 box:'M3 7l9-4 9 4v11l-9 4-9-4z M3 7l9 4 9-4 M12 11v10'
};
function supplyIcon(k){
 return '<svg aria-hidden="true" viewBox="0 0 24 24" class="stockIcon '+k+'" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+(materialPaths[k]||materialPaths.box)+'"/></svg>';
}
const buildKeys=['wood','stone','metal'];
function available(k){return (inv[k]||0)+(atBase()?store[k]||0:0)}
function titleCase(s){return s.toLowerCase().replace(/\b\w/g,a=>a.toUpperCase())}
function stockBar(){
 for(const k of buildKeys){
  const value=sandbox?'∞':String(available(k)),el=$('supply-'+k);
  if(el.textContent!==value)el.textContent=value;
 }
}
function showInventory(){
 const at=atBase();
 const keys=[...buildKeys,...bwLootKeys.filter(k=>inv[k]||store[k]),...((inv.steel||store.steel)?['steel']:[])];
 const rows=$('invRows');rows.replaceChildren();
 for(const key of keys){
  const row=rows.insertRow();row.dataset.material=key;
  const title=document.createElement('th');title.scope='row';
  title.innerHTML=supplyIcon(key)+resourceNames[key];row.append(title);
  for(const v of [inv[key]||0,store[key]||0,sandbox?'∞':available(key)])row.insertCell().textContent=v;
 }
 $('invGear').textContent='Tool tier '+tool+'    ·    '+p.bands+' bands    ·    '+rooms+' '+(rooms===1?'room':'rooms');
 const here=base?titleCase(base.name):'';
 const location=at?here+' · Storage connected':!base?'Claim a building to store supplies.':
    'Return to '+here+' to use storage.';
 const help=sandbox?'Sandbox building is free.':at?'Building uses carried supplies first, then storage.':'Only carried supplies are usable here.';
 $('storageInfo').textContent=location+'\n'+help;
 $('storeAll').disabled=!at||!keys.some(k=>inv[k]>0);
 $('takeAll').disabled=!at||!keys.some(k=>store[k]>0);
 $('invBuild').textContent=blueprint?'Back to build':'Build';
 $('invBuild').disabled=!!grip||!!flight||(!underground&&p.z<=14);
}
function stopInput(){
 cancelScene();cancelHold();clearTouches();keys={};joy=[0,0];sid=null;knob.style.transform='';
}
function openInventory(){
 if(!playing||mapOn||$('inventory').open)return;
 stopInput();playing=false;$('worldPrompts').hidden=true;
 showInventory();$('inventory').showModal();
}
function closeInventory(build=false){
 if(!$('inventory').open)return;
 $('inventory').close();playing=true;lastMini=-1;
 if(blueprint)syncPlanner();
 else if(build===true)openPlanner();
}
$('inventory').oncancel=e=>{e.preventDefault();closeInventory()};
$('invClose').onclick=()=>closeInventory();
$('invBuild').onclick=()=>closeInventory(true);
$('storeAll').onclick=()=>{deposit();showInventory()};
$('takeAll').onclick=()=>{deposit(true);showInventory()};
$('inventoryQuick').innerHTML=supplyIcon('bag')+'Inventory';
$('buildQuick').innerHTML=supplyIcon('build')+'Build';
$('planStock').innerHTML='<span>'+supplyIcon('bag')+'Inventory</span>'+buildKeys.map(k=>'<span>'+supplyIcon(k)+'<small>'+resourceNames[k]+'</small> <b id="supply-'+k+'">0</b></span>').join('');
$('inventoryQuick').onclick=$('planStock').onclick=openInventory;
