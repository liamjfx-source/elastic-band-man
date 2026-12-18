// BW-BOSS-01 Voss adapter. The host owns HP, wind, targeting, loot and saves.
// No parallel timers. Pauses, interruptions and accelerated attacks use fight time.
const bwVoss=(()=>{
 const profile={kind:'director',title:'Voss',phases:[
  {name:'I',below:1,rate:1},
  {name:'II',below:.5,rate:1.22}
 ]};
 function controller(config,stats){
  let active=null;
  const matches=e=>e?.kind===config.kind;
  function phase(e){
   const fraction=e.hp/stats.hp;
   let current=config.phases[0];
   for(const stage of config.phases)if(fraction<=stage.below)current=stage;
   return current;
  }
  function frame(e){
   if(!matches(e)||e.hp<=0)return null;
   const stage=phase(e),winding=!!(e.wind&&e.goal);
   const time=winding?Math.max(0,1-e.wind)*stats.wind/stage.rate:Math.max(0,e.delay||0);
   // Round up so a pending attack is never advertised as having zero time left.
   const clock=(Math.ceil(time*10)/10).toFixed(1)+'s';
   return {name:config.title+' · '+stage.name,hp:e.hp,max:stats.hp,
    wind:winding?e.wind:0,tell:winding?'Dodge · '+clock:time?'Recovering · '+clock:'Tracking'};
  }
  function release(){
   const e=active;active=null;
   if(e&&e.hp>0)Object.assign(e,{alert:false,wind:0,goal:null,delay:0,stun:0});
  }
  function observe(e){
   if(matches(e)&&e.hp>0&&(e.alert||e.wind))active=e;
  }
  function reconcile(area,live,inRange,safe){
   if(!active)return null;
   if(!live||active.hp<=0||active.area!==area||!inRange(active)||safe){
    release();return null;
   }
   if(!active.alert&&!active.wind){active=null;return null}
   return frame(active);
  }
  return {matches,phase,frame,observe,reconcile,release,get current(){return active}};
 }
 function install(){
  const encounter=controller(profile,species.director),panel=$('encounter');
  const rail=$('foeRail'),life=$('foeLife'),name=$('foeName'),tell=$('foeTell');
  const style=document.createElement('style');
  style.textContent=`
   #encounter.bwBoss:not([hidden]){display:block!important;z-index:2;pointer-events:none;
    font-variant-numeric:tabular-nums;box-sizing:border-box;min-width:0}
   #encounter.bwBoss #foeName::before{content:none}
   #encounter.bwBoss #foeLife{transition:none}
   #encounter.bwBoss #foeTell{white-space:nowrap}
   #encounter.bwBoss .bwFuse{height:2px;background:#ffd591;transform-origin:left;margin-top:3px}
   @media(max-height:495px){
    body:not(.planning) #encounter.bwBoss{top:max(8px,env(safe-area-inset-top));bottom:auto;
     left:50%;transform:translateX(-50%);width:min(210px,37vw);padding:5px 7px;font-size:11px}
   }
   @media(max-width:650px) and (min-height:496px){
    body:not(.planning) #encounter.bwBoss{top:auto;bottom:calc(max(12px,env(safe-area-inset-bottom)) + 188px);
     left:50%;transform:translateX(-50%);width:min(212px,65vw);padding:6px 8px;font-size:11px}
   }`;
  document.head.append(style);
  const fuse=document.createElement('div');fuse.className='bwFuse';panel.append(fuse);
  rail.setAttribute('role','meter');rail.setAttribute('aria-label',species.director.name+' health');
  rail.setAttribute('aria-valuemin','0');rail.setAttribute('aria-valuemax',String(species.director.hp));
  let lastHealth=-1,lastWind=-1;
  function paint(data){
   if(!data){
    if(!panel.hidden)panel.hidden=true;
    lastWind=-1;
    if(panel.classList.contains('bwBoss'))panel.classList.remove('bwBoss','danger');
    return;
   }
   if(panel.hidden){panel.classList.add('bwBoss');panel.hidden=false}
   if(data.name!==name.textContent)name.textContent=data.name;
   if(data.tell!==tell.textContent)tell.textContent=data.tell;
   if(lastHealth!==data.hp){
    life.style.width=(100*data.hp/data.max)+'%';
    rail.setAttribute('aria-valuenow',String(data.hp));lastHealth=data.hp;
   }
   const wind=Math.ceil(data.wind*100);
   if(lastWind!==wind){
    panel.classList.toggle('danger',!!data.wind);
    fuse.style.transform='scaleX('+wind/100+')';lastWind=wind;
   }
  }
  // Reconcile off-screen windups too. The host stops stepping distant enemies,
  // so a player returning to an annex must not inherit an almost-finished strike.
  const close=e=>Math.hypot(e.x-p.x,e.z-p.z)<=28;
  function sync(){
   if(!encounter.current){paint(null);return}
   paint(encounter.reconcile(combatArea(),playing&&!bwTraining.active,close,protectedPlayer()));
  }
  const oldStep=stepFoe,oldShow=showOpponent,oldReset=resetEncounters,oldFinish=finish;
  stepFoe=function(e,dt,safe){
   oldStep(e,dt,safe);
   if(encounter.matches(e)&&playing&&!safe&&!bwTraining.active)encounter.observe(e);
  };
  showOpponent=function(e){
   if(!encounter.current&&!encounter.matches(e))return oldShow(e);
   if(!bwTraining.active)encounter.observe(e);
   sync();
  };
  function release(){encounter.release();paint(null)}
  resetEncounters=function(saved){release();return oldReset(saved)};
  finish=function(won){release();return oldFinish(won)};
  return encounter;
 }
 return {controller,profile,install};
})();
// species is declared after the progression insertion point. Install after the
// host script has finished its synchronous startup, before a user can enter play.
if(typeof document!=='undefined'&&typeof stepFoe==='function')queueMicrotask(()=>bwVoss.install());
