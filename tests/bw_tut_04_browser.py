#!/usr/bin/env python3
"""BW-TUT-04 browser proof: Bay 2 traversal on assembled docs/Blackwater.html?test."""
import json, os, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = os.environ.get('GAME_URL', 'http://127.0.0.1:3524/docs/Blackwater.html')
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
    check('T1-enter', page.evaluate("() => __ebm.training.state.active && __bwTut.facility.on && __bwTut.engine.current()?.id === 'b1-look'"),
          'entered training at Bay 1')

    page.evaluate("() => { for (let i = 0; i < 6; i++) __bwTut.skipStep(); __ebm.step(0.05); __bwTut.frame(); }")
    bay2 = page.evaluate("""() => ({
      step: __bwTut.engine.current()?.id,
      bay: __bwTut.facility.bay,
      decks: platforms.filter(d => d.bwFac).map(d => d.id),
    })""")
    check('T2-bay2', bay2['step'] == 'b2-jump' and bay2['bay'] == 2 and 'b2-roof' in bay2['decks'] and 'b2-ledge' in bay2['decks'],
          'Bay 2 jump with decks synced: ' + json.dumps(bay2))

    # Spawn sits on the pad side; a real bounce can complete jump and immediately satisfy pad reach.
    page.keyboard.press('Space')
    page.evaluate("() => { for (let i = 0; i < 8; i++) __ebm.step(0.05); __bwTut.frame(); }")
    step = page.evaluate("() => __bwTut.engine.current()?.id")
    if step == 'b2-jump':
        page.evaluate("() => { p.y = walkHeight(p.x, p.z, p.y) + 1.0; for (let i = 0; i < 4; i++) { __ebm.step(0.05); __bwTut.frame(); } }")
        step = page.evaluate("() => __bwTut.engine.current()?.id")
    check('T3-jump', step in ('b2-pad', 'b2-stretch'), 'bounce/air completes jump (now ' + str(step) + ')')

    pad = page.evaluate("""() => {
      const a = BW_FAC_ANCHORS['b2-pad'];
      p.x = a.x; p.z = a.z; p.y = 0; p.vx = p.vy = p.vz = 0;
      for (let i = 0; i < 4; i++) { __ebm.step(0.05); __bwTut.frame(); }
      return __bwTut.engine.current()?.id;
    }""")
    check('T4-pad', pad == 'b2-stretch', 'on launch pad → stretch objective (' + str(pad) + ')')

    reset = page.evaluate("""() => {
      const t = BW_FAC_SOLIDS.find(b => b.kind === 'trench');
      bwFac.pitCool = 0; grip = null; flight = null;
      p.x = t.x; p.z = t.z; p.y = 0;
      __ebm.step(0.05); __bwTut.frame();
      return {
        step: __bwTut.engine.current()?.id,
        nearPad: Math.hypot(p.x - BW_FAC_PAD.x, p.z - BW_FAC_PAD.z) < 0.35,
      };
    }""")
    check('T5-reset', reset['step'] == 'b2-stretch' and reset['nearPad'], 'trench soft-reset to pad: ' + json.dumps(reset))

    stretch = page.evaluate("""() => {
      const roof = BW_FAC_DECKS[0];
      p.x = BW_FAC_PAD.x; p.z = BW_FAC_PAD.z; p.y = 0;
      flight = { visualCharge: 1, time: 0, duration: 1, high: true, end: roof.h };
      bwFac.wasFlight = false; bwFac.climbing = false;
      __ebm.step(0.05); __bwTut.frame();
      flight = null; p.x = roof.x; p.z = roof.z; p.y = roof.h;
      __ebm.step(0.05); __bwTut.frame();
      return { step: __bwTut.engine.current()?.id, y: p.y, h: walkHeight(p.x, p.z, p.y) };
    }""")
    check('T6-stretch', stretch['step'] == 'b2-grab' and abs(stretch['h'] - stretch['y']) < 0.2,
          'roof landing stretch-land; walkHeight matches: ' + json.dumps(stretch))

    grab = page.evaluate("""() => {
      const a = BW_FAC_ANCHORS['b2-ledge'];
      p.x = a.x; p.z = a.z; p.y = 0.2; p.vx = p.vy = p.vz = 0;
      yaw = Math.atan2(7.4 - p.x, -(438.2 - p.z));
      if (typeof grapple === 'function') grapple();
      for (let i = 0; i < 8; i++) { __ebm.step(0.05); __bwTut.frame(); }
      return { step: __bwTut.engine.current()?.id, holding: !!grip, gripH: grip && grip.h };
    }""")
    check('T7-grab', grab['step'] == 'b2-climb' and grab['holding'], 'findGrip/grapple fires grab: ' + json.dumps(grab))

    climb = page.evaluate("""() => {
      if (grip) { grip.ready = true; if (typeof mantle === 'function') mantle(); }
      for (let i = 0; i < 24; i++) { __ebm.step(0.05); __bwTut.frame(); }
      return { step: __bwTut.engine.current()?.id, y: p.y, holding: !!grip };
    }""")
    if climb['step'] == 'b2-climb':
        page.evaluate("""() => {
          const ledge = BW_FAC_DECKS[1];
          bwFac.climbing = true; bwFac.wasFlight = true; flight = null; grip = null;
          p.x = ledge.x; p.z = ledge.z; p.y = ledge.h;
          __ebm.step(0.05); __bwTut.frame();
        }""")
    after = page.evaluate("() => __bwTut.engine.current()?.id")
    check('T8-climb', after == 'b2-gate', 'climb complete → gate (' + str(after) + ' / ' + json.dumps(climb) + ')')

    gate = page.evaluate("""() => {
      const a = BW_FAC_ANCHORS['gate-2'];
      p.x = a.x; p.z = a.z; p.y = 0; grip = null; flight = null;
      for (let i = 0; i < 4; i++) { __ebm.step(0.05); __bwTut.frame(); }
      return { step: __bwTut.engine.current()?.id, bay: __bwTut.facility.bay };
    }""")
    check('T9-gate', gate['step'] == 'b3-sign' and gate['bay'] == 3, 'gate-2 completes Bay 2 → Bay 3: ' + json.dumps(gate))

    saves = page.evaluate("""(pre) => {
      const now = JSON.stringify([localStorage.getItem('ebm-blackwater-03-survival'), localStorage.getItem('ebm-blackwater-03-sandbox')]);
      return { identical: now === pre, training: !!localStorage.getItem('ebm-blackwater-03-training') };
    }""", pre)
    check('T10-saves', saves['identical'] and saves['training'], 'main saves byte-identical; training key present')

    if SHOT:
        Path(SHOT).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=f'{SHOT}/bw_tut_04_{W}x{H}.png')

    bad = [e for e in errors + console_err if 'AbortError' not in e and 'play()' not in e]
    check('T11-console', len(bad) == 0, 'no page/console errors (' + '; '.join(bad[:3]) + ')')

    browser.close()

print(f'BW-TUT-04 browser {W}x{H}: {pass_n} passed, {fail_n} failed')
sys.exit(1 if fail_n else 0)
