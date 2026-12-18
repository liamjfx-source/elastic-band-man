#!/usr/bin/env python3
"""BW-TUT-QA-04 fix proof: aimAt snap, Stage-0 reach, KeyR checkpoint, HUD length."""
import json, os, sys
from playwright.sync_api import sync_playwright

URL = os.environ.get('GAME_URL', 'http://127.0.0.1:3526/docs/Blackwater.html')
W = int(sys.argv[1]) if len(sys.argv) > 1 else 390
H = int(sys.argv[2]) if len(sys.argv) > 2 else 844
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
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script("const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>cb.name==='tick'?0:raf(cb);")
    page.goto(URL + '?test', wait_until='domcontentloaded', timeout=90000)
    page.wait_for_selector('#start', timeout=90000)
    page.wait_for_function("!!window.__ebm && !!window.__bwTut", timeout=90000)
    page.click('#trainingLaunch')
    page.evaluate("""() => {
      __ebm.step(0.05); __bwTut.frame();
      for (let i = 0; i < 6; i++) __bwTut.skipStep();
      __ebm.step(0.05); __bwTut.frame();
      p.x = BW_FAC_PAD.x; p.z = BW_FAC_PAD.z; p.y = 0; p.bands = 0; // Stage-0 after strip
      // Re-apply Bay 2 practice bands the spawn path would give; then strip again to prove geometry.
      __ebm.step(0.05);
    }""")

    geom = page.evaluate("""() => {
      const roof = BW_FAC_DECKS.find(d => d.id === 'b2-roof');
      const dist = Math.hypot(roof.x - BW_FAC_PAD.x, roof.z - BW_FAC_PAD.z, roof.h);
      return { dist, bands: p.bands, cache: caches.some(c => c && c.bwFac && c.id === 'b2-roof') };
    }""")
    check('F2-gap', geom['dist'] <= 8.5 and geom['cache'], 'gap+cache: ' + json.dumps(geom))

    # Force Stage-0 bands then aim via real aimAt on projected roof (render refreshes cameraMatrix).
    aim = page.evaluate("""() => {
      p.bands = 0; p.hp = 100; p.x = BW_FAC_PAD.x; p.z = BW_FAC_PAD.z; p.y = 0;
      yaw = Math.atan2(BW_FAC_ANCHORS['b2-roof'].x - p.x, -(BW_FAC_ANCHORS['b2-roof'].z - p.z));
      pitch = 0.25;
      __ebm.step(0.05); if (typeof render === 'function') render(); __bwTut.frame();
      const roof = BW_FAC_DECKS.find(d => d.id === 'b2-roof');
      const pt = project(roof.x, roof.h, roof.z);
      if (!pt) return { ok: false, why: 'no project' };
      aimAt(pt.x, pt.y);
      charge = 1;
      const r = route();
      return {
        ok: !!(aimPoint && Math.abs(aimPoint[0] - roof.x) < 1.2 && Math.abs(aimPoint[1] - roof.z) < 1.2 && aimPoint[2] > 2.5),
        aimPoint, bad: r.bad || '', launched: !r.bad, dist: r.dist, reach: maxReach(), pt
      };
    }""")
    check('F1-aim', aim.get('ok') and not aim.get('bad') and aim.get('launched'),
          'aimAt/route to roof at Stage-0: ' + json.dumps(aim))

    # With Bay 2 spawn bands (>=3) also works
    aim3 = page.evaluate("""() => {
      p.bands = 3; p.hp = 100; p.x = BW_FAC_PAD.x; p.z = BW_FAC_PAD.z;
      if (typeof render === 'function') render();
      const roof = BW_FAC_DECKS.find(d => d.id === 'b2-roof');
      const pt = project(roof.x, roof.h, roof.z);
      if (!pt) return { ok: false, why: 'no project' };
      aimAt(pt.x, pt.y); charge = 1; const r = route();
      return { bad: r.bad || '', reach: maxReach(), ok: !r.bad };
    }""")
    check('F2-woven', aim3['ok'], 'Stage-1 reach stretch: ' + json.dumps(aim3))

    hud = page.evaluate("""() => {
      const s = BW_TUT_COURSE.phases.find(p => p.id === 'bay2').steps.find(s => s.id === 'b2-stretch');
      while (__bwTut.engine.current() && __bwTut.engine.current().id !== 'b2-stretch') __bwTut.skipStep();
      __ebm.step(0.05); __bwTut.frame();
      const el = document.getElementById('bwTutText');
      return {
        textLen: s.text.length, keysLen: s.keys.length,
        clipped: el ? el.scrollHeight > el.clientHeight + 1 : null,
        shown: el ? el.textContent : ''
      };
    }""")
    check('F3-hud', hud['textLen'] <= 54 and hud['keysLen'] <= 54 and hud['clipped'] is False,
          'stretch HUD: ' + json.dumps(hud))

    keyr = page.evaluate("""() => {
      const before = { x: p.x, z: p.z, bay: bwFacilityBayAt(p.x, p.z) };
      // Simulate KeyR handler path
      if (typeof bwFacilityOn === 'function' && bwFacilityOn()) {
        bwFacilitySpawn(bwFac.engine ? bwFac.engine.checkpoint() : 'bay1');
      }
      return {
        before, after: { x: p.x, z: p.z, bay: bwFacilityBayAt(p.x, p.z) },
        inFac: bwFacilityContains(p.x, p.z),
        notMainSafe: !(Math.abs(p.x) < 0.1 && Math.abs(p.z - 30) < 0.1)
      };
    }""")
    check('F4-keyr', keyr['inFac'] and keyr['notMainSafe'] and keyr['after']['bay'] == 2,
          'KeyR stays in facility checkpoint: ' + json.dumps(keyr))

    bad = [e for e in errors if 'AbortError' not in e]
    check('F5-console', len(bad) == 0, 'no page errors')
    browser.close()

print(f'BW-TUT-QA-04 fix browser {W}x{H}: {pass_n} passed, {fail_n} failed')
sys.exit(1 if fail_n else 0)
