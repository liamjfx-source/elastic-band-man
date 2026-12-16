"""Smoke test the standalone game on phone and desktop layouts."""
import os,shutil
from playwright.sync_api import sync_playwright
url=os.environ.get("GAME_URL","http://127.0.0.1:3000/")+"?test"
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 page=b.new_page(viewport=dict(width=390,height=844),has_touch=True,is_mobile=True)
 errors=[]
 page.on('pageerror',lambda e: errors.append(str(e)))
 page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 page.add_init_script("""const raf=window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame=cb=>cb.name==='tick'?0:raf(cb)""")
 page.goto(url)
 assert not errors,errors
 ev=page.evaluate
 page.set_default_timeout(10000)
 page.tap('#start')
 assert ev('playing')
 ev('quality=.72;now=15;update(.01);render()')
 assert not errors,errors
 for name,w,h in [('portrait',390,844),('landscape',844,390)]:
  page.set_viewport_size(dict(width=w,height=h))
  ev('now+=1;update(.01);render()')
  page.screenshot(path=name+'.jpg')
  page.tap('#menu')
  assert ev("!playing&&$('panel').style.display==='flex'")
  page.screenshot(path='kit-'+name+'.jpg')
  page.tap('[data-tab=base]')
  assert page.get_by_text('Store supplies').is_visible()
  page.tap('[data-tab=controls]')
  assert page.is_visible('#speed')
  page.tap('#closePanel')
  page.tap('#buildQuick')
  assert page.get_by_text('Barricade',exact=False).first.is_visible()
  page.tap('#closePanel')
  page.tap('#mini')
  assert ev('mapOn')
  page.tap('#closeMap')
  page.tap('#bounce')
  assert ev('p.vy>0')
  ev("p.vy=0")
  assert ev('gl.getError()===0')
  print(name,'passed',flush=True)
 ev("reset();__ebm.move(-3,5);update(.01);syncAction()")
 page.tap('#smart')
 ev('holdGrip(1);syncAction()')
 assert ev("grip.ready&&bounceButton.textContent==='Climb'")
 page.tap('#bounce')
 assert ev("!!flight")
 page.keyboard.press('b')
 ev('reset()')
 page.keyboard.press('b')
 assert ev("!playing")
 page.keyboard.press('Escape')
 assert ev('playing')
 assert not errors,errors
 print('grab, climb and shortcuts passed')
