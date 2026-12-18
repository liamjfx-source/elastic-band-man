// Run: node tests/bw_tut_06_workshop.js
// BW-TUT-06 Bay 4 Workshop: real gather nodes, Bag open, stone-axe craft, gate. No browser.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const ROOT=path.join(__dirname,'..');
const rd=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const trainingSrc=rd('tutorial/training.js'),objSrc=rd('tutorial/objectives.js'),facSrc=rd('tutorial/facility.js'),guideSrc=rd('tutorial/guidance.js'),storySrc=rd('progression/story.js');
let n=0;const ok=(x,m)=>{assert(x,m);n++};

const pure=new Function(objSrc+'\n'+facSrc+'\nreturn {BW_TUT_COURSE,bwTutValidateCourse,BW_FAC_ANCHORS,BW_FAC_NODES,bwFacilityBlocked,bwFacilityContains,bwFacilityBayAt};')();
const bay4=pure.BW_TUT_COURSE.phases.find(p=>p.id==='bay4');
ok(bay4&&bay4.steps.map(s=>s.id).join()==='b4-wood,b4-stone,b4-metal,b4-bag,b4-craft,b4-gate','Bay 4 teaches wood, stone, metal, bag, craft, gate');
ok(bay4.steps.find(s=>s.id==='b4-craft').success.event==='craft-axe','craft requires real craft-axe event');
ok(pure.bwTutValidateCourse(pure.BW_TUT_COURSE,id=>!!pure.BW_FAC_ANCHORS[id]).length===0,'course schema valid with Bay 4 anchors');
ok(pure.BW_FAC_NODES.length===3&&pure.BW_FAC_NODES.every(a=>a.bwFac&&a.n===a.max),'three practice gather nodes');
for(const id of ['b4-wood','b4-stone','b4-metal','b4-bench'])ok(pure.bwFacilityContains(pure.BW_FAC_ANCHORS[id].x,pure.BW_FAC_ANCHORS[id].z)&&!pure.bwFacilityBlocked(pure.BW_FAC_ANCHORS[id].x,pure.BW_FAC_ANCHORS[id].z,0),'anchor '+id+' walkable');
ok(facSrc.includes('bwFacilitySyncNodes')&&facSrc.includes('bwFacilityWorkshopBase')&&facSrc.includes('bwFacilityKnownRecipe'),'facility syncs nodes and owns workshop craft gates');
ok(rd('source.html').includes('bwFacilityWorkshopBase')&&rd('progression/story.js').includes('bwFacilityKnownRecipe'),'source/story hooks for training workshop');

const K={s:'ebm-blackwater-03-survival',b:'ebm-blackwater-03-sandbox',t:'ebm-blackwater-03-training'};
function makeStorage(){const m=new Map();return {get length(){return m.size},key(i){return [...m.keys()][i]||null},getItem(k){return m.has(String(k))?m.get(String(k)):null},setItem(k,v){m.set(String(k),String(v))},removeItem(k){m.delete(String(k))},clear(){m.clear()}}}
const ls=makeStorage(),ss=makeStorage();
const platforms=[],pools=[],safe=[],hostiles=[],nodes=[];
const species={crawler:{hp:57}};
const inventory={open:false,showModal(){this.open=true},close(){this.open=false}};
const ctx=vm.createContext({
  console,Math,Object,Array,Set,Map,JSON,Number,String,Boolean,Date,Error,TypeError,Symbol,Reflect,RegExp,isFinite,isNaN,parseInt,parseFloat,
  Storage:{prototype:{getItem(){},setItem(){},removeItem(){},clear(){}}},
  localStorage:ls,sessionStorage:ss,keys:{},touchRun:false,platforms,pools,safe,hostiles,nodes,species,
  fighter(id,kind,area,x,z){return {id,kind,area,x,z,hp:57,bwFac:false}},
  $:id=>id==='inventory'?inventory:{style:{display:'none'},textContent:'',open:false,checked:false,click(){},addEventListener(){},offsetParent:null},
  playing:true,dead:false,sandbox:false,underground:false,yaw:0,pitch:.38,grip:null,flight:null,charging:false,charge:0,mapOn:false,flash:0,blueprint:false,
  p:{x:0,y:0,z:0,vx:0,vy:0,vz:0,hp:100,bands:0,face:0},
  inv:{wood:0,stone:0,metal:0},store:{wood:0,stone:0,metal:0},xp:{wood:0,stone:0,metal:0,build:0,demolition:0,crafting:0},tool:1,selectedTool:'axe',
  story:{version:1,step:0,accepted:true,gear:{},flags:{},rep:0,legacyTier:1,legacyBuild:false},
  drawn:{box:0,ring:0,oriented:0},
  box(){ctx.drawn.box++},ring(){ctx.drawn.ring++},oriented(){ctx.drawn.oriented++},add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],
  walkHeight:()=>0,bwPoolBottom:-2.45,bwPoolSurface:-1.08,bwPoolTrapped:()=>false,
  dayLength:420,worldTime:0,sceneryKey:null,lastMini:0,base:null,furniture:[],rooms:0,
  syncCalls:0,sync(){ctx.syncCalls++},notes:[],note(m){ctx.notes.push(m)},tone(){},storyHud(){},closePlanner(){},showOpponent(){},cancelScene(){},cancelHold(){},stopInput(){},bwResetMotion(){},
  bwStartWork(){},showInventory(){},
  openInventory(){if(!ctx.playing||ctx.mapOn||inventory.open)return;ctx.playing=false;inventory.open=true},
  nearest(list,r){let best=null,d=r;for(const a of list){const t=Math.hypot(ctx.p.x-a.x,ctx.p.z-a.z);if(t<=d){best=a;d=t}}return best},
  storyGear(k){return Math.max(ctx.story.legacyTier,ctx.story.gear[k]||1)},
  storyUpdateTool(){ctx.tool=Math.max(ctx.story.legacyTier,1,...Object.values(ctx.story.gear))},
  gather(){const n=ctx.nearest(nodes.filter(a=>a.n>0),4);if(!n){ctx.note('MOVE CLOSER');return}const amt=Math.min(n.n,ctx.storyGear(n.type==='wood'?'axe':n.type==='stone'?'pickaxe':'crowbar'));n.n-=amt;ctx.inv[n.type]=(ctx.inv[n.type]||0)+amt;ctx.note('HARVESTED '+amt+' '+n.type.toUpperCase())},
  pay(cost){if(Object.entries(cost).some(([k,v])=>(ctx.inv[k]||0)<v)){ctx.note('NOT ENOUGH');return false}for(const k in cost)ctx.inv[k]-=cost[k];return true},
  reset(){ctx.p={x:0,y:0,z:0,vx:0,vy:0,vz:0,hp:100,bands:0,face:0};ctx.dead=false},
  resetWorld(){ctx.inv={wood:0,stone:0,metal:0};ctx.store={wood:0,stone:0,metal:0};ctx.story={version:1,step:0,accepted:true,gear:{},flags:{},rep:0,legacyTier:1,legacyBuild:false};ctx.underground=false},
  saveWorld(){const k=ctx.bwSaveKey();const payload={v:3,p:{...ctx.p},inv:{...ctx.inv},story:{...ctx.story},...ctx.bwTrainingTag()};ctx.bwSaveWrite(k,JSON.stringify(payload))},
  loadWorld(){const raw=ctx.bwSaveRead(ctx.bwSaveKey());if(!raw)return false;const a=JSON.parse(raw);if(ctx.bwTraining.active&&a.training!==true)return false;if(a.p)Object.assign(ctx.p,a.p);return true},
  setTimeout:()=>{},window:{addEventListener(){}},document:{body:null,exitPointerLock(){},createElement:()=>({style:{},textContent:'',appendChild(){},setAttribute(){},addEventListener(){},classList:{add(){}},after(){}}),querySelectorAll:()=>[]},
});
// Minimal storyKnown/storyCraft from progression (after facility helpers exist we re-bind)
vm.runInContext(trainingSrc+'\n'+objSrc+'\n'+facSrc+'\n'+guideSrc,ctx);
vm.runInContext(`
 function storyKnown(r){if(typeof bwFacilityOn=='function'&&bwFacilityOn()&&typeof bwFacilityKnownRecipe==='function'&&bwFacilityKnownRecipe(r))return true;return sandbox||story.step>=r.step}
 function storyRecipeIssue(r){if(!storyKnown(r))return 'locked';if(!atBase())return 'base';if(r.gear&&(story.gear[r.gear]||0)>=r.tier)return 'done';for(const [k,n] of Object.entries(r.cost))if((inv[k]||0)<n)return 'need';return ''}
 function storyCraft(id){const r={id:'stone_axe',name:'Stone axe',step:3,gear:'axe',tier:2,cost:{wood:1,stone:2}};if(id!=='stone_axe')return false;const err=storyRecipeIssue(r);if(err){note(err);return false}if(!pay(r.cost))return false;story.gear.axe=2;storyUpdateTool();note('CRAFTED STONE AXE');return true}
 function atBase(){if(typeof bwFacilityOn=='function'&&bwFacilityOn()&&typeof bwFacilityWorkshopBase==='function'&&bwFacilityWorkshopBase())return true;return !!base}
`,ctx);

ls.setItem(K.s,JSON.stringify({v:3,p:{x:12,z:40,hp:88,bands:9},story:{step:2}}));
ls.setItem(K.b,JSON.stringify({v:3,sandbox:true,p:{x:-5,z:22,hp:100,bands:4}}));
const preMain=JSON.stringify([ls.getItem(K.s),ls.getItem(K.b)]);

vm.runInContext('playing=true;bwEnterTraining()',ctx);
ok(vm.runInContext('nodes.some(a=>a.bwFac&&a.type==="wood")&&nodes.some(a=>a.bwFac&&a.type==="stone")&&nodes.some(a=>a.bwFac&&a.type==="metal")',ctx),'enter training syncs Bay 4 gather nodes');

for(let i=0;i<18;i++)vm.runInContext('bwTutSkipStep()',ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b4-wood'&&bwFacilityBayAt(p.x,p.z)===4",ctx),'skipped into Bay 4 wood gather');
vm.runInContext('bwTrainingTick(.05)',ctx); // arm inventory watch baseline

vm.runInContext(`p.x=${pure.BW_FAC_ANCHORS['b4-wood'].x};p.z=${pure.BW_FAC_ANCHORS['b4-wood'].z};gather();bwTrainingTick(.05)`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b4-stone'&&inv.wood>=1",ctx),'harvesting wood fires gather-wood');

vm.runInContext(`p.x=${pure.BW_FAC_ANCHORS['b4-stone'].x};p.z=${pure.BW_FAC_ANCHORS['b4-stone'].z};gather();gather();bwTrainingTick(.05)`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b4-metal'&&inv.stone>=2",ctx),'harvesting stone fires gather-stone');

vm.runInContext(`p.x=${pure.BW_FAC_ANCHORS['b4-metal'].x};p.z=${pure.BW_FAC_ANCHORS['b4-metal'].z};gather();bwTrainingTick(.05)`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b4-bag'&&inv.metal>=1",ctx),'salvaging metal fires gather-metal');

vm.runInContext('bwTutEvent("bag-open")',ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b4-craft'",ctx),'bag-open advances to craft');

ok(vm.runInContext('bwFacilityWorkshopBase()===true&&storyKnown({step:3})===true',ctx),'workshop base + starter recipes unlocked in Bay 4');
vm.runInContext(`p.x=${pure.BW_FAC_ANCHORS['b4-bench'].x};p.z=${pure.BW_FAC_ANCHORS['b4-bench'].z};storyCraft('stone_axe');bwTrainingTick(.05)`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b4-gate'&&story.gear.axe===2",ctx),'crafting stone axe fires craft-axe');

vm.runInContext(`p.x=${pure.BW_FAC_ANCHORS['gate-4'].x};p.z=${pure.BW_FAC_ANCHORS['gate-4'].z};bwTrainingTick(.1)`,ctx);
ok(vm.runInContext("bwFac.engine.current().id==='b5-hatch'&&bwFac.engine.progress().bay===5",ctx),'gate-4 completes Bay 4 → Bay 5');

ok(JSON.stringify([ls.getItem(K.s),ls.getItem(K.b)])===preMain,'survival & sandbox saves byte-identical during Bay 4');
vm.runInContext('bwTutLeave({resume:true})',ctx);
ok(vm.runInContext('!bwTraining.active&&!nodes.some(a=>a&&a.bwFac)',ctx),'leaving training removes facility gather nodes');
ok(JSON.stringify([ls.getItem(K.s),ls.getItem(K.b)])===preMain,'survival & sandbox saves byte-identical after leaving');

console.log('BW-TUT-06 workshop: '+n+' assertions passed');
