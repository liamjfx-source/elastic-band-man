const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const api=vm.runInNewContext(fs.readFileSync('gameplay/voss.js','utf8')+'\nbwVoss');
const boss=api.controller(api.profile,{hp:185,wind:1.3});
const here=()=>true;
const e={kind:'director',area:'lab',alert:true,wind:.5,hp:185,goal:{x:2,z:3}};
const poll=()=>boss.reconcile('lab',true,here,false);
assert.equal(boss.frame({kind:'doctor'}),null);
boss.observe(e);
assert.equal(poll().name,'Voss · I');assert.equal(poll().tell,'Dodge · 0.7s');
assert.deepEqual(JSON.stringify(poll()),JSON.stringify(poll()),'rendering cannot advance timers');
e.hp=92.5;
assert.equal(poll().name,'Voss · II');assert.equal(poll().tell,'Dodge · 0.6s');
e.wind=0;e.goal=null;e.delay=1.44;
assert.equal(poll().tell,'Recovering · 1.5s');
e.delay=0;assert.equal(poll().tell,'Tracking');
for(const [area,live,near,safe] of [['home',true,here,false],['lab',false,here,false],
 ['lab',true,()=>false,false],['lab',true,here,true]]){
 Object.assign(e,{wind:.96,goal:{x:2,z:3},alert:true});
 boss.observe(e);assert.equal(boss.reconcile(area,live,near,safe),null);
 assert.equal(e.goal,null);assert.equal(e.hp,92.5);assert.equal(e.wind,0);assert.equal(e.alert,false);
 assert.equal(boss.current,null);
}
e.alert=true;boss.observe(e);e.hp=0;
assert.equal(poll(),null);assert.equal(boss.current,null);
boss.release();assert.equal(e.hp,0);
const other=api.controller({kind:'fixture',title:'Fixture',phases:[
 {name:'A',below:1,rate:1},{name:'B',below:.6,rate:1.25},{name:'C',below:.2,rate:1.5}
]}, {hp:20,wind:1});
for(const [hp,name] of [[20,'A'],[12,'B'],[4,'C']]){
 assert.equal(other.frame({kind:'fixture',hp}).name,'Fixture · '+name);
}
console.log('Phase changes, warning timing, cooldown, disengagement, KO and second profile passed');
