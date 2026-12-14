"""Run against the same loopback server as check.py."""
from playwright.sync_api import sync_playwright
import os,shutil
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 page=b.new_page(viewport=dict(width=390,height=844),has_touch=True,is_mobile=True)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(os.environ.get('GAME_URL','http://127.0.0.1:3000/')+'?test')
 page.tap('#start')
 c=page.context.new_cdp_session(page)
 ev=page.evaluate
 def send(kind,*xs):
  c.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[dict(x=x,y=176,id=i+1) for i,x in enumerate(xs)]))
 for width,height in [(390,844),(844,390)]:
  page.set_viewport_size(dict(width=width,height=height))
  ev('reset();centerView();__ebm.move(0,21);render()')
  x=width/2
  send('Start',x-42)
  page.wait_for_function('charging')
  send('Start',x-42,x+42)
  send('Move',x-91,x+91)
  assert ev('zoom===1.85&&!charging&&!flight')
  ev('render()')
  assert ev('cameraMatrix.length===16&&gl.getError()===0')
  if width==844: page.screenshot(path='zoom-in.jpg',quality=90)
  send('Move',x-22,x+22)
  send('End')
  page.wait_for_timeout(550)
  assert ev('zoom===.72&&p.z===21&&p.y===0&&!charging&&!flight&&yaw===0&&!drag&&!pinch&&!sceneTouches.size')
  assert ev("JSON.parse(localStorage.getItem('ebm-camera')).zoom===.72")
  if width==844: page.screenshot(path='zoom-out.jpg',quality=90)
  ev('centerView()')
  assert ev('zoom===1')
  print('pinch passed',width,height)
 assert not errors,errors
 b.close()
