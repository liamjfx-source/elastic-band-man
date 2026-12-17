#!/usr/bin/env python3
"""BW-TUT-11 browser proof: Bay 6 industry on assembled docs/Blackwater.html?test."""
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
      for (let i = 0; i < 46; i++) __bwTut.skipStep();
      __ebm.step(0.05); __bwTut.frame();
    }""")
    start = page.evaluate("""() => ({ step: __bwTut.engine.current()?.id, steel: inv.steel, wood: inv.wood })""")
    check('T1-saw', start['step'] == 'b6-saw' and start['steel'] >= 4, 'at sawmill: ' + json.dumps(start))

    # Seed fueled power grid then run industry.
    industry = page.evaluate("""() => {
      const bench = () => furniture.find(f => f.kind === 'workbench') || BW_FAC_ANCHORS['b6-bench'];
      const place = (kind, key) => {
        const a = BW_FAC_ANCHORS[key], b = bench();
        p.x = b.x; p.z = b.z; // station:workbench recipes need the bench within 5 m
        const issue = buildIssue(buildingSpot(kind, { x: a.x, z: a.z }, 0));
        const ok = placeBuild(kind, { x: a.x, z: a.z }, 0);
        return { ok, issue };
      };
      const g = place('generator', 'b6-gen');
      const b = place('battery', 'b6-bat');
      const l = place('grid_light', 'b6-lamp');
      const gen = furniture.find(f => f.kind === 'generator');
      const bat = furniture.find(f => f.kind === 'battery');
      const lamp = furniture.find(f => f.kind === 'grid_light');
      if (!gen || !bat || !lamp) return { err: 'power-place', g, b, l, kinds: furniture.map(f => f.kind) };
      p.x = bat.x; p.z = bat.z;
      const links = [gridLink(bat, gen), gridLink(bat, lamp)];
      const fuel = gridRefuel(gen);

      const sawPlace = place('sawmill', 'b6-saw');
      __ebm.step(0.05); __bwTut.frame();
      const saw = furniture.find(f => f.kind === 'sawmill');
      if (!saw) return { err: 'saw-place', sawPlace, step: __bwTut.engine.current()?.id };
      p.x = bat.x; p.z = bat.z;
      const w1 = gridLink(bat, saw);
      p.x = saw.x; p.z = saw.z;
      const s1 = gridStart(saw);
      for (let i = 0; i < 30; i++) { gridTick(0.2); __ebm.step(0.05); }
      const c1 = gridCollect(saw);
      __bwTut.frame();

      const crushPlace = place('crusher', 'b6-crush');
      __ebm.step(0.05); __bwTut.frame();
      const crush = furniture.find(f => f.kind === 'crusher');
      if (!crush) return { err: 'crush-place', crushPlace, step: __bwTut.engine.current()?.id, c1, planks: inv.planks };
      p.x = bat.x; p.z = bat.z;
      const w2 = gridLink(bat, crush);
      p.x = crush.x; p.z = crush.z;
      const s2 = gridStart(crush);
      for (let i = 0; i < 30; i++) { gridTick(0.2); __ebm.step(0.05); }
      const c2 = gridCollect(crush);
      __bwTut.frame();

      return {
        g, b, l, links, fuel, sawPlace, crushPlace, w1, s1, c1, w2, s2, c2,
        step: __bwTut.engine.current()?.id,
        planks: inv.planks,
        aggregate: inv.aggregate,
      };
    }""")
    check('T2-industry',
          not industry.get('err') and industry.get('c1') == '' and industry.get('c2') == ''
          and industry.get('planks', 0) >= 2 and industry.get('aggregate', 0) >= 2
          and industry.get('step') == 'b6-finale-bounce',
          'saw+crush: ' + json.dumps(industry))

    done = page.evaluate("""() => {
      while (__bwTut.engine.current() && __bwTut.engine.current().id !== 'b6-exit') __bwTut.skipStep();
      const e = BW_FAC_ANCHORS['exit'];
      p.x = e.x; p.z = e.z; __ebm.step(0.05); __bwTut.frame();
      return { status: __bwTut.engine.state.status, step: __bwTut.engine.current()?.id };
    }""")
    check('T3-exit', done['status'] == 'complete' and done['step'] is None, 'course complete after finale skip: ' + json.dumps(done))

    saves = page.evaluate("""(pre) => {
      const now = JSON.stringify([localStorage.getItem('ebm-blackwater-03-survival'), localStorage.getItem('ebm-blackwater-03-sandbox')]);
      return { identical: now === pre, training: !!localStorage.getItem('ebm-blackwater-03-training') };
    }""", pre)
    check('T4-saves', saves['identical'] and saves['training'], 'main saves byte-identical')

    if SHOT:
        Path(SHOT).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=f'{SHOT}/bw_tut_11_{W}x{H}.png')

    bad = [e for e in errors + console_err if 'AbortError' not in e and 'play()' not in e]
    check('T5-console', len(bad) == 0, 'no page/console errors (' + '; '.join(bad[:3]) + ')')
    browser.close()

print(f'BW-TUT-11 browser {W}x{H}: {pass_n} passed, {fail_n} failed')
sys.exit(1 if fail_n else 0)
