"""BW-53R: real WebGL grab-release lookY continuity on both phone layouts."""
import os
import shutil
from playwright.sync_api import sync_playwright
from regression import start_game

current = os.environ.get('GAME_URL', 'http://127.0.0.1:3253/docs/Blackwater.html')

setup = """() => {
  reset(); resetWorld(); playing = true; now = 40; worldTime = 40;
  __ebm.move(15, 54); p.y = 0; p.vx = p.vy = p.vz = 0; render();
  return true;
}"""

release_probe = """() => {
  if (!grip || !grip.roof) throw Error('expected roof grip');
  holdGrip(1); syncAction();
  if (!grip.ready) throw Error('grip not ready');
  const before = { look: bwPlayerLookY(), y: p.y, x: p.x, z: p.z, wt: worldTime };
  const offset = p.y - before.look;
  grapple();
  const after = { look: bwPlayerLookY(), y: p.y, x: p.x, z: p.z, grip: !!grip, visual: !!bwReleaseVisual, offset: bwReleaseVisual && bwReleaseVisual.offset };
  // Pause mid-decay: menus freeze worldTime, so lookY must not jump.
  worldTime = before.wt + 0.08;
  const midFreeze = bwPlayerLookY();
  playing = false;
  const paused = bwPlayerLookY();
  playing = true;
  const mid = [];
  for (let i = 1; i <= 12; i++) {
    worldTime = before.wt + i * (0.20 / 12);
    mid.push(bwPlayerLookY());
  }
  worldTime = before.wt + 0.25;
  const done = bwPlayerLookY();
  bwClearReleaseVisual();
  return {
    before, after, mid, done,
    pausedLook: { midFreeze, paused, equal: Math.abs(midFreeze - paused) < 1e-8 },
    gl: gl.getError(),
    pop: Math.abs(after.look - before.look),
    physicsSame: after.x === before.x && after.y === before.y && after.z === before.z && !after.grip,
    offsetCaptured: after.visual && Math.abs(after.offset - offset) < 1e-6,
  };
}"""


def run(browser, w, h):
    page = browser.new_page(viewport={'width': w, 'height': h}, has_touch=True, is_mobile=True)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    os.environ['GAME_URL'] = current
    start_game(page)
    page.evaluate(setup)
    page.keyboard.press('f')
    assert page.evaluate('!!grip && grip.roof'), 'roof grab failed'
    result = page.evaluate(release_probe)
    assert result['gl'] == 0, result
    assert result['physicsSame'], result
    assert result['offsetCaptured'], result
    assert result['pop'] < 1e-6, result
    assert abs(result['done'] - result['before']['y']) < 1e-6, result
    assert result['pausedLook']['equal'], result
    # Midpoints rise toward collision y without overshoot.
    looks = result['mid']
    assert all(looks[i] >= looks[i - 1] - 1e-8 for i in range(1, len(looks))), looks
    assert all(v <= result['before']['y'] + 1e-8 for v in looks), looks
    # Training isolation still present.
    assert page.evaluate("typeof bwEnterTraining==='function' && typeof bwSaveKey==='function'")
    assert not errors, errors
    page.close()
    return result


with sync_playwright() as pw:
    chrome = shutil.which('chromium') or shutil.which('google-chrome')
    b = pw.chromium.launch(
        executable_path=chrome,
        args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-gl=angle'],
    )
    for w, h in [(390, 844), (844, 390)]:
        r = run(b, w, h)
        print(
            f"{w}x{h}: release pop={r['pop']:.3e}m, decay→y ok, pause freeze ok, GL=0, training hooks intact",
            flush=True,
        )
    b.close()
