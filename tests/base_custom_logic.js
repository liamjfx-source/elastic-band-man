const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const wall={kind:'wall',x:2,z:1,n:3},crate={kind:'crate',x:3,z:1};
const state={bwTraining:{active:false},sandbox:false,underground:false,base:{x:0,z:0},
 atBase:()=>!!state.base,sceneryKey:'old',movableBuildPieces:()=>[wall,crate],
 saveWorld(){state.saves++},saves:0,wood:0,stone:1,
 pay({wood=0,stone=0}){
  if(state.sandbox)return true;
  if(state.wood<wood||state.stone<stone)return false;
  state.wood-=wood;state.stone-=stone;return true;
 }};
const editor=vm.runInNewContext(fs.readFileSync('gameplay/base.js','utf8')+'\nbwBaseEditor',state);
const options={tone:'blue',label:'  West\nHall  ',finish:'stone'};
assert.equal(editor.apply(wall,options),false);
assert.equal(state.stone,1);assert.equal(wall.decor,undefined);
state.wood=1;
assert.equal(editor.apply(wall,options),true);
assert.equal(state.sceneryKey,null);assert.equal(wall.decor.label,'West Hall');
assert.equal(editor.apply(wall,{...options,label:'Updated'}),true);
assert.equal(state.wood+state.stone,0);assert.equal(state.saves,2);
assert.equal(editor.apply({...wall},options),false);
crate.x=13;
assert.equal(editor.apply(crate,{label:'outside'}),false);
state.base=null;
assert.equal(editor.apply(wall,options),false);
state.sandbox=true;
assert.equal(editor.apply(crate,{fitting:'bench',tone:'constructor',label:'a'.repeat(64)}),true);
assert.equal(crate.decor.label.length,20);assert.equal(crate.decor.tone,'raw');
assert.equal(crate.decor.fitting,'bench');assert.equal(crate.turn,0);assert.equal(state.saves,3);
state.bwTraining.active=true;
assert.equal(editor.apply(wall,options),false);
assert.equal(state.saves,3);
console.log('Base fit-out costs, bounds, defaults, sanitisation, stale targets, sandbox and training passed');
