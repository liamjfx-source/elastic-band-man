'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../source.html'),'utf8'),power=fs.readFileSync(path.join(__dirname,'../progression/power.js'),'utf8');
function section(source,a,b){const i=source.indexOf(a),j=source.indexOf(b,i);assert.ok(i>=0&&j>i);return source.slice(i,j)}
const resource=section(src,'function nearest(list','function pay(cost)');
const grid=section(power,'function gridDevice(b)','function gridInit()');
const make=new Function('ctx',`
 let {p,underground,zoneEntry,annexes,nodes,structures,furniture,inv,xp,plots}=ctx;
 let playing=true,flight=null,grip=null,base=null,selectedTool;
 const bwFacilityOn=()=>ctx.facility,bwDungeonKind=k=>k==='hatch',bwUrbanPlot=()=>null,bwUrbanLiftNear=()=>null;
 const bwDungeonInReach=()=>false,storyEvidenceNearby=()=>false,storyNearby=()=>false,interactSite=()=>false,enterExitCabin=()=>false;
 const enterDungeon=()=>{ctx.entered++},gridOpen=()=>{ctx.opened++},storyOpen=()=>{ctx.opened++},storyGear=()=>1;
 const note=()=>{},tone=()=>{},saveWorld=()=>{ctx.saves++},bwStartWork=()=>{};
 const gridDevices=new Map();
 ${resource}${grid}
 return {gather,bwResourceAllows,bwResourceTarget,bwMachineHere,bwOpenLocalMachine,gridInReach,gridValidLink,gridCanMove,gridDevices};
`);
const regions=['surface','lab','training','dungeon','annex-a','annex-b','annex-c','annex-d'];
const annexes=regions.slice(4).map(kind=>({kind}));
let checks=0;function eq(a,b){assert.equal(a,b);checks++}
for(const active of regions)for(const tag of [...regions,'invalid',42,null,undefined]){
 const z=active==='surface'?30:active==='training'?400:active==='dungeon'?221:0;
 const ctx={p:{x:2,z},underground:active==='dungeon',facility:active==='training',zoneEntry:active,annexes,nodes:[],structures:[],furniture:[],plots:[],inv:{wood:0,stone:0,metal:0},xp:{wood:0,stone:0,metal:0,demolition:0},saves:0,opened:0,entered:0};
 const api=make(ctx),eligible=tag==null||tag===active;
 const n={x:2,z,type:'wood',n:3,region:tag},q={x:2,z,mat:'stone',n:3,region:tag},f={x:2,z,kind:'crate',mat:'wood',dungeon:ctx.underground,region:tag};
 eq(api.bwResourceAllows(n),eligible);
 eq(api.bwResourceAllows({...n,x:NaN,region:active}),false);
 ctx.nodes.push(n);api.gather(n);eq(n.n,eligible&&!ctx.underground?2:3);ctx.nodes.length=0;
 ctx.structures.push(q);api.gather(q);eq(q.n,eligible&&!ctx.underground?2:3);ctx.structures.length=0;
 ctx.furniture.push(f);api.gather(f);eq(ctx.furniture.includes(f),!eligible);
 const m={...f,kind:'generator',gridId:1,links:[2]},peer={...m,x:4,gridId:2,links:[1]};
 ctx.furniture.push(m,peer);api.gridDevices.set(2,peer);
 eq(api.bwMachineHere(m),eligible);eq(api.gridInReach(m),eligible);
 api.bwOpenLocalMachine(m);eq(ctx.opened,eligible?1:0);
 eq(api.gridValidLink(m,peer),tag==null||typeof tag==='string');
 eq(api.gridCanMove(m,3,z),tag==null||typeof tag==='string');
 for(const other of regions){const test={...peer,region:other};eq(api.gridValidLink(m,test),(tag==null?(ctx.underground?'dungeon':'surface'):tag)===other);}
 ctx.furniture.splice(ctx.furniture.indexOf(m),1);api.bwOpenLocalMachine(m);eq(ctx.opened,eligible?1:0);
 eq(api.bwResourceTarget(n),false);
 const hatch={...f,kind:'hatch'};api.gather(hatch);eq(ctx.entered,0);
}
console.log('BW-WORLD-03B6: '+checks+' focused assertions passed');
