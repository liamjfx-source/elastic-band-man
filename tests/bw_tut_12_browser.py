#!/usr/bin/env python3
"""BW-TUT-12 browser proof: finale + Enter Blackwater on assembled docs/Blackwater.html?test."""
import json, os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = os.environ.get('GAME_URL', 'http://127.0.0.1:3525/docs/Blackwater.html')
W = int(sys.argv[1]) if len(sys.argv) > 1 else 390
H = int(sys.argv[2]) if len(sys.argv) > 2 else 844
SHOT = os.environ.get('SHOT_DIR', '')
pass_n = fail_n = 0

def check(i, ok, msg):
    global pass_n, fail_n
    if ok: pass_n += 1
    else: fail_n += 1
    print(('PASS ' if ok else 'FAIL ') + i + ' ' + msg)

with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.environ.get('CHROME_PATH') or None,
        args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
    )
    ctx = browser.new_context(viewport={'width': W, 'height': H}, has_touch=True, is_mobile=True)
    page = ctx.new_page()
    errors, console_err = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: console_err.append(m.text) if m.type == 'error' else None)
    page.add_init_script("const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>cb.name==='tick'?0:raf(cb);")
    page.goto(URL + '?test', wait_until='domcontentloaded', timeout=90000)
    page.wait_for_selector('#start', timeout=90000)
    page.wait_for_function("!!document.getElementById('trainingLaunch') && !!window.__ebm && !!window.__bwTut", timeout=90000)

    pre = page.evaluate("""() => {
      const s = JSON.stringify({ v: 3, p: { x: 10, z: 32, hp: 91, bands: 7 }, story: { step: 1 } });
      const b = JSON.stringify({ v: 3, sandbox: true, p: { x: -4, z: 18, hp: 100, bands: 2 } });
      localStorage.setItem('ebm-blackwater-03-survival', s);
      localStorage.setItem('ebm-blackwater-03-sandbox', b);
      return JSON.stringify([localStorage.getItem('ebm-blackwater-03-survival'), localStorage.getItem('ebm-blackwater-03-sandbox')]);
    }""")

    page.click('#trainingLaunch')
    page.evaluate("""() => {
      __ebm.step(0.05); __bwTut.frame();
      for (let i = 0; i < 50; i++) __bwTut.skipStep();
      __ebm.step(0.05); __bwTut.frame();
    }""")
    start = page.evaluate("""() => __bwTut.engine.current()?.id""")
    check('T1-finale', start == 'b6-finale-bounce', 'at finale bounce (' + str(start) + ')')

    finale = page.evaluate("""() => {
      p.y = 1.2; __ebm.step(0.05); __bwTut.frame();
      p.y = 0; __ebm.step(0.05); __bwTut.frame();
      const afterBounce = __bwTut.engine.current()?.id;
      __bwTut.event('map-open'); __ebm.step(0.05); __bwTut.frame();
      const afterMap = __bwTut.engine.current()?.id;
      const e = BW_FAC_ANCHORS['exit'];
      p.x = e.x; p.z = e.z; __ebm.step(0.05); __bwTut.frame();
      const sheet = document.getElementById('bwTutSheet');
      const title = document.getElementById('bwTutSheetTitle');
      return {
        afterBounce, afterMap,
        status: __bwTut.engine.state.status,
        sheetOpen: sheet && !sheet.hidden,
        title: title ? title.textContent : '',
        enterBtn: !!document.getElementById('bwTutEnterComplete'),
      };
    }""")
    check('T2-challenge', finale['afterBounce'] == 'b6-finale-map' and finale['afterMap'] == 'b6-exit',
          'bounce+map: ' + json.dumps(finale))
    check('T3-complete', finale['status'] == 'complete' and finale['sheetOpen'] and finale['enterBtn']
          and 'Enter Blackwater' in finale['title'],
          'complete sheet: ' + json.dumps(finale))

    leave = page.evaluate("""(pre) => {
      const btn = document.getElementById('bwTutEnterComplete');
      if (btn) btn.click();
      const now = JSON.stringify([localStorage.getItem('ebm-blackwater-03-survival'), localStorage.getItem('ebm-blackwater-03-sandbox')]);
      return {
        identical: now === pre,
        trainingActive: !!(window.__ebm && window.__ebm.training && window.__ebm.training.state && window.__ebm.training.state.active),
        playing: !!playing,
        facilityOn: !!(typeof bwFacilityOn === 'function' && bwFacilityOn()),
        overlay: document.getElementById('overlay') && document.getElementById('overlay').style.display,
      };
    }""", pre)
    # Enter Blackwater with resume:true starts the existing save (overlay closes, playing).
    check('T4-enter', leave['identical'] and not leave['trainingActive'] and leave['playing'] and not leave['facilityOn'],
          'Enter Blackwater resumes Blackwater safely: ' + json.dumps(leave))

    if SHOT:
        Path(SHOT).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=f'{SHOT}/bw_tut_12_{W}x{H}.png')

    bad = [e for e in errors + console_err if 'AbortError' not in e and 'play()' not in e]
    check('T5-console', len(bad) == 0, 'no page/console errors (' + '; '.join(bad[:3]) + ')')
    browser.close()

print(f'BW-TUT-12 browser {W}x{H}: {pass_n} passed, {fail_n} failed')
sys.exit(1 if fail_n else 0)
