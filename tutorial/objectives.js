// BW-TUT-02 / BW-TUT-03 — data-driven training objective engine (pure logic, no DOM, no storage).
// One declarative course: phases (one per bay) -> steps. Each step: id, bay, title, short kid-friendly text
// (ages 7-11), requires (prerequisite step ids), target (spatial anchor or real UI button), success predicate
// (state result) or event (real action result), hint ladder (training-clock delays) and checkpoint (phase spawn).
// Completion is explicit and idempotent: only the ACTIVE step can complete, repeated or out-of-order events are
// ignored (counted), and progress is serialised into the training payload only (BW_TRAINING_KEY).
const BW_TUT_COURSE=Object.freeze({id:'bw-tut-orientation-r1',version:1,phases:[
 {id:'bay1',bay:1,title:'Bay 1 · Containment',steps:[
  {id:'b1-look',title:'Look around',text:'Drag the screen to look around.',keys:'Drag with the mouse to look around.',
   success:{type:'look',rad:1.2},hints:[{after:6,text:'Put a finger on an empty part of the screen and slide it sideways.'},{after:16,text:'Slide slowly left or right. The camera turns with you.'},{after:30,text:'Still stuck? Tap SKIP to move on.',offerSkip:true}]},
  {id:'b1-walk',title:'Walk to the ring',text:'Use the stick to walk into the green ring.',keys:'Press W A S D to walk into the green ring.',
   target:{type:'spot',anchor:'b1-ring'},success:{type:'reach',r:1.5},hints:[{after:8,text:'Follow the yellow floor arrows and the card arrow.'},{after:20,text:'Push the stick toward the glowing ring and keep going.'},{after:40,text:'Tap SKIP if you want to move on.',offerSkip:true}]},
  {id:'b1-run',title:'Run to the console',text:'Tap RUN and sprint to the glowing console.',keys:'Hold Shift and run to the glowing console.',
   target:{type:'spot',anchor:'b1-console'},success:{type:'run-reach',r:2.1},hints:[{after:8,text:'Tap RUN beside the stick (or hold Shift) to sprint faster.'},{after:20,text:'Head to the glowing console on the right wall while running.'},{after:40,text:'Tap SKIP if you want to move on.',offerSkip:true}]},
  {id:'b1-bands',title:'Collect bands & heal',text:'Walk over the glowing bands to heal to 100%.',keys:'Walk over the glowing bands to heal to 100%.',
   target:{type:'spot',anchor:'b1-bands'},success:{type:'event',event:'bands-heal'},hints:[{after:8,text:'Follow the yellow arrows to the glowing yellow bands on the floor.'},{after:20,text:'Walk right over the bands to recover health and boost reach.'},{after:40,text:'Tap SKIP if you want to move on.',offerSkip:true}]},
  {id:'b1-map',title:'Open the map',text:'Tap MAP to see where you are.',keys:'Press M to open the map.',
   target:{type:'ui',el:['mapToggle','mini']},success:{type:'event',event:'map-open'},hints:[{after:6,text:'The MAP button is glowing at the top right.'},{after:18,text:'Your arrow is cyan. The gold ring shows where to go.'},{after:35,text:'Tap SKIP to carry on.',offerSkip:true}]},
  {id:'b1-gate',title:'Go to Bay 2',text:'Follow the yellow arrows through the open door.',keys:'Follow the yellow arrows through the open door.',
   target:{type:'spot',anchor:'gate-1'},success:{type:'reach',r:1.8},hints:[{after:10,text:'The open door has yellow and black stripes.'},{after:25,text:'Open the map to see the gold ring.'},{after:45,text:'Tap SKIP to jump ahead.',offerSkip:true}]}
 ]},
 {id:'bay2',bay:2,title:'Bay 2 · Traversal',steps:[
  {id:'b2-jump',title:'Bounce!',text:'Tap BOUNCE to jump in place.',keys:'Press Space to jump in place.',
   success:{type:'event',event:'jump'},hints:[{after:6,text:'BOUNCE is the round button at the bottom right.'},{after:18,text:'Double-tap the empty screen to bounce too.'},{after:35,text:'Tap SKIP to move on.',offerSkip:true}]},
  {id:'b2-pad',title:'Stand on the launch pad',text:'Walk onto the glowing blue launch pad.',keys:'Walk onto the glowing blue launch pad.',
   target:{type:'spot',anchor:'b2-pad'},success:{type:'reach',r:1.4},hints:[{after:8,text:'Follow the yellow floor arrows to the blue pad.'},{after:20,text:'Open the map. The gold ring marks the pad.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b2-stretch',title:'Stretch across the gap',text:'Hold to stretch, aim at the gold roof, then release.',keys:'Hold E, aim at the gold roof, then release.',
   target:{type:'spot',anchor:'b2-roof'},success:{type:'event',event:'stretch-land'},hints:[{after:8,text:'Hold Jump/Stretch (or E). Aim at the glowing gold roof.'},{after:20,text:'Release when the arc turns green. Land on the roof.'},{after:28,text:'If you miss, walk back to the blue pad and try again.'},{after:45,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b2-grab',title:'Grab the ledge',text:'Stand near the orange ledge and tap GRAB.',keys:'Stand near the orange ledge and press F.',
   target:{type:'spot',anchor:'b2-ledge'},success:{type:'event',event:'grab'},hints:[{after:8,text:'Walk under the orange ledge on the right wall.'},{after:18,text:'Tap GRAB (or press F) when you are close.'},{after:35,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b2-climb',title:'Climb up',text:'While hanging, tap BOUNCE to climb onto the ledge.',keys:'While hanging, press Space to climb onto the ledge.',
   target:{type:'spot',anchor:'b2-ledge-top'},success:{type:'event',event:'climb'},hints:[{after:6,text:'Keep holding. Tap BOUNCE (or Space) to pull yourself up.'},{after:18,text:'You can also tap Let go, then GRAB again if you drop.'},{after:35,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b2-gate',title:'Go to Bay 3',text:'Drop down safely and walk through the striped door.',keys:'Drop down safely and walk through the striped door.',
   target:{type:'spot',anchor:'gate-2'},success:{type:'reach',r:1.8},hints:[{after:10,text:'Walk off the ledge carefully, then follow the yellow arrows.'},{after:25,text:'The door is on the far side of this bay.'},{after:45,text:'Tap SKIP to jump ahead.',offerSkip:true}]}
 ]},
 {id:'bay3',bay:3,title:'Bay 3 · Hazards',steps:[
  {id:'b3-sign',title:'Read the warning',text:'Walk to the yellow OZ-13 warning sign.',keys:'Walk to the yellow OZ-13 warning sign.',
   target:{type:'spot',anchor:'b3-sign'},success:{type:'reach',r:1.6},hints:[{after:8,text:'The sign is near the green pool. Stay on dry floor for now.'},{after:20,text:'OZ-13 melts rubber bands. Use stones and Grab to stay safe.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b3-stones',title:'Cross the stones',text:'Hop the grey stepping stones across the green pool.',keys:'Hop the grey stepping stones across the green pool.',
   target:{type:'spot',anchor:'b3-far'},success:{type:'reach',r:1.5},hints:[{after:8,text:'Walk onto each stone. Do not step in the glowing green liquid.'},{after:20,text:'If you fall in, move to a bank, tap GRAB, then BOUNCE to climb.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b3-escape',title:'Climb out of OZ-13',text:'Step into the green pool, then GRAB a bank and climb out.',keys:'Step into the green pool, then press F and Space to climb out.',
   target:{type:'spot',anchor:'b3-bank'},success:{type:'event',event:'pool-escape'},hints:[{after:6,text:'Walk off a stone into the green liquid on purpose.'},{after:16,text:'Face a grey bank. Tap GRAB, then BOUNCE to climb up.'},{after:35,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b3-fight',title:'Lash the crawler',text:'Tap the practice crawler and LASH until it falls.',keys:'Click the practice crawler and press X until it falls.',
   target:{type:'spot',anchor:'b3-foe'},success:{type:'event',event:'foe-down'},hints:[{after:8,text:'Tap the crawler (or press X close by) to Lash.'},{after:18,text:'When the ground glows, Bounce clear, then attack again.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b3-bands',title:'Heal with bands',text:'Walk over the glowing bands to heal after the fight.',keys:'Walk over the glowing bands to heal after the fight.',
   target:{type:'spot',anchor:'b3-bands'},success:{type:'event',event:'bands-heal'},hints:[{after:8,text:'Follow the yellow arrows to the glowing yellow bands.'},{after:22,text:'Walk right over them to restore integrity.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b3-gate',title:'Go to Bay 4',text:'Head through the door to the workshop.',keys:'Head through the door to the workshop.',
   target:{type:'spot',anchor:'gate-3'},success:{type:'reach',r:1.8},hints:[{after:10,text:'Follow the floor arrows to the striped door.'},{after:30,text:'Tap SKIP to move on.',offerSkip:true}]}
 ]},
 {id:'bay4',bay:4,title:'Bay 4 · Workshop',steps:[
  {id:'b4-wood',title:'Chop wood',text:'Walk to the stump and tap USE to chop wood.',keys:'Walk to the stump and press Q to chop wood.',
   target:{type:'spot',anchor:'b4-wood'},success:{type:'event',event:'gather-wood'},hints:[{after:8,text:'Stand next to the brown stump, then tap USE / GATHER.'},{after:20,text:'You need wood for tools. Chop until you hear HARVESTED.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b4-stone',title:'Mine stone',text:'Mine the grey rock for stone.',keys:'Mine the grey rock for stone (Q).',
   target:{type:'spot',anchor:'b4-stone'},success:{type:'event',event:'gather-stone'},hints:[{after:8,text:'Stand by the grey rock and tap USE.'},{after:20,text:'Stone + wood make starter tools.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b4-metal',title:'Salvage scrap',text:'Salvage the scrap pile for metal.',keys:'Salvage the scrap pile for metal (Q).',
   target:{type:'spot',anchor:'b4-metal'},success:{type:'event',event:'gather-metal'},hints:[{after:8,text:'Scrap metal is the rusty pile near the rocks.'},{after:20,text:'Later you will smelt metal into steel.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b4-bag',title:'Open your Bag',text:'Open Bag to see wood, stone and metal.',keys:'Press I to open Bag and see your materials.',
   target:{type:'ui',el:['inventoryQuick']},success:{type:'event',event:'bag-open'},hints:[{after:6,text:'Tap Inventory / Bag (or press I).'},{after:18,text:'Check Wood, Stone and Metal counts.'},{after:35,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b4-craft',title:'Craft a stone axe',text:'Open Crafting and make a Stone axe.',keys:'Open Kit → Crafting and make a Stone axe.',
   target:{type:'spot',anchor:'b4-bench'},success:{type:'event',event:'craft-axe'},hints:[{after:8,text:'Tap Kit (K), then Crafting. Choose Stone axe.'},{after:20,text:'It costs 1 wood and 2 stone. Stand near the workbench.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b4-gate',title:'Go to Bay 5',text:'Go through the door to Construction.',keys:'Go through the door to Construction.',
   target:{type:'spot',anchor:'gate-4'},success:{type:'reach',r:1.8},hints:[{after:10,text:'Follow the yellow arrows to the door.'},{after:30,text:'Tap SKIP to move on.',offerSkip:true}]}
 ]},
 {id:'bay5',bay:5,title:'Bay 5 · Construction',steps:[
  {id:'b5-claim',title:'Claim the hut',text:'Walk to the TRAINING HUT pad and Claim it.',keys:'Walk to the TRAINING HUT pad and press Claim (Q nearby).',
   target:{type:'spot',anchor:'b5-hut'},success:{type:'event',event:'claim-base'},hints:[{after:8,text:'Stand on the gold pad in the middle of this bay.'},{after:20,text:'Tap USE / Claim when you are close. Your base marker appears.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b5-build',title:'Open Build mode',text:'Open Build to start the construction planner.',keys:'Press B to open Build mode.',
   target:{type:'ui',el:['buildQuick']},success:{type:'event',event:'plan-open'},hints:[{after:6,text:'Tap Build (or press B).'},{after:18,text:'You will place a wall at your claimed hut.'},{after:35,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b5-wall',title:'Place a wall',text:'Place one wooden wall near your hut.',keys:'Place one wooden wall near your hut (Place in the planner).',
   target:{type:'spot',anchor:'b5-build'},success:{type:'event',event:'place-wall'},hints:[{after:8,text:'Aim near the hut pad. Tap Place (costs 3 wood · 1 stone).'},{after:20,text:'If it says Outside base, move closer to the gold pad.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b5-store',title:'Store supplies',text:'Open Bag and Store All at your base.',keys:'Open Bag (I), then Store All to fill base storage.',
   target:{type:'ui',el:['inventoryQuick']},success:{type:'event',event:'store-supplies'},hints:[{after:8,text:'Open Inventory / Bag, then tap Store All.'},{after:20,text:'You must be at your claimed hut for storage.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b5-hatch',title:'Place a hatch',text:'Open Build → Dungeon and place a Hatch by the pad.',keys:'Open Build (B) → Dungeon and place a Hatch by the pad.',
   target:{type:'spot',anchor:'b5-hatch'},success:{type:'event',event:'place-hatch'},hints:[{after:8,text:'In Build, open Dungeon and choose Hatch. Costs 2 wood · 2 metal.'},{after:20,text:'Place it on the hatch pad left of the hut.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b5-dig',title:'Dig a room',text:'Dig your first underground room with the shovel.',keys:'Open Build → Dungeon → Dig room (needs shovel).',
   target:{type:'spot',anchor:'b5-hut'},success:{type:'event',event:'dig-room'},hints:[{after:8,text:'Stay at your hut. Dig room costs 2 wood · 3 stone.'},{after:20,text:'You already have a practice shovel for this lesson.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b5-enter',title:'Go underground',text:'Stand on your hatch and enter the dungeon.',keys:'Stand on your hatch and press Q / Enter dungeon.',
   target:{type:'spot',anchor:'b5-hatch'},success:{type:'event',event:'enter-dungeon'},hints:[{after:8,text:'Walk onto the hatch. Tap USE or Dungeon entrance.'},{after:22,text:'You drop into a dark practice tunnel.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b5-expand',title:'Expand the tunnel',text:'Underground, dig again to extend the tunnel.',keys:'Underground, Dig room again to extend 6 m.',
   target:{type:'spot',anchor:'b5-hut'},success:{type:'event',event:'dig-expand'},hints:[{after:8,text:'Open Build → Dig room while underground.'},{after:20,text:'Each dig adds another bay. Costs 2 wood · 3 stone.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b5-surface',title:'Climb back up',text:'Follow the gold lights to the exit ladder and climb out.',keys:'Walk to the gold exit ladder and leave the dungeon.',
   target:{type:'spot',anchor:'b5-hatch'},success:{type:'event',event:'exit-dungeon'},hints:[{after:8,text:'Look for the gold exit ladder at the north end.'},{after:20,text:'Stand under it and tap USE to return to the hut.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b5-gate',title:'Go to Bay 6',text:'Go through the last striped door.',keys:'Go through the last striped door.',
   target:{type:'spot',anchor:'gate-5'},success:{type:'reach',r:1.8},hints:[{after:10,text:'Follow the arrows around the yellow scaffolding.'},{after:30,text:'Tap SKIP to move on.',offerSkip:true}]}
 ]},
 {id:'bay6',bay:6,title:'Bay 6 · Lab',steps:[
  {id:'b6-bench',title:'Place a workbench',text:'Open Build and place a Workbench on the floor.',keys:'Open Build (B) and place a Workbench.',
   target:{type:'spot',anchor:'b6-bench'},success:{type:'event',event:'place-workbench'},hints:[{after:8,text:'In Build, open Machines and choose Workbench.'},{after:20,text:'Place it near the gold pad. It costs 4 wood · 2 stone.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b6-furnace',title:'Place a furnace',text:'Place a Furnace next to your workbench.',keys:'Place a Furnace next to your workbench.',
   target:{type:'spot',anchor:'b6-furnace'},success:{type:'event',event:'place-furnace'},hints:[{after:8,text:'Choose Furnace in Machines. Costs 6 stone · 2 metal.'},{after:20,text:'Stand close, then Place.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b6-steel',title:'Refine steel',text:'Stand by the furnace and craft Refine steel.',keys:'Stand by the furnace. Kit → Crafting → Refine steel × 2.',
   target:{type:'spot',anchor:'b6-furnace'},success:{type:'event',event:'craft-steel'},hints:[{after:8,text:'Open Kit → Crafting. Pick Refine steel × 2.'},{after:20,text:'Stay within 5 m of the furnace. Needs 2 metal · 1 wood.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b6-axe',title:'Craft a steel axe',text:'At the workbench, craft a Steel axe.',keys:'At the workbench, craft a Steel axe (Kit → Crafting).',
   target:{type:'spot',anchor:'b6-bench'},success:{type:'event',event:'craft-steel-axe'},hints:[{after:8,text:'Stand near the workbench. Craft Steel axe.'},{after:20,text:'Needs 2 steel · 1 wood.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b6-rope',title:'Braid rope',text:'At the workbench, braid Rope for cable insulation.',keys:'Craft Braid rope × 2 at the workbench.',
   target:{type:'spot',anchor:'b6-bench'},success:{type:'event',event:'craft-rope'},hints:[{after:8,text:'Open Kit → Crafting. Pick Braid rope × 2.'},{after:20,text:'Needs 1 wood. Stay near the workbench.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b6-cable',title:'Make cable',text:'Craft Electrical cable for wiring machines.',keys:'Craft Electrical cable × 2 at the workbench.',
   target:{type:'spot',anchor:'b6-bench'},success:{type:'event',event:'craft-cable'},hints:[{after:8,text:'Craft Electrical cable × 2. Needs 1 metal · 1 rope.'},{after:22,text:'You will use cable to link the battery.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b6-fuel',title:'Press fuel',text:'Press Fuel bricks to run the generator.',keys:'Craft Press fuel × 2 at the workbench.',
   target:{type:'spot',anchor:'b6-bench'},success:{type:'event',event:'craft-fuel'},hints:[{after:8,text:'Craft Press fuel × 2. Needs 2 wood.'},{after:20,text:'Each brick runs the generator for 60 seconds.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b6-gen',title:'Place a generator',text:'Place a Generator on the power pad.',keys:'Open Build → Machines and place a Generator.',
   target:{type:'spot',anchor:'b6-gen'},success:{type:'event',event:'place-generator'},hints:[{after:8,text:'Generator costs 4 steel · 3 parts.'},{after:20,text:'Place it on the marked pad.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b6-bat',title:'Place a battery',text:'Place a Battery next to the generator.',keys:'Place a Battery next to the generator.',
   target:{type:'spot',anchor:'b6-bat'},success:{type:'event',event:'place-battery'},hints:[{after:8,text:'Battery costs 3 metal · 2 parts.'},{after:20,text:'Keep it within 10 m of the generator.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b6-lamp',title:'Place a grid lamp',text:'Place a Grid lamp for the lighting test.',keys:'Place a Grid lamp near the battery.',
   target:{type:'spot',anchor:'b6-lamp'},success:{type:'event',event:'place-lamp'},hints:[{after:8,text:'Grid lamp costs 2 metal · 1 parts.'},{after:20,text:'It draws 1 power when lit.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b6-wire',title:'Wire the grid',text:'Connect the generator and lamp to the battery.',keys:'Open Power on the battery. Connect generator and lamp.',
   target:{type:'spot',anchor:'b6-bat'},success:{type:'event',event:'wire-grid'},hints:[{after:8,text:'Stand by the battery. Tap USE / Power.'},{after:18,text:'Connect Generator, then Grid lamp. Each link uses 1 cable.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b6-run',title:'Fuel and light',text:'Add fuel to the generator, then watch the lamp light.',keys:'Add fuel at the generator, close menus, watch the lamp light.',
   target:{type:'spot',anchor:'b6-gen'},success:{type:'event',event:'grid-lit'},hints:[{after:8,text:'Open Power on the generator and Add 1 fuel.'},{after:18,text:'Close the menu so the grid can run. The lamp should light.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b6-saw',title:'Place a sawmill',text:'Place a Sawmill on the industry pad.',keys:'Open Build → Machines and place a Sawmill.',
   target:{type:'spot',anchor:'b6-saw'},success:{type:'event',event:'place-sawmill'},hints:[{after:8,text:'Sawmill costs 6 wood · 4 steel · 2 parts.'},{after:20,text:'Place it on the marked pad, then wire it to the battery.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b6-planks',title:'Make planks',text:'Wire the sawmill, start a batch, then collect planks.',keys:'Connect sawmill to battery, Start batch, Collect planks.',
   target:{type:'spot',anchor:'b6-saw'},success:{type:'event',event:'collect-planks'},hints:[{after:8,text:'Connect the sawmill to the battery (1 cable).'},{after:16,text:'Start batch uses 2 wood. Close menus so it runs 5 seconds.'},{after:28,text:'When Ready, Collect 2 planks.'},{after:45,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b6-crush',title:'Place a crusher',text:'Place a Crusher next to the sawmill.',keys:'Place a Crusher next to the sawmill.',
   target:{type:'spot',anchor:'b6-crush'},success:{type:'event',event:'place-crusher'},hints:[{after:8,text:'Crusher costs 6 stone · 4 steel · 2 parts.'},{after:20,text:'One generator cannot run lamp + both machines at once.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b6-aggregate',title:'Make aggregate',text:'Wire the crusher, run a batch, collect aggregate.',keys:'Connect crusher, Start batch with 2 stone, Collect aggregate.',
   target:{type:'spot',anchor:'b6-crush'},success:{type:'event',event:'collect-aggregate'},hints:[{after:8,text:'Connect crusher to the battery. Start batch with 2 stone.'},{after:18,text:'If it stalls, wait for the sawmill to finish or add more power.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b6-finale-bounce',title:'Finale · Bounce',text:'Quick check — tap BOUNCE once.',keys:'Quick check — press Space to Bounce once.',
   success:{type:'event',event:'jump'},hints:[{after:8,text:'BOUNCE is the round button at the bottom right.'},{after:22,text:'This is just a quick finale check — no score.'},{after:40,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b6-finale-map',title:'Finale · Map',text:'Open MAP. Remember the gold marker and Field Guide.',keys:'Press M to open MAP. Remember markers and the Field Guide.',
   target:{type:'ui',el:['mapToggle','mini']},success:{type:'event',event:'map-open'},hints:[{after:6,text:'MAP is at the top right. Gold marks your goal.'},{after:16,text:'In Blackwater, missions and the Field Guide help you explore.'},{after:35,text:'Tap SKIP to jump ahead.',offerSkip:true}]},
  {id:'b6-exit',title:'Enter Blackwater',text:'Walk to the exit door to finish and Enter Blackwater!',keys:'Walk to the exit door to finish and Enter Blackwater!',
   target:{type:'spot',anchor:'exit'},success:{type:'reach',r:2},hints:[{after:10,text:'The exit door is straight ahead. Training never changes your saves.'},{after:25,text:'You can replay training any time from the title or MENU.'},{after:40,text:'Tap SKIP to finish.',offerSkip:true}]}
 ]}
]});
function bwTutAngle(a){while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;return a}
function bwTutFlatten(course){const out=[];let prev=null;for(const ph of course.phases)for(const s of ph.steps){
 const req=Array.isArray(s.requires)?s.requires:(prev?[prev]:[]);
 out.push({...s,phase:ph.id,bay:ph.bay,requires:req});prev=s.id}return out}
function bwTutValidateCourse(course,hasAnchor){
 const err=[];if(!course||typeof course.id!=='string'||!Array.isArray(course.phases)||!course.phases.length)return ['invalid course'];
 const seen=new Set(),steps=bwTutFlatten(course);
 for(const s of steps){
  if(!s.id||typeof s.id!=='string')err.push('missing id');
  else if(seen.has(s.id))err.push('duplicate id '+s.id);
  else seen.add(s.id);
  if(!s.title||!s.text)err.push('missing copy '+s.id);
  if(!s.success||!['look','reach','run-reach','event'].includes(s.success.type))err.push('bad success '+s.id);
  if(s.target&&s.target.type==='spot'&&hasAnchor&&!hasAnchor(s.target.anchor))err.push('missing anchor '+s.target.anchor);
  if(s.target&&s.target.type==='ui'&&(!Array.isArray(s.target.el)||!s.target.el.length))err.push('bad ui target '+s.id);
  if(!Array.isArray(s.hints))err.push('missing hints '+s.id);
  else for(let i=1;i<s.hints.length;i++)if(!(s.hints[i].after>s.hints[i-1].after))err.push('hints not increasing '+s.id);
 }
 for(const s of steps)for(const r of s.requires)if(!seen.has(r))err.push('unknown requires '+r+' on '+s.id);
 return err;
}
function bwTutCreateEngine(course,opts={}){
 const steps=bwTutFlatten(course),byId=new Map(steps.map(s=>[s.id,s]));
 const anchors=opts.anchors||{},onChange=typeof opts.onChange==='function'?opts.onChange:()=>{};
 const fresh=()=>({status:'active',idx:0,done:new Set(),skipped:new Set(),clock:0,stepClock:0,hintLevel:0,
  lastYaw:null,lookTurn:0,ran:false,events:0,ignored:0,failures:0,manualHints:0,version:0,completedAt:null,recovered:null});
 let st=fresh();
 const finished=id=>st.done.has(id)||st.skipped.has(id);
 const ready=s=>s.requires.every(finished);
 const current=()=>st.status==='active'?steps[st.idx]||null:null;
 const emit=(kind,info)=>{st.version++;onChange(kind,info,api)};
 const enterStep=i=>{st.idx=i;st.stepClock=0;st.hintLevel=0;st.lastYaw=null;st.lookTurn=0;st.ran=false};
 const nextIdx=from=>{for(let i=from;i<steps.length;i++)if(!finished(steps[i].id)&&ready(steps[i]))return i;
  for(let i=0;i<steps.length;i++)if(!finished(steps[i].id)&&ready(steps[i]))return i;return -1};
 const finish=kind=>{
  const s=current();if(!s)return false;
  (kind==='skip'?st.skipped:st.done).add(s.id);
  const phDone=course.phases.find(x=>x.id===s.phase).steps.every(x=>finished(x.id));
  const nxt=nextIdx(st.idx+1);
  if(nxt<0){st.status='complete';st.completedAt=st.clock}else enterStep(nxt);
  emit('step',{id:s.id,kind});
  if(phDone)emit('phase',{phase:s.phase,kind});
  if(st.status==='complete')emit('course-complete',{});
  return true;
 };
 const anchorOf=s=>s&&s.target&&s.target.type==='spot'?anchors[s.target.anchor]:null;
 const api={
  course,steps,get state(){return st},current,
  phase(){const s=current()||steps[steps.length-1];return course.phases.find(x=>x.id===s.phase)},
  progress(){const ph=api.phase(),inPh=ph.steps,cur=current();
   return {status:st.status,bay:ph.bay,phase:ph.id,phaseTitle:ph.title,done:st.done.size+st.skipped.size,skipped:st.skipped.size,total:steps.length,
    stepInPhase:cur?inPh.findIndex(x=>x.id===cur.id)+1:inPh.length,stepsInPhase:inPh.length,
    checklist:inPh.map(x=>({id:x.id,title:x.title,state:st.done.has(x.id)?'done':st.skipped.has(x.id)?'skipped':cur&&cur.id===x.id?'active':'todo'}))}},
  // Bounded tick: evaluate active step from real player state and advance the inactivity hint ladder.
  tick(dt,ctx){const d=Math.max(0,Math.min(Number(dt)||0,.5));if(st.status!=='active')return false;
   st.clock+=d;st.stepClock+=d;const s=current();if(!s)return false;
   while(st.hintLevel<s.hints.length&&st.stepClock>=s.hints[st.hintLevel].after){st.hintLevel++;emit('hint',{id:s.id,level:st.hintLevel,auto:true})}
   const ok=s.success;
   if(ok.type==='look'&&ctx&&typeof ctx.yaw==='number'){if(st.lastYaw!==null)st.lookTurn+=Math.abs(bwTutAngle(ctx.yaw-st.lastYaw));st.lastYaw=ctx.yaw;if(st.lookTurn>=ok.rad)return finish('done')}
   if(ok.type==='reach'&&ctx){const a=anchorOf(s);if(a&&Math.hypot(ctx.x-a.x,ctx.z-a.z)<=ok.r)return finish('done')}
   if(ok.type==='run-reach'&&ctx){if(ctx.running)st.ran=true;const a=anchorOf(s);if(st.ran&&a&&Math.hypot(ctx.x-a.x,ctx.z-a.z)<=ok.r)return finish('done')}
   if(ok.type==='event'&&ok.event==='jump'&&ctx&&ctx.air>.55)return finish('done');
   return false},
  // Real action events (map opened, bands healed, bounce result...). Idempotent: only the active step's event counts.
  event(name){st.events++;const s=current();if(s&&s.success.type==='event'&&s.success.event===name)return finish('done');st.ignored++;return false},
  fail(){const s=current();if(!s)return false;st.failures++;if(st.hintLevel<s.hints.length){st.hintLevel++;emit('hint',{id:s.id,level:st.hintLevel,auto:false})}return true},
  requestHint(){const s=current();if(!s)return null;st.manualHints++;if(st.hintLevel<s.hints.length)st.hintLevel++;emit('hint',{id:s.id,level:st.hintLevel,manual:true});return api.hint()},
  hint(){const s=current();if(!s||!st.hintLevel)return null;return s.hints[Math.min(st.hintLevel,s.hints.length)-1]},
  skipStep(){return finish('skip')},
  skipTutorial(){if(st.status!=='active')return false;for(const s of steps)if(!finished(s.id))st.skipped.add(s.id);st.status='skipped';emit('course-skipped',{});return true},
  replayPhase(phaseId){const ph=course.phases.find(x=>x.id===phaseId);if(!ph)return false;
   for(const s of ph.steps){st.done.delete(s.id);st.skipped.delete(s.id)}st.status='active';st.completedAt=null;enterStep(steps.findIndex(s=>s.phase===phaseId));emit('replay',{phase:phaseId});return true},
  replayTutorial(){const v=st.version;st=fresh();st.version=v;emit('replay',{phase:'all'});return true},
  restart(){const v=st.version;st=fresh();st.version=v;emit('restart',{});return true},
  checkpoint(){const s=current()||steps[steps.length-1];return s.phase},
  snapshot(){return {v:1,course:course.id,status:st.status,step:(current()||{}).id||null,done:steps.filter(s=>st.done.has(s.id)).map(s=>s.id),skipped:steps.filter(s=>st.skipped.has(s.id)).map(s=>s.id),checkpoint:api.checkpoint()}},
  // Restore from a training payload. Corrupt / unknown course / unknown step ids fall back safely; never throws.
  restore(snap){const v=st.version;st=fresh();st.version=v;
   if(snap==null){return {ok:true,recovered:null}}
   if(typeof snap!=='object'||Array.isArray(snap)||snap.v!==1){st.recovered='corrupt';emit('restore',{recovered:'corrupt'});return {ok:false,recovered:'corrupt'}}
   if(snap.course!==course.id){st.recovered='course';emit('restore',{recovered:'course'});return {ok:false,recovered:'course'}}
   const list=x=>Array.isArray(x)?x.filter(id=>typeof id==='string'&&byId.has(id)):[];
   const dropped=(Array.isArray(snap.done)?snap.done.length:0)+(Array.isArray(snap.skipped)?snap.skipped.length:0)-list(snap.done).length-list(snap.skipped).length;
   list(snap.done).forEach(id=>st.done.add(id));list(snap.skipped).forEach(id=>{if(!st.done.has(id))st.skipped.add(id)});
   const badList=(snap.done!=null&&!Array.isArray(snap.done))||(snap.skipped!=null&&!Array.isArray(snap.skipped));
   let rec=dropped>0||badList?'ids':null;
   if(snap.status==='complete'||snap.status==='skipped'){if(steps.every(s=>finished(s.id))){st.status=snap.status;st.idx=steps.length-1}else rec='status'}
   if(st.status==='active'){
    const want=typeof snap.step==='string'&&byId.has(snap.step)?steps.findIndex(s=>s.id===snap.step):-1;
    if(snap.step!=null&&want<0)rec='step';
    const i=want>=0&&!finished(snap.step)&&ready(steps[want])?want:nextIdx(0);
    if(i<0){st.status='complete';st.idx=steps.length-1}else enterStep(i);
   }
   st.recovered=rec;emit('restore',{recovered:rec});return {ok:!rec,recovered:rec}}
 };
 return api;
}
