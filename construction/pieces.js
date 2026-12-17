
// A single footprint drives the ghost, validation, placement and persisted collision.
const partsForBuild={
 wall:['Wall',2,.35,2.8,{wood:3,stone:1},'M3 4h18v16H3z M3 9h18M3 15h18 M9 4v5m6 0v6m-7 0v5'],
 floor:['Floor',2,2,.09,{wood:2},'M2 12l10-7 10 7-10 7z M5 10l10 7m-6-10 10 7M2 12v3l10 7 10-7v-3'],
 crate:['Crate',1.2,1.2,.85,{wood:3},'M3 6l7-3 11 2v13l-6 3-12-3z M3 6l12 3 6-4M15 9v12M3 6l12 15M3 18l12-9'],
 light:['Lamp',.55,.55,2.35,{wood:1,metal:2},'M5 8l3-5h8l3 5z M7 8l1 6h8l1-6M12 14v7M8 21h8M2 10h2m16 0h2'],
 barricade:['Barricade',2,.5,1.2,{wood:2,metal:2},'M2 6h20v7H2z M5 13v7m14-7v7M8 6l-4 7m10-7-4 7m10-7-4 7'],
 dig:['Dig room',0,0,0,{wood:2,stone:3},'M2 21h5V10a5 5 0 0 1 10 0v11h5 M12 9v11m-4-4 4 4 4-4']
};
partsForBuild.workbench=['Workbench',1.6,.85,1.05,{wood:4,stone:2},'M3 7h18v4H3z M5 11v9m14-9v9'];
partsForBuild.furnace=['Furnace',1.15,1.15,1.45,{stone:6,metal:2},'M5 3h14v18H5z M8 10h8v7H8z'];
partsForBuild.research_station=['Research station',1.45,.8,1.2,{wood:4,steel:2,parts:1},'M3 6h18v9H3z M5 15v6m14-6v6 M8 10h8'];
let blueprint=null;
for(const [kind,[title,,,,,icon]] of Object.entries(partsForBuild)){
 if(['workbench','furnace','research_station'].includes(kind))continue;
 const b=document.createElement('button');b.dataset.piece=kind;
 b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"><path d="'+icon+'"/></svg>'+title;
 b.onclick=()=>{if(!blueprint||blueprint.moving)return;blueprint.kind=kind;syncPlanner()};
 $('planItems').append(b);
}
