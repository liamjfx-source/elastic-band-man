#!/usr/bin/env python3
"""BW-TUT-05 browser proof: Bay 3 OZ-13 / combat on assembled docs/Blackwater.html?test."""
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
    check('T1-enter', page.evaluate("() => __ebm.training.state.active && __bwTut.facility.on && __bwTut.engine.current()?.id === 'b1-look'"),
          'entered training at Bay 1')

    page.evaluate("() => { for (let i = 0; i < 12; i++) __bwTut.skipStep(); __ebm.step(0.05); __bwTut.frame(); }")
    bay3 = page.evaluate("""() => ({
      step: __bwTut.engine.current()?.id,
      bay: __bwTut.facility.bay,
      pools: pools.filter(a => a.bwFac).length,
      stones: safe.filter(a => a.bwFac).length,
      foe: hostiles.some(e => e && e.bwFac && e.id === 'training-crawler'),
      shaft: typeof bwFacilityPoolShaft === 'function' && bwFacilityPoolShaft(-4, 427.4),
    })""")
    check('T2-bay3', bay3['step'] == 'b3-sign' and bay3['bay'] == 3 and bay3['pools'] >= 1 and bay3['stones'] >= 4 and bay3['foe'] and bay3['shaft'],
          'Bay 3 with pool/stones/foe synced: ' + json.dumps(bay3))

    sign = page.evaluate("""() => {
      const a = BW_FAC_ANCHORS['b3-sign'];
      p.x = a.x; p.z = a.z; p.y = 0;
      for (let i = 0; i < 4; i++) { __ebm.step(0.05); __bwTut.frame(); }
      return __bwTut.engine.current()?.id;
    }""")
    check('T3-sign', sign == 'b3-stones', 'warning sign → stones (' + str(sign) + ')')

    stones = page.evaluate("""() => {
      const a = BW_FAC_ANCHORS['b3-far'];
      p.x = a.x; p.z = a.z; p.y = walkHeight(a.x, a.z, 0.3);
      for (let i = 0; i < 4; i++) { __ebm.step(0.05); __bwTut.frame(); }
      return { step: __bwTut.engine.current()?.id, y: p.y, shaft: bwPoolShaft(p.x, p.z) };
    }""")
    check('T4-stones', stones['step'] == 'b3-escape' and stones['shaft'] is False,
          'far stone dry footing → escape: ' + json.dumps(stones))

    escape = page.evaluate("""() => {
      p.x = -4; p.z = 427.4; p.y = -1.6; grip = null; flight = null;
      __ebm.step(0.05); __bwTut.frame();
      const trapped = bwPoolTrapped() && bwFac.wasPool;
      const bank = BW_FAC_ANCHORS['b3-bank'];
      p.x = bank.x; p.z = bank.z; p.y = 0;
      for (let i = 0; i < 4; i++) { __ebm.step(0.05); __bwTut.frame(); }
      return { trapped, step: __bwTut.engine.current()?.id, hp: p.hp };
    }""")
    check('T5-escape', escape['trapped'] and escape['step'] == 'b3-fight',
          'pool dip + bank climb → fight: ' + json.dumps(escape))

    fight = page.evaluate("""() => {
      const foe = hostiles.find(e => e && e.bwFac);
      if (foe) foe.hp = 0;
      for (let i = 0; i < 4; i++) { __ebm.step(0.05); __bwTut.frame(); }
      return { step: __bwTut.engine.current()?.id, foeHp: foe ? foe.hp : null };
    }""")
    check('T6-fight', fight['step'] == 'b3-bands', 'foe-down → bands: ' + json.dumps(fight))

    bands = page.evaluate("""() => {
      const a = BW_FAC_ANCHORS['b3-bands'];
      p.x = a.x; p.z = a.z; p.y = 0;
      for (let i = 0; i < 4; i++) { __ebm.step(0.05); __bwTut.frame(); }
      return { step: __bwTut.engine.current()?.id, hp: p.hp, collected: bwFac.bandsCollected };
    }""")
    check('T7-bands', bands['step'] == 'b3-gate' and bands['hp'] == 100 and bands['collected'],
          'Bay 3 bands heal → gate: ' + json.dumps(bands))

    death = page.evaluate("""() => {
      p.hp = 0;
      if (typeof damage === 'function') damage(1);
      return { hp: p.hp, dead, playing, bay: bwFacilityBayAt(p.x, p.z), overlay: $('overlay').style.display };
    }""")
    check('T8-death', death['hp'] == 100 and death['dead'] is False and death['playing'] and death['bay'] == 3 and death['overlay'] != 'flex',
          'training death soft-resets Bay 3 (no finish overlay): ' + json.dumps(death))

    gate = page.evaluate("""() => {
      const a = BW_FAC_ANCHORS['gate-3'];
      p.x = a.x; p.z = a.z; p.y = 0;
      for (let i = 0; i < 4; i++) { __ebm.step(0.05); __bwTut.frame(); }
      return { step: __bwTut.engine.current()?.id, bay: __bwTut.facility.bay };
    }""")
    check('T9-gate', gate['step'] == 'b4-bench' and gate['bay'] == 4, 'gate-3 → Bay 4: ' + json.dumps(gate))

    saves = page.evaluate("""(pre) => {
      const now = JSON.stringify([localStorage.getItem('ebm-blackwater-03-survival'), localStorage.getItem('ebm-blackwater-03-sandbox')]);
      return { identical: now === pre, training: !!localStorage.getItem('ebm-blackwater-03-training') };
    }""", pre)
    check('T10-saves', saves['identical'] and saves['training'], 'main saves byte-identical; training key present')

    if SHOT:
        Path(SHOT).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=f'{SHOT}/bw_tut_05_{W}x{H}.png')

    bad = [e for e in errors + console_err if 'AbortError' not in e and 'play()' not in e]
    check('T11-console', len(bad) == 0, 'no page/console errors (' + '; '.join(bad[:3]) + ')')

    browser.close()

print(f'BW-TUT-05 browser {W}x{H}: {pass_n} passed, {fail_n} failed')
sys.exit(1 if fail_n else 0)
