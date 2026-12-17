#!/usr/bin/env node
// BW-TUT-QA-04 — Runnable QA fixture & acceptance gate for Bay 2 Traversal.
// Baseline mode (default): validates current main traversal invariants, Bay 1 -> Bay 2
// continuity, save isolation, compact HUD CSS/copy budgets, and reports Stage 04 readiness
// diagnostics without failing on unimplemented Stage 04 gameplay.
// Candidate mode (--stage04): promotes all Stage 04 integration readiness checks to hard
// pass/fail assertions for reviewing the incoming BW-TUT-04 PR (Dot or Grok Build).
'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const STAGE04_MODE = process.argv.includes('--stage04');

let passed = 0;
let failed = 0;
const diagnostics = [];

function check(name, cond, detail) {
  if (cond) {
    passed++;
  } else {
    failed++;
    console.error('FAIL:', name, detail ? '— ' + detail : '');
  }
}

function stage04Gate(name, cond, detail) {
  if (STAGE04_MODE) {
    check('[STAGE04] ' + name, cond, detail);
  } else {
    diagnostics.push({ name, ready: !!cond, detail: detail || '' });
  }
}

function sha256(str) {
  return crypto.createHash('sha256').update(String(str)).digest('hex');
}

const sourceHtml = fs.readFileSync(path.join(ROOT, 'source.html'), 'utf8');
const trainingJs = fs.readFileSync(path.join(ROOT, 'tutorial/training.js'), 'utf8');
const objectivesJs = fs.readFileSync(path.join(ROOT, 'tutorial/objectives.js'), 'utf8');
const facilityJs = fs.readFileSync(path.join(ROOT, 'tutorial/facility.js'), 'utf8');
const guidanceJs = fs.readFileSync(path.join(ROOT, 'tutorial/guidance.js'), 'utf8');

// ---------------------------------------------------------------------------
// 1. Source Traversal Mechanics Invariants (source.html)
// ---------------------------------------------------------------------------
check('source: bounce() exists with vy=7.3', /function bounce\(\)\{[\s\S]{0,260}p\.vy=7\.3/.test(sourceHtml));
check('source: bounce() delegates to mantle() when grip active', /function bounce\(\)\{[^}]*if\(playing&&grip\)\{mantle\(\);return\}/.test(sourceHtml));
check('source: begin() starts stretch charge', /function begin\(x,y\)\{[^}]*charging=true/.test(sourceHtml));
check('source: aimAt() and bwRoofAim() exist', /function aimAt\(x,y\)\{/.test(sourceHtml) && /function bwRoofAim\(x,y\)\{/.test(sourceHtml));
check('source: bwArcClear() arc clearance check exists', /function bwArcClear\(plan\)\{/.test(sourceHtml));
check('source: route() produces CANCEL / OUT OF BOUNDS / HOLD FOR REACH / MOVE CLOSER / BLOCKED',
  sourceHtml.includes("'CANCEL'") &&
  sourceHtml.includes("'OUT OF BOUNDS'") &&
  sourceHtml.includes("'HOLD FOR REACH'") &&
  sourceHtml.includes("'MOVE CLOSER'") &&
  sourceHtml.includes("'BLOCKED — TRY ANOTHER ROOF EDGE'") &&
  sourceHtml.includes("plan.bad='BLOCKED'")
);
check('source: release() aborts launch when plan.bad', /function release\(\)\{[\s\S]{0,400}if\(plan\.bad\)\{note\(plan\.bad,1\);return\}/.test(sourceHtml));
check('source: findGrip() & bwRoofGrip() exist', /function findGrip\(\)\{/.test(sourceHtml) && /function bwRoofGrip\(b\)\{/.test(sourceHtml));
check('source: grapple() sets bwReleaseVisual on deliberate release (BW-53)',
  /function grapple\(\)\{[\s\S]{0,350}bwReleaseVisual=offset>0/.test(sourceHtml)
);
check('source: mantle() checks 32-step clearance and sets visualMantle',
  /function mantle\(\)\{[\s\S]{0,450}for\(let i=1;i<=32;i\+\+\)[\s\S]{0,200}plan\.visualMantle=true/.test(sourceHtml)
);
check('source: keyboard controls bind Space, KeyE, KeyF',
  sourceHtml.includes("e.code==='Space')bounce()") &&
  sourceHtml.includes("e.code==='KeyE')begin()") &&
  sourceHtml.includes("e.code==='KeyE')release()") &&
  sourceHtml.includes("e.code==='KeyF')grapple()")
);
check('source: touch controls bind bounceButton 260ms hold, #stretch, #grapple',
  sourceHtml.includes('bounceButton.onpointerdown') &&
  sourceHtml.includes('},260)') &&
  sourceHtml.includes("$('stretch').onpointerdown") &&
  sourceHtml.includes("$('grapple').onpointerdown")
);
check('source: maxReach() uses forms[] tiers (10, 17, 27, 42)',
  sourceHtml.includes("{name:'Loose',need:0,reach:10") &&
  sourceHtml.includes("{name:'Woven',need:3,reach:17") &&
  sourceHtml.includes('function maxReach(){return form().reach*(.48+.52*p.hp/100)}')
);

// ---------------------------------------------------------------------------
// 2. Objective Engine & Bay 1 -> Bay 2 Continuity (VM sandbox)
// ---------------------------------------------------------------------------
function createMemoryStorage(seed = {}) {
  const map = new Map(Object.entries(seed));
  return {
    get length() { return map.size; },
    key(i) { return [...map.keys()][i] ?? null; },
    getItem(k) { return map.has(String(k)) ? map.get(String(k)) : null; },
    setItem(k, v) { map.set(String(k), String(v)); },
    removeItem(k) { map.delete(String(k)); },
    _dump() { return Object.fromEntries(map.entries()); }
  };
}

const survivalSeed = JSON.stringify({ sandbox: false, p: { x: 4, z: 32, hp: 92, bands: 5 }, inv: {}, store: {}, xp: {}, nodes: [], structures: [] });
const sandboxSeed = JSON.stringify({ sandbox: true, p: { x: -2, z: 40, hp: 100, bands: 15 }, inv: {}, store: {}, xp: {}, nodes: [], structures: [] });
const legacySeed = JSON.stringify({ version: '0.12.7', p: { x: 0, z: 30, hp: 80, bands: 2 } });

const survivalHash0 = sha256(survivalSeed);
const sandboxHash0 = sha256(sandboxSeed);
const legacyHash0 = sha256(legacySeed);

const storage = createMemoryStorage({
  'ebm-blackwater-03-survival': survivalSeed,
  'ebm-blackwater-03-sandbox': sandboxSeed,
  'ebm-blackwater-03-legacy': legacySeed,
});

const ctx = vm.createContext({
  console,
  Math,
  Number,
  Object,
  Array,
  String,
  Boolean,
  JSON,
  localStorage: storage,
  p: { x: 0, y: 0, z: 461, vx: 0, vy: 0, vz: 0, hp: 100, bands: 0, face: 0 },
  yaw: 0,
  pitch: 0.38,
  keys: {},
  touchRun: false,
  sandbox: false,
  playing: true,
  saveWorld() {
    const payload = JSON.stringify({
      ...ctx.bwTrainingTag(),
      sandbox: false,
      p: { x: ctx.p.x, z: ctx.p.z, hp: ctx.p.hp, bands: ctx.p.bands },
      inv: {}, store: {}, xp: {}, nodes: [], structures: []
    });
    return ctx.bwSaveWrite(ctx.bwSaveKey(false), payload, storage);
  },
  sync() {},
  note() {},
});

vm.runInContext(trainingJs, ctx);
vm.runInContext(objectivesJs, ctx);
vm.runInContext(facilityJs, ctx);
Object.assign(ctx, vm.runInContext('({BW_TUT_COURSE, BW_FAC, BW_FAC_BAYS, BW_FAC_ANCHORS, bwTraining, bwFac})', ctx));

const course = ctx.BW_TUT_COURSE;
check('course: Bay 1 and Bay 2 phases present',
  course.phases[0].id === 'bay1' && course.phases[1].id === 'bay2'
);

const bay2Meta = ctx.BW_FAC_BAYS.find(b => b.bay === 2);
check('facility: Bay 2 bounds and spawn inside BW_FAC',
  bay2Meta &&
  bay2Meta.zMin === 436 && bay2Meta.zMax === 450 &&
  ctx.bwFacilityBayAt(bay2Meta.spawn.x, bay2Meta.spawn.z) === 2 &&
  !ctx.bwFacilityBlocked(bay2Meta.spawn.x, bay2Meta.spawn.z, 0)
);

// Activate training and run through Bay 1 -> Bay 2
ctx.bwTraining.active = true;
ctx.bwFac.engine = ctx.bwTutCreateEngine(course, {
  anchors: ctx.BW_FAC_ANCHORS,
});
const eng = ctx.bwFac.engine;

// Complete Bay 1 via actual predicates/events
check('bay1: starts at b1-look', eng.current().id === 'b1-look');
eng.tick(0.1, { x: 0, z: 461, y: 0, air: 0, yaw: 0, running: false });
eng.tick(0.1, { x: 0, z: 461, y: 0, air: 0, yaw: 1.5, running: false });
check('bay1: b1-look completes on yaw turn >= 1.2 rad', eng.current().id === 'b1-walk');

const ring = ctx.BW_FAC_ANCHORS['b1-ring'];
eng.tick(0.1, { x: ring.x, z: ring.z, y: 0, air: 0, yaw: 1.5, running: false });
check('bay1: b1-walk completes on reaching b1-ring', eng.current().id === 'b1-run');

const cons = ctx.BW_FAC_ANCHORS['b1-console'];
eng.tick(0.1, { x: cons.x, z: cons.z, y: 0, air: 0, yaw: 1.5, running: false });
check('bay1: b1-run ignores walking without running', eng.current().id === 'b1-run');
eng.tick(0.1, { x: cons.x, z: cons.z, y: 0, air: 0, yaw: 1.5, running: true });
check('bay1: b1-run completes when running to console', eng.current().id === 'b1-bands');

eng.event('bands-heal');
check('bay1: b1-bands completes on bands-heal event', eng.current().id === 'b1-map');

eng.event('map-open');
check('bay1: b1-map completes on map-open event', eng.current().id === 'b1-gate');

const gate1 = ctx.BW_FAC_ANCHORS['gate-1'];
eng.tick(0.1, { x: gate1.x, z: gate1.z, y: 0, air: 0, yaw: 0, running: false });
check('continuity: completing b1-gate transitions to bay2', eng.current().phase === 'bay2');

// Out-of-order & duplicate event idempotency in Bay 2
const firstB2 = eng.current().id;
const ignoredBefore = eng.state.ignored || 0;
eng.event('nonexistent-future-action');
check('bay2: out-of-order/wrong event ignored',
  eng.current().id === firstB2 && (eng.state.ignored || 0) > ignoredBefore
);

if (eng.current().success && eng.current().success.type === 'event') {
  const evName = eng.current().success.event;
  eng.event(evName);
  const afterFirst = eng.current().id;
  check('bay2: first step completes on real event (' + evName + ')', afterFirst !== firstB2);
  eng.event(evName);
  check('bay2: duplicate event is idempotent and does not skip next step', eng.current().id === afterFirst);
}

// Replay Bay 2 preserves Bay 1 completion
const replayed = ctx.bwTutReplayPhase('bay2');
check('bay2: bwTutReplayPhase("bay2") succeeds and preserves Bay 1 completion',
  replayed === true &&
  eng.current().phase === 'bay2' &&
  eng.state.done.has('b1-look') &&
  eng.state.done.has('b1-gate') &&
  ctx.bwFacilityBayAt(ctx.p.x, ctx.p.z) === 2
);

// ---------------------------------------------------------------------------
// 3. Save Isolation & Snapshot Round-Trip
// ---------------------------------------------------------------------------
ctx.saveWorld();
check('save: training writes only BW_TRAINING_KEY',
  storage.getItem('ebm-blackwater-03-training') !== null
);
check('save: training payload passes bwValidateTrainingPayload',
  ctx.bwValidateTrainingPayload(storage.getItem('ebm-blackwater-03-training')) === true
);
check('save: training refuses write to survival key',
  ctx.bwSaveWrite('ebm-blackwater-03-survival', '{}', storage) === false
);
check('save: training refuses write to sandbox key',
  ctx.bwSaveWrite('ebm-blackwater-03-sandbox', '{}', storage) === false
);
check('save: survival, sandbox, legacy payloads remain byte-identical',
  sha256(storage.getItem('ebm-blackwater-03-survival')) === survivalHash0 &&
  sha256(storage.getItem('ebm-blackwater-03-sandbox')) === sandboxHash0 &&
  sha256(storage.getItem('ebm-blackwater-03-legacy')) === legacyHash0
);
check('save: corrupt training payload rejected cleanly',
  ctx.bwValidateTrainingPayload('{"broken":true}') === false &&
  ctx.bwValidateTrainingPayload('not-json') === false
);

// ---------------------------------------------------------------------------
// 4. Compact HUD CSS & Bay 2 Copy Budget Invariants
// ---------------------------------------------------------------------------
check('hud: portrait compact width <= 200px rule present',
  guidanceJs.includes('@media (max-width:430px){#bwTutCard{') &&
  guidanceJs.includes('width:min(200px,calc(100vw - 132px))')
);
check('hud: landscape compact width <= 240px rule present',
  guidanceJs.includes('@media (max-height:500px){#bwTutCard{') &&
  guidanceJs.includes('width:min(240px,38vw)')
);
check('hud: action buttons enforce >= 44x44px touch targets',
  guidanceJs.includes('min-height:44px;min-width:44px')
);
check('hud: instruction text clamps at 2 lines',
  guidanceJs.includes('-webkit-line-clamp:2')
);

const bay2Phase = course.phases.find(ph => ph.id === 'bay2');
const longSteps = bay2Phase.steps.filter(s => (s.text && s.text.length > 64) || (s.keys && s.keys.length > 64));
check('hud: all Bay 2 step instructions fit compact <= 64 char budget',
  longSteps.length === 0,
  longSteps.map(s => s.id).join(', ')
);

// ---------------------------------------------------------------------------
// 5. Stage 04 Implementation Readiness Gates (diagnostic on main; strict with --stage04)
// ---------------------------------------------------------------------------
stage04Gate(
  'KeyR training guard (prevents teleporting to main world z=30)',
  /e\.code==='KeyR'[\s\S]{0,160}bwFacilityOn|e\.code==='KeyR'[\s\S]{0,160}bwTraining\.active/.test(sourceHtml),
  'source.html KeyR handler must reset to active bay checkpoint when in training'
);
stage04Gate(
  'ground/walkHeight facility surface hook for elevated Bay 2 platforms',
  /function ground\(x,z\)\{[^}]*bwFacility/.test(sourceHtml) || /function walkHeight\(x,z,y\)\{[\s\S]{0,180}bwFacility/.test(sourceHtml),
  'Elevated Bay 2 landing pads/roofs require a training-only surface height hook'
);
stage04Gate(
  'findGrip facility ledge hook for Bay 2 grappling',
  /function findGrip\(\)\{[\s\S]{0,350}bwFacility/.test(sourceHtml),
  'Bay 2 ledges require a training-only grapple lip provider'
);
stage04Gate(
  'bwTutEvent emitted from traversal actions (bounce/release/grapple/mantle)',
  /bwTutEvent\(['"]jump['"]\)/.test(sourceHtml) &&
  (/bwTutEvent\(['"](stretch|launch|stretch-launch)/.test(sourceHtml) || /bwTutEvent\(['"]grapple/.test(sourceHtml)),
  'Real traversal actions must emit bwTutEvent for Bay 2 objective predicates'
);
stage04Gate(
  'Bay 2 course covers jump, stretch, grapple, and climb/mantle steps',
  bay2Phase.steps.length >= 5 &&
  bay2Phase.steps.some(s => /stretch|aim|gap|roof/i.test(s.id + ' ' + s.title)) &&
  bay2Phase.steps.some(s => /grab|grapple|ledge/i.test(s.id + ' ' + s.title)) &&
  bay2Phase.steps.some(s => /climb|mantle/i.test(s.id + ' ' + s.title)),
  'Currently Bay 2 has ' + bay2Phase.steps.length + ' steps: ' + bay2Phase.steps.map(s => s.id).join(', ')
);

// Summary
console.log('BW-TUT-QA-04 traversal fixture (' + (STAGE04_MODE ? 'STAGE04-CANDIDATE' : 'BASELINE') + '): ' + passed + ' passed, ' + failed + ' failed');
if (!STAGE04_MODE) {
  const readyCount = diagnostics.filter(d => d.ready).length;
  console.log('Stage 04 readiness diagnostics: ' + readyCount + '/' + diagnostics.length + ' ready on current branch');
  for (const d of diagnostics) {
    console.log('  [' + (d.ready ? 'READY' : 'PENDING') + '] ' + d.name + (d.ready ? '' : ' — ' + d.detail));
  }
}
if (failed > 0) process.exit(1);
