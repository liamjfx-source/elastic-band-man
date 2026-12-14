from playwright.sync_api import sync_playwright
import os, shutil
url=os.environ.get("GAME_URL","http://127.0.0.1:3000/")+"?test"
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 page=b.new_page(viewport=dict(width=960,height=540),has_touch=False)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on("console",lambda m:print(m.text[:180]) if m.type in ['error','warning'] else None)
 ev=page.evaluate
 page.goto(url)
 page.set_default_timeout(20000)
 page.click('#start')
 page.keyboard.down('w')
 page.wait_for_function('p.z<29.98')
 page.keyboard.up('w')
 ev("""()=>{
 const check=(v,m)=>{if(!v)throw Error(m)}, move=__ebm.move;
 reset();move(-1,-36.65);update(.05);
 check(Math.abs(p.z+36.77)<.001&&Math.abs(p.hp-99.05)<.001,'single current');
 saveWorld();reset();check(loadWorld()&&dryFooting(p.x,p.z)&&p.hp===99.05,'dry reload');
 for(const pool of pools){
  move(pool.x,pool.z);unstick();check(dryFooting(p.x,p.z)&&!blocked(p.x,p.z,p.y),'pool recovery');
 }
 move(0,-19);saveWorld();reset();loadWorld();check(p.y>.17&&p.z===-19,'island');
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
 def shot(name,script):
  ev(script+';noteUntil=0;update(0);render()')
  page.screenshot(path=name+'.jpg',quality=92)
  assert ev('gl.getError()')==0
  print(name)
 shot('surface','yaw=-.22')
 shot('character','p.face=Math.PI;yaw=0;pitch=.04')
 shot('night','worldTime=110;p.face=0')
 shot('lab','__ebm.move(3,6);yaw=-.36;pitch=.06')
 shot('cave','__ebm.move(-7,-50);yaw=.42;pitch=.12')
 shot('cabin','__ebm.move(-13,44);yaw=0;pitch=.09;worldTime=0')
 ev('quality=.8')
 print('fps',ev('''async()=>{let a=performance.now();for(let i=0;i<10;i++)await new Promise(requestAnimationFrame);return 10000/(performance.now()-a)}'''))
 page.close()
 page=b.new_page(viewport=dict(width=390,height=844),has_touch=True,is_mobile=True)
 ev=page.evaluate
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(url)
 page.tap('#start',timeout=6000)
 ev("__ebm.move(-5,-2)")
 page.wait_for_function("smart.textContent==='Escape'")
 page.tap('#smart')
 assert ev('dryFooting(p.x,p.z)')
 page.tap('#menu')
 assert 'Carrying' in page.inner_text('#details')
 page.get_by_text('Show all controls').tap()
 assert page.is_visible('#stretch')
 page.tap('#menu')
 page.get_by_text('Use simple controls').tap()
 assert page.is_visible('#smart') and not page.is_visible('#stretch')
 assert ev('playing&&dryFooting(p.x,p.z)')
 ev("""()=>{
 reset();resetWorld();
 const move=__ebm.move;
 move(0,18);if(action()[0]!=='Enter')throw Error('enter');action()[1]();
 if(action()[0]!=='Exit')throw Error('exit');
 move(0,-19);if(action()[0]!=='Grab')throw Error('grab');
 const tree=nodes.find(n=>n.type==='wood');
 move(tree.x,tree.z);action()[1]();if(!inv.wood)throw Error('gather');
 reset();resetWorld()
 }""")
 shot('portrait','pitch=.13')
 page.set_viewport_size(dict(width=844,height=390))
 shot('landscape','pitch=.13')
 assert not page.is_visible('#jump')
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
 ev('reset();__ebm.move(0,21);render()')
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
 yaw=Math.PI;cameraPose();ok(arm>3&&arm<4,'rear wall');
 yaw=0;now+=.05;cameraPose();ok(arm>4&&arm<5.15,'smooth return');
 p.face=1.3;centerView();ok(yaw===1.3&&pitch===.24,'center');
 reset();reverseLook.checked=true;speedSelect.value='.65';
 }""")
 page.mouse.move(300,155)
 page.mouse.down()
 page.mouse.move(400,160)
 page.mouse.up()
 assert ev('yaw<-.3&&yaw>-.4&&pitch>.24')
 page.tap('#menu')
 page.tap('#centerView')
 assert ev('playing&&yaw===p.face')
 ev('reverseLook.checked=false;speedSelect.value="1"')
 c=page.context.new_cdp_session(page)
 for width,height in [(390,844),(844,390)]:
  page.set_viewport_size(dict(width=width,height=height))
  ev('reset();render()')
  c.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[dict(x=180,y=180)]))
  page.wait_for_timeout(420)
  c.send('Input.dispatchTouchEvent',dict(type='touchMove',touchPoints=[dict(x=260,y=180)]))
  c.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
  assert ev('yaw>.4&&yaw<.45&&!charging&&p.vy===0')
 assert not errors,errors
 print('gestures and camera passed')
 b.close()
