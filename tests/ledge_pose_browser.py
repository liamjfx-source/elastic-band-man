"""Baseline/candidate cave cache and grab/Climb comparison in real Chromium."""
import os,shutil,sys
from math import dist
from pathlib import Path
from playwright.sync_api import sync_playwright
from regression import start_game

current=os.environ.get('GAME_URL','http://127.0.0.1:3238/Blackwater.html')
baseline_url=os.environ.get('BASELINE_GAME_URL')
cache_setup="""() => {
 reset();resetWorld();playing=true;checkpoint=true;zoneEntry='cave';now=110;p.bands=8;
 const cache=pickups.find(q=>q.cache!=null&&caches[q.cache]?.level&&!caches[q.cache]?.lab&&q.z< -35);
 if(!cache)throw Error('no cave cache');
 const top=caches[cache.cache].h;
 for(const pitchV of [.30,.48,.60,.12])for(const armV of [4.1,3.1,6])for(const [dx,dz] of [[0,1.3],[1.3,0],[-1.3,0],[0,-1.3],[0,1.6]]){
  __ebm.move(cache.x+dx,cache.z+dz);p.y=top;
  if(topAt(p.x,p.z)!==top||blocked(p.x,p.z,p.y))continue;
  p.face=yaw=Math.atan2(-dx,dz);pitch=pitchV;arm=armV;render();
  const pt=project(cache.x,cache.y-.25,cache.z);
  if(pt&&document.elementFromPoint(pt.x,pt.y)===canvas&&pickLooseSupply(pt.x,pt.y)&&!pickFoe(pt.x,pt.y)){
   window.cacheBW40=cache;
   return {pt,bands:p.bands,stock:inv[cache.material],x:cache.x,z:cache.z};
  }
 }
 throw Error('real cave cache could not be framed for a touch tap');
}"""
setup="""() => {
 const cache=cacheBW40;
 for(const deck of floors.filter(q=>!q.lab&&q.z< -35)){
  for(const x of [deck.edge-1.2*deck.side, deck.edge-2*deck.side, deck.edge-2.6*deck.side]){
   for(const z of [deck.z,deck.z-.5,deck.z+.5]){
    __ebm.move(x,z);p.y=ground(x,z);p.vx=p.vz=p.vy=0;
    yaw=deck.side>0?Math.PI/2:-Math.PI/2;pitch=.12;
    if(blocked(x,z,p.y)||chemicalAt(x,z,.1))continue;
    const g=findGrip();if(!g||g.h!==deck.h)continue;
    const plan={x:g.X,y:g.Y,z:g.Z,dx:-g.sx*1.65,dz:-g.sz*1.65,end:g.h,high:true,height:.68,duration:.52,time:0};
    if(Array.from({length:32},(_,i)=>arcPoint(plan,(i+1)/32)).some(([x,y,z])=>blocked(x,z,y)))continue;
    window.bw40Start={x,z,y:p.y,yaw};render();return {cache:{x:cache.x,z:cache.z},start:bw40Start,grip:g};
   }
  }
 }
 throw Error('no open cave grip route');
}"""
capture="""() => {
  const rig=meshyPlayer.draw,legacy=model,r=rod,contacts=[];
  let rigDraw=0,legacyDraw=0,origin;
  meshyPlayer.draw=(...a)=>{rigDraw++;origin=a[2];return rig(...a)};
  model=(...a)=>{if(!a[6])legacyDraw++;return legacy(...a)};
  rod=(...a)=>{if(a[3]?.[0]===.32&&a[3]?.[1]===.24&&a[3]?.[2]===.17)contacts.push(Math.hypot(...a[0].map((v,k)=>v-a[1][k])));return r(...a)};
  try {render();const f=p.face,o=origin,s=.84+.067*stage();
    const hands=[8,13].map((b,i)=>meshyPlayer.jointPoint(b,[i?-.59375:.59375,.60117,.26719],o,f,s));
    const shoulders=[6,11].map((b,i)=>meshyPlayer.jointPoint(b,[i?-.28:.28,1.55,-.16],o,f,s));
    const targets=grip&&[-1,1].map(i=>[grip.x+i*.28*Math.cos(f),grip.h+.04,grip.z+i*.28*Math.sin(f)]);
    return {rigDraw,legacyDraw,clip:meshyPlayer.clip,hands,shoulders,targets,contacts,gl:gl.getError(),hip:p.y,lookY:o[1]};
  } finally {meshyPlayer.draw=rig;model=legacy;rod=r}
}"""

def run(browser,w,h,patched):
  pg=browser.new_page(viewport={'width':w,'height':h},has_touch=True,is_mobile=True); errors=[]
  pg.on('pageerror',lambda e:errors.append(str(e)))
  os.environ['GAME_URL']=current if patched else baseline_url
  start_game(pg)
  ev=pg.evaluate
  initial=ev(cache_setup)
  pg.touchscreen.tap(initial['pt']['x'],initial['pt']['y'])
  assert ev("cacheBW40.taken&&!grip&&!flight"),initial
  after=ev("({bands:p.bands,stock:inv[cacheBW40.material]})")
  assert after=={'bands':initial['bands']+1,'stock':initial['stock']+3},(initial,after)
  pg.touchscreen.tap(initial['pt']['x'],initial['pt']['y'])
  ev("update(0)")
  assert ev("({bands:p.bands,stock:inv[cacheBW40.material]})")==after
  assert ev("!grip&&!flight")
  chosen=ev(setup)
  pg.keyboard.press('f')
  assert ev("grip&&!grip.roof"),chosen
  ev("holdGrip(1);now+=.15;render();now+=.15;syncAction()")
  assert ev("grip?.ready")
  d=ev(capture)
  assert d['rigDraw']==1 and d['legacyDraw']==0 and d['clip']=='grabHold' and d['gl']==0,d
  gap=abs(d['hands'][0][1]-d['hands'][1][1])
  lengths=[dist(h,s) for h,s in zip(d['hands'],d['shoulders'])]
  if patched:
    assert max(dist(h,t) for h,t in zip(d['hands'],d['targets']))<.08,d
    assert d['hip']-d['lookY']>.4 and not d['contacts'],d
    assert gap<.08 and min(lengths)>1.45,(d,lengths)
  if os.getenv('BW40_SCREENSHOTS'):pg.screenshot(path=f'{os.getenv("BW40_SCREENSHOTS")}/{w}-{"new" if patched else "old"}.png')
  held=ev("({p:{...p},grip:{...grip},bands:p.bands})")
  pg.tap('#bounce')
  assert ev("!!flight&&!grip")
  ev("advanceFlight(.24);now+=.24")
  d2=ev(capture)
  assert d2['rigDraw']==1 and d2['legacyDraw']==0 and d2['clip']=='mantle' and d2['gl']==0,d2
  state=ev("({p:{...p},flight:{...flight}})")
  final=ev("for(let i=0;flight&&i<100;i++)advanceFlight(.02);({p:{...p},safe:!flight&&!blocked(p.x,p.z,p.y)})")
  assert final['safe'], final
  ev("const q=bw40Start;__ebm.move(q.x,q.z);p.y=q.y;yaw=q.yaw;now+=1")
  pg.keyboard.press('f')
  ev("holdGrip(1);syncAction()")
  pg.get_by_text('Let go',exact=True).tap()
  assert ev("!grip&&!flight")
  drop=ev("({...p})")
  assert not errors,errors
  pg.close()
  print(f'{w}x{h} {"candidate" if patched else "baseline"}: {chosen}, wrist gap {gap:.2f} m, contact lengths {d["contacts"]}',flush=True)
  return (held,state,final,drop),lengths

with sync_playwright() as p:
  b=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
  for w,h in [(390,844),(844,390)]:
    base=run(b,w,h,False) if baseline_url else None
    candidate=run(b,w,h,True)
    if baseline_url:
      assert base[0]==candidate[0],(base[0],candidate[0])
      assert all(after>before*1.17 for before,after in zip(base[1],candidate[1])),(base[1],candidate[1])
      print(f"Same rig, arm lengths {base[1]} → {candidate[1]}",flush=True)
    print(f'{w}x{h}: real cave cache tap, hold, climb and drop passed; baseline compared={bool(baseline_url)}',flush=True)
  b.close()
