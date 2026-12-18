#!/usr/bin/env python3
"""BW-TUT-07 browser proof: Bay 5 claim/build on assembled docs/Blackwater.html?test."""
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
    page.evaluate("() => { __ebm.step(0.05); if (typeof render === 'function') render(0.05); __bwTut.frame(); }")
    check('T1-enter', page.evaluate("() => __ebm.training.state.active && __bwTut.engine.current()?.id === 'b1-look'"), 'entered training')

    page.evaluate("() => { for (let i = 0; i < 24; i++) __bwTut.skipStep(); __ebm.step(0.05); __bwTut.frame(); }")
    bay5 = page.evaluate("""() => ({
      step: __bwTut.engine.current()?.id,
      bay: __bwTut.facility.bay,
      hut: plots.some(a => a.bwFac && a.name === 'TRAINING HUT'),
      wood: inv.wood,
    })""")
    check('T2-bay5', bay5['step'] == 'b5-claim' and bay5['bay'] == 5 and bay5['hut'] and bay5['wood'] >= 12,
          'Bay 5 claim with hut + stock: ' + json.dumps(bay5))

    claim = page.evaluate("""() => {
      const a = BW_FAC_PLOT;
      p.x = a.x; p.z = a.z; p.y = 0;
      claim(); __ebm.step(0.05); __bwTut.frame();
      return { step: __bwTut.engine.current()?.id, owned: !!(base && base.owned && base.bwFac) };
    }""")
    check('T3-claim', claim['step'] == 'b5-build' and claim['owned'], 'claim hut: ' + json.dumps(claim))

    plan = page.evaluate("""() => {
      openPlanner('wall'); __ebm.step(0.05); __bwTut.frame();
      return { step: __bwTut.engine.current()?.id, planning: !!blueprint };
    }""")
    check('T4-plan', plan['step'] == 'b5-wall' and plan['planning'], 'open Build: ' + json.dumps(plan))

    wall = page.evaluate("""() => {
      const ok = placeBuild('wall', { x: 2.2, z: 400 }, 0);
      __ebm.step(0.05); __bwTut.frame();
      return {
        ok,
        step: __bwTut.engine.current()?.id,
        walls: structures.filter(s => s.bwFac && s.kind === 'wall').length,
        blocked: bwFacilityBlocked(2.2, 400, 1),
      };
    }""")
    check('T5-wall', wall['ok'] and wall['step'] == 'b5-store' and wall['walls'] >= 1 and wall['blocked'],
          'place wall: ' + json.dumps(wall))

    store = page.evaluate("""() => {
      if (blueprint) closePlanner();
      deposit(); __ebm.step(0.05); __bwTut.frame();
      return { step: __bwTut.engine.current()?.id, stored: store.wood > 0 };
    }""")
    check('T6-store', store['step'] == 'b5-hatch' and store['stored'], 'store supplies: ' + json.dumps(store))

    hatch = page.evaluate("""() => {
      const a = BW_FAC_ANCHORS['b5-hatch'];
      p.x = a.x; p.z = a.z; __ebm.step(0.05); __bwTut.frame();
      return __bwTut.engine.current()?.id;
    }""")
    check('T7-hatch', hatch == 'b5-gate', 'hatch → gate (' + str(hatch) + ')')

    gate = page.evaluate("""() => {
      const a = BW_FAC_ANCHORS['gate-5'];
      p.x = a.x; p.z = a.z; __ebm.step(0.05); __bwTut.frame();
      return { step: __bwTut.engine.current()?.id, bay: __bwTut.facility.bay };
    }""")
    check('T8-gate', gate['step'] == 'b6-console' and gate['bay'] == 6, 'gate-5 → Bay 6: ' + json.dumps(gate))

    saves = page.evaluate("""(pre) => {
      const now = JSON.stringify([localStorage.getItem('ebm-blackwater-03-survival'), localStorage.getItem('ebm-blackwater-03-sandbox')]);
      return { identical: now === pre, training: !!localStorage.getItem('ebm-blackwater-03-training') };
    }""", pre)
    check('T9-saves', saves['identical'] and saves['training'], 'main saves byte-identical')

    if SHOT:
        Path(SHOT).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=f'{SHOT}/bw_tut_07_{W}x{H}.png')

    bad = [e for e in errors + console_err if 'AbortError' not in e and 'play()' not in e]
    check('T10-console', len(bad) == 0, 'no page/console errors (' + '; '.join(bad[:3]) + ')')
    browser.close()

print(f'BW-TUT-07 browser {W}x{H}: {pass_n} passed, {fail_n} failed')
sys.exit(1 if fail_n else 0)
