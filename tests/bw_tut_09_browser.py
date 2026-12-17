#!/usr/bin/env python3
"""BW-TUT-09 browser proof: Bay 5 underground on assembled docs/Blackwater.html?test."""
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
      for (let i = 0; i < 24; i++) __bwTut.skipStep();
      p.x = 0; p.z = 400; claim();
      __ebm.step(0.05); __bwTut.frame();
      for (let i = 0; i < 3; i++) __bwTut.skipStep();
      __ebm.step(0.05); __bwTut.frame();
    }""")
    start = page.evaluate("""() => ({
      step: __bwTut.engine.current()?.id,
      shovel: story.gear.shovel || 0,
      metal: inv.metal,
      hut: !!(base && base.bwFac && base.owned),
    })""")
    check('T1-hatch-step', start['step'] == 'b5-hatch' and start['shovel'] >= 2 and start['hut'],
          'at hatch lesson: ' + json.dumps(start))

    hatch = page.evaluate("""() => {
      const a = BW_FAC_ANCHORS['b5-hatch'];
      // Hatch footprint is 1.6×1.4; stand farther than w/2+.4 so placeBuild is not "Too close to you".
      p.x = a.x - 1.6; p.z = a.z + 1.5;
      const spot = { x: a.x, z: a.z };
      const issue = buildIssue(buildingSpot('dungeon_hatch', spot, 0));
      const ok = placeBuild('dungeon_hatch', spot, 0);
      __ebm.step(0.05); __bwTut.frame();
      return { ok, issue, step: __bwTut.engine.current()?.id, rooms };
    }""")
    check('T2-hatch', hatch['ok'] and hatch['step'] == 'b5-dig', 'place hatch: ' + json.dumps(hatch))

    dug = page.evaluate("""() => {
      p.x = BW_FAC_ANCHORS['b5-hut'].x; p.z = BW_FAC_ANCHORS['b5-hut'].z;
      dig(); __ebm.step(0.05); __bwTut.frame();
      return { step: __bwTut.engine.current()?.id, rooms };
    }""")
    check('T3-dig', dug['step'] == 'b5-enter' and dug['rooms'] == 1, 'dig room: ' + json.dumps(dug))

    entered = page.evaluate("""() => {
      const hatch = furniture.find(f => f && bwDungeonKind(f.kind) && !f.dungeon);
      if (hatch) { p.x = hatch.x; p.z = hatch.z; }
      const ok = enterDungeon();
      __ebm.step(0.05); __bwTut.frame();
      return { ok, step: __bwTut.engine.current()?.id, under: underground, z: p.z, at: atBase() };
    }""")
    check('T4-enter', entered['ok'] and entered['under'] and entered['step'] == 'b5-expand' and entered['at'],
          'enter dungeon: ' + json.dumps(entered))

    expand = page.evaluate("""() => {
      dig(); __ebm.step(0.05); __bwTut.frame();
      return { step: __bwTut.engine.current()?.id, rooms };
    }""")
    check('T5-expand', expand['step'] == 'b5-surface' and expand['rooms'] == 2, 'expand: ' + json.dumps(expand))

    surface = page.evaluate("""() => {
      p.x = bwDungeonExit.x; p.z = bwDungeonExit.z;
      const ok = enterDungeon();
      __ebm.step(0.05); __bwTut.frame();
      return { ok, step: __bwTut.engine.current()?.id, under: underground, bay: __bwTut.facility.bay };
    }""")
    check('T6-surface', surface['ok'] and not surface['under'] and surface['step'] == 'b5-gate',
          'exit dungeon: ' + json.dumps(surface))

    gate = page.evaluate("""() => {
      const a = BW_FAC_ANCHORS['gate-5'];
      p.x = a.x; p.z = a.z; __ebm.step(0.05); __bwTut.frame();
      return { step: __bwTut.engine.current()?.id, bay: __bwTut.facility.bay };
    }""")
    check('T7-gate', gate['step'] == 'b6-bench' and gate['bay'] == 6, 'gate → Bay 6: ' + json.dumps(gate))

    saves = page.evaluate("""(pre) => {
      const now = JSON.stringify([localStorage.getItem('ebm-blackwater-03-survival'), localStorage.getItem('ebm-blackwater-03-sandbox')]);
      return { identical: now === pre, training: !!localStorage.getItem('ebm-blackwater-03-training') };
    }""", pre)
    check('T8-saves', saves['identical'] and saves['training'], 'main saves byte-identical')

    if SHOT:
        Path(SHOT).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=f'{SHOT}/bw_tut_09_{W}x{H}.png')

    bad = [e for e in errors + console_err if 'AbortError' not in e and 'play()' not in e]
    check('T9-console', len(bad) == 0, 'no page/console errors (' + '; '.join(bad[:3]) + ')')
    browser.close()

print(f'BW-TUT-09 browser {W}x{H}: {pass_n} passed, {fail_n} failed')
sys.exit(1 if fail_n else 0)
