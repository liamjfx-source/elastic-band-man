const fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../source.html'),'utf8');
const controls=fs.readFileSync(path.join(__dirname,'../construction/controls.js'),'utf8');
const markup=fs.readFileSync(path.join(__dirname,'../construction/interface.html'),'utf8');
const key=controls.slice(controls.indexOf('function plannerKey(e)'));
const attack=src.slice(src.indexOf('function attackPress(ev)'),src.indexOf("window.addEventListener('blur',()=>{attackPointer=null})"));
const setup=`let playing=true,blueprint={kind:'wall',undo:[1]},attackPointer=null,attacks=0,cancels=0,clicked=0,captured=null;
const buttons={};const $=id=>buttons[id]??={addEventListener(n,f){this[n]=f},setPointerCapture(id){captured=id},click(){clicked++}};
const smart=$('smart');function lash(){attacks++}function cancelScene(){cancels++}
function check(v,m){if(!v)throw Error(m)}
const event=(code,repeat=false)=>({code,repeat,preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true}});`;
const checks=`
let x=event('KeyX');check(plannerKey(x)===false&&!x.stopped&&cancels===1,'X passes through');
check(plannerKey(event('KeyX',true))===false&&cancels===1,'held X passes through');
check(plannerKey(event('Space'))===true&&clicked===1,'Space still places');
const p={pointerId:4,currentTarget:planAttack,preventDefault(){},stopPropagation(){}};
planAttack.onpointerdown(p);check(attacks===1&&attackPointer===4&&captured===4,'tap attack');
check(blueprint.kind==='wall'&&blueprint.undo.length===1,'planner stays open');
planAttack.pointerup(p);check(attackPointer===null,'release stops repeat');
planAttack.onpointerdown(p);planAttack.pointercancel(p);check(attackPointer===null,'cancel stops repeat');
planAttack.onclick({detail:0});check(attacks===3,'keyboard activated button');
playing=false;planAttack.onpointerdown(p);check(attacks===3,'paused guard');
playing=true;blueprint=null;planAttack.onpointerdown(p);check(attacks===3,'closed guard');
return '10 focused build-defense checks passed';`;
if(!markup.includes('id="planAttack"'))throw Error('missing button');
console.log(new Function(setup+key+attack+checks)());