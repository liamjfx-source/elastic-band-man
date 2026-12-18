#!/usr/bin/env python3
"""Real Chromium touch: simple Jump tap, drag/aim, cancellation and Bay 2 roof."""
import os
import sys
from playwright.sync_api import sync_playwright

W, H = map(int, sys.argv[1:3])
URL = os.environ['GAME_URL']
with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.environ.get('CHROME_PATH'),
        args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    ctx = browser.new_context(viewport={'width': W, 'height': H}, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script("""const raf=requestAnimationFrame.bind(window);
      window.requestAnimationFrame=cb=>cb.name==='tick'?0:raf(cb);""")
    page.goto(URL + '?test', wait_until='domcontentloaded', timeout=90000)
    keys = ['ebm-blackwater-03-survival', 'ebm-blackwater-03-sandbox']
    page.evaluate("(keys) => keys.forEach((k,i)=>localStorage.setItem(k,JSON.stringify({v:3,test:i})))", keys)
    snapshots = page.evaluate("(keys) => keys.map(k=>localStorage.getItem(k))", keys)
    page.tap('#trainingLaunch')
    page.evaluate("""() => {
      __ebm.step(.05); __bwTut.frame();
      // Skip only the earlier unrelated room. Do not complete Bay 2 predicates with test hooks.
      for(let i=0;i<6;i++) __bwTut.skipStep();
      __ebm.step(.05); render(); __bwTut.frame();
    }""")
    assert page.evaluate("simple&&__bwTut.engine.current()?.id==='b2-jump'")
    page.tap('#bounce')
    assert page.evaluate("p.vy") > 6, 'a normal touch tap must still jump'
    page.evaluate("() => {for(let i=0;i<27;i++){__ebm.step(.05);__bwTut.frame()}}")
    assert page.evaluate("__bwTut.engine.current()?.id") == 'b2-stretch', page.evaluate("__bwTut.engine.current()?.id")
    roof = page.evaluate("""() => {
      const roof=BW_FAC_DECKS.find(d=>d.id==='b2-roof');
      // Set up a camera looking at the target; do not write aim or launch state.
      yaw=Math.atan2(roof.x-p.x,p.z-roof.z);pitch=.20;render();
      const q=project(roof.x,roof.h+.60,roof.z);
      return {...q, hit:document.elementFromPoint(q.x,q.y)?.id};
    }""")
    assert roof['hit'] == 'game', roof
    cdp = ctx.new_cdp_session(page)
    def touch(kind, xy=None):
        cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': []
                 if xy is None else [{'x': xy[0], 'y': xy[1], 'id': 1}]})
    b = page.locator('#bounce').bounding_box()
    jump = (b['x'] + b['width']/2, b['y'] + b['height']/2)
    target = (roof['x'], roof['y'])
    touch('touchStart', jump)
    page.wait_for_function("charging")
    touch('touchMove', target)
    page.wait_for_timeout(90)
    assert page.evaluate("aimPoint?.[2]>3"), page.evaluate("aimPoint")
    touch('touchCancel')
    assert page.evaluate("!charging&&!flight"), 'an interrupted gesture must not launch'
    touch('touchStart', jump)
    page.wait_for_function("charging")
    assert page.locator('#bounce').inner_text() == 'Slide to aim'
    touch('touchMove', target)
    page.wait_for_timeout(90)
    assert page.evaluate("aimPoint?.[2]>3"), page.evaluate("aimPoint")
    page.wait_for_timeout(1275)
    page.evaluate("__ebm.step(.05)")
    assert page.evaluate("!route().bad&&route().end>3"), page.evaluate("route()")
    touch('touchEnd')
    assert page.evaluate("!!flight&&flight.end>3.0"), 'lift should launch the aimed route'
    page.evaluate("() => {for(let i=0;i<32;i++){__ebm.step(.05);__bwTut.frame()}}")
    assert page.evaluate("__bwTut.engine.current()?.id") == 'b2-grab'
    assert page.evaluate("(keys)=>keys.map(k=>localStorage.getItem(k))", keys) == snapshots
    assert not errors, errors
    assert page.evaluate("gl.getError()") == 0
    browser.close()
print(f'PASS {W}x{H}: Simple touch jump, hold, aim, cancel, launch, roof objective and exact saves')
