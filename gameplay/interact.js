/**
 * BW-INTERACT-01 — reusable world-object interaction registry.
 * Pure module: catalogues live affordance ranges and distinguishes
 * decorative vs usable props. Opt-in host install is available for
 * assembled candidates; this PR does not wire source.html / assemble.
 */
(function (root) {
'use strict';

const TASK = 'BW-INTERACT-01';
const REGISTRY_VERSION = 1;

/** Supported affordance verbs from WORLD-01 interaction policy + live game. */
const INTERACTION_KINDS = Object.freeze([
  'inspect',
  'loot',
  'salvage',
  'switch',
  'open',
  'read',
  'move',
  'place',
  'talk',
  'enter',
  'gather',
  'use',
  'collect',
  'claim',
  'deposit'
]);

/**
 * Canonical affordances mirroring live source.html ranges (bwTaskAction /
 * gather / doors / sites / machines). IDs are stable for tests and future wiring.
 */
const CANONICAL_AFFORDANCES = Object.freeze([
  Object.freeze({
    id: 'harvest_node',
    kind: 'gather',
    label: 'Harvest resource',
    range: 4,
    tapRange: 14,
    target: 'node',
    usable: true,
    notes: 'wood/stone/metal nodes; amount from storyGear'
  }),
  Object.freeze({
    id: 'salvage_structure',
    kind: 'salvage',
    label: 'Salvage structure',
    range: 3,
    tapRange: 14,
    target: 'structure',
    usable: true,
    notes: 'owned-plot protection checked by host'
  }),
  Object.freeze({
    id: 'reclaim_furniture',
    kind: 'salvage',
    label: 'Reclaim furniture',
    range: 2,
    tapRange: 14,
    target: 'furniture',
    usable: true,
    notes: 'surface reclaim; underground uses range 3'
  }),
  Object.freeze({
    id: 'collect_pickup',
    kind: 'loot',
    label: 'Collect supply',
    range: 1.7,
    tapRange: 14,
    target: 'pickup',
    usable: true,
    notes: 'explicit tap; plain bands still auto-collect in host'
  }),
  Object.freeze({
    id: 'talk_contact',
    kind: 'talk',
    label: 'Talk',
    range: 3.3,
    tapRange: 14,
    target: 'npc',
    usable: true
  }),
  Object.freeze({
    id: 'collect_evidence',
    kind: 'collect',
    label: 'Recover evidence',
    range: 2.2,
    tapRange: 14,
    target: 'evidence',
    usable: true
  }),
  Object.freeze({
    id: 'use_machine',
    kind: 'use',
    label: 'Use station',
    range: 2,
    tapRange: 14,
    target: 'machine',
    usable: true,
    notes: 'grid devices use range 3'
  }),
  Object.freeze({
    id: 'use_grid_device',
    kind: 'use',
    label: 'Use power device',
    range: 3,
    tapRange: 14,
    target: 'grid',
    usable: true
  }),
  Object.freeze({
    id: 'enter_site',
    kind: 'enter',
    label: 'Enter site',
    range: 3.6,
    tapRange: 14,
    target: 'site',
    usable: true
  }),
  Object.freeze({
    id: 'use_building_door',
    kind: 'open',
    label: 'Enter doorway',
    range: 3.4,
    tapRange: 14,
    target: 'door',
    usable: true,
    notes: 'cabin door uses tighter 1.4 m ready check'
  }),
  Object.freeze({
    id: 'dungeon_access',
    kind: 'enter',
    label: 'Use hatch/ladder',
    range: 2.65,
    tapRange: 14,
    target: 'dungeon',
    usable: true
  }),
  Object.freeze({
    id: 'claim_plot',
    kind: 'claim',
    label: 'Claim building',
    range: 8,
    tapRange: 8,
    target: 'plot',
    usable: true
  }),
  Object.freeze({
    id: 'deposit_storage',
    kind: 'deposit',
    label: 'Store supplies',
    range: 12,
    tapRange: 12,
    target: 'base',
    usable: true,
    notes: 'atBase uses 12 m claim radius'
  }),
  Object.freeze({
    id: 'inspect_prop',
    kind: 'inspect',
    label: 'Inspect',
    range: 2.5,
    tapRange: 14,
    target: 'prop',
    usable: true,
    notes: 'generic inspect for tagged props; decorative props reject'
  }),
  Object.freeze({
    id: 'read_record',
    kind: 'read',
    label: 'Read',
    range: 2.2,
    tapRange: 14,
    target: 'record',
    usable: true
  }),
  Object.freeze({
    id: 'switch_device',
    kind: 'switch',
    label: 'Switch',
    range: 2,
    tapRange: 14,
    target: 'switch',
    usable: true,
    notes: 'reserved; no live switches yet'
  })
]);

/** Extension slots remain empty until ChatGPT design + owner approval. */
const EXTENSION_SLOTS = Object.freeze({
  props: Object.freeze([]),
  switches: Object.freeze([]),
  records: Object.freeze([]),
  movers: Object.freeze([])
});

const safeKey = (key) =>
  typeof key === 'string' &&
  /^[a-z][a-z0-9_]*$/i.test(key) &&
  !Object.hasOwn(Object.prototype, key);

function requireValid(condition, message) {
  if (!condition) throw new Error('Interaction data: ' + message);
}

function createInteractState(overrides = {}) {
  return {
    sandbox: !!overrides.sandbox,
    playing: overrides.playing !== false,
    underground: !!overrides.underground,
    surface: overrides.surface !== false,
    atBase: !!overrides.atBase,
    blocked: !!overrides.blocked,
    inv: { ...(overrides.inv || {}) },
    store: { ...(overrides.store || {}) },
    flags: { ...(overrides.flags || {}) },
    log: []
  };
}

function distanceXZ(a, b) {
  return Math.hypot((a.x || 0) - (b.x || 0), (a.z || 0) - (b.z || 0));
}

function affordanceById(id, list = CANONICAL_AFFORDANCES) {
  return list.find((a) => a.id === id) || null;
}

/**
 * Decorative props are not runnable. Usable requires explicit usable:true
 * (or a registered affordance id). Unknown props default decorative.
 */
function classifyProp(prop) {
  if (!prop || typeof prop !== 'object') {
    return { usable: false, decorative: true, reason: 'missing prop' };
  }
  if (prop.decorative === true || prop.usable === false) {
    return { usable: false, decorative: true, reason: 'marked decorative' };
  }
  if (prop.affordanceId) {
    const a = affordanceById(prop.affordanceId);
    if (!a) return { usable: false, decorative: true, reason: 'unknown affordance' };
    return { usable: true, decorative: false, affordance: a };
  }
  if (prop.usable === true && prop.kind && INTERACTION_KINDS.includes(prop.kind)) {
    return {
      usable: true,
      decorative: false,
      affordance: {
        id: 'ad_hoc_' + prop.kind,
        kind: prop.kind,
        label: prop.label || prop.kind,
        range: Number(prop.range) || 2.5,
        tapRange: Number(prop.tapRange) || 14,
        target: prop.target || 'prop',
        usable: true
      }
    };
  }
  return { usable: false, decorative: true, reason: 'default decorative' };
}

function inRange(player, target, range) {
  if (!player || !target) return false;
  return distanceXZ(player, target) <= range;
}

/**
 * Resolve the best nearby usable candidate. Prefer smaller range matches,
 * then closer distance. Ignores decorative props.
 */
function resolveNearby(player, candidates, { maxTap = 14 } = {}) {
  let best = null;
  for (const prop of candidates || []) {
    const cls = classifyProp(prop);
    if (!cls.usable) continue;
    const a = cls.affordance;
    const dist = distanceXZ(player, prop);
    if (dist > Math.min(maxTap, a.tapRange || maxTap)) continue;
    const within = dist <= a.range;
    const score = within ? dist : dist + 100;
    if (!best || score < best.score) {
      best = { prop, affordance: a, distance: dist, within, score };
    }
  }
  return best;
}

function issue(affordance, state, prop, player) {
  if (!affordance) return 'Unknown interaction';
  if (!state.playing) return 'Not playing';
  if (state.blocked) return 'Path blocked';
  if (prop && (prop.decorative === true || prop.usable === false)) {
    return 'Decorative only';
  }
  if (prop && prop.affordanceId && prop.affordanceId !== affordance.id) {
    return 'Decorative only';
  }
  if (player && prop && prop.x != null && prop.z != null && !inRange(player, prop, affordance.range)) {
    return 'Move closer';
  }
  if (affordance.target === 'base' && !state.atBase && !state.sandbox) {
    return 'Return to your claimed base';
  }
  if (affordance.id === 'enter_site' && state.underground) return 'Unavailable underground';
  if (affordance.id === 'claim_plot' && state.underground) return 'Unavailable underground';
  return '';
}

/**
 * Isolated run for loot/inspect/read/switch/deposit/claim against a state bag.
 * Host-owned gather/combat/door physics stay in source.html until coordinated wiring.
 */
function run(affordance, state, prop = {}, player = null) {
  const error = issue(affordance, state, prop, player);
  if (error) return { ok: false, error };
  const kind = affordance.kind;
  if (kind === 'inspect' || kind === 'read') {
    const text = prop.text || prop.record || affordance.label;
    state.log.push({ kind, id: affordance.id, text });
    return { ok: true, kind, text };
  }
  if (kind === 'loot' || kind === 'collect') {
    if (prop.taken) return { ok: false, error: 'Already taken' };
    const material = prop.material || prop.loot;
    if (!material || !safeKey(material)) return { ok: false, error: 'Invalid loot' };
    // Default only when amount is missing; reject non-positive / non-integers.
    let amount;
    if (prop.amount === undefined || prop.amount === null) amount = 1;
    else if (!Number.isSafeInteger(prop.amount) || prop.amount <= 0) {
      return { ok: false, error: 'Invalid amount' };
    } else amount = prop.amount;
    state.inv[material] = (state.inv[material] || 0) + amount;
    prop.taken = true;
    state.log.push({ kind, id: affordance.id, material, amount });
    return { ok: true, kind, material, amount };
  }
  if (kind === 'switch') {
    prop.on = !prop.on;
    state.log.push({ kind, id: affordance.id, on: prop.on });
    return { ok: true, kind, on: prop.on };
  }
  if (kind === 'deposit') {
    if (!state.atBase && !state.sandbox) return { ok: false, error: 'Return to your claimed base' };
    for (const [k, n] of Object.entries(state.inv)) {
      state.store[k] = (state.store[k] || 0) + (n || 0);
      state.inv[k] = 0;
    }
    state.log.push({ kind, id: affordance.id });
    return { ok: true, kind };
  }
  if (kind === 'claim') {
    state.atBase = true;
    state.flags.claimed = prop.name || prop.id || true;
    state.log.push({ kind, id: affordance.id, name: state.flags.claimed });
    return { ok: true, kind, name: state.flags.claimed };
  }
  // gather/salvage/open/enter/talk/use/move/place remain host-owned.
  return {
    ok: false,
    error: 'Host-owned interaction — wire via coordinated claim',
    kind
  };
}

function catalogue(existing = CANONICAL_AFFORDANCES, additions = []) {
  const byId = new Map();
  for (const a of [...existing, ...additions]) {
    requireValid(a && safeKey(a.id) && !byId.has(a.id), 'duplicate or invalid ID ' + a?.id);
    requireValid(INTERACTION_KINDS.includes(a.kind), a.id + ' kind');
    requireValid(typeof a.label === 'string' && a.label.trim(), a.id + ' label');
    requireValid(Number.isFinite(a.range) && a.range > 0, a.id + ' range');
    requireValid(a.usable === true || a.usable === false, a.id + ' usable flag');
    byId.set(a.id, a);
  }
  return {
    affordances: byId,
    missingKind(kind) {
      return ![...byId.values()].some((a) => a.kind === kind);
    }
  };
}

function validateRegistry(list = CANONICAL_AFFORDANCES) {
  try {
    const book = catalogue(list, []);
    for (const slot of Object.keys(EXTENSION_SLOTS)) {
      catalogue(list, EXTENSION_SLOTS[slot]);
    }
    return { ok: true, errors: [], count: book.affordances.size };
  } catch (err) {
    return { ok: false, errors: [String(err.message || err)], count: 0 };
  }
}

function auditSnapshot() {
  const byKind = {};
  for (const a of CANONICAL_AFFORDANCES) byKind[a.kind] = (byKind[a.kind] || 0) + 1;
  return {
    task: TASK,
    registryVersion: REGISTRY_VERSION,
    affordanceCount: CANONICAL_AFFORDANCES.length,
    byKind,
    kinds: [...INTERACTION_KINDS],
    extensionSlots: Object.fromEntries(
      Object.entries(EXTENSION_SLOTS).map(([k, v]) => [k, v.length])
    ),
    wiredToRuntime: false,
    overlapsWorldArchitecture: false,
    overlapsConstructionPieces: false,
    hostOwnedKinds: Object.freeze([
      'gather',
      'salvage',
      'open',
      'enter',
      'talk',
      'use',
      'move',
      'place'
    ])
  };
}

/**
 * Opt-in host install — only attaches a lookup helper. Does not replace
 * gather/doors/prompts until an explicit shared-file claim.
 */
function install(host = globalThis) {
  const book = catalogue();
  host.BWInteract = {
    TASK,
    book,
    classifyProp,
    resolveNearby,
    issue,
    run,
    createInteractState
  };
  return host.BWInteract;
}

const BWInteract = {
  TASK,
  REGISTRY_VERSION,
  INTERACTION_KINDS,
  CANONICAL_AFFORDANCES,
  EXTENSION_SLOTS,
  createInteractState,
  distanceXZ,
  affordanceById,
  classifyProp,
  inRange,
  resolveNearby,
  issue,
  run,
  catalogue,
  validateRegistry,
  auditSnapshot,
  install
};

  if (typeof module !== 'undefined' && module.exports) module.exports = BWInteract;
  else root.BWInteract = BWInteract;
})(typeof globalThis !== 'undefined' ? globalThis : this);
