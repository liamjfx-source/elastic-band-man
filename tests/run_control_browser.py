"""Run button and existing keyboard/interaction regression in real Chromium."""
import os,shutil,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from regression import start_game

def state(pg):
  return pg.evaluate("""() => {
    const r=$('runToggle').getBoundingClientRect(),s=$('stick').getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
    const elems=['stick','bounce','smart','grapple','mini','menu','buildQuick'];
    return {width:r.width,height:r.height, gap:s.top-r.bottom,
      hit:document.elementFromPoint(x,y)?.id,
      overlaps:elems.filter(id=>{const e=$(id);if(!e||!e.checkVisibility())return false;const q=e.getBoundingClientRect();
        return Math.min(r.right,q.right)>Math.max(r.left,q.left)&&Math.min(r.bottom,q.bottom)>Math.max(r.top,q.top);})};
  }""")

setup="__ebm.move(0,36);p.y=p.vx=p.vy=p.vz=0;yaw=0;playing=true;now+=1;syncAction()"
step="for(let i=0;i<15;i++){now+=.04;update(.04)};({vz:p.vz,travel:36-p.z})"
def move(pg,cdp):
    pg.evaluate(setup)
    b=pg.locator('#stick').bounding_box()
    x,y=b['x']+b['width']/2,b['y']+b['height']/2
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
    cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y-36}]})
    assert pg.evaluate("joy[1]<-.96"),pg.evaluate('joy')
    result=pg.evaluate(step)
    cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    assert pg.evaluate("joy[0]===0&&joy[1]===0")
    return result

with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
  for w,h in [(390,844),(844,390)]:
    p=b.new_page(viewport={'width':w,'height':h},has_touch=True,is_mobile=True)
    errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
    start_game(p)
    run=p.get_by_role('button',name='Run',exact=True)
    assert run.get_attribute('aria-pressed')=='false'
    s=state(p)
    assert s['width']>=44 and s['height']>=44 and s['gap']>=6 and not s['overlaps'] and s['hit']=='runToggle',s
    c=p.context.new_cdp_session(p)
    walk=move(p,c)
    run.tap()
    assert run.get_attribute('aria-pressed')=='true' and p.evaluate("touchRun&&!charging&&!grip&&!flight"),p.evaluate("({touchRun,playing,charging,grip,flight})")
    sprint=move(p,c)
    assert 1.40<sprint['travel']/walk['travel']<1.46 and 1.40<sprint['vz']/walk['vz']<1.46,(walk,sprint)

    # With Run on, a hold on the actual Jump/Stretch button still starts Stretch.
    p.evaluate(setup)
    q=p.locator('#bounce').bounding_box()
    c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':q['x']+q['width']/2,'y':q['y']+q['height']/2}]})
    p.wait_for_function("charging && touchRun",timeout=3000)
    c.send('Input.dispatchTouchEvent',{'type':'touchCancel','touchPoints':[]})
    assert p.evaluate("!charging&&touchRun")
    # The modal must cover Run; a tap in that screen position cannot change it.
    q=run.bounding_box()
    p.tap('#menu')
    p.wait_for_function("$('panel').style.display==='flex'")
    e=p.evaluate("(q)=>document.elementFromPoint(q.x+q.width/2,q.y+q.height/2)?.id",q)
    assert e!='runToggle',e
    p.touchscreen.tap(q['x']+q['width']/2,q['y']+q['height']/2)
    assert run.get_attribute('aria-pressed')=='true'
    p.tap('#closePanel')
    assert run.get_attribute('aria-pressed')=='true'

    # Use existing real surface geometry to make sure Run doesn't consume Climb/Drop.
    p.evaluate("reset();resetWorld();playing=true;now+=1;__ebm.move(15,54);syncAction()")
    assert run.get_attribute('aria-pressed')=='false'
    run.tap()
    p.keyboard.press('f')
    assert p.evaluate("grip?.roof&&touchRun")
    p.evaluate("holdGrip(1);syncAction()")
    p.get_by_text('Let go',exact=True).tap()
    assert p.evaluate("!grip&&!flight&&touchRun")
    run.tap()
    assert run.get_attribute('aria-pressed')=='false'
    walk_again=move(p,c)
    assert walk==walk_again,(walk,walk_again)
    assert p.evaluate("render();gl.getError()===0") and not errors,errors
    assert p.get_by_text('Hold Shift while moving.',exact=True).count()==1
    print(f'{w}x{h}: Run button {s["width"]:.0f}×{s["height"]:.0f}px, {s["gap"]:.0f}px clear of joystick: real touch speed {sprint["travel"]/walk["travel"]:.3f}× walk; Stretch, menu, grab/drop and reset pass',flush=True)
    p.close()
  p=b.new_page(viewport={'width':960,'height':540})
  start_game(p)
  assert not p.locator('#runToggle').is_visible()
  def key_move(key=None):
      p.evaluate(setup)
      if key:p.keyboard.down(key)
      p.keyboard.down('w')
      v=p.evaluate(step)
      p.keyboard.up('w')
      if key:p.keyboard.up(key)
      return v
  walk=key_move()
  sl,sr=key_move('ShiftLeft'),key_move('ShiftRight')
  assert sl==sr and 1.40<sl['travel']/walk['travel']<1.46,(walk,sl,sr)
  assert key_move()==walk
  print(f'Desktop: both Shift keys use existing {sl["travel"]/walk["travel"]:.3f}× run speed; releasing Shift restores walk.',flush=True)
  b.close()
