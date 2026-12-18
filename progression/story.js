// Resistance: persistent quest and recipe data. No external services.
const storyContacts=[
 {id:'mara',name:'Mara',role:'Resistance organiser',x:-2.4,z:33.1,coat:[.22,.33,.28],lines:[['Why are they hunting me?','Blackwater calls you property. They want their experiments back before anyone learns what they did.'],['Who are the protesters?','People who saw the truth. Some lost family to the project. We will not let them take you quietly.'],['Where should I go?','Arthur is near the old workshop. He can teach you to make a home and tools.']]},
 {id:'arthur',name:'Arthur',role:'Mechanic',x:-12.4,z:69.8,coat:[.32,.28,.18],lines:[['Can you help me survive?','Choose any abandoned building. Start with timber and stone. You can make a hammer without a workbench.'],['What happened here?','I repaired Blackwater machinery. One night they locked the doors and ordered us never to speak of the experiments.'],['How do I craft?','Open Kit, then Crafting. Learn the plans, make tools and place a workbench at your base.']]},
 {id:'ellis',name:'Ellis',role:'Former engineer',x:11.2,z:52.1,coat:[.3,.33,.38],lines:[['What can you teach me?','Build a furnace at your base. Refine salvaged metal with wood fuel. Steel tools gather faster.'],['What is OZ-13?','A compound that breaks down elastic tissue. We need a scientist to find protection.']]},
 {id:'nia',name:'Nia',role:'Investigative journalist',x:46.6,z:36.5,coat:[.32,.22,.27],lines:[['What are you investigating?','Missing workers, falsified test results, a sealed laboratory. We need the original records.'],['Are you on my side?','I am on the side of the truth. You deserve to be heard.']]},
 {id:'vale',name:'Dr Vale',role:'Former researcher',x:-54.2,z:42.1,coat:[.46,.46,.39],lines:[['Who am I?','You were one of the subjects. I helped design the first containment chamber.'],['Can you stop the chemical damage?','Not without research equipment and samples. We must rebuild that technology.']]},
 {id:'rowan',name:'Rowan',role:'Electrical technician',x:28,z:123,coat:[.63,.39,.12],lines:[
  ['I need power.','Make your own grid. Connect a generator and a grid lamp to the same battery. Then fuel the generator.'],
  ['Where are the parts?','The service cabinet outside the substation has the schematic. Check the Workshop for parts, or strip metal at your workbench.']
 ]},
 {id:'tess',name:'Tess',role:'Sawmill engineer',x:-46,z:63,coat:[.38,.29,.24],lines:[
  ['What can the machines do?','A sawmill cuts timber into planks. A crusher turns loose stone into aggregate.'],
  ['Can I run both at once?','One generator can run a lamp and one machine. Run one batch at a time, or give the machines more power.']
 ]}
];
function storyPlacardLines(){return [['STOP HUNTING','ELASTIC BAND','MAN'],['HE IS NOT','THE MONSTER'],['SHUT DOWN','BLACKWATER'],['EXPERIMENTS','HAVE RIGHTS'],['FREE THE','EXPERIMENTS'],['WHO IS THE','REAL MONSTER?']]}
const protestSigns=storyPlacardLines().map(lines=>lines.join(' '));
const storyProtesters=[[-2.7,35.5],[2.5,34.7],[-2.4,37.2],[2.7,36.9],[-2.6,94],[2.7,94.5]].map(([x,z],i)=>({x,z,sign:protestSigns[i],coat:[[.38,.24,.17],[.22,.33,.39],[.38,.35,.24]][i%3]}));
const storyMissions=[
 {name:'Escape Containment',npc:'mara',intro:'They are hunting you. Recover three elastic bands to stabilise your body, then meet me on the surface.',objective:'Recover 3 bands, then speak to Mara.',need:()=>p.bands>=3&&!underground&&p.z>14,reply:'You are getting stronger. You are safe with us.'},
 {name:'A Friendly Face',npc:'mara',intro:'The Resistance needs you alive. Will you work with us?',objective:'Join the Resistance by speaking to Mara.',need:()=>true,reply:'Find Arthur at the workshop. He will help you establish a base.'},
 {name:'Somewhere Safe',npc:'arthur',intro:'Claim any building as your base. Gather four wood and three stone.',objective:'Claim any base and gather 4 wood and 3 stone.',need:()=>!!base&&storyOwned('wood')>=4&&storyOwned('stone')>=3,reply:'Good. Now I can teach you how to make your own tools.'},
 {name:'Tools of Survival',npc:'arthur',intro:'Here are starter blueprints, not equipment. Craft an axe, pickaxe, hammer and shovel. Place a workbench at your base.',objective:'Craft 4 starter tools and place a workbench.',need:()=>['axe','pickaxe','hammer','shovel'].every(k=>!!story.gear[k])&&storyMachineExists('workbench'),reply:'Speak to Ellis near the pump station about metalworking.'},
 {name:'Strength in Steel',npc:'ellis',intro:'Learn furnace and steel-tool plans. Build a furnace, refine steel and craft a steel axe and pickaxe.',objective:'Place a furnace and craft steel axe and pickaxe.',need:()=>storyMachineExists('furnace')&&story.gear.axe>=3&&story.gear.pickaxe>=3,reply:'You have the tools to build a future. Nia is searching for evidence. Find her near the depot.'},
 {name:'Buried Evidence',npc:'nia',intro:"They say you escaped because the doors failed. That's a lie. Someone opened them deliberately.",objective:'Recover the archive report at the depot, then return to Nia.',need:()=>!!story.flags.bw2Report,reply:'This signature belongs to Dr Vale. Find him. Remember he helped build that place.',lines:[['Who let me out?','The name was redacted. The original report is in the depot.'],['Why are they hunting me?',"You're living evidence. If people learn the truth, Blackwater loses everything."],["I'll find it.",'Look for the white-striped archive case outside the depot. Bring the report back.']]},
 {name:'The Missing Scientist',npc:'vale',intro:"I did open the door. I thought you would die before reaching the surface. I was wrong.",objective:'Recover Vale’s notebook in the bunker. Build a research station, analyse the notebook, then return to Vale.',need:()=>!!story.flags.bw2Notebook&&!!story.flags.bw2Analysed&&storyMachineExists('research_station'),reply:"The annex isn't on the official plans. Ellis knows the quarry tunnels.",lines:[['Why did you make me?','We wanted material that could repair itself. Then it began to think. The directors refused to stop.'],['Are there others?','They said you were the only survivor. I no longer trust their records.'],['Can you stop the chemicals?','Find my notebook near the bunker entrance. We need a research station to study OZ-13.']]},
 {name:'Beneath the Streets',npc:'ellis',intro:'When people started asking questions, Blackwater moved underground.',objective:'Recover the quarry survey, craft a steel shovel, excavate a room at your base, then return to Ellis.',need:()=>!!story.flags.bw2Survey&&story.gear.shovel>=3&&storyExcavationDone(),reply:"You've found the tunnels. Next we need a power grid. Look for Rowan outside the substation.",lines:[['How do I get in?','Find the survey plate near the quarry shaft entrance. It shows where the old tunnels begin.'],['Can I build underground?','Make a steel shovel. Excavate a room under your own base.']]},
 {name:'Powering Up',npc:'rowan',intro:"Blackwater cut power to the villages but kept its labs running. I'm not switching them back on.",
  objective:'Recover the schematic. At a workbench make cable and fuel. Build a generator, battery and grid lamp. Tap the battery. Connect the generator and lamp to it. Add fuel at the generator and close the panel for 10 seconds.',
  need:()=>!!story.flags.bw2Regulator&&story.flags.bw2LampProof>=10,
  reply:'Now your lights answer to you, not Blackwater. Find Tess outside the sawmill.'},
 {name:'Industrial Revolution',npc:'tess',intro:'A hand axe can build a shelter. A workshop can build a resistance.',
  objective:'Build a sawmill and crusher at your base. Connect them to power, then run and collect two batches from each. Return to Tess.',
  need:()=>story.flags.bw2PlanksCollected>=4&&story.flags.bw2AggregateCollected>=4,
  reply:"You're building things Blackwater can't take away. Vale has a lead on OZ-13.",
  lines:[['What do I put in?','Use 2 wood in the sawmill and 2 stone in the crusher. Each batch makes 2. Close the panel while the machines run.'],
    ['Why do we need a factory?','We can’t repair everything by hand. With planks and aggregate we have a chance of reaching the annex.']]}
];
const storyRecipes=[
 {id:'stone_axe',name:'Stone axe',step:3,gear:'axe',tier:2,cost:{wood:1,stone:2},desc:'Harvest wood twice as quickly.'},
 {id:'stone_pickaxe',name:'Stone pickaxe',step:3,gear:'pickaxe',tier:2,cost:{wood:1,stone:2},desc:'Mine stone twice as quickly.'},
 {id:'hammer',name:'Stone hammer',step:3,gear:'hammer',tier:2,cost:{wood:1,stone:1},desc:'Unlock workbench construction.'},
 {id:'shovel',name:'Stone shovel',step:3,gear:'shovel',tier:2,cost:{wood:1,stone:1},desc:'Unlock dungeon excavation.'},
 {id:'workbench',name:'Workbench',step:3,machine:'workbench',gearNeed:'hammer',cost:{wood:4,stone:2},desc:'A placeable machine required for metal tools.'},
 {id:'furnace',name:'Furnace',step:4,machine:'furnace',station:'workbench',cost:{stone:6,metal:2},desc:'A placeable furnace for refining metal.'},
 {id:'steel',name:'Refine steel × 2',step:4,station:'furnace',output:{steel:2},cost:{metal:2,wood:1},desc:'Manual smelting; wood is fuel.'},
 {id:'steel_axe',name:'Steel axe',step:4,gear:'axe',tier:3,station:'workbench',cost:{steel:2,wood:1},desc:'Harvest three wood per action.'},
 {id:'steel_pickaxe',name:'Steel pickaxe',step:4,gear:'pickaxe',tier:3,station:'workbench',cost:{steel:2,wood:1},desc:'Mine three stone per action.'},
 {id:'parts',name:'Salvage parts × 3',step:4,station:'workbench',output:{parts:3},cost:{metal:1},desc:'Strip scrap metal for machine components. Spare parts also lie outside the Workshop.'},
 {id:'research_station',name:'Research station',step:6,machine:'research_station',station:'workbench',cost:{wood:4,steel:2,parts:1},desc:'A placeable station for analysing recovered Blackwater records.'},
 {id:'steel_shovel',name:'Steel shovel',step:7,gear:'shovel',tier:3,station:'workbench',cost:{steel:2,wood:1},desc:'Reinforced excavation tool required for Beneath the Streets.'},
 {id:'rope',name:'Braid rope × 2',step:8,station:'workbench',output:{rope:2},cost:{wood:1},desc:'Twist strips of bark into cable insulation.'},
 {id:'fuel',name:'Press fuel × 2',step:8,station:'workbench',output:{fuel:2},cost:{wood:2},desc:'Each fuel brick runs a generator for 60 active seconds.'},
 {id:'cable',name:'Electrical cable × 2',step:8,station:'workbench',output:{cable:2},cost:{metal:1,rope:1},desc:'Connect equipment up to 10 m apart. Each connection uses one cable.'},
 {id:'generator',name:'Generator',step:8,machine:'generator',station:'workbench',cost:{steel:4,parts:3},desc:'Add fuel to supply 4 power. Idles when there is no demand.'},
 {id:'battery',name:'Battery',step:8,machine:'battery',station:'workbench',cost:{metal:3,parts:2},desc:'Stores surplus power. A full battery can run one grid lamp for 120 seconds.'},
 {id:'grid_light',name:'Grid lamp',step:8,machine:'grid_light',station:'workbench',cost:{metal:2,parts:1},desc:'Draws 1 power. Use this lamp for Rowan’s lighting test.'},
 {id:'sawmill',name:'Sawmill',step:9,machine:'sawmill',station:'workbench',cost:{wood:6,steel:4,parts:2},desc:'Turns 2 wood into 2 planks. Needs 3 power for 5 seconds.'},
 {id:'crusher',name:'Crusher',step:9,machine:'crusher',station:'workbench',cost:{stone:6,steel:4,parts:2},desc:'Turns 2 stone into 2 aggregate. Needs 3 power for 5 seconds.'}
];
const storyFuture=['Toxic Truth','The Other Experiments','The Uprising','Project Blackwater','The Final Experiment'];
function storyFresh(){return {version:1,step:0,accepted:true,gear:{},flags:{},rep:0,legacyTier:1,legacyBuild:false}}
let story=storyFresh();
function storyResources(){for(const k of ['steel','parts','rope','fuel','cable','planks','aggregate']){inv[k]??=0;store[k]??=0}xp.crafting??=0}
function storyReset(){story=storyFresh();storyResources()}
function storyLoad(saved){
 story=storyFresh();
 if(saved.story?.version===1){
  const q=saved.story;story.step=Math.max(0,Math.min(storyMissions.length,Number.isInteger(q.step)?q.step:0));story.accepted=!!q.accepted;
  story.gear={...q.gear};story.flags={...q.flags};story.rep=Number(q.rep)||0;
  story.legacyTier=Math.max(1,Math.min(8,Number(q.legacyTier)||1));story.legacyBuild=!!q.legacyBuild;
 }else{story.legacyTier=Math.max(1,Math.min(8,Number(saved.tool)||1));story.legacyBuild=!!saved.base||!!saved.rooms||!!saved.xp?.build}
 storyResources();storyUpdateTool();
}
function storyOwned(k){return (inv[k]||0)+(store[k]||0)}
function storyKnown(r){
 if(typeof bwFacilityOn=='function'&&bwFacilityOn()&&typeof bwFacilityKnownRecipe==='function'&&bwFacilityKnownRecipe(r))return true;
 if(sandbox)return true;
 if(r.step===8&&!story.flags.bw2Regulator)return false;
 return story.step>r.step||story.step===r.step&&story.accepted;
}
function storyMachineExists(kind){return furniture.some(b=>b.kind===kind)}
function storyStation(kind){return atBase()&&furniture.some(b=>b.kind===kind&&!!b.dungeon===underground&&Math.hypot(p.x-b.x,p.z-b.z)<=5)}
function storyGear(k){return sandbox?8:Math.max(story.legacyTier,story.gear[k]||1)}
function storyUpdateTool(){tool=sandbox?8:Math.max(story.legacyTier,1,...Object.values(story.gear))}
function storyRecipeIssue(r,forPlacement=false){
 if(!sandbox&&r.step===8&&story.step===8&&story.accepted&&!story.flags.bw2Regulator)return 'Recover the schematic at the substation';
 if(!storyKnown(r))return 'Blueprint locked: '+storyMissions[r.step].name;
 if(!sandbox&&!atBase())return 'Return to your claimed base';
 if(r.gear&&!sandbox&&(story.gear[r.gear]||0)>=r.tier)return 'Already crafted';
 if(r.gearNeed&&!sandbox&&storyGear(r.gearNeed)<2)return 'Craft the hammer first';
 if(r.station&&!sandbox&&!storyStation(r.station))return 'Stand within 5 m of your '+r.station;
 if(!sandbox&&!forPlacement)for(const [k,n] of Object.entries(r.cost))if((inv[k]||0)+(atBase()?store[k]||0:0)<n)return 'Need '+n+' '+k;
 return '';
}
function storyCraft(id){
 const r=storyRecipes.find(q=>q.id===id);if(!r||r.machine)return false;
 const error=storyRecipeIssue(r);if(error){note(error);return false}
 if(!pay(r.cost))return false;
 if(r.gear)story.gear[r.gear]=Math.max(story.gear[r.gear]||0,r.tier);
 if(r.output)for(const [k,n] of Object.entries(r.output))inv[k]=(inv[k]||0)+n;
 xp.crafting+=20;storyUpdateTool();if(typeof bwFacilityOn=='function'&&bwFacilityOn()&&typeof bwFacilityOnCraft==='function')bwFacilityOnCraft(r.id);if(story.step===7&&r.id==='steel_shovel')storyClearTracking();saveWorld();note('CRAFTED '+r.name.toUpperCase());return true;
}
function storyBuildIssue(kind,moving){
 if(sandbox||moving)return '';
 const r=storyRecipes.find(r=>r.machine===kind);
 if(r)return storyRecipeIssue(r,true);
 if(kind==='dig'&&!story.legacyBuild&&storyGear('shovel')<2)return 'Craft a shovel in Tools of Survival';
 return '';
}
function storyQuestAction(id){
 const m=storyMissions[story.step];if(!m||m.npc!==id)return false;
 if(!story.accepted){story.accepted=true;if(story.step===7)story.flags.bw2RoomsAtAccept=rooms;storyClearTracking();if(typeof pins!=='undefined'&&pins.Blackwater?.npc===id)delete pins.Blackwater;saveWorld();note('MISSION ACCEPTED: '+m.name);return true}
 if(!m.need())return false;
 storyClearTracking();story.step++;story.accepted=false;story.rep+=10;
 // Clear a waypoint to the completed contact; leave unrelated exploration pins alone.
 if(typeof pins!=='undefined'&&pins.Blackwater?.npc===id){delete pins.Blackwater;lastMini=-1}
 saveWorld();note('MISSION COMPLETE: '+m.name,3);return true;
}
// Chapter II evidence is persistent quest data, not ordinary consumable loot.
const storyEvidence=[
 {step:5,id:'bw2Report',name:'Archive report',x:52,z:38,zone:'surface',record:'Manual containment override. Subject E-01: recover alive. Civilian disclosure prohibited. Further records transferred to Research Annex.'},
 {step:6,id:'bw2Notebook',name:'Vale’s notebook',x:0,z:8,zone:'lab',entrance:'lab',record:'Self-repairing elastic tissue became conscious. OZ-13 damages its structure. Research Annex holds further records.'},
 {step:7,id:'bw2Survey',name:'Quarry survey',x:9,z:-32,zone:'cave',entrance:'cave',record:'Unofficial tunnels run below the quarry. Independent excavation and electrical supply required.'},
 {step:8,id:'bw2Regulator',name:'Regulator schematic',x:32,z:123,zone:'surface',record:'Connect the generator to a battery and the battery to a grid lamp. Each link uses one cable. A charged battery works even if the generator stops.'}
];
function storyActiveEvidence(){return !sandbox&&story.accepted?storyEvidence.find(e=>e.step===story.step&&!story.flags[e.id]):null}
function storyEvidenceHere(e){return !!e&&!underground&&(e.zone==='surface'?p.z>14:p.z<=14&&zoneEntry===e.zone)}
function storyEvidenceNearby(){const e=storyActiveEvidence();return storyEvidenceHere(e)&&p.y<2&&Math.hypot(e.x-p.x,e.z-p.z)<=2.5?e:null}
function storyClearTracking(){if(typeof pins==='undefined')return;for(const k of Object.keys(pins))if(pins[k]?.quest)delete pins[k];lastMini=-1}
function storyCollectEvidence(e){if(!e||e!==storyEvidenceNearby())return false;story.flags[e.id]=true;storyClearTracking();saveWorld();note('RECOVERED: '+e.name,3);return true}
function storyAnalyse(){if(sandbox||story.step!==6||!story.accepted||!story.flags.bw2Notebook||story.flags.bw2Analysed||!storyStation('research_station'))return false;story.flags.bw2Analysed=true;storyClearTracking();saveWorld();note('NOTEBOOK ANALYSED',3);return true}
function storyExcavationDone(){const start=Number(story.flags.bw2RoomsAtAccept)||0;return rooms>start||start>=12&&rooms>=12}
function storyContact(){const m=storyMissions[story.step];return storyContacts.find(n=>n.id===(m?.npc||'nia'))}
function storyTarget(area='Blackwater'){
 const e=storyActiveEvidence();
 if(e){
  if(area==='Blackwater'){if(e.zone==='surface')return {...e,id:e.id,quest:true};const site=sites.find(s=>s.kind===e.entrance);if(site)return {...site,id:e.id,name:'Enter '+site.name,quest:true}}
  if(area==='Lab & caves'&&storyEvidenceHere(e))return {...e,id:e.id,quest:true};
 }
 if(area!=='Blackwater'){
  if(area==='Dungeon'&&underground)return {id:'quest-dungeon-exit',name:'Return to base via Field Kit',x:0,z:221,quest:true};
  if(!underground&&p.z<=14){const [x,z]=exitPoint();return {id:'quest-exit',name:story.step===0?'Exit to Mara (surface)':'Exit to surface',x,z,quest:true}}
  return null;
 }
 if(story.accepted&&base&&((story.step>=8&&storyMissions[story.step]&&!storyMissions[story.step].need())||(story.step===6&&(!story.flags.bw2Analysed||!storyMachineExists('research_station')))||(story.step===7&&(!(story.gear.shovel>=3)||!storyExcavationDone()))))return {id:'quest-base',name:'Base · '+base.name,x:base.x,z:base.z,quest:true};
 return storyContact();
}
function storyTrack(){const area=typeof region==='function'?region():'Blackwater';const local=storyTarget(area);const n=local||storyTarget();if(n){const key=local?area:'Blackwater';pins[key]={x:n.x,z:n.z,...(n.quest?{quest:true}:{npc:n.id})};lastMini=-1}}
function storyEvidenceChecklist(){if(!story.accepted)return [];if(story.step===5)return [[!!story.flags.bw2Report,'Recover archive report']];if(story.step===6)return [[!!story.flags.bw2Notebook,'Recover notebook'],[storyMachineExists('research_station'),'Build research station'],[!!story.flags.bw2Analysed,'Analyse notebook']];if(story.step===7)return [[!!story.flags.bw2Survey,'Recover quarry survey'],[story.gear.shovel>=3,'Craft steel shovel'],[storyExcavationDone(),'Excavate room (or use full existing dungeon)']];return []}
function storyNearby(){return !underground&&p.z>14&&p.y<1.8?nearest(storyContacts,3.5):null}
function storySafe(x,z){return z>14&&storyContacts.some(n=>Math.hypot(x-n.x,z-n.z)<5.2)}
// One objective model feeds the live HUD, map and journal.
function storyGoalRows(){
 const m=storyMissions[story.step],contact=storyContact();
 if(!m)return [];
 if(!story.accepted)return [[false,'Accept mission from '+contact.name]];
 let rows=[];
 switch(story.step){
 case 0:rows=[[p.bands>=3,'Recover bands · '+Math.min(p.bands,3)+'/3'],[!underground&&p.z>14,'Reach Blackwater surface']];break;
 case 1:break;
 case 2:rows=[[!!base,'Claim a building'],[storyOwned('wood')>=4,'Wood · '+Math.min(storyOwned('wood'),4)+'/4'],[storyOwned('stone')>=3,'Stone · '+Math.min(storyOwned('stone'),3)+'/3']];break;
 case 3:rows=[...['axe','pickaxe','hammer','shovel'].map(k=>[!!story.gear[k],'Craft '+k]),[storyMachineExists('workbench'),'Place workbench']];break;
 case 4:rows=[[storyMachineExists('furnace'),'Place furnace'],[story.gear.axe>=3,'Craft steel axe'],[story.gear.pickaxe>=3,'Craft steel pickaxe']];break;
 case 8:{
  const g=gridProgress(),seconds=Math.floor((story.flags.bw2LampProof||0)+1e-8),done=seconds>=10;
  rows=[[!!story.flags.bw2Regulator,'Recover schematic'],[done||!!(g.generator&&g.battery&&g.grid_light),'Generator, battery & grid lamp'],
   [done||g.links>=2,'Wire both to battery · '+Math.min(2,g.links)+'/2'],[done,'Fuel & run lamp · '+seconds+'/10 s']];
  break;
 }
 case 9:{
  const planks=Math.min(4,story.flags.bw2PlanksCollected||0),aggregate=Math.min(4,story.flags.bw2AggregateCollected||0);
  rows=[[planks>=4||storyMachineExists('sawmill'),'Build sawmill'],[aggregate>=4||storyMachineExists('crusher'),'Build crusher'],
   [planks>=4,'Make & collect planks · '+planks+'/4'],[aggregate>=4,'Make & collect aggregate · '+aggregate+'/4']];
  break;
 }
 default:rows=storyEvidenceChecklist();
 }
 rows.push([false,(m.need()?'Complete mission with ':'Speak to ')+contact.name]);
 return rows;
}
function storyMissionSummary(){
 const m=storyMissions[story.step];
 if(!m)return {title:'Story progress · '+storyMissions.length+'/'+storyMissions.length,rows:[[true,'All available missions completed'],[false,'Next: '+(storyFuture[0]||'More chapters')+' · coming later']],route:'Explore, gather and build while you wait'};
 const area=region(),target=storyTarget(area)||storyTarget();
 const distance=target?Math.ceil(Math.hypot(p.x-target.x,p.z-target.z)):0;
 const route=target?(target.id==='quest-dungeon-exit'?'Return to base via Field Kit':target.name+' · '+distance+' m'):'Open map to navigate';
 return {title:(sandbox?'Optional · ':'Mission '+(story.step+1)+' · ')+m.name,rows:storyGoalRows(),route};
}
let storyHudKey='';
function storyHud(){
 if(!story||!playing)return;
 const summary=storyMissionSummary(),key=JSON.stringify(summary),root=$('missionTracker');
 root.hidden=false;
 if(key===storyHudKey)return;storyHudKey=key;
 $('missionTrackerTitle').textContent=summary.title;
 $('missionTrackerRoute').textContent=summary.route;
 const next=summary.rows.find(([done])=>!done);$('missionTrackerNext').textContent=next?next[1]:'All missions complete';
 const list=$('missionTrackerGoals');list.replaceChildren();
 for(const [done,label] of summary.rows){const row=document.createElement('li');row.className=done?'done':'';row.textContent=(done?'✓ ':'○ ')+label;list.append(row)}
}
