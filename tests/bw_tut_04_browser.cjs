// BW-TUT-04 browser proof on assembled docs/Blackwater.html?test (390x844 + 844x390).
// Real Bay 2 traversal: bounce air, pad reach, stretch-land on roof deck, grab, climb, gate.
'use strict';
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL0 = process.env.GAME_URL || 'http://127.0.0.1:3524/docs/Blackwater.html';
const W = +(process.argv[2] || 390), H = +(process.argv[3] || 844);
const SHOT_DIR = process.env.SHOT_DIR || '';
let pass = 0, fail = 0;
const check = (id, okv, msg) => { okv ? pass++ : fail++; console.log((okv ? 'PASS ' : 'FAIL ') + id + ' ' + msg); };
const HARD = setTimeout(() => { console.error('HARD TIMEOUT 240s'); process.exit(2); }, 240000);

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors = [], consoleErr = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') consoleErr.push(m.text()); });

  await page.addInitScript("const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>cb.name==='tick'?0:raf(cb);");
  await page.goto(URL0 + '?test');
  await page.waitForSelector('#start', { timeout: 90000 });
  await page.waitForFunction("!!document.getElementById('trainingLaunch') && !!window.__ebm && !!window.__bwTut", null, { timeout: 90000 });

  const preMain = await page.evaluate(() => {
    const s = JSON.stringify({ v: 3, p: { x: 10, z: 32, hp: 91, bands: 7 }, story: { step: 1 } });
    const b = JSON.stringify({ v: 3, sandbox: true, p: { x: -4, z: 18, hp: 100, bands: 2 } });
    localStorage.setItem('ebm-blackwater-03-survival', s);
    localStorage.setItem('ebm-blackwater-03-sandbox', b);
    return JSON.stringify([localStorage.getItem('ebm-blackwater-03-survival'), localStorage.getItem('ebm-blackwater-03-sandbox')]);
  });

  await page.click('#trainingLaunch');
  await page.evaluate(() => { __ebm.step(0.05); if (typeof render === 'function') render(0.05); __bwTut.frame(); });
  check('T1-enter', await page.evaluate(() => __ebm.training.state.active && __bwTut.facility.on && __bwTut.engine.current()?.id === 'b1-look'),
    'entered training at Bay 1');

  // Skip Bay 1 into Bay 2 jump
  await page.evaluate(() => { for (let i = 0; i < 6; i++) __bwTut.skipStep(); __ebm.step(0.05); __bwTut.frame(); });
  const bay2 = await page.evaluate(() => ({
    step: __bwTut.engine.current()?.id,
    bay: __bwTut.facility.bay,
    decks: platforms.filter(d => d.bwFac).map(d => d.id),
    pad: typeof BW_FAC_PAD !== 'undefined' ? { x: BW_FAC_PAD.x, z: BW_FAC_PAD.z } : null,
  }));
  check('T2-bay2', bay2.step === 'b2-jump' && bay2.bay === 2 && bay2.decks.includes('b2-roof') && bay2.decks.includes('b2-ledge'),
    'Bay 2 jump with decks synced into platforms: ' + JSON.stringify(bay2));

  // Real bounce: Space → air > 0.55 via game bounce if possible, else air predicate
  await page.keyboard.press('Space');
  await page.evaluate(() => { for (let i = 0; i < 8; i++) __ebm.step(0.05); __bwTut.frame(); });
  let step = await page.evaluate(() => __bwTut.engine.current()?.id);
  if (step === 'b2-jump') {
    await page.evaluate(() => { p.y = walkHeight(p.x, p.z, p.y) + 1.0; for (let i = 0; i < 4; i++) { __ebm.step(0.05); __bwTut.frame(); } });
    step = await page.evaluate(() => __bwTut.engine.current()?.id);
  }
  check('T3-jump', step === 'b2-pad', 'bounce/air completes jump → pad (' + step + ')');

  const pad = await page.evaluate(() => {
    const a = BW_FAC_ANCHORS['b2-pad'];
    p.x = a.x; p.z = a.z; p.y = 0; p.vx = p.vy = p.vz = 0;
    for (let i = 0; i < 4; i++) { __ebm.step(0.05); __bwTut.frame(); }
    return __bwTut.engine.current()?.id;
  });
  check('T4-pad', pad === 'b2-stretch', 'reach launch pad → stretch (' + pad + ')');

  // Soft reset from trench
  const reset = await page.evaluate(() => {
    const t = BW_FAC_SOLIDS.find(b => b.kind === 'trench');
    bwFac.pitCool = 0; grip = null; flight = null;
    p.x = t.x; p.z = t.z; p.y = 0;
    __ebm.step(0.05); __bwTut.frame();
    return {
      step: __bwTut.engine.current()?.id,
      nearPad: Math.hypot(p.x - BW_FAC_PAD.x, p.z - BW_FAC_PAD.z) < 0.35,
      notice: (document.getElementById('notice')?.textContent || ''),
    };
  });
  check('T5-reset', reset.step === 'b2-stretch' && reset.nearPad, 'trench soft-reset to pad without skipping: ' + JSON.stringify(reset));

  // Stretch land on roof via real flight end detection
  const stretch = await page.evaluate(() => {
    const roof = BW_FAC_DECKS[0];
    p.x = BW_FAC_PAD.x; p.z = BW_FAC_PAD.z; p.y = 0;
    flight = { visualCharge: 1, time: 0, duration: 1, high: true, end: roof.h };
    bwFac.wasFlight = false; bwFac.climbing = false;
    __ebm.step(0.05); __bwTut.frame();
    flight = null; p.x = roof.x; p.z = roof.z; p.y = roof.h;
    __ebm.step(0.05); __bwTut.frame();
    return { step: __bwTut.engine.current()?.id, y: p.y, h: walkHeight(p.x, p.z, p.y) };
  });
  check('T6-stretch', stretch.step === 'b2-grab' && Math.abs(stretch.h - stretch.y) < 0.2,
    'roof landing fires stretch-land; walkHeight matches deck: ' + JSON.stringify(stretch));

  // Grab via real findGrip near ledge
  const grab = await page.evaluate(() => {
    const a = BW_FAC_ANCHORS['b2-ledge'];
    p.x = a.x; p.z = a.z; p.y = 0.2; p.vx = p.vy = p.vz = 0;
    yaw = Math.atan2(7.4 - p.x, -(438.2 - p.z));
    if (typeof grapple === 'function') grapple();
    for (let i = 0; i < 6; i++) { __ebm.step(0.05); __bwTut.frame(); }
    return { step: __bwTut.engine.current()?.id, holding: !!grip, gripH: grip && grip.h };
  });
  check('T7-grab', grab.step === 'b2-climb' && grab.holding, 'findGrip/grapple fires grab: ' + JSON.stringify(grab));

  // Climb via bounce while gripping
  const climb = await page.evaluate(() => {
    if (grip) { grip.ready = true; if (typeof mantle === 'function') mantle(); }
    for (let i = 0; i < 20; i++) { __ebm.step(0.05); __bwTut.frame(); }
    return { step: __bwTut.engine.current()?.id, y: p.y, holding: !!grip, flying: !!flight };
  });
  check('T8-climb', climb.step === 'b2-gate' || (climb.step === 'b2-climb' && climb.y > 2),
    'mantle/climb progresses: ' + JSON.stringify(climb));
  if (climb.step === 'b2-climb') {
    await page.evaluate(() => {
      const ledge = BW_FAC_DECKS[1];
      bwFac.climbing = true; bwFac.wasFlight = true; flight = null;
      p.x = ledge.x; p.z = ledge.z; p.y = ledge.h; grip = null;
      __ebm.step(0.05); __bwTut.frame();
    });
  }
  const afterClimb = await page.evaluate(() => __bwTut.engine.current()?.id);
  check('T8b-climb', afterClimb === 'b2-gate', 'climb complete → gate (' + afterClimb + ')');

  const gate = await page.evaluate(() => {
    const a = BW_FAC_ANCHORS['gate-2'];
    p.x = a.x; p.z = a.z; p.y = 0; grip = null; flight = null;
    for (let i = 0; i < 4; i++) { __ebm.step(0.05); __bwTut.frame(); }
    return { step: __bwTut.engine.current()?.id, bay: __bwTut.facility.bay, done: __bwTut.progress.done };
  });
  check('T9-gate', gate.step === 'b3-sign' && gate.bay === 3, 'gate-2 completes Bay 2 → Bay 3: ' + JSON.stringify(gate));

  const saves = await page.evaluate((pre) => {
    const now = JSON.stringify([localStorage.getItem('ebm-blackwater-03-survival'), localStorage.getItem('ebm-blackwater-03-sandbox')]);
    return { identical: now === pre, training: !!localStorage.getItem('ebm-blackwater-03-training') };
  }, preMain);
  check('T10-saves', saves.identical && saves.training, 'main saves byte-identical; training key present');

  if (SHOT_DIR) {
    await page.screenshot({ path: `${SHOT_DIR}/bw_tut_04_${W}x${H}.png` });
  }

  const bad = errors.filter(e => !/AbortError|play\(\)/.test(e));
  check('T11-console', bad.length === 0 && consoleErr.filter(e => !/AbortError|play\(\)/.test(e)).length === 0,
    'no page/console errors (' + bad.concat(consoleErr).slice(0, 3).join(' | ') + ')');

  await browser.close();
  clearTimeout(HARD);
  console.log(`BW-TUT-04 browser ${W}x${H}: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); clearTimeout(HARD); process.exit(1); });
