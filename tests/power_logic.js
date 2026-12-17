// Run with node tests/power_logic.js
const fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const pay=read('source.html').match(/^function pay\(cost\).*$/m)[0];
const run=new Function(read('progression/story.js')+'\n'+read('progression/power.js')+'\n'+pay+'\n'+`
let count=0;
function check(v,label){if(!v)throw Error(label);count++}
function close(a,b){return Math.abs(a-b)<1e-6}
let sandbox=false,p={x:0,z:30},base={},underground=false,inv={wood:8,stone:8,cable:18},store={fuel:1},xp={},tool=1;
let furniture=[],saved;
function atBase(){return !!base}
function saveWorld(){saved=JSON.stringify({story,furniture,inv,store})}
function note(){}
function add(kind,x=0,dungeon=false){const b={kind,x,z:30,dungeon};furniture.push(b);return b}
function tick(n){for(let i=0;i<n*20;i++)gridTick(.05)}
function reload(){
 const snapshot=JSON.parse(saved);
 ({furniture,inv,store}=snapshot);storyLoad(snapshot);gridInit();
}
storyLoad({story:{version:1,step:8,accepted:false,flags:{}}});
const bench=add('workbench'),g=add('generator',1),a=add('battery',2),l=add('grid_light',3);
const far=add('grid_light',11),below=add('grid_light',0,true),m=add('sawmill',-1),c=add('crusher',-2);
gridInit();
check(!bench.gridId&&gridProgress().generator===1&&gridProgress().grid_light===3,'recognise electrical devices only');
const ids=furniture.map(b=>b.gridId);gridInit();
check(furniture.every((b,i)=>b.gridId===ids[i]),'initialisation idempotent');
check(gridLink(g,a)&&gridRefuel(g)&&store.fuel===1,'acceptance required');
story.accepted=true;
check(gridLink(g,l)&&inv.cable===18,'schematic required');
story.flags.bw2Regulator=true;
check(gridLink(g,below)&&gridLink(g,g)&&gridLink(c,far)&&gridLink(g,c)&&inv.cable===18,'reject other zones, self and locked devices');
check(gridLink(far,g)&&inv.cable===18,'reach gate at initiating device');
check(gridLink(g,far)===''&&far.links[0]===g.gridId&&g.links[0]===far.gridId&&inv.cable===17,'10 metre cable');
check(!gridCanMove(g,.5,30)&&gridCanMove(g,2,30),'move range');
check(gridLink(g,far)===''&&!far.links.length&&!g.links.length&&inv.cable===17,'disconnect consumes cable permanently');
check(gridRefuel(g)===''&&g.fuel===60&&!store.fuel,'reserve fuel paid once');
check(gridRefuel(g)&&g.fuel===60,'empty reserve');
tick(1);check(g.fuel===60&&!l.energized,'isolated generator idles');
check(!gridLink(g,l)&&gridProgress().links===1,'connect lamp');
tick(1);check(l.energized&&!story.flags.bw2LampProof,'no proof without battery');
check(!gridLink(g,a)&&!gridLink(l,a)&&gridProgress().links===3,'cycle is safe');
tick(1);check(close(a.energy,3)&&close(g.fuel,58)&&close(story.flags.bw2LampProof,1),'charge from spare supply');
check(!gridLink(g,far),'second lamp');
tick(9);check(story.flags.bw2LampProof===10&&close(a.energy,21),'proof tracks seconds not lamp count');
check(!gridLink(g,far),'remove extra load');
tick(49);check(g.fuel===0&&a.energy===120&&l.energized,'one fuel lasts 60 active seconds, charge capped');
tick(120);check(a.energy===0&&!l.energized&&!gridPowered(l),'battery exhausted');
g.fuel=.05;gridTick(.25);
check(!g.fuel&&!a.energy&&!l.energized,'partial supply ends mid-frame');
g.fuel=1;gridTick(NaN);gridTick(-1);gridTick(999);
check(close(g.fuel,.75)&&close(a.energy,.75),'invalid or stalled frame bounded');
story.step=9;story.accepted=false;
check(gridStart(m)&&gridLink(m,g)&&inv.wood===8,'Tess gate');
story.accepted=true;
check(gridStart(m)&&inv.wood===8,'no disconnected job');
check(!gridLink(m,g)&&!gridLink(c,g),'connect processors');
check(!gridStart(m)&&gridStart(m)&&inv.wood===6&&m.batch.left===5,'charge once');
check(gridCollect(m)&&!inv.planks,'no premature output');
tick(1);check(close(m.batch.left,4.0625)&&g.fuel===0&&!gridPowered(m),'machine pauses on depleted supply');
tick(5);check(close(m.batch.left,4.0625),'no offline or disconnected production');
saveWorld();check(!saved.includes('energized'),'transient visuals excluded');
reload();
const [bench2,G,A,L,F,B,M,C]=furniture;
check(M.gridId===m.gridId&&M.links[0]===G.gridId&&close(M.batch.left,4.0625)&&inv.wood===6,'links, input and job persist');
check(gridStart(m)&&gridLink(g,G),'reject stale objects');
store.fuel=1;
check(!gridRefuel(G)&&!gridStart(C)&&inv.stone===6,'refill and start parallel job');
tick(2);check(close(M.batch.left,2.0625)&&C.batch.left===5&&L.energized,'shed extra demand');
check(!gridLink(G,M),'disconnect working sawmill');
tick(1);check(close(M.batch.left,2.0625)&&close(C.batch.left,4),'one job paused, another running');
M.x=-2;M.z=32;gridInit();
check(!gridLink(M,G)&&close(M.batch.left,2.0625),'move and resume with intact job');
tick(7);check(M.batch.left===0&&C.batch.left===0,'sequential completion');
saveWorld();reload();
const [_,gen,bat,lamp,remote,down,mill,crusher]=furniture;
check(gridStart(mill)&&!gridCollect(mill)&&gridCollect(mill)&&inv.planks===2&&story.flags.bw2PlanksCollected===2,'ready job persists, single collection');
check(!gridCollect(crusher)&&inv.aggregate===2&&story.flags.bw2AggregateCollected===2,'aggregate produced');
inv.wood=1;store.wood=0;check(gridStart(mill)&&!mill.batch&&inv.wood===1,'no partial payment');
store.wood=1;
check(!gridStart(mill)&&!inv.wood&&!store.wood&&!gridStart(crusher),'second round with mixed funds');
tick(11);check(!gridCollect(mill)&&!gridCollect(crusher)&&story.flags.bw2PlanksCollected===4&&story.flags.bw2AggregateCollected===4,'two batches each');
gridUnlinkAll(mill);furniture.splice(furniture.indexOf(mill),1);
check(!gen.links.includes(mill.gridId)&&!gridProgress().sawmill&&gridStart(mill),'cleanup after demolition');
const reused=add('sawmill',-2);gridInit();
check(reused.gridId>mill.gridId&&!reused.links.length,'new identity after removal');
gen.links.push(9999,gen.gridId,gen.links[0]);bat.energy=999;lamp.x=40;gridInit();
check(!lamp.links.length&&!gen.links.includes(lamp.gridId)&&bat.energy===120&&new Set(gen.links).size===gen.links.length&&!gen.links.includes(9999)&&!gen.links.includes(gen.gridId),'repair invalid save links and clamp charge');
inv.cable=0;check(gridLink(reused,gen)&&!reused.links.length,'no free wiring in survival');
sandbox=true;gen.fuel=0;inv.wood=0;story.step=0;story.flags={};
check(!gridLink(reused,gen)&&!gridStart(reused)&&!inv.cable&&!inv.wood,'sandbox free inputs');
tick(5);check(!gridCollect(reused)&&!gen.fuel&&!story.flags.bw2PlanksCollected,'sandbox fuel and story isolation');
return count;
`);
console.log(run()+' power and manufacturing checks passed');
