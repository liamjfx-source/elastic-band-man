#!/usr/bin/env python3
"""BW-TUT-06 browser proof: Bay 4 gather/craft on assembled docs/Blackwater.html?test."""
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

    page.evaluate("() => { for (let i = 0; i < 18; i++) __bwTut.skipStep(); __ebm.step(0.05); __bwTut.frame(); }")
    bay4 = page.evaluate("""() => ({
      step: __bwTut.engine.current()?.id,
      bay: __bwTut.facility.bay,
      nodes: nodes.filter(n => n.bwFac).map(n => n.type),
    })""")
    check('T2-bay4', bay4['step'] == 'b4-wood' and bay4['bay'] == 4 and set(bay4['nodes']) == {'wood', 'stone', 'metal'},
          'Bay 4 with gather nodes: ' + json.dumps(bay4))

    wood = page.evaluate("""() => {
      __ebm.step(0.05);
      const n = nodes.find(a => a.bwFac && a.type === 'wood');
      p.x = n.x; p.z = n.z; p.y = 0;
      gather(n); __ebm.step(0.05); __bwTut.frame();
      return { step: __bwTut.engine.current()?.id, wood: inv.wood };
    }""")
    check('T3-wood', wood['step'] == 'b4-stone' and wood['wood'] >= 1, 'gather wood: ' + json.dumps(wood))

    stone = page.evaluate("""() => {
      const n = nodes.find(a => a.bwFac && a.type === 'stone');
      p.x = n.x; p.z = n.z; gather(n); gather(n); __ebm.step(0.05); __bwTut.frame();
      return { step: __bwTut.engine.current()?.id, stone: inv.stone };
    }""")
    check('T4-stone', stone['step'] == 'b4-metal' and stone['stone'] >= 2, 'gather stone: ' + json.dumps(stone))

    metal = page.evaluate("""() => {
      const n = nodes.find(a => a.bwFac && a.type === 'metal');
      p.x = n.x; p.z = n.z; gather(n); __ebm.step(0.05); __bwTut.frame();
      return { step: __bwTut.engine.current()?.id, metal: inv.metal };
    }""")
    check('T5-metal', metal['step'] == 'b4-bag' and metal['metal'] >= 1, 'gather metal: ' + json.dumps(metal))

    bag = page.evaluate("""() => {
      openInventory(); __bwTut.frame();
      const open = $('inventory').open;
      const step = __bwTut.engine.current()?.id;
      if (open) closeInventory();
      return { open, step };
    }""")
    check('T6-bag', bag['open'] and bag['step'] == 'b4-craft', 'Bag open → craft: ' + json.dumps(bag))

    craft = page.evaluate("""() => {
      p.x = BW_FAC_ANCHORS['b4-bench'].x; p.z = BW_FAC_ANCHORS['b4-bench'].z;
      const ok = storyCraft('stone_axe');
      __ebm.step(0.05); __bwTut.frame();
      return { ok, step: __bwTut.engine.current()?.id, axe: story.gear.axe, atBase: atBase() };
    }""")
    check('T7-craft', craft['ok'] and craft['step'] == 'b4-gate' and craft['axe'] == 2 and craft['atBase'],
          'stone axe craft: ' + json.dumps(craft))

    gate = page.evaluate("""() => {
      const a = BW_FAC_ANCHORS['gate-4'];
      p.x = a.x; p.z = a.z; __ebm.step(0.05); __bwTut.frame();
      return { step: __bwTut.engine.current()?.id, bay: __bwTut.facility.bay };
    }""")
    check('T8-gate', gate['step'] == 'b5-claim' and gate['bay'] == 5, 'gate-4 → Bay 5: ' + json.dumps(gate))

    saves = page.evaluate("""(pre) => {
      const now = JSON.stringify([localStorage.getItem('ebm-blackwater-03-survival'), localStorage.getItem('ebm-blackwater-03-sandbox')]);
      return { identical: now === pre, training: !!localStorage.getItem('ebm-blackwater-03-training') };
    }""", pre)
    check('T9-saves', saves['identical'] and saves['training'], 'main saves byte-identical')

    if SHOT:
        Path(SHOT).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=f'{SHOT}/bw_tut_06_{W}x{H}.png')

    bad = [e for e in errors + console_err if 'AbortError' not in e and 'play()' not in e]
    check('T10-console', len(bad) == 0, 'no page/console errors (' + '; '.join(bad[:3]) + ')')
    browser.close()

print(f'BW-TUT-06 browser {W}x{H}: {pass_n} passed, {fail_n} failed')
sys.exit(1 if fail_n else 0)
