'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../source.html'),'utf8');
function section(a,b){const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>=0&&j>i);return src.slice(i,j)}
const authority=section('function combatArea(){','function lashTarget(){');
const strike=section('function moveFoe(e,dx,dz){','function showOpponent(e)');
const make=new Function('ctx',`
 const {p,hostiles,annexes,enemy,enemySurface}=ctx;
 let underground=false,facility=false,entry='lab',night=true,checkpoint=true,enemyHP=100,guardTime=0,base=null,blueprint=false,playing=true,sandbox=false,worldTime=0;
 const fightFX=[],species={crawler:{wind:.7,delay:1,range:2,radius:2,harm:10,sight:10,speed:2}},bwFacilityOn=()=>facility,annex=()=>annexes.find(a=>a.kind===entry),daylight=()=>night?.2:.8;
 const storySafe=()=>false,exitPoint=()=>[999,999],blocked=()=>false,topAt=()=>0,enraged=()=>false,tone=()=>{},damage=n=>ctx.damage+=n;
 ${authority}${strike}
 return {combatArea,bwFoeArea,bwFoeHere,bwCombatDropRegion,bwCombatEffectHere,nearbyFoes,canFight,moveFoe,planStrike,impact,stepFoe,fightFX,
 set(r){underground=r==='home';facility=r==='training';entry=r;p.z=r==='surface'||facility?30:r==='home'?221:-40;},
 setNight(v){night=v},setCheckpoint(v){checkpoint=v},resetGuard(){guardTime=0}};
`);
const regions=['surface','depths','training','home','annex0','annex1','annex2','annex3'];
const annexes=regions.slice(4).map(kind=>({kind}));
let checks=0;function eq(a,b){assert.equal(a,b);checks++}
const mk=(area,z=-40)=>({area,x:2,z,y:0,hx:2,hz:z,kind:'crawler',hp:57,night:false,wind:0,delay:0,hit:0,stun:0,phase:0});
const ctx={p:{x:2,z:30,y:0},hostiles:[],annexes,enemy:mk('depths'),enemySurface:mk('surface',30),damage:0};
const api=make(ctx);
for(const active of regions){
 api.set(active);
 eq(api.combatArea(),active);
 for(const area of regions)for(const tag of [undefined,'surface','lab','training','dungeon','annex0','annex1','annex2','annex3','bad',42]){
  const e={...mk(area,ctx.p.z),region:tag};ctx.hostiles.splice(0,ctx.hostiles.length,e);
  const mapped=tag==null?area:tag==='lab'?'depths':tag==='dungeon'?'home':tag;
  const allowed=active!=='home'&&mapped===active;
  eq(api.bwFoeHere(e),allowed);eq(api.nearbyFoes(2).includes(e),allowed);
  eq(api.canFight(e),allowed);eq(api.bwFoeHere({...e}),false);
  api.planStrike(e,{ranged:false,wind:.7});eq(!!e.goal,allowed);
  const before=ctx.damage;api.resetGuard();e.goal={x:ctx.p.x,z:ctx.p.z};
  api.impact(e,{ranged:false,radius:2,harm:10,delay:1});eq(ctx.damage-before,allowed&&active!=='home'&&!(ctx.p.z===30&&Math.hypot(ctx.p.x,ctx.p.z-30)<4.6)?10:0);
  eq(e.wind,0);
  eq(api.bwCombatEffectHere({area:mapped}),mapped===active);
  const prev=e.x;eq(api.moveFoe(e,.1,0),allowed&&!(ctx.p.z===30));eq(e.x!==prev,allowed&&!(ctx.p.z===30));
 }
 const practice={...mk('surface',ctx.p.z),bwFac:true};ctx.hostiles.splice(0,ctx.hostiles.length,practice);
 eq(api.bwFoeHere(practice),active==='training');
 eq(api.bwFoeHere({...practice}),false);
 eq(api.bwCombatDropRegion(practice),'training');
 const night={...mk(active,ctx.p.z),night:true};ctx.hostiles.splice(0,ctx.hostiles.length,night);api.setNight(false);
 eq(api.bwFoeHere(night),false);api.setNight(true);
 eq(api.bwFoeHere(night),active!=='home');
}
api.set('depths');api.setCheckpoint(false);eq(api.bwFoeHere(ctx.enemy),false);api.setCheckpoint(true);eq(api.bwFoeHere(ctx.enemy),true);
eq(api.bwCombatDropRegion(ctx.enemy),'lab');
api.set('training');eq(api.bwFoeHere(ctx.enemySurface),false);
console.log('BW-WORLD-03B8: '+checks+' focused assertions passed');
