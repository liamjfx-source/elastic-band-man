/**
 * BW-BOSS-01 — multi-stage district encounter architecture.
 * Pure module: catalogues telegraphed boss encounters with checkpoints,
 * escape routes, recoverable supplies and optional non-story rewards.
 * Opt-in host install is available; this PR does not wire source.html / assemble
 * and does not change live combat damage numbers.
 */
(function (root) {
'use strict';

const TASK = 'BW-BOSS-01';
const REGISTRY_VERSION = 1;

/** Reward kinds that never gate missions 1–10. */
const REWARD_KINDS = Object.freeze(['blueprint', 'record', 'cosmetic']);

/** Readable telegraph patterns (young-audience, non-gory). */
const TELEGRAPH_PATTERNS = Object.freeze([
  'lash',
  'dodge',
  'snare',
  'retreat',
  'brace'
]);

/**
 * District encounter blueprints from WORLD-01 §5.
 * Chamber types only — no exact secret coordinates in this public catalogue.
 */
const DISTRICT_ENCOUNTERS = Object.freeze([
  Object.freeze({
    id: 'ashwick_bellkeeper',
    district: 'Ashwick',
    codename: 'Bellkeeper',
    chamber: 'sealed civic basement',
    stages: Object.freeze([
      Object.freeze({
        id: 'bell_toll',
        telegraph: 'Bell ropes tighten — step clear of the swing arc',
        windupSec: 1.4,
        safeWindowSec: 0.9,
        pattern: 'dodge',
        supplyCache: Object.freeze({ id: 'ashwick_cloth', material: 'cloth', amount: 1 })
      }),
      Object.freeze({
        id: 'bell_lash',
        telegraph: 'Band whip flash — lash the clapper when it hangs still',
        windupSec: 1.1,
        safeWindowSec: 0.7,
        pattern: 'lash'
      }),
      Object.freeze({
        id: 'bell_retreat',
        telegraph: 'Final peal — fall back to the stair checkpoint',
        windupSec: 1.6,
        safeWindowSec: 1.2,
        pattern: 'retreat'
      })
    ]),
    checkpoint: Object.freeze({ label: 'stair landing', afterStage: 0 }),
    escape: Object.freeze({ label: 'service stair to street', alwaysOpenAfterCheckpoint: true }),
    reward: Object.freeze({
      kind: 'record',
      id: 'ashwick_bell_log',
      label: 'Bell tower duty log',
      storyGate: false
    })
  }),
  Object.freeze({
    id: 'ironworks_furnace_sentinel',
    district: 'Ironworks',
    codename: 'Furnace Sentinel',
    chamber: 'industrial furnace chamber',
    stages: Object.freeze([
      Object.freeze({
        id: 'heat_bloom',
        telegraph: 'Furnace vents glow — brace behind the coolant shields',
        windupSec: 1.5,
        safeWindowSec: 1.0,
        pattern: 'brace',
        supplyCache: Object.freeze({ id: 'ironworks_metal', material: 'metal', amount: 2 })
      }),
      Object.freeze({
        id: 'slag_snare',
        telegraph: 'Slag arms swing low — snare the hinge before the slam',
        windupSec: 1.3,
        safeWindowSec: 0.8,
        pattern: 'snare'
      }),
      Object.freeze({
        id: 'core_lash',
        telegraph: 'Core hatch opens — lash the glowing rivet cluster',
        windupSec: 1.0,
        safeWindowSec: 0.65,
        pattern: 'lash'
      })
    ]),
    checkpoint: Object.freeze({ label: 'coolant alcove', afterStage: 0 }),
    escape: Object.freeze({ label: 'maintenance catwalk exit', alwaysOpenAfterCheckpoint: true }),
    reward: Object.freeze({
      kind: 'blueprint',
      id: 'reinforced_glove',
      label: 'Reinforced glove schematic',
      storyGate: false
    })
  }),
  Object.freeze({
    id: 'greyfen_rootbound',
    district: 'Greyfen',
    codename: 'Rootbound',
    chamber: 'natural cavern root chamber',
    stages: Object.freeze([
      Object.freeze({
        id: 'root_sweep',
        telegraph: 'Root coils rise — dodge between the gaps',
        windupSec: 1.2,
        safeWindowSec: 0.85,
        pattern: 'dodge',
        supplyCache: Object.freeze({ id: 'greyfen_bands', material: 'bands', amount: 3 })
      }),
      Object.freeze({
        id: 'sap_snare',
        telegraph: 'Sap spray telegraph — snare the split trunk',
        windupSec: 1.35,
        safeWindowSec: 0.75,
        pattern: 'snare'
      }),
      Object.freeze({
        id: 'heartwood_lash',
        telegraph: 'Heartwood thrums — lash when the glow dims',
        windupSec: 1.1,
        safeWindowSec: 0.7,
        pattern: 'lash'
      })
    ]),
    checkpoint: Object.freeze({ label: 'dry ledge', afterStage: 0 }),
    escape: Object.freeze({ label: 'stream outlet to surface', alwaysOpenAfterCheckpoint: true }),
    reward: Object.freeze({
      kind: 'cosmetic',
      id: 'moss_band_tint',
      label: 'Moss band tint',
      storyGate: false
    })
  }),
  Object.freeze({
    id: 'hollowgate_archive_wraith',
    district: 'Hollowgate',
    codename: 'Archive Wraith',
    chamber: 'records vault',
    stages: Object.freeze([
      Object.freeze({
        id: 'page_flurry',
        telegraph: 'Ledgers lift — dodge the paper flurry lane',
        windupSec: 1.25,
        safeWindowSec: 0.9,
        pattern: 'dodge',
        supplyCache: Object.freeze({ id: 'hollowgate_parts', material: 'parts', amount: 1 })
      }),
      Object.freeze({
        id: 'index_brace',
        telegraph: 'Index cabinets slam — brace at the aisle marker',
        windupSec: 1.4,
        safeWindowSec: 1.0,
        pattern: 'brace'
      }),
      Object.freeze({
        id: 'seal_lash',
        telegraph: 'Vault seal softens — lash the wax lock',
        windupSec: 1.05,
        safeWindowSec: 0.7,
        pattern: 'lash'
      })
    ]),
    checkpoint: Object.freeze({ label: 'reading desk alcove', afterStage: 0 }),
    escape: Object.freeze({ label: 'clerk stair to lobby', alwaysOpenAfterCheckpoint: true }),
    reward: Object.freeze({
      kind: 'record',
      id: 'hollowgate_index_card',
      label: 'Restricted index card',
      storyGate: false
    })
  }),
  Object.freeze({
    id: 'quarantine_containment_warden',
    district: 'Quarantine',
    codename: 'Containment Warden',
    chamber: 'laboratory containment bay',
    stages: Object.freeze([
      Object.freeze({
        id: 'oz_pulse',
        telegraph: 'OZ-13 lamps pulse — retreat behind the decon stripe',
        windupSec: 1.5,
        safeWindowSec: 1.1,
        pattern: 'retreat',
        supplyCache: Object.freeze({ id: 'quarantine_chemical', material: 'chemical', amount: 1 })
      }),
      Object.freeze({
        id: 'clamp_snare',
        telegraph: 'Clamp arms telegraph — snare before the lock closes',
        windupSec: 1.2,
        safeWindowSec: 0.75,
        pattern: 'snare'
      }),
      Object.freeze({
        id: 'core_brace_lash',
        telegraph: 'Core hatch warning — brace, then lash the override stud',
        windupSec: 1.3,
        safeWindowSec: 0.8,
        pattern: 'lash'
      })
    ]),
    checkpoint: Object.freeze({ label: 'decontamination vestibule', afterStage: 0 }),
    escape: Object.freeze({ label: 'airlock to corridor', alwaysOpenAfterCheckpoint: true }),
    reward: Object.freeze({
      kind: 'blueprint',
      id: 'adhesive_snare',
      label: 'Adhesive snare schematic',
      storyGate: false
    })
  })
]);

const EXTENSION_SLOTS = Object.freeze({
  encounters: Object.freeze([])
});

const safeKey = (key) =>
  typeof key === 'string' && /^[a-z][a-z0-9_]*$/i.test(key) && !Object.hasOwn(Object.prototype, key);

function requireValid(condition, message) {
  if (!condition) throw new Error('Boss data: ' + message);
}

function validateEncounter(enc, seen) {
  requireValid(enc && safeKey(enc.id) && !seen.has(enc.id), 'duplicate or invalid id ' + enc?.id);
  seen.add(enc.id);
  requireValid(typeof enc.district === 'string' && enc.district.trim(), enc.id + ' district');
  requireValid(typeof enc.codename === 'string' && enc.codename.trim(), enc.id + ' codename');
  requireValid(typeof enc.chamber === 'string' && enc.chamber.trim(), enc.id + ' chamber');
  requireValid(Array.isArray(enc.stages) && enc.stages.length >= 2, enc.id + ' needs ≥2 stages');
  const stageIds = new Set();
  enc.stages.forEach((stage, i) => {
    requireValid(stage && safeKey(stage.id) && !stageIds.has(stage.id), enc.id + ' stage id');
    stageIds.add(stage.id);
    requireValid(typeof stage.telegraph === 'string' && stage.telegraph.trim(), stage.id + ' telegraph');
    requireValid(
      Number.isFinite(stage.windupSec) && stage.windupSec > 0 && stage.windupSec <= 8,
      stage.id + ' windup'
    );
    requireValid(
      Number.isFinite(stage.safeWindowSec) && stage.safeWindowSec > 0 && stage.safeWindowSec <= 8,
      stage.id + ' safe window'
    );
    requireValid(TELEGRAPH_PATTERNS.includes(stage.pattern), stage.id + ' pattern');
    if (stage.supplyCache) {
      const c = stage.supplyCache;
      requireValid(safeKey(c.id) && typeof c.material === 'string' && c.material.trim(), stage.id + ' cache');
      requireValid(Number.isSafeInteger(c.amount) && c.amount > 0, stage.id + ' cache amount');
    }
    // No exact world coordinates allowed in the public catalogue.
    requireValid(stage.x === undefined && stage.z === undefined && stage.y === undefined, stage.id + ' no coords');
  });
  requireValid(
    enc.checkpoint &&
      typeof enc.checkpoint.label === 'string' &&
      Number.isInteger(enc.checkpoint.afterStage) &&
      enc.checkpoint.afterStage >= 0 &&
      enc.checkpoint.afterStage < enc.stages.length,
    enc.id + ' checkpoint'
  );
  requireValid(
    enc.escape && typeof enc.escape.label === 'string' && enc.escape.alwaysOpenAfterCheckpoint === true,
    enc.id + ' escape'
  );
  requireValid(
    enc.reward &&
      REWARD_KINDS.includes(enc.reward.kind) &&
      safeKey(enc.reward.id) &&
      typeof enc.reward.label === 'string' &&
      enc.reward.storyGate === false,
    enc.id + ' reward'
  );
}

function catalogue(list = DISTRICT_ENCOUNTERS, extras = []) {
  const seen = new Set();
  const map = new Map();
  for (const enc of [...list, ...extras]) {
    validateEncounter(enc, seen);
    map.set(enc.id, enc);
  }
  return map;
}

function encounterById(id, list = DISTRICT_ENCOUNTERS) {
  return catalogue(list).get(id) || null;
}

function validateCatalogue(list = DISTRICT_ENCOUNTERS) {
  try {
    const book = catalogue(list, []);
    for (const slot of Object.keys(EXTENSION_SLOTS)) {
      catalogue(list, EXTENSION_SLOTS[slot]);
    }
    return { ok: true, errors: [], count: book.size };
  } catch (err) {
    return { ok: false, errors: [String(err.message || err)], count: 0 };
  }
}

/**
 * Isolated encounter state bag. Host combat HP / species tables stay authoritative.
 */
function createBossState(seed = {}) {
  return {
    activeId: null,
    phase: 'idle', // idle | engaged | cleared | escaped
    stageIndex: 0,
    stageElapsed: 0,
    checkpointReached: false,
    escapeOpen: false,
    suppliesTaken: Object.create(null),
    rewardsClaimed: Object.create(null),
    cleared: Object.create(null),
    inv: sanitizeInv(seed.inv),
    log: [],
    training: !!seed.training,
    // Explicit: this module never mutates live damage numbers.
    liveDamageUnchanged: true
  };
}

function activeEncounter(state) {
  if (!state?.activeId) return null;
  return encounterById(state.activeId);
}

function currentStage(state) {
  const enc = activeEncounter(state);
  if (!enc || state.phase !== 'engaged') return null;
  return enc.stages[state.stageIndex] || null;
}

function currentTelegraph(state) {
  const stage = currentStage(state);
  if (!stage) return null;
  const inWindup = state.stageElapsed < stage.windupSec;
  return {
    text: stage.telegraph,
    pattern: stage.pattern,
    phase: inWindup ? 'windup' : 'safe',
    remaining: inWindup
      ? stage.windupSec - state.stageElapsed
      : Math.max(0, stage.windupSec + stage.safeWindowSec - state.stageElapsed),
    readable: true,
    gory: false
  };
}

function issue(state, action) {
  if (state.training) return 'Unavailable in training';
  if (action === 'begin' && state.phase === 'engaged') return 'Already in an encounter';
  if (action === 'advance' && state.phase !== 'engaged') return 'No active encounter';
  if (action === 'escape') {
    if (state.phase !== 'engaged') return 'No active encounter';
    if (!state.escapeOpen) return 'Escape route closed';
  }
  if (action === 'reward' && state.phase !== 'cleared') return 'Encounter not cleared';
  return '';
}

function beginEncounter(state, encounterId) {
  const blocked = issue(state, 'begin');
  if (blocked) return { ok: false, issue: blocked };
  const enc = encounterById(encounterId);
  if (!enc) return { ok: false, issue: 'Unknown encounter' };
  if (state.cleared[encounterId]) return { ok: false, issue: 'Already cleared' };
  state.activeId = encounterId;
  state.phase = 'engaged';
  state.stageIndex = 0;
  state.stageElapsed = 0;
  state.checkpointReached = false;
  state.escapeOpen = false;
  state.log.push({ type: 'begin', id: encounterId });
  return { ok: true, encounter: enc };
}

function _reachCheckpoint(state, enc) {
  if (state.checkpointReached) return;
  if (state.stageIndex > enc.checkpoint.afterStage) {
    state.checkpointReached = true;
    state.escapeOpen = !!enc.escape.alwaysOpenAfterCheckpoint;
    state.log.push({ type: 'checkpoint', label: enc.checkpoint.label });
  }
}

function tick(state, dt) {
  if (state.phase !== 'engaged') return currentTelegraph(state);
  requireValid(Number.isFinite(dt) && dt >= 0 && dt < 5, 'tick dt');
  const enc = activeEncounter(state);
  const stage = enc && enc.stages[state.stageIndex];
  if (!enc || !stage) {
    // Defensive: malformed engaged state → idle rather than throw.
    state.phase = 'idle';
    state.activeId = null;
    state.stageIndex = 0;
    state.stageElapsed = 0;
    return null;
  }
  state.stageElapsed += dt;
  const total = stage.windupSec + stage.safeWindowSec;
  if (state.stageElapsed >= total) {
    // Auto-advance when the readable window closes without a player strike —
    // host may also call advanceStage during the safe window.
    _completeStage(state, enc, 'timeout');
  }
  return currentTelegraph(state);
}

function _completeStage(state, enc, reason) {
  const stage = enc.stages[state.stageIndex];
  state.log.push({ type: 'stage', id: stage.id, reason });
  if (stage.supplyCache && !state.suppliesTaken[stage.supplyCache.id]) {
    // Cache becomes available; recovery is explicit via recoverSupply.
    state.log.push({ type: 'supply_available', id: stage.supplyCache.id });
  }
  if (state.stageIndex >= enc.stages.length - 1) {
    state.phase = 'cleared';
    state.cleared[enc.id] = true;
    state.escapeOpen = true;
    state.checkpointReached = true;
    state.log.push({ type: 'cleared', id: enc.id });
    return;
  }
  state.stageIndex += 1;
  state.stageElapsed = 0;
  _reachCheckpoint(state, enc);
}

/**
 * Player resolves the current stage during the safe window (or host override).
 */
function advanceStage(state, opts) {
  opts = opts && typeof opts === 'object' ? opts : {};
  const blocked = issue(state, 'advance');
  if (blocked) return { ok: false, issue: blocked };
  const enc = activeEncounter(state);
  const stage = enc && enc.stages[state.stageIndex];
  if (!enc || !stage) return { ok: false, issue: 'No active encounter' };
  const inSafe =
    state.stageElapsed >= stage.windupSec &&
    state.stageElapsed < stage.windupSec + stage.safeWindowSec;
  if (opts.force !== true && !inSafe) {
    return { ok: false, issue: 'Wait for the safe window' };
  }
  _completeStage(state, enc, opts.force === true ? 'forced' : 'player');
  return { ok: true, phase: state.phase, stageIndex: state.stageIndex };
}

function recoverSupply(state, cacheId) {
  if (state.training) return { ok: false, issue: 'Unavailable in training' };
  // Search all encounters so post-clear pickup still works.
  let cache = null;
  let owner = null;
  for (const e of DISTRICT_ENCOUNTERS) {
    for (const stage of e.stages) {
      if (stage.supplyCache?.id === cacheId) {
        cache = stage.supplyCache;
        owner = e;
        break;
      }
    }
    if (cache) break;
  }
  if (!cache) return { ok: false, issue: 'Unknown supply cache' };
  const progressed =
    state.cleared[owner.id] ||
    (state.activeId === owner.id &&
      state.log.some((entry) => entry.type === 'supply_available' && entry.id === cacheId));
  if (!progressed) return { ok: false, issue: 'Supply not available yet' };
  if (state.suppliesTaken[cacheId]) return { ok: false, issue: 'Already recovered' };
  state.suppliesTaken[cacheId] = true;
  state.inv[cache.material] = (state.inv[cache.material] || 0) + cache.amount;
  state.log.push({ type: 'supply', id: cacheId, material: cache.material, amount: cache.amount });
  return { ok: true, material: cache.material, amount: cache.amount };
}

function escapeEncounter(state) {
  const blocked = issue(state, 'escape');
  if (blocked) return { ok: false, issue: blocked };
  const enc = activeEncounter(state);
  state.phase = 'escaped';
  state.log.push({ type: 'escape', label: enc?.escape?.label || 'exit' });
  state.activeId = null;
  state.stageIndex = 0;
  state.stageElapsed = 0;
  return { ok: true, label: enc?.escape?.label };
}

function claimReward(state, encounterId) {
  if (state.training) return { ok: false, issue: 'Unavailable in training' };
  const id = encounterId || state.activeId;
  const enc = encounterById(id);
  if (!enc) return { ok: false, issue: 'Unknown encounter' };
  if (!state.cleared[id]) return { ok: false, issue: 'Encounter not cleared' };
  if (state.rewardsClaimed[id]) return { ok: false, issue: 'Reward already claimed' };
  if (enc.reward.storyGate !== false) {
    return { ok: false, issue: 'Story-gated rewards are not allowed in BW-BOSS-01' };
  }
  state.rewardsClaimed[id] = {
    kind: enc.reward.kind,
    id: enc.reward.id,
    label: enc.reward.label,
    storyGate: false
  };
  state.log.push({ type: 'reward', id: enc.reward.id, kind: enc.reward.kind });
  return { ok: true, reward: state.rewardsClaimed[id] };
}

function serialize(state) {
  return {
    v: REGISTRY_VERSION,
    activeId: state.activeId,
    phase: state.phase,
    stageIndex: state.stageIndex,
    stageElapsed: state.stageElapsed,
    checkpointReached: !!state.checkpointReached,
    escapeOpen: !!state.escapeOpen,
    suppliesTaken: { ...state.suppliesTaken },
    rewardsClaimed: { ...state.rewardsClaimed },
    cleared: { ...state.cleared },
    inv: { ...state.inv },
    training: !!state.training,
    liveDamageUnchanged: true
  };
}

const KNOWN_PHASES = Object.freeze(['idle', 'engaged', 'cleared', 'escaped']);

function sanitizeInv(raw) {
  const out = Object.create(null);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw)) {
    if (safeKey(k) && Number.isSafeInteger(v) && v >= 0) out[k] = v;
  }
  return out;
}

function knownSupplyIds() {
  const ids = new Set();
  for (const enc of DISTRICT_ENCOUNTERS) {
    for (const stage of enc.stages) {
      if (stage.supplyCache?.id) ids.add(stage.supplyCache.id);
    }
  }
  return ids;
}

/**
 * Restore from a same-version bag. Malformed fields fall back to a safe idle
 * state so tick/advance never throw on null encounter/stage.
 */
function restore(saved) {
  const training = !!(saved && saved.training);
  if (!saved || saved.v !== REGISTRY_VERSION || typeof saved !== 'object') {
    return createBossState({ training });
  }

  const state = createBossState({ training, inv: sanitizeInv(saved.inv) });
  const supplyIds = knownSupplyIds();

  for (const [id, flag] of Object.entries(saved.cleared || {})) {
    if (encounterById(id) && flag) state.cleared[id] = true;
  }
  for (const [id, flag] of Object.entries(saved.suppliesTaken || {})) {
    if (supplyIds.has(id) && flag) state.suppliesTaken[id] = true;
  }
  for (const [id, reward] of Object.entries(saved.rewardsClaimed || {})) {
    const enc = encounterById(id);
    if (!state.cleared[id] || !enc || !reward || typeof reward !== 'object') continue;
    if (!REWARD_KINDS.includes(reward.kind) || reward.id !== enc.reward.id) continue;
    state.rewardsClaimed[id] = {
      kind: enc.reward.kind,
      id: enc.reward.id,
      label: enc.reward.label,
      storyGate: false
    };
  }

  let phase = KNOWN_PHASES.includes(saved.phase) ? saved.phase : 'idle';
  let activeId =
    typeof saved.activeId === 'string' && encounterById(saved.activeId) ? saved.activeId : null;
  let stageIndex = Number.isInteger(saved.stageIndex) ? saved.stageIndex : 0;
  let stageElapsed =
    Number.isFinite(saved.stageElapsed) && saved.stageElapsed >= 0 ? saved.stageElapsed : 0;
  let checkpointReached = !!saved.checkpointReached;
  let escapeOpen = !!saved.escapeOpen;

  if (phase === 'engaged') {
    const enc = activeId ? encounterById(activeId) : null;
    if (
      !enc ||
      state.cleared[activeId] ||
      stageIndex < 0 ||
      stageIndex >= enc.stages.length ||
      !Number.isFinite(stageElapsed) ||
      stageElapsed < 0
    ) {
      phase = 'idle';
      activeId = null;
      stageIndex = 0;
      stageElapsed = 0;
      checkpointReached = false;
      escapeOpen = false;
    }
  } else if (phase === 'cleared') {
    if (activeId && !state.cleared[activeId]) activeId = null;
    stageIndex = 0;
    stageElapsed = 0;
  } else if (phase === 'escaped' || phase === 'idle') {
    activeId = null;
    stageIndex = 0;
    stageElapsed = 0;
    if (phase === 'idle') {
      checkpointReached = false;
      escapeOpen = false;
    }
  }

  state.phase = phase;
  state.activeId = activeId;
  state.stageIndex = stageIndex;
  state.stageElapsed = stageElapsed;
  state.checkpointReached = checkpointReached;
  state.escapeOpen = escapeOpen;
  state.liveDamageUnchanged = true;
  return state;
}

function auditSnapshot() {
  const byDistrict = {};
  let stageCount = 0;
  for (const e of DISTRICT_ENCOUNTERS) {
    byDistrict[e.district] = (byDistrict[e.district] || 0) + 1;
    stageCount += e.stages.length;
  }
  return {
    task: TASK,
    registryVersion: REGISTRY_VERSION,
    encounterCount: DISTRICT_ENCOUNTERS.length,
    stageCount,
    byDistrict,
    rewardKinds: [...REWARD_KINDS],
    telegraphPatterns: [...TELEGRAPH_PATTERNS],
    extensionSlots: Object.fromEntries(
      Object.entries(EXTENSION_SLOTS).map(([k, v]) => [k, v.length])
    ),
    wiredToRuntime: false,
    changesLiveDamage: false,
    exactSecretLocations: false,
    storyRewardsGateMissions: false,
    overlapsWorldArchitecture: false
  };
}

/**
 * Opt-in host install — attaches lookup helpers only.
 * Does not replace hostiles/species/lash damage until an explicit shared-file claim.
 */
function install(host = globalThis) {
  const book = catalogue();
  host.BWBoss = {
    TASK,
    book,
    beginEncounter,
    tick,
    advanceStage,
    currentTelegraph,
    recoverSupply,
    escapeEncounter,
    claimReward,
    createBossState,
    serialize,
    restore
  };
  return host.BWBoss;
}

const BWBoss = {
  TASK,
  REGISTRY_VERSION,
  REWARD_KINDS,
  TELEGRAPH_PATTERNS,
  DISTRICT_ENCOUNTERS,
  EXTENSION_SLOTS,
  catalogue,
  encounterById,
  validateCatalogue,
  createBossState,
  activeEncounter,
  currentStage,
  currentTelegraph,
  issue,
  beginEncounter,
  tick,
  advanceStage,
  recoverSupply,
  escapeEncounter,
  claimReward,
  serialize,
  restore,
  auditSnapshot,
  install
};

  if (typeof module !== 'undefined' && module.exports) module.exports = BWBoss;
  else root.BWBoss = BWBoss;
})(typeof globalThis !== 'undefined' ? globalThis : this);
