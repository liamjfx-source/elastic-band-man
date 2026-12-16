// Resistance: persistent quest and recipe data. No external services.
const storyContacts=[
 {id:'mara',name:'Mara',role:'Resistance organiser',x:-2.4,z:33.1,coat:[.22,.33,.28],lines:[['Why are they hunting me?','Blackwater calls you property. They want their experiments back before anyone learns what they did.'],['Who are the protesters?','People who saw the truth. Some lost family to the project. We will not let them take you quietly.'],['Where should I go?','Arthur is near the old workshop. He can teach you to make a home and tools.']]},
 {id:'arthur',name:'Arthur',role:'Mechanic',x:-12.4,z:69.8,coat:[.32,.28,.18],lines:[['Can you help me survive?','Choose any abandoned building. Start with timber and stone. You can make a hammer without a workbench.'],['What happened here?','I repaired Blackwater machinery. One night they locked the doors and ordered us never to speak of the experiments.'],['How do I craft?','Open Kit, then Crafting. Learn the plans, make tools and place a workbench at your base.']]},
 {id:'ellis',name:'Ellis',role:'Former engineer',x:11.2,z:52.1,coat:[.3,.33,.38],lines:[['What can you teach me?','Build a furnace at your base. Refine salvaged metal with wood fuel. Steel tools gather faster.'],['What is OZ-13?','A compound that breaks down elastic tissue. We need a scientist to find protection.']]},
 {id:'nia',name:'Nia',role:'Investigative journalist',x:46.6,z:36.5,coat:[.32,.22,.27],lines:[['What are you investigating?','Missing workers, falsified test results, a sealed laboratory. We need the original records.'],['Are you on my side?','I am on the side of the truth. You deserve to be heard.']]},
 {id:'vale',name:'Dr Vale',role:'Former researcher',x:-54.2,z:42.1,coat:[.46,.46,.39],lines:[['Who am I?','You were one of the subjects. I helped design the first containment chamber.'],['Can you stop the chemical damage?','Not without research equipment and samples. We must rebuild that technology.']]}
];
const protestSigns=['STOP HUNTING ELASTIC BAND MAN','HE IS NOT THE MONSTER','SHUT DOWN BLACKWATER','EXPERIMENTS HAVE RIGHTS','FREE THE EXPERIMENTS','WHO IS THE REAL MONSTER?'];
const storyProtesters=[[-2.7,35.5],[2.5,34.7],[-2.4,37.2],[2.7,36.9],[-2.6,94],[2.7,94.5]].map(([x,z],i)=>({x,z,sign:protestSigns[i],coat:[[.38,.24,.17],[.22,.33,.39],[.38,.35,.24]][i%3]}));
const storyMissions=[
 {name:'Escape Containment',npc:'mara',intro:'They are hunting you. Recover three elastic bands to stabilise your body, then meet me on the surface.',objective:'Recover 3 bands, then speak to Mara.',need:()=>p.bands>=3&&!underground&&p.z>14,reply:'You are getting stronger. You are safe with us.'},
 {name:'A Friendly Face',npc:'mara',intro:'The Resistance needs you alive. Will you work with us?',objective:'Join the Resistance by speaking to Mara.',need:()=>true,reply:'Find Arthur at the workshop. He will help you establish a base.'},
 {name:'Somewhere Safe',npc:'arthur',intro:'Claim any building as your base. Gather four wood and three stone.',objective:'Claim any base and gather 4 wood and 3 stone.',need:()=>!!base&&storyOwned('wood')>=4&&storyOwned('stone')>=3,reply:'Good. Now I can teach you how to make your own tools.'},
 {name:'Tools of Survival',npc:'arthur',intro:'Here are starter blueprints, not equipment. Craft an axe, pickaxe, hammer and shovel. Place a workbench at your base.',objective:'Craft 4 starter tools and place a workbench.',need:()=>['axe','pickaxe','hammer','shovel'].every(k=>!!story.gear[k])&&storyMachineExists('workbench'),reply:'Speak to Ellis near the pump station about metalworking.'},
 {name:'Strength in Steel',npc:'ellis',intro:'Learn furnace and steel-tool plans. Build a furnace, refine steel and craft a steel axe and pickaxe.',objective:'Place a furnace and craft steel axe and pickaxe.',need:()=>storyMachineExists('furnace')&&story.gear.axe>=3&&story.gear.pickaxe>=3,reply:'You have the tools to build a future. Nia is searching for evidence. More chapters are coming.'}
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
 {id:'steel_pickaxe',name:'Steel pickaxe',step:4,gear:'pickaxe',tier:3,station:'workbench',cost:{steel:2,wood:1},desc:'Mine three stone per action.'}
];
const storyFuture=['Buried Evidence','The Missing Scientist','Beneath the Streets','Powering Up','Industrial Revolution','Toxic Truth','The Other Experiments','The Uprising','Project Blackwater','The Final Experiment'];
function storyFresh(){return {version:1,step:0,accepted:true,gear:{},flags:{},rep:0,legacyTier:1,legacyBuild:false}}
let story=storyFresh();
function storyResources(){inv.steel??=0;store.steel??=0;xp.crafting??=0}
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
function storyKnown(r){return sandbox||story.step>r.step||story.step===r.step&&story.accepted}
function storyMachineExists(kind){return furniture.some(b=>b.kind===kind)}
function storyStation(kind){return atBase()&&furniture.some(b=>b.kind===kind&&!!b.dungeon===underground&&Math.hypot(p.x-b.x,p.z-b.z)<=5)}
function storyGear(k){return sandbox?8:Math.max(story.legacyTier,story.gear[k]||1)}
function storyUpdateTool(){tool=sandbox?8:Math.max(story.legacyTier,1,...Object.values(story.gear))}
function storyRecipeIssue(r,forPlacement=false){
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
 xp.crafting+=20;storyUpdateTool();saveWorld();note('CRAFTED '+r.name.toUpperCase());return true;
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
 if(!story.accepted){story.accepted=true;saveWorld();note('MISSION ACCEPTED: '+m.name);return true}
 if(!m.need())return false;
 story.step++;story.accepted=false;story.rep+=10;
 // Clear a waypoint to the completed contact; leave unrelated exploration pins alone.
 if(typeof pins!=='undefined'&&pins.Blackwater?.npc===id){delete pins.Blackwater;lastMini=-1}
 saveWorld();note('MISSION COMPLETE: '+m.name,3);return true;
}
function storyTarget(){const m=storyMissions[story.step];return storyContacts.find(n=>n.id===(m?.npc||'nia'))}
function storyTrack(){const n=storyTarget();if(n){pins.Blackwater={x:n.x,z:n.z,npc:n.id};lastMini=-1}}
function storyNearby(){return !underground&&p.z>14&&p.y<1.8?nearest(storyContacts,3.5):null}
function storySafe(x,z){return z>14&&storyContacts.some(n=>Math.hypot(x-n.x,z-n.z)<5.2)}
function storyHud(){if(!story||sandbox||grip||underground||p.z<=14)return;const m=storyMissions[story.step];if(m)$('objective').textContent=m.name+' · '+(story.accepted?m.objective:'Speak to '+storyTarget().name)}
