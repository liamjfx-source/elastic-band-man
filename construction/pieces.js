
// A single footprint drives the ghost, validation, placement and persisted collision.
const partsForBuild={
 wall:['Wall',2,.35,2.8,{wood:3,stone:1},'M3 4h18v16H3z M3 9h18M3 15h18 M9 4v5m6 0v6m-7 0v5'],
 floor:['Floor',2,2,.09,{wood:2},'M2 12l10-7 10 7-10 7z M5 10l10 7m-6-10 10 7M2 12v3l10 7 10-7v-3'],
 crate:['Crate',1.2,1.2,.85,{wood:3},'M3 6l7-3 11 2v13l-6 3-12-3z M3 6l12 3 6-4M15 9v12M3 6l12 15M3 18l12-9'],
 light:['Lamp',.55,.55,2.35,{wood:1,metal:2},'M5 8l3-5h8l3 5z M7 8l1 6h8l1-6M12 14v7M8 21h8M2 10h2m16 0h2'],
 barricade:['Barricade',2,.5,1.2,{wood:2,metal:2},'M2 6h20v7H2z M5 13v7m14-7v7M8 6l-4 7m10-7-4 7m10-7-4 7'],
 dig:['Dig room',0,0,0,{wood:2,stone:3},'M2 21h5V10a5 5 0 0 1 10 0v11h5 M12 9v11m-4-4 4 4 4-4']
};
partsForBuild.dungeon_hatch=['Dungeon hatch',1.6,1.4,.62,{wood:2,metal:2},'M2 8l10-5 10 5-10 5z M2 8v8l10 5 10-5V8 M12 13v8 M9 8h6'];
partsForBuild.dungeon_ladder=['Dungeon ladder',1.25,1.65,1.5,{wood:3,metal:1},'M7 3v18 M17 3v18 M7 7h10m-10 5h10m-10 5h10'];
function bwDungeonKind(kind){return kind==='dungeon_hatch'||kind==='dungeon_ladder'}
partsForBuild.workbench=['Workbench',1.6,.85,1.05,{wood:4,stone:2},'M3 7h18v4H3z M5 11v9m14-9v9'];
partsForBuild.furnace=['Furnace',1.15,1.15,1.45,{stone:6,metal:2},'M5 3h14v18H5z M8 10h8v7H8z'];
partsForBuild.research_station=['Research station',1.45,.8,1.2,{wood:4,steel:2,parts:1},'M3 6h18v9H3z M5 15v6m14-6v6 M8 10h8'];
partsForBuild.brick_wall=['Brick wall',2,.25,2.8,{stone:4},'M3 4h18v16H3z M3 9h18M3 15h18 M9 4v5m6 0v6m-7 0v5'];
partsForBuild.doorway=['Open doorway',2,.25,2.8,{stone:3,wood:1},'M3 20V4h18v16M8 20V9h8v11'];
function bwWallFamily(k){return k==='wall'||k==='brick_wall'||k==='doorway'}
function bwModuleFrame(q){
 const turn=q.turn==null?(q.w<q.d?1:0):((q.turn%4+4)%4);
 const c=[1,0,-1,0][turn],s=[0,1,0,-1][turn],width=turn%2?q.d:q.w,depth=turn%2?q.w:q.d;
 return {turn,c,s,width,depth,base:q.y||0,x:q.x,z:q.z};
}
function bwDoorSegments(q,h=q.h*(q.n??3)/3){
 const a=bwModuleFrame(q),opening=Math.min(1.1,a.width*.7),clear=Math.min(2.2,h),side=(a.width-opening)/2;
 const result=[];
 function add(u,y,w,H){if(H<=0||w<=0)return;result.push({x:a.x+a.c*u,z:a.z+a.s*u,w:a.turn%2?a.depth:w,d:a.turn%2?w:a.depth,y:a.base+y,h:H,u,localY:y,localW:w})}
 add(-(opening+side)/2,0,side,h);add((opening+side)/2,0,side,h);
 add(0,clear,opening,h-clear);return result;
}
function bwDoorBlocked(q,x,z,y,pad=.31){
 return bwDoorSegments(q).some(b=>inside(b,x,z,pad)&&y<b.y+b.h-.05&&y+2.1>b.y);
}
let blueprint=null;
partsForBuild.generator=['Generator',1.6,1,1.25,{steel:4,parts:3},'M2 6h20v13H2z M5 6V3h9v3 M7 10v5m3-5v5m7-6-3 4h4l-3 4'];
partsForBuild.battery=['Battery',.9,.75,1,{metal:3,parts:2},'M3 6h18v14H3z M5 6V3h4v3m6 0V3h4v3 M5 13h5m-2.5-2.5v5m6-2.5h5'];
partsForBuild.grid_light=['Grid lamp',.55,.55,2.35,{metal:2,parts:1},'M6 8a6 6 0 1 1 12 0l-3 6H9z M9 17h6m-5 3h4 M2 8h2m16 0h2'];
partsForBuild.sawmill=['Sawmill',1.75,1.05,1.35,{wood:6,steel:4,parts:2},'M2 9h20v9H2z M5 18v3m14-3v3M7 9a5 5 0 0 1 10 0M12 4v5'];
partsForBuild.crusher=['Crusher',1.45,1.15,1.65,{stone:6,steel:4,parts:2},'M3 3h18l-4 7H7z M7 10h10v9H7z M5 22h14'];
const buildMachineKinds=['workbench','furnace','research_station','generator','battery','grid_light','sawmill','crusher'];
function buildGroup(kind){return buildMachineKinds.includes(kind)?'machines':kind==='dig'||bwDungeonKind(kind)?'dungeon':'structures'}
function buildLocked(kind){if(sandbox)return false;const r=storyRecipes.find(r=>r.machine===kind);return r?!storyKnown(r):kind==='dig'&&!story.legacyBuild&&storyGear('shovel')<2}
function buildGroupKinds(group){return Object.keys(partsForBuild).filter(k=>buildGroup(k)===group)}
function buildSelectKind(kind){if(!blueprint||blueprint.moving||!partsForBuild[kind])return false;blueprint.kind=kind;blueprint.point=null;syncPlanner();return true}
function buildSelectGroup(group){if(!blueprint||blueprint.moving||buildGroup(blueprint.kind)===group)return;const kinds=buildGroupKinds(group);if(kinds.length)buildSelectKind(group==='dungeon'&&!underground?'dungeon_hatch':kinds[0])}
function syncBuildPalette(){
 const group=buildGroup(blueprint.kind),machines=group==='machines',page=machines?Math.floor(buildMachineKinds.indexOf(blueprint.kind)/4):0;
 const more=$('planMore');more.hidden=!machines;more.disabled=!!blueprint.moving;
 more.textContent=page?'‹ Stations':'Power ›';
 for(const tab of $('planCategories').children){const selected=tab.dataset.group===group;tab.setAttribute('aria-pressed',String(selected));tab.disabled=!!blueprint.moving}for(const elem of $('planItems').children){const kind=elem.dataset.piece,hidden=buildGroup(kind)!==group||(underground&&bwDungeonKind(kind))||machines&&Math.floor(buildMachineKinds.indexOf(kind)/4)!==page,locked=buildLocked(kind),on=String(kind===blueprint.kind);if(elem.hidden!==hidden)elem.hidden=hidden;if(elem.getAttribute('aria-pressed')!==on)elem.setAttribute('aria-pressed',on);if(elem.dataset.locked!==String(locked)){elem.dataset.locked=String(locked);elem.title=locked?'Blueprint locked — select to see requirements':partsForBuild[kind][0];elem.setAttribute('aria-label',partsForBuild[kind][0]+(locked?' (locked)':''))}}}
for(const [kind,[title,,,,,icon]] of Object.entries(partsForBuild)){
 const b=document.createElement('button');b.dataset.piece=kind;
 b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"><path d="'+icon+'"/></svg>'+title;
 b.onclick=()=>buildSelectKind(kind);
 $('planItems').append(b);
}

for(const tab of $('planCategories').children)tab.onclick=()=>buildSelectGroup(tab.dataset.group);

$('planMore').onclick=()=>buildSelectKind(buildMachineKinds[buildMachineKinds.indexOf(blueprint.kind)<4?4:0]);
