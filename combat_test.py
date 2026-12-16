"""Exercise combat deterministically using the game's real update and input handlers."""
import os
import shutil

from playwright.sync_api import sync_playwright

URL = os.environ.get("GAME_URL", "http://127.0.0.1:3000/") + "?test"

# Use a fresh game for each encounter. On the road there are no environmental
# hazards or pickups, so an integrity change must be caused by the chosen foe.
FIXTURES = """() => {
  const check = (value, message) => { if (!value) throw Error(message) };
  function start(free=false) {
    sandbox=free;
    reset(); resetWorld(); playing=true; now=10;
  }
  function steps(n) {
    let warned=false;
    for (let i=0; i<n && playing; ++i) {
      now+=.05;
      update(.05);
      if (hostiles.some(e=>e.hp>0 && e.wind>0)) warned=true;
    }
    return warned;
  }
  function arena(kind, free=false, nightOnly=false) {
    start(free);
    const foe=hostiles.find(e=>e.area==='surface' && e.kind===kind && (!nightOnly || e.night));
    check(foe, 'missing surface '+kind);
    for (const e of hostiles) if (e!==foe) e.hp=0;
    if (foe.night) worldTime=110;
    __ebm.move(0,52);
    Object.assign(foe,{x:0,y:0,z:50.7,hx:0,hz:50.7});
    return foe;
  }
  window.combatTest={start,steps,arena,check};
}"""

CASES = """() => {
  const {start,steps,arena,check}=combatTest;
  start();
  const count=hostiles.length;
  check(new Set(hostiles.map(e=>e.id)).size===count, 'duplicate enemy ID');
  for(const e of hostiles){
    zoneEntry=e.area;
    worldTime=e.night?110:0;
    __ebm.move(e.x,e.z);
    p.y=e.y;
    check(!blocked(e.x,e.z,e.y),e.id+' inside wall');
    check(!protectedPlayer(),e.id+' inside safe zone');
    check(e.y ? topAt(e.x,e.z)===e.y : !chemicalAt(e.x,e.z),e.id+' invalid floor');
    let clear=false;
    for(let i=0;i<16;i++){
      p.x=e.x+1.4*Math.sin(i*Math.PI/8);
      p.z=e.z+1.4*Math.cos(i*Math.PI/8);
      if(!blocked(p.x,p.z,p.y)&&lashTarget()===e){clear=true;break}
    }
    check(clear,e.id+' unreachable');
  }
  start();
  steps(200);
  check(p.hp===100,'damage on starting road');
  worldTime=110;
  steps(200);
  check(p.hp===100,'night damage at spawn');
  for (const kind of ['doctor','crawler','wraith']) {
    arena(kind);
    check(steps(100),kind+' did not telegraph an attack');
    check(p.hp<100,kind+' did not inflict damage');
    const dodge=arena(kind);
    steps(1);
    check(dodge.wind>0,kind+' missing warning');
    steps(Math.round(species[kind].wind/.05)-6);
    bounce();steps(8);
    check(p.hp===100,kind+' hit a well-timed Bounce');
    const stop=arena(kind);
    steps(1);lash();
    check(stop.wind===0,kind+' failed to interrupt');
  }
  const splash=arena('doctor');
  splash.z=46;
  steps(14);
  check(splash.wind>0 && splash.goal.z===52,'no fixed ranged target');
  keys.KeyD=true;steps(18);
  check(p.hp===100,'damage outside splash');
  const guard=arena('doctor');
  __ebm.move(-13,38);
  guard.x=-13;guard.z=39;
  claim();steps(100);
  check(base && p.hp===100 && !guard.alert,'claimed base protection');
  // Approach a scientist at its actual location, with all other enemies intact.
  start();
  const scientist=hostiles.find(e=>e.area==='surface' && e.kind==='doctor' && !e.night);
  check(scientist,'no daytime scientist');
  const nearby=[1,-1].find(s=>!blocked(scientist.x,scientist.z+s*1.2,scientist.y));
  check(nearby,'no open approach to scientist');
  __ebm.move(scientist.x,scientist.z+nearby*1.2);
  p.y=scientist.y;
  const full=scientist.hp;
  steps(1); lash();
  check(scientist.hp<full,'lash at natural spawn');

  start();
  const boss=hostiles.find(e=>e.area==='annex3' && e.kind==='director');
  check(boss,'missing director');
  zoneEntry=boss.area;
  __ebm.move(boss.x,boss.z+1.1);
  p.y=boss.y;
  const hp=boss.hp;
  steps(1); lash();
  check(boss.hp<hp,'director unreachable');
  boss.hp=75;
  steps(16);
  check(boss.wind>0,'director missing second phase');
  lash();
  check(boss.wind>0,'second phase interrupted');
  steps(22);
  check(p.hp<100,'director attack did no damage');
  const reward=inv.metal;
  for(let i=0;i<3 && boss.hp>0;i++){steps(13);lash()}
  check(boss.hp===0 && inv.metal===reward+10,'director reward');

  const night=arena('wraith',false,true);
  worldTime=0;
  const before=night.hp;
  steps(100); lash();
  check(p.hp===100 && night.hp===before,'night enemy active in daylight');
  worldTime=110;
  steps(100);
  check(p.hp<100,'night enemy failed to wake');

  arena('crawler',true);
  steps(100);
  check(p.hp===100,'sandbox damage');
  for (const kind of ['doctor','crawler','wraith']) {
    const foe=arena(kind);
    const hp=foe.hp;
    // Adjacent wall pieces have the same size and collision as placeBuild('wall').
    for (let x=-14;x<=14;x+=2)
      structures.push({x,z:51.35,w:2,d:.35,h:2.8,kind:'wall',n:3,mat:'wood',plot:plots[0].name});
    steps(1); lash();
    check(foe.hp===hp,kind+' lashed through a wall');
    steps(100);
    check(p.hp===100 && foe.z<51.35,kind+' moved or attacked through a wall');
  }

  const foe=arena('crawler'), id=foe.id;
  const other=hostiles.find(e=>e!==foe && e.area==='surface' && !e.night);
  Object.assign(other,{x:2,y:0,z:52,hp:100});
  const initial=foe.hp;
  lash();
  check(foe.hp<initial && other.hp===100,'lash did not target nearest enemy');
  other.hp=0;
  for (let i=0;i<8 && foe.hp>0;i++) {
    steps(13);
    __ebm.move(foe.x,foe.z+1.3);
    lash();
  }
  check(foe.hp===0,'crawler survived repeated hits');
  saveWorld(); start();
  check(loadWorld(),'combat save failed to load');
  check(hostiles.find(e=>e.id===id)?.hp===0,'defeated enemy revived on reload');
  const key='ebm-blackwater-03-survival';
  const save=JSON.parse(localStorage.getItem(key));
  delete save.foeHealth;
  localStorage.setItem(key,JSON.stringify(save));
  start();
  check(loadWorld()&&hostiles.every(e=>e.hp===species[e.kind].hp),'previous save migration');
  const fatal=arena('wraith');
  p.hp=1;
  steps(40);
  check(!playing && dead && p.hp===0,'fatal damage');
  return count;
}"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=shutil.which('chromium'),
        args=['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
    )
    page = browser.new_page(viewport=dict(width=390, height=844), has_touch=True, is_mobile=True)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    page.add_init_script("""const raf=window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame=cb=>cb.name==='tick'?0:raf(cb)""")
    page.goto(URL)
    page.tap('#start')
    assert not errors, errors
    page.evaluate(FIXTURES)
    count = page.evaluate(CASES)
    page.tap('#start')
    assert page.evaluate("playing && !dead && p.hp===100 && protectedPlayer()"), 'safe respawn'
    print(count, 'hostiles, damage, shelter, night, sandbox and reload passed', flush=True)
    for w, h, control in [(390, 844, 'touch'), (844, 390, 'touch'), (960, 540, 'keyboard')]:
        page.set_viewport_size(dict(width=w, height=h))
        page.evaluate("""() => {
            const e=combatTest.arena('doctor');
            yaw=-.43;pitch=.31;quality=.86;
            combatTest.steps(8);noteUntil=0;update(0);render();
            combatTest.before=e.hp; combatTest.foe=e;
        }""")
        if control == 'touch':
            page.screenshot(path=f'encounter-{w}.jpg',quality=92)
            assert 'Attack' in page.inner_text('#smart')
            page.tap('#smart')
        else:
            page.keyboard.press('x')
        assert page.evaluate("combatTest.foe.hp < combatTest.before"), control
        if control == 'touch':
            rect = page.locator('#smart').bounding_box()
            client = page.context.new_cdp_session(page)
            client.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[
                dict(x=rect['x']+rect['width']/2,y=rect['y']+rect['height']/2)]))
            page.evaluate('combatTest.steps(27)')
            client.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
            assert page.evaluate('combatTest.foe.hp===0 && attackPointer===null')
            client.detach()
        assert page.evaluate("gl.getError()===0")
        assert not errors, errors
        print(control, w, h, 'passed', flush=True)
    browser.close()
