#!/usr/bin/env python3
"""BW-TUT-08 browser proof: Bay 6 stations on assembled docs/Blackwater.html?test."""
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
    page.evaluate("() => { __ebm.step(0.05); __bwTut.frame(); for (let i = 0; i < 34; i++) __bwTut.skipStep(); __ebm.step(0.05); __bwTut.frame(); }")
    bay6 = page.evaluate("""() => ({
      step: __bwTut.engine.current()?.id,
      bay: __bwTut.facility.bay,
      hut: !!(base && base.bwFac),
      hammer: story.gear.hammer || 0,
      metal: inv.metal,
    })""")
    check('T1-bay6', bay6['step'] == 'b6-bench' and bay6['bay'] == 6 and bay6['hut'] and bay6['hammer'] >= 2 and bay6['metal'] >= 6,
          'Bay 6 seeded: ' + json.dumps(bay6))

    bench = page.evaluate("""() => {
      const a = BW_FAC_ANCHORS['b6-bench'];
      // Stand beside the pad so placeBuild is not rejected as "Too close to you".
      p.x = a.x - 1.1; p.z = a.z;
      const spot = { x: a.x, z: a.z };
      const issue = buildIssue(buildingSpot('workbench', spot, 0));
      const ok = placeBuild('workbench', spot, 0);
      __ebm.step(0.05); __bwTut.frame();
      return { ok, issue, step: __bwTut.engine.current()?.id };
    }""")
    check('T2-bench', bench['ok'] and bench['step'] == 'b6-furnace', 'place workbench: ' + json.dumps(bench))

    furnace = page.evaluate("""() => {
      const a = BW_FAC_ANCHORS['b6-furnace'];
      p.x = a.x + 1.1; p.z = a.z;
      const spot = { x: a.x, z: a.z };
      const issue = buildIssue(buildingSpot('furnace', spot, 0));
      const ok = placeBuild('furnace', spot, 0);
      __ebm.step(0.05); __bwTut.frame();
      return { ok, issue, step: __bwTut.engine.current()?.id, at: atBase() };
    }""")
    check('T3-furnace', furnace['ok'] and furnace['step'] == 'b6-steel' and furnace['at'], 'place furnace: ' + json.dumps(furnace))

    steel = page.evaluate("""() => {
      const ok = storyCraft('steel');
      __ebm.step(0.05); __bwTut.frame();
      return { ok, step: __bwTut.engine.current()?.id, steel: inv.steel };
    }""")
    check('T4-steel', steel['ok'] and steel['step'] == 'b6-axe' and steel['steel'] >= 2, 'refine steel: ' + json.dumps(steel))

    axe = page.evaluate("""() => {
      const a = BW_FAC_ANCHORS['b6-bench'];
      p.x = a.x; p.z = a.z;
      const ok = storyCraft('steel_axe');
      __ebm.step(0.05); __bwTut.frame();
      return { ok, step: __bwTut.engine.current()?.id, axe: story.gear.axe };
    }""")
    check('T5-axe', axe['ok'] and axe['step'] == 'b6-console' and axe['axe'] == 3, 'steel axe: ' + json.dumps(axe))

    console_step = page.evaluate("""() => {
      const a = BW_FAC_ANCHORS['b6-console'];
      p.x = a.x; p.z = a.z; __ebm.step(0.05); __bwTut.frame();
      return __bwTut.engine.current()?.id;
    }""")
    check('T6-console', console_step == 'b6-exit', 'console → exit (' + str(console_step) + ')')

    done = page.evaluate("""() => {
      const a = BW_FAC_ANCHORS['exit'];
      p.x = a.x; p.z = a.z; __ebm.step(0.05); __bwTut.frame();
      return { status: __bwTut.engine.state.status, step: __bwTut.engine.current()?.id };
    }""")
    check('T7-exit', done['status'] == 'complete' and done['step'] is None, 'course complete: ' + json.dumps(done))

    saves = page.evaluate("""(pre) => {
      const now = JSON.stringify([localStorage.getItem('ebm-blackwater-03-survival'), localStorage.getItem('ebm-blackwater-03-sandbox')]);
      return { identical: now === pre, training: !!localStorage.getItem('ebm-blackwater-03-training') };
    }""", pre)
    check('T8-saves', saves['identical'] and saves['training'], 'main saves byte-identical')

    if SHOT:
        Path(SHOT).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=f'{SHOT}/bw_tut_08_{W}x{H}.png')

    bad = [e for e in errors + console_err if 'AbortError' not in e and 'play()' not in e]
    check('T9-console', len(bad) == 0, 'no page/console errors (' + '; '.join(bad[:3]) + ')')
    browser.close()

print(f'BW-TUT-08 browser {W}x{H}: {pass_n} passed, {fail_n} failed')
sys.exit(1 if fail_n else 0)
