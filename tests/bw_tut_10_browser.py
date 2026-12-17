#!/usr/bin/env python3
"""BW-TUT-10 browser proof: Bay 6 power grid on assembled docs/Blackwater.html?test."""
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
      for (let i = 0; i < 38; i++) __bwTut.skipStep();
      __ebm.step(0.05); __bwTut.frame();
    }""")
    start = page.evaluate("""() => ({
      step: __bwTut.engine.current()?.id,
      parts: inv.parts,
      steel: inv.steel,
      hut: !!(base && base.bwFac),
    })""")
    check('T1-rope', start['step'] == 'b6-rope' and start['parts'] >= 3 and start['hut'],
          'at power lesson: ' + json.dumps(start))

    # Place workbench if skip did not leave one (Bay 6 seed clears furniture via syncPlot).
    crafts = page.evaluate("""() => {
      const a = BW_FAC_ANCHORS['b6-bench'];
      p.x = a.x - 1.2; p.z = a.z;
      if (!furniture.some(f => f.kind === 'workbench')) placeBuild('workbench', { x: a.x, z: a.z }, 0);
      p.x = a.x; p.z = a.z;
      const r = storyCraft('rope'); __ebm.step(0.05); __bwTut.frame();
      const c = storyCraft('cable'); __ebm.step(0.05); __bwTut.frame();
      const f = storyCraft('fuel'); __ebm.step(0.05); __bwTut.frame();
      return { r, c, f, step: __bwTut.engine.current()?.id, cable: inv.cable, fuel: inv.fuel };
    }""")
    check('T2-crafts', crafts['r'] and crafts['c'] and crafts['f'] and crafts['step'] == 'b6-gen',
          'rope/cable/fuel: ' + json.dumps(crafts))

    places = page.evaluate("""() => {
      const place = (kind, key) => {
        const a = BW_FAC_ANCHORS[key];
        p.x = a.x - 1.5; p.z = a.z + 1.2;
        const ok = placeBuild(kind, { x: a.x, z: a.z }, 0);
        __ebm.step(0.05); __bwTut.frame();
        return ok;
      };
      const g = place('generator', 'b6-gen');
      const b = place('battery', 'b6-bat');
      const l = place('grid_light', 'b6-lamp');
      return { g, b, l, step: __bwTut.engine.current()?.id };
    }""")
    check('T3-place', places['g'] and places['b'] and places['l'] and places['step'] == 'b6-wire',
          'place gen/bat/lamp: ' + json.dumps(places))

    wire = page.evaluate("""() => {
      const bat = furniture.find(f => f.kind === 'battery');
      const gen = furniture.find(f => f.kind === 'generator');
      const lamp = furniture.find(f => f.kind === 'grid_light');
      p.x = bat.x; p.z = bat.z;
      const e1 = gridLink(bat, gen);
      const e2 = gridLink(bat, lamp);
      __ebm.step(0.05); __bwTut.frame();
      return { e1, e2, step: __bwTut.engine.current()?.id, links: gridProgress().links };
    }""")
    check('T4-wire', wire['e1'] == '' and wire['e2'] == '' and wire['step'] == 'b6-run' and wire['links'] >= 2,
          'wire grid: ' + json.dumps(wire))

    run = page.evaluate("""() => {
      const gen = furniture.find(f => f.kind === 'generator');
      p.x = gen.x; p.z = gen.z;
      const fuelErr = gridRefuel(gen);
      for (let i = 0; i < 8; i++) { gridTick(0.2); __ebm.step(0.05); __bwTut.frame(); }
      return {
        fuelErr,
        step: __bwTut.engine.current()?.id,
        lit: furniture.some(f => f.kind === 'grid_light' && f.energized),
        fuel: gen.fuel,
      };
    }""")
    check('T5-run', run['fuelErr'] == '' and run['lit'] and run['step'] == 'b6-saw',
          'fuel + light: ' + json.dumps(run))

    done = page.evaluate("""() => {
      while (__bwTut.engine.current() && __bwTut.engine.current().id !== 'b6-exit') __bwTut.skipStep();
      const e = BW_FAC_ANCHORS['exit'];
      p.x = e.x; p.z = e.z; __ebm.step(0.05); __bwTut.frame();
      return { status: __bwTut.engine.state.status, step: __bwTut.engine.current()?.id };
    }""")
    check('T6-exit', done['status'] == 'complete' and done['step'] is None, 'course complete after industry skip: ' + json.dumps(done))

    saves = page.evaluate("""(pre) => {
      const now = JSON.stringify([localStorage.getItem('ebm-blackwater-03-survival'), localStorage.getItem('ebm-blackwater-03-sandbox')]);
      return { identical: now === pre, training: !!localStorage.getItem('ebm-blackwater-03-training') };
    }""", pre)
    check('T7-saves', saves['identical'] and saves['training'], 'main saves byte-identical')

    if SHOT:
        Path(SHOT).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=f'{SHOT}/bw_tut_10_{W}x{H}.png')

    bad = [e for e in errors + console_err if 'AbortError' not in e and 'play()' not in e]
    check('T8-console', len(bad) == 0, 'no page/console errors (' + '; '.join(bad[:3]) + ')')
    browser.close()

print(f'BW-TUT-10 browser {W}x{H}: {pass_n} passed, {fail_n} failed')
sys.exit(1 if fail_n else 0)
