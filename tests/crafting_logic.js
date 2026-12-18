// Run with node tests/crafting_logic.js. These use the real mission, pay and save-migration functions.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const read = p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const payment = read('source.html').match(/^function pay\(cost\).*$/m)[0];
const resources = read('construction/stock.js').match(/^const resourceNames=.*$/m)[0];
const gameplay = read('gameplay/crafting.js');
const run = new Function('assert', resources+'\n'+payment+'\n'+read('progression/story.js')+'\n'+`
const p={x:0,z:36}, inv={wood:1,steel:1}, store={steel:1,wood:0}, xp={};
const bwTraining={active:false}, furniture=[{kind:'workbench',x:0,z:36}];
let sandbox=false, underground=false, base=true, saves=0, tool=1;
function atBase(){return base}
function saveWorld(){saves++}
function note(){}
function showInventory(){}
`+gameplay+'\n'+`
const all=Object.keys(resourceNames), crow=storyRecipes.find(r=>r.id==='steel_crowbar');
assert.equal(storyRecipes.length,21);
const book=BWRecipes.catalogue(all,storyMissions,storyRecipes,[]);
for(const r of storyRecipes)assert.equal(book.recipes.get(r.id),r);
for(const update of [
 {id:'__proto__'},{id:'hammer'},{id:'invalid',tier:3},{tier:-1},{tier:2,gear:'constructor'},
 {cost:{steel:-1}},{cost:{steel:NaN}},{cost:{steel:1.1}},{cost:{tin:1}},{cost:{}},
 {station:'absent'},{slot:'other'},{step:10},{output:{metal:1}},{requires:[{}]}
]){
 const variant={...crow,id:'other',tier:2,...update};
 assert.throws(()=>BWRecipes.catalogue(all,storyMissions,storyRecipes,[variant]),/Recipe data/);
}
const weapon={...crow,slot:'weapon',gear:'testLash',id:'test_lash',name:'Fixture',tier:2};
const materials={id:'test_parts',name:'Fixture parts',step:4,cost:{metal:2},output:{parts:1}};
const extended=BWRecipes.catalogue(all,storyMissions,storyRecipes,[weapon,materials]);
assert.equal(extended.equipped({testLash:2},'testLash'),weapon);
assert.equal(extended.equipped({},'testLash'),null);
assert.equal(storyRecipes.length,21);
storyLoad({tool:4,base:'CABIN'});
assert.equal(storyGear('crowbar'),4);
storyReset();story.step=6;story.accepted=false;
assert.equal(storyCraft(crow.id),false);
story.accepted=true;
assert.match(storyRecipeIssue(crow),/notebook/);
story.flags.bw2Analysed=true;
base=false;assert.equal(storyCraft(crow.id),false);
base=true;underground=true;assert.equal(storyCraft(crow.id),false);
underground=false;p.x=5.01;assert.equal(storyCraft(crow.id),false);
p.x=5;store.steel=0;assert.equal(storyCraft(crow.id),false);
assert.deepEqual([inv.wood,inv.steel,saves,xp.crafting],[1,1,0,0]);
store.steel=1;
bwTraining.active=true;assert.equal(storyCraft(crow.id),false);
bwTraining.active=false;assert.equal(storyCraft(crow.id),true);
assert.deepEqual([inv.wood,inv.steel,store.steel,saves,xp.crafting],[0,0,0,1,20]);
const save=JSON.parse(JSON.stringify({story}));storyReset();storyLoad(save);
assert.equal(storyGear('crowbar'),3);
inv.wood=2;inv.steel=3;
assert.equal(storyCraft(crow.id),false);
assert.deepEqual([inv.wood,inv.steel,saves,xp.crafting],[2,3,1,20]);
storyReset();sandbox=true;
assert.equal(storyKnown(crow),true);
assert.equal(storyCraft(crow.id),true);
assert.equal(inv.steel,3);
`);
run(assert);
console.log('Recipe validation, unlocks, split payment, equipment, reload and mode checks passed');
