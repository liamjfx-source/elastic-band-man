from playwright.sync_api import sync_playwright
import os, shutil, time
url=os.environ.get("GAME_URL","http://127.0.0.1:3000/")+"?test"
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 page=b.new_page(viewport=dict(width=960,height=540),has_touch=False)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on("console",lambda m:print(m.text[:180]) if m.type in ['error','warning'] else None)
 ev=page.evaluate
 page.goto(url)
 if os.getenv("FAST_RENDER"): ev("quality=.42")
 page.set_default_timeout(20000)
 page.click('#start')
 page.keyboard.press('m')
 assert ev('mapOn&&!playing')
 page.click('#chart',position={'x':410,'y':180})
 assert ev('!!pins.Blackwater')
 page.screenshot(path='map.jpg')
 page.click('#clearPin')
 page.keyboard.press('Escape')
 assert ev('playing&&!mapOn&&!pins.Blackwater')
 page.keyboard.down('w')
 page.wait_for_function('p.z<29.98')
 page.keyboard.up('w')
 ev("""()=>{
 const check=(v,m)=>{if(!v)throw Error(m)}, move=__ebm.move;
 reset();
 move(2.7,20);p.vz=-80;moveBody(.05);check(p.z>18,'bunker wall');
 move(0,20);p.vz=-50;moveBody(.05);check(p.z>18&&p.z<19,'closed bunker door');
 move(31.8,71);p.vz=-70;moveBody(.05);check(p.z>69,'quarry pier');
 move(-13,42);p.vz=-75;moveBody(.05);check(p.z<40,'cabin door');
 move(-13,36);p.vx=110;moveBody(.05);check(p.x<-9.4,'cabin side');
 move(-13,36);p.vy=20;moveBody(.05);check(p.y<.91&&!blocked(p.x,p.z,p.y),'ceiling');
 move(2.7,17);saveWorld();reset();loadWorld();check(!blocked(p.x,p.z,0),'legacy position');
 reset();move(-1,-36.65);update(.05);
 check(Math.abs(p.z+36.77)<.001&&Math.abs(p.hp-99.05)<.001,'single current');
 saveWorld();reset();check(loadWorld()&&dryFooting(p.x,p.z)&&p.hp===99.05,'dry reload');
 for(const s of annexes){
  move(s.x,s.z+3);check(interactSite()&&annex()===s,'entry '+s.name);
  const [x,z]=s.to;
  const before=p.bands;
  move(x,-22);update(.01);check(p.bands===before+1,'reward');
  for(const z0 of [-2,-10,-18]){
   const pool=chemicalAt(x,z0);
   check(pool&&pool.w>=10,'spill');
  }
  saveWorld();reset();check(loadWorld()&&annex()===s&&p.x===x&&p.z===-22,'reload');
  move(x,z);check(interactSite()&&p.x===s.x&&p.z===s.z+3,'return');
 }
 move(66,137);p.vx=p.vz=50;moveBody(.05);check(p.x===67&&p.z===138,'expanded edge');
 saveWorld();reset();check(loadWorld()&&p.z===138,'expanded save');
 const key='ebm-blackwater-03-survival',old=JSON.parse(localStorage.getItem(key));
 delete old.expanded;
 old.structures=old.structures.filter(q=>!additions.some(b=>b.name===q.plot));
 old.structures[0].n=0;
 old.pickups=old.pickups.filter(b=>b.x<100&&!additions.some(q=>q.x===b.x&&q.z===b.z));
 localStorage.setItem(key,JSON.stringify(old));
 check(loadWorld()&&!structures[0].n&&structures.length===initialStructures.length,'migration');
 for(const pool of pools){
  zoneEntry=annexes.find(s=>Math.abs(s.to[0]-pool.x)<11)?.kind||'lab';
  move(pool.x,pool.z);unstick();check(dryFooting(p.x,p.z)&&!blocked(p.x,p.z,p.y),'pool recovery');
 }
 zoneEntry='lab';move(0,-19);saveWorld();reset();loadWorld();check(p.y>.17&&p.z===-19,'island');
 move(-5,-2);dispatchEvent(new KeyboardEvent('keydown',{code:'KeyR'}));check(dryFooting(p.x,p.z),'keyboard escape');
 reset();resetWorld();let wood=nodes.find(n=>n.type==='wood');move(wood.x,wood.z);gather();
 check(inv.wood===1&&level('wood')>1,'harvest');
 move(-13,36);claim();check(base.owned,'claim');deposit();check(store.wood===1,'storage');deposit(true);
 let q=structures[0];move(q.x,q.z);gather();check(q.n===2&&xp.demolition>0,'salvage');
 move(-13,36);inv.wood=20;inv.stone=20;placeBuild('floor');check(furniture.length===1,'build');
 dig();enterDungeon();check(underground,'dig');enterDungeon();
 saveWorld();rooms=0;check(loadWorld()&&rooms===1&&base.owned&&structures[0].n===2,'load');
 move(0,18);gather();check(p.z===8,'travel');move(-5,-2);update(.05);check(p.hp<100,'OZ');move(0,8);update(.01);check(p.hp===100&&p.bands>0,'heal');
 gather();check(p.z>14,'exit');move(30,69);gather();check(checkpoint,'quarry');
 move(enemy.x-1,enemy.z);lash();check(enemyHP<100,'lash');
 sandbox=true;damage(99);check(p.hp===100&&level('wood')===99&&pay({wood:999}),'sandbox');
 sandbox=false;resetWorld();reset();attackAt=-99;flash=0;noteUntil=0;
 }""")
 print('gameplay passed')
 ev("""()=>{
 const check=(v,m)=>{if(!v)throw Error(m+JSON.stringify(p))};
 for(const [x,z] of [[-3,7],[5,-33]]){
  reset();resetWorld();__ebm.move(x,z);enemyHP=0;
  grapple();check(grip,'no grip');
  for(let i=0;i<180;i++)update(.04);
  check(grip?.ready&&action()[0]==='Drop'&&p.vy===0,'hold');
  const held=[p.x,p.y,p.z];
  keys.KeyW=true;for(let i=0;i<30;i++)update(.04);keys={};
  check(held.every((v,i)=>v===[p.x,p.y,p.z][i]),'drift');
  grapple();update(.04);check(!grip&&p.vy<0,'drop');
  grapple();for(let i=0;i<30;i++)update(.04);
  bounce();for(let i=0;i<30;i++)update(.04);
  check(!grip&&onTier(),'climb');
 }
 reset();resetWorld();__ebm.move(-7,10);
 const walk=(dir,stop)=>{
  keys={[dir]:true};
  for(let i=0;i<360&&!stop();i++)update(.02);
  keys={};p.vx=p.vz=0;check(stop(),dir);
 };
 walk('KeyW',()=>p.z<=0);
 check(Math.abs(p.y-3.45)<.05,'first floor');
 walk('KeyA',()=>p.x<-11);walk('KeyD',()=>p.x>=-7);
 walk('KeyW',()=>p.z<=-12.25);
 check(Math.abs(p.y-6.9)<.05,'upper floor');
 walk('KeyD',()=>p.x>=7);
 check(Math.abs(p.y-6.9)<.05,'bridge');
 walk('KeyW',()=>p.z<=-21);
 check(Math.abs(p.y-3.45)<.05,'return stairs');
 reset();resetWorld()
 }""")
 print('grab and building traversal passed')
 ev("""()=>{
 reset();resetWorld();
 for(const b of plots){
  __ebm.move(b.x,b.z+2);keys.KeyW=true;
  for(let i=0;i<42;i++)update(.02);
  if(p.z>=b.z-1.6||blocked(b.x,b.z-1.25,0)||!blocked(b.x+2,b.z-1.25,0))throw Error('partition '+b.name);
  keys={};__ebm.move(b.x+2,b.z-2);cameraPose();
  if(!benchNearby())throw Error('bench '+b.name);
  useBench();if(base?.name!==b.name)throw Error('claim');
 }
 reset();resetWorld()
 }""")
 ev("""()=>{
 for(const b of labProps)if(!roomBlocked(b.x,b.z,b.y))throw Error('lab prop');
 for(const r of roomsAbove)if(roomBlocked(r.x,r.z,r.h))throw Error('door clearance');
 if(!obscures([4,2,0],[0,2,0],2,2,0,.1,3,5)||obscures([4,6,0],[0,6,0],2,2,0,.1,3,5))throw Error('camera cut');
 }""")
 print('building interiors passed')
 ev("""()=>{
 const ok=(v,m)=>{if(!v)throw Error(m)};
 for(const b of [...towers,...tiers.filter(t=>t.need)]){
  reset();resetWorld();p.bands=b.need-1;
  __ebm.move(b.x,b.z+6);
  pitch=-Math.atan2(b.h-.99,6);
  const pose=cameraPose();cameraMatrix=matmul(perspective(960/540),look(pose.eye,pose.target));
  const pt=project(b.x,b.h+.6,b.z);
  ok(pt&&pt.x>0&&pt.x<960&&pt.y>0&&pt.y<540,'view '+b.h);
  begin(pt.x,pt.y);charge=1;
  ok(route().bad.includes('NEED'),'early '+b.h+' '+JSON.stringify(route()));
  release();ok(!flight,'locked');
  if(!b.tower)continue;
  p.bands++;begin(pt.x,pt.y);charge=1;
  ok(!route().bad,'tower '+JSON.stringify(route()));
  release();for(let i=0;i<135;i++)update(.02);
  ok(p.y===b.h&&p.bands===b.need+1,'landing '+JSON.stringify(p));
  const rank=stage(),full=maxReach();damage(40);
  ok(maxReach()<full&&stage()===rank,'damage');
  saveWorld();reset();loadWorld();ok(stage()===rank&&p.y===b.h,'persistence');
 }
 reset();resetWorld();
 for(const n of [3,8,15]){
  while(p.bands<n){
   const b=pickups.find(b=>!b.taken&&b.cache==null);
   __ebm.move(b.x,b.z);update(.01);
  }
  ok(form().need===n,'growth '+n);
 }
 reset();resetWorld()
 }""")
 print('growth passed')
 ev("""()=>{
 const ok=(v,m)=>{if(!v)throw Error(m)};
 for(const start of [0,4]){
  reset();resetWorld();zoneEntry=start?'cave':'lab';__ebm.move(...sites[start?1:0].to);
  checkpoint=!!start;enemyHP=0;p.bands=start?8:3;
  for(const deck of tiers.slice(start,start?11:4)){
   const {x,z,h,id}=deck;
   const pose=cameraPose();
   cameraMatrix=matmul(perspective(960/540),look(pose.eye,pose.target));
   const pt=project(x,h+.6,z);
   ok(pt&&pt.x>0&&pt.x<960&&pt.y>0&&pt.y<540,'offscreen '+id+JSON.stringify(pt));
   begin(pt.x,pt.y);charge=1;
   const path=route();
   ok(!path.bad&&path.end===h,'path '+id+' '+JSON.stringify(path));
   release();for(let j=0;j<60;j++)update(.02);
   ok(onTier()?.id===deck.id&&p.hp===100,'arrival '+id);
   const count=p.bands;
   saveWorld();reset();loadWorld();update(.01);
   ok(onTier()?.id===deck.id&&p.bands===count,'reload '+id);
  }
  ok(start?inv.stone===21:inv.metal===12,'reward');
  keys.KeyW=true;for(let j=0;j<110;j++)update(.02);
  ok(p.y<.1,'descent '+start+' '+JSON.stringify(p));
 }
 reset();resetWorld();
 }""")
 print('11 tier links and reloads passed')
 ev("""()=>{
 const ok=(v,m)=>{if(!v)throw Error(m)};
 reset();resetWorld();render();
 bounce();let apex=0;
 for(let i=0;i<50;i++){update(.02);apex=Math.max(apex,p.y)}
 ok(apex<1.6&&apex>1,'bounce');
 const a=caches[0],pt=project(a.x,a.h+.7,a.z);
 begin(pt.x,pt.y);charge=1;
 ok(route().high&&!route().bad,'target '+JSON.stringify(route()));
 release();for(let i=0;i<75;i++)update(.02);
 ok(Math.abs(p.y-a.h)<.03&&inv.metal===3&&p.bands===1,'high cache '+JSON.stringify(p));
 saveWorld();reset();loadWorld();ok(p.y===a.h&&inv.metal===3,'high save');
 reset();resetWorld();__ebm.move(-12,44);render();
 const b=caches[5],roof=project(b.x,b.h+.65,b.z);
 begin(roof.x,roof.y);charge=1;ok(!route().bad&&route().high,'roof '+JSON.stringify(route()));
 release();for(let i=0;i<75;i++)update(.02);
 ok(Math.abs(p.y-b.h)<.03&&inv.metal===3,'roof landing');
 reset();resetWorld();render();
 }""")
 def shot(name,script):
  ev(script+';noteUntil=0;update(0);render()')
  page.screenshot(path=name+'.jpg',quality=92)
  assert ev('gl.getError()')==0
  print(name)
 for i,n in enumerate([0,3,8,15]):
  shot('stage'+str(i+1),'reset();resetWorld();p.bands='+str(n)+';p.face=Math.PI;pitch=.04')
 shot('tower','reset();p.bands=15;__ebm.move(0,69);yaw=-Math.PI/2;pitch=-1.31;render();begin();aimPoint=[-8,69,36,15];charge=1')
 ev('reset();resetWorld()')
 shot('aim','begin();aimPoint=[-3.15,22,3.7];charge=1')
 ev('reset();resetWorld()')
 shot('relay','__ebm.move(27,104);yaw=-.21;pitch=.12')
 for i,name in enumerate(['frost','echo','salt','signal']):
  shot(name,f"reset();resetWorld();const a{ i }=annexes[{i}];__ebm.move(a{i}.x,a{i}.z+3);interactSite();pitch=.18")
 ev('reset();resetWorld()')
 shot('surface','yaw=-.22')
 shot('character','p.face=Math.PI;yaw=0;pitch=.04')
 shot('night','worldTime=110;p.face=0')
 shot('lab','__ebm.move(3,6);yaw=-.36;pitch=.06')
 shot('stairs','__ebm.move(-6,11);yaw=-.08;pitch=.23')
 shot('holding','__ebm.move(-3,7);grapple();holdGrip(1);pitch=.18')
 ev('grip=null')
 shot('catwalk','p.bands=3;__ebm.move(-3,0);p.y=3.45;yaw=.32;pitch=.31')
 shot('vault','p.bands=8;__ebm.move(1,-47);p.y=6.9;yaw=-.32;pitch=.31')
 shot('cave','__ebm.move(-7,-50);yaw=.42;pitch=.12')
 shot('interior','__ebm.move(-13,36);yaw=.45;pitch=.38;worldTime=0')
 shot('workshop','__ebm.move(-13,35);pitch=.34;yaw=.28')
 shot('corner','__ebm.move(-16.3,39.2);yaw=1.25')
 shot('cabin','__ebm.move(-13,44);yaw=0;pitch=.09;worldTime=0')
 ev('quality=.8')
 print('fps',ev('''async()=>{let a=performance.now();for(let i=0;i<10;i++)await new Promise(requestAnimationFrame);return 10000/(performance.now()-a)}'''))
 page.close()
 page=b.new_page(viewport=dict(width=390,height=844),has_touch=True,is_mobile=True)
 ev=page.evaluate
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(url)
 if os.getenv("FAST_RENDER"): ev("quality=.42")
 page.tap('#start',timeout=6000)
 page.tap('#mini')
 assert ev('mapOn&&!playing')
 page.screenshot(path='phone-map.jpg')
 page.tap('#closeMap')
 ev("__ebm.move(-5,-2)")
 page.wait_for_function("smart.textContent==='Escape'")
 page.tap('#smart')
 assert ev('dryFooting(p.x,p.z)')
 page.tap('#menu')
 assert 'Carrying' in page.inner_text('#details')
 page.locator('#kitTabs [data-tab="controls"]').tap()
 page.get_by_text('Show all controls').tap()
 assert page.is_visible('#stretch')
 page.tap('#menu')
 page.locator('#kitTabs [data-tab="controls"]').tap()
 page.get_by_text('Use simple controls').tap()
 assert page.is_visible('#smart') and not page.is_visible('#stretch')
 assert ev('playing&&dryFooting(p.x,p.z)')
 ev("""()=>{
 reset();resetWorld();
 const move=__ebm.move;
 move(0,21);render();syncAction();
 if(lashTarget()){
  if(action()[0]!=='Attack')throw Error('attack unavailable at door');
 }else if(action()[0]||getComputedStyle(smart).display!=='none')throw Error('enter button visible');
 const beside=project(1.9,1.5,18);if(pick(beside.x,beside.y))throw Error('door bounds');
 const tap=project(0,1.5,18);pick(tap.x,tap.y)();
 if(action()[0]!=='Exit')throw Error('exit');
 move(0,-19);if(action()[0]!=='Grab')throw Error('grab');
 const tree=nodes.find(n=>n.type==='wood');
 move(tree.x,tree.z);action()[1]();if(!inv.wood)throw Error('gather');
 reset();resetWorld()
 }""")
 shot('portrait','pitch=.38')
 page.set_viewport_size(dict(width=844,height=390))
 shot('landscape','pitch=.38')
 assert page.is_visible('#bounce')
 page.tap('#buildQuick')
 assert page.get_by_text('Barricade',exact=False).first.is_visible()
 page.tap('#closePanel')
 # Pause heavy drawing for input timing while the simulation keeps running.
 ev('window.savedRender=render;render=()=>{}')
 page.wait_for_timeout(600)
 page.touchscreen.tap(325,175)
 page.touchscreen.tap(325,175)
 ev('render=window.savedRender')
 assert ev('p.vy>0||p.y>0'),'double tap'
 page.mouse.move(310,180)
 page.mouse.down()
 page.wait_for_function('charging')
 page.mouse.up()
 assert ev('!charging&&p.vy>0')
 shot('door','reset();__ebm.move(0,21)')
 pt=ev('project(0,1.5,18)')
 page.touchscreen.tap(pt['x']+30,pt['y'])
 page.wait_for_function('p.z===8')
 ev('reset();__ebm.move(-13,43);render()')
 pt=ev('project(-13,1.4,40)')
 page.mouse.click(pt['x'],pt['y'])
 page.wait_for_function('p.z===39')
 page.mouse.move(280,170)
 page.mouse.down()
 page.mouse.move(380,170)
 page.wait_for_timeout(480)
 page.mouse.up()
 assert ev('yaw>.5&&!charging&&p.vy===0')
 assert not errors,errors
 ev("""()=>{
 const ok=(v,m)=>{if(!v)throw Error(m)};
 reset();__ebm.move(-13,36);pitch=.12;cameraPose();ok(arm>4.8,'door clearance');
 yaw=Math.PI;cameraPose();ok(arm>4.8&&cutZ===-1,'rear wall cutaway');
 for(let b of plots){
  __ebm.move(b.x-3.3,b.z+3.25);
  for(let i=0;i<16;i++){yaw=i*Math.PI/8;cameraPose();ok(interior===b&&arm>4.8,'interior orbit')}
 }
 __ebm.move(-13,30);yaw=0;cameraPose();ok(!interior&&arm<2,'outside collision');
 yaw=Math.PI;now+=.05;cameraPose();ok(arm>2&&arm<6.6,'smooth return');
 p.face=1.3;centerView();ok(yaw===1.3&&pitch===.38,'center');
 reset();reverseLook.checked=true;speedSelect.value='.65';
 }""")
 page.mouse.move(300,155)
 page.mouse.down()
 page.mouse.move(400,160)
 page.mouse.up()
 assert ev('yaw<-.3&&yaw>-.4&&pitch>.38')
 page.tap('#menu')
 page.locator('#kitTabs [data-tab="controls"]').tap()
 page.tap('#centerView')
 assert ev('playing&&yaw===p.face')
 ev('reverseLook.checked=false;speedSelect.value="1"')
 c=page.context.new_cdp_session(page)
 for width,height in [(390,844),(844,390)]:
  page.set_viewport_size(dict(width=width,height=height))
  ev('reset();render()')
  # Explicit input times distinguish a 90 ms swipe from a hold on slow software GL.
  ts=time.time()
  c.send('Input.dispatchTouchEvent',dict(timestamp=ts,type='touchStart',touchPoints=[dict(x=180,y=180)]))
  c.send('Input.dispatchTouchEvent',dict(timestamp=ts+.09,type='touchMove',touchPoints=[dict(x=260,y=180)]))
  c.send('Input.dispatchTouchEvent',dict(timestamp=ts+.12,type='touchEnd',touchPoints=[]))
  assert ev('yaw>.4&&yaw<.45&&!charging&&p.vy===0')
 assert not errors,errors
 ev('reset();resetWorld();render()')
 pt=ev('project(-3.15,4.35,22)')
 c.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=390,y=160)]))
 page.wait_for_function('charging')
 c.send('Input.dispatchTouchEvent',dict(type='touchMove',touchPoints=[dict(x=pt["x"],y=pt["y"])]))
 page.wait_for_function('route().high && !route().bad')
 c.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
 page.wait_for_function('!flight && inv.metal===3')
 assert ev('p.y===3.7&&yaw===0')
 shot('platform','pitch=.52')
 for i in [0,4]:
  ev('reset();resetWorld();__ebm.move(...sites['+str(int(i>0))+'].to);enemyHP=0;render()')
  pt=ev('()=>{let b=tiers['+str(i)+'];return project(b.x,b.h+.6,b.z)}')
  c.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=pt["x"],y=pt["y"])]))
  page.wait_for_function('charging && route().high && !route().bad')
  c.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
  page.wait_for_function('onTier()?.id==='+str(i))
  print('touch landing',i)
 assert not errors,errors
 print('gestures and camera passed')
 ev('reset();resetWorld();p.bands=15;__ebm.move(0,69);yaw=-Math.PI/2;pitch=-1.31;render()')
 pt=ev('project(-8,35.68,69)')
 c.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=pt["x"],y=pt["y"])]))
 page.wait_for_function('charging&&route().end===36&&!route().bad')
 c.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
 page.wait_for_function('p.y===36&&!flight',timeout=60000)
 assert ev('p.bands===16&&stage()===3')
 shot('summit','pitch=1.14')
 print('touch tower passed')
 ev('reset();resetWorld();__ebm.move(-3,5);render()')
 page.wait_for_function("smart.textContent==='Grab'")
 page.tap('#smart')
 page.wait_for_function('grip?.ready')
 assert ev("smart.textContent==='Drop'")
 page.tap('#smart')
 assert ev('!grip')
 print('touch hold and release passed')
 b.close()
