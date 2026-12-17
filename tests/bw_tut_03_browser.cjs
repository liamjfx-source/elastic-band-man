// BW-TUT-03 browser proof on the REAL assembled docs/Blackwater.html?test (390x844 + 844x390).
'use strict';
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL0 = process.env.GAME_URL || 'http://127.0.0.1:3523/docs/Blackwater.html';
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

  const btnInfo = await page.evaluate(() => {
    const b = document.getElementById('trainingLaunch');
    const r = b ? b.getBoundingClientRect() : null;
    return {
      text: b ? b.textContent.trim() : '',
      w: r ? Math.round(r.width) : 0,
      h: r ? Math.round(r.height) : 0,
      inView: !!(r && r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1),
      fieldGuideOpen: !!document.getElementById('fieldGuide')?.open,
    };
  });
  check('T1-btn', btnInfo.text.includes('PLAY TUTORIAL') && btnInfo.h >= 44 && btnInfo.w >= 140 && btnInfo.inView,
    'PLAY TUTORIAL visible without scroll (' + btnInfo.w + 'x' + btnInfo.h + ', text=' + btnInfo.text + ')');

  if (SHOT_DIR && W === 390) {
    await page.screenshot({ path: SHOT_DIR + '/bw_tut_03_start_390x844.png' });
  }

  await page.click('#trainingLaunch');
  await page.evaluate(() => { __ebm.step(0.05); if (typeof render === 'function') render(0.05); __bwTut.frame(); });
  const entered = await page.evaluate(() => ({
    active: __ebm.training.state.active,
    facOn: __bwTut.facility.on,
    bay: __bwTut.facility.bay,
    step: __bwTut.engine.current()?.id,
    fieldGuideOpen: !!document.getElementById('fieldGuide')?.open,
    cardVisible: !document.getElementById('bwTutCard')?.hidden,
  }));
  check('T2-enter', entered.active && entered.facOn && entered.bay === 1 && entered.step === 'b1-look' && !entered.fieldGuideOpen && entered.cardVisible,
    'PLAY TUTORIAL launched 3D Facility Bay 1 (not Field Guide): ' + JSON.stringify(entered));

  const cardFit = await page.evaluate(() => {
    const c = document.getElementById('bwTutCard');
    const r = c ? c.getBoundingClientRect() : null;
    const btns = [...document.querySelectorAll('#bwTutBtns button')].map(b => {
      const br = b.getBoundingClientRect();
      return { id: b.id, w: Math.round(br.width), h: Math.round(br.height) };
    });
    return {
      w: r ? Math.round(r.width) : 0,
      h: r ? Math.round(r.height) : 0,
      top: r ? Math.round(r.top) : -1,
      coversStick: !!(r && r.bottom > innerHeight - 140 && r.left < 140),
      btns,
    };
  });
  const touchOk = cardFit.btns.length >= 3 && cardFit.btns.every(b => b.h >= 44 && b.w >= 40);
  check('T2b-compact', cardFit.w > 0 && cardFit.w <= 240 && cardFit.h <= Math.round(H * 0.45) && !cardFit.coversStick && touchOk,
    'guidance card compact & touch-safe (' + cardFit.w + 'x' + cardFit.h + ', top=' + cardFit.top + ', btns=' + JSON.stringify(cardFit.btns) + ')');

  const afterLook = await page.evaluate(() => {
    yaw = 0; __ebm.step(0.05); yaw = 1.45; __ebm.step(0.05);
    if (typeof render === 'function') render(0.05);
    __bwTut.frame();
    return __bwTut.engine.current()?.id;
  });
  check('T3-look', afterLook === 'b1-walk', 'camera look -> ' + afterLook);

  if (SHOT_DIR) {
    const tag = W + 'x' + H;
    await page.screenshot({ path: SHOT_DIR + '/bw_tut_03_facility_' + tag + '.png' });
  }

  const afterWalk = await page.evaluate(() => {
    __ebm.move(0, 455); __ebm.step(0.05); __bwTut.frame();
    return __bwTut.engine.current()?.id;
  });
  check('T4-walk', afterWalk === 'b1-run', 'walk to ring -> ' + afterWalk);

  const afterRun = await page.evaluate(() => {
    __ebm.move(6.1, 457); touchRun = true; __ebm.step(0.05); touchRun = false; __bwTut.frame();
    return __bwTut.engine.current()?.id;
  });
  check('T5-run', afterRun === 'b1-bands', 'run to highlighted console -> ' + afterRun);

  const afterBands = await page.evaluate(() => {
    __ebm.step(0.05);
    const dipped = __ebm.state.p.hp;
    __ebm.move(-3.2, 454); __ebm.step(0.05); __bwTut.frame();
    return { dipped, hp: __ebm.state.p.hp, bands: __ebm.state.p.bands, step: __bwTut.engine.current()?.id };
  });
  check('T6-bands', afterBands.dipped === 72 && afterBands.hp === 100 && afterBands.bands >= 3 && afterBands.step === 'b1-map',
    'bands heal demo: ' + JSON.stringify(afterBands));

  const mapSel = await page.evaluate(() => {
    const mt = document.getElementById('mapToggle');
    return mt && mt.offsetParent !== null ? '#mapToggle' : '#mini';
  });
  await page.click(mapSel);
  const afterMap = await page.evaluate(() => ({
    step: __bwTut.engine.current()?.id,
    mapOpen: typeof mapOn !== 'undefined' ? mapOn : true,
  }));
  await page.keyboard.press('KeyM');
  check('T7-map', afterMap.step === 'b1-gate', 'real MAP toggle -> ' + JSON.stringify(afterMap));

  const afterGate = await page.evaluate(() => {
    __ebm.move(4.5, 448.4); __ebm.step(0.05); __bwTut.frame();
    return {
      step: __bwTut.engine.current()?.id,
      bay: __bwTut.progress.bay,
      done: __bwTut.progress.done,
      sheetOpen: !document.getElementById('bwTutSheet')?.hidden,
      hasLeaveBtn: !!document.getElementById('bwTutEnterFromBay1'),
    };
  });
  check('T8-gate', afterGate.step === 'b2-jump' && afterGate.bay === 2 && afterGate.done === 6 && afterGate.sheetOpen && afterGate.hasLeaveBtn,
    'Bay 1 complete banner & Bay 2 ready: ' + JSON.stringify(afterGate));

  await page.click('#bwTutEnterFromBay1');
  const afterLeave = await page.evaluate(() => ({
    active: __ebm.training.state.active,
    facOn: __bwTut.facility.on,
    trainingSave: !!localStorage.getItem('ebm-blackwater-03-training'),
    mainNow: JSON.stringify([localStorage.getItem('ebm-blackwater-03-survival'), localStorage.getItem('ebm-blackwater-03-sandbox')]),
  }));
  check('T9-leave', !afterLeave.active && !afterLeave.facOn && afterLeave.trainingSave && afterLeave.mainNow === preMain,
    'clean exit to main game, training save kept, main saves byte-identical');

  check('T10-errors', errors.length === 0 && consoleErr.length === 0,
    'zero pageerror/console.error (errors=' + errors.length + ', consoleErr=' + consoleErr.length + ')');

  await browser.close();
  clearTimeout(HARD);
  console.log('SUMMARY ' + W + 'x' + H + ': ' + pass + '/' + (pass + fail) + ' passed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
