// Read the original save's live counters. Costs and transfers use the same storage rules.
const resourceNames={wood:'Wood',stone:'Stone',metal:'Metal',rope:'Rope',cloth:'Cloth',fuel:'Fuel',chemical:'Chemical',parts:'Parts',seeds:'Seeds',steel:'Steel',cable:'Cable',planks:'Planks',aggregate:'Aggregate'};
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
// Read-only visual cards: all costs/transfers still use original inv/store counters.
let bagView='bag';
const bagPictures={
 cable:'M20 13a8 8 0 1 1-8-8h2m-2 4a4 4 0 1 0 4 4V7h4v4M9 3v4m2-4v4',
 planks:'M2 9l13-6 7 3-13 6-7-3v3l7 3 13-6V6M2 15l7 3 13-6M2 18l7 3 13-6',
 aggregate:'M2 20l3-6 6 2-1 4z M13 20l1-5 6-2 2 7z M7 11l4-7 4 1 2 5-6 3z',
 wood:'M4 6h13v11H4z M17 6a5 5 0 0 1 0 11 M4 6a5 5 0 0 0 0 11 M4 9a2 2 0 1 0 0 5M8 8h7M8 14h7',stone:materialPaths.stone,metal:materialPaths.metal,steel:'M3 9l6-5h9l3 5-5 11H6z M3 9h18M9 4l-3 5m12-5 3 5',rope:'M5 9a7 7 0 1 1 14 0 7 7 0 0 1-14 0m4 0a3 3 0 1 0 6 0 3 3 0 0 0-6 0M5 14l-2 7 8-5',cloth:'M4 4h15v16H4z M4 9l15 6M4 14l15-5',fuel:'M6 6h13v15H6z M9 6V3h7v3M8 9l9 9m0-9-9 9',chemical:'M9 3h6m-5 0v7l-5 8 1 3h12l1-3-5-8V3M7 16h10',parts:'M8 4h8v4h4v8h-4v4H8v-4H4V8h4z M9 9h6v6H9z',seeds:'M12 20V7m0 6C4 13 3 7 3 5c6 0 9 3 9 8m0 3c7 0 9-5 9-8-6 0-9 4-9 8',bands:'M4 12c0-8 16-8 16 0s-16 8-16 0Zm3-5c8-5 13 5 10 10M7 17c-3-5 2-15 10-10',axe:'M4 21 17 5M12 4l6-2 4 7-5 5-5-10',pickaxe:'M3 21 16 8M4 6Q14 1 21 12L16 8 4 6',hammer:'M5 21 15 9M9 4h12v6H9z',shovel:'M4 21 15 9M15 9l3-6 4 4-3 6z'};
function bagIcon(key){return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+(bagPictures[key]||materialPaths.box)+'"/></svg>'}
function bagCard(parent,k,label,count,extra='',empty=false){
 const card=document.createElement('div');card.className='bagSlot'+(empty?' empty':'');card.dataset.item=k;
 card.innerHTML=bagIcon(k);
 const name=document.createElement('span');name.className='bagName';name.textContent=label;card.append(name);
 const qty=document.createElement('b');qty.className='bagQty';qty.textContent=count;card.append(qty);
 if(extra){const sub=document.createElement('small');sub.textContent=extra;card.append(sub)}
 parent.append(card);
}
function bagEquipmentName(k){const t=story.gear[k]||0;if(sandbox)return 'Unlocked';if(t>=3)return 'Steel';if(t>=2)return 'Stone';if(story.legacyTier>1)return 'Existing tool';return 'Not made'}
function showInventory(){
 const at=atBase(),keys=[...buildKeys,...bwLootKeys.filter(k=>inv[k]||store[k]),...['steel','cable','planks','aggregate'].filter(k=>inv[k]||store[k])];
 const rows=$('invRows');rows.replaceChildren();
 const values=bagView==='base'?store:inv;
 for(const key of keys)bagCard(rows,key,resourceNames[key],String(values[key]||0),bagView==='base'?(at?'Ready to use':'At your base'):'',!values[key]);
 if(bagView==='bag')bagCard(rows,'bands','Bands',String(p.bands),'Character growth');
 const gear=$('invGear');gear.replaceChildren();
 for(const k of ['axe','pickaxe','hammer','shovel'])bagCard(gear,k,titleCase(k),bagEquipmentName(k),'',bagEquipmentName(k)==='Not made');
 $('bagTab').setAttribute('aria-pressed',String(bagView==='bag'));$('baseTab').setAttribute('aria-pressed',String(bagView==='base'));
 $('invTitle').textContent=bagView==='bag'?'My bag':'Base storage';
 const here=base?titleCase(base.name):'';
 $('storageInfo').textContent=sandbox?'Sandbox: building is free.':at?'At '+here+' · use items from bag or base.':base?'Return to '+here+' to use stored items.':'Claim a building to store items.';
 $('storeAll').disabled=!at||!keys.some(k=>inv[k]>0);
 $('takeAll').disabled=!at||!keys.some(k=>store[k]>0);
 $('invBuild').textContent=blueprint?'Back to build':'Build';
 $('invBuild').disabled=!!grip||!!flight||(!underground&&p.z<=14);
}
$('bagTab').onclick=()=>{bagView='bag';showInventory()};$('baseTab').onclick=()=>{bagView='base';showInventory()};
function stopInput(){
 cancelScene();cancelHold();clearTouches();keys={};joy=[0,0];sid=null;knob.style.transform='';
}
function openInventory(){
 if(!playing||mapOn||$('inventory').open)return;
 stopInput();playing=false;$('worldPrompts').hidden=true;
 bagView='bag';showInventory();$('inventory').showModal();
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
