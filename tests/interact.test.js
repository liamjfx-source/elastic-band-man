// Run: node tests/interact.test.js
// BW-INTERACT-01 — affordance registry, decorative default, resolve/run.
'use strict';

const path = require('node:path');
const assert = require('node:assert/strict');
const interact = require(path.join(__dirname, '..', 'gameplay', 'interact.js'));

let n = 0;
const ok = (cond, msg) => {
  assert.ok(cond, msg);
  n++;
};

const validated = interact.validateRegistry();
ok(validated.ok, 'registry validates: ' + validated.errors.join('; '));
ok(validated.count === interact.CANONICAL_AFFORDANCES.length, 'count matches');
ok(interact.EXTENSION_SLOTS.props.length === 0, 'no fake props');
ok(interact.auditSnapshot().wiredToRuntime === false, 'not wired');
ok(interact.auditSnapshot().overlapsWorldArchitecture === false, 'no world overlap');

const harvest = interact.affordanceById('harvest_node');
ok(harvest && harvest.range === 4 && harvest.kind === 'gather', 'harvest range 4');
ok(interact.affordanceById('collect_pickup').range === 1.7, 'pickup range');
ok(interact.affordanceById('talk_contact').range === 3.3, 'talk range');
ok(interact.affordanceById('use_grid_device').range === 3, 'grid range');
ok(interact.affordanceById('claim_plot').range === 8, 'claim range');

// Decorative default.
{
  const bare = interact.classifyProp({ x: 1, z: 2, name: 'rusted-barrel' });
  ok(bare.decorative && !bare.usable, 'unknown prop decorative');
  const marked = interact.classifyProp({ decorative: true, affordanceId: 'inspect_prop' });
  ok(marked.decorative, 'explicit decorative wins');
}

// Usable tagged prop.
{
  const prop = { x: 0, z: 0, affordanceId: 'inspect_prop', text: 'Hazard stencil' };
  const cls = interact.classifyProp(prop);
  ok(cls.usable && cls.affordance.id === 'inspect_prop', 'inspect usable');
}

// Resolve prefers in-range closer target.
{
  const player = { x: 0, z: 0 };
  const far = { x: 10, z: 0, affordanceId: 'inspect_prop', text: 'far' };
  const near = { x: 1, z: 0, affordanceId: 'inspect_prop', text: 'near' };
  const deco = { x: 0.5, z: 0, name: 'pole' };
  const hit = interact.resolveNearby(player, [far, deco, near]);
  ok(hit && hit.prop.text === 'near' && hit.within, 'resolve nearest usable');
}

// Out of range issue.
{
  const state = interact.createInteractState();
  const prop = { x: 9, z: 0, affordanceId: 'inspect_prop', text: 'far sign' };
  const a = interact.affordanceById('inspect_prop');
  ok(interact.issue(a, state, prop, { x: 0, z: 0 }) === 'Move closer', 'range gate');
}

// Inspect / read.
{
  const state = interact.createInteractState();
  const prop = { x: 0, z: 0, affordanceId: 'inspect_prop', text: 'OZ-13 warning' };
  const r = interact.run(interact.affordanceById('inspect_prop'), state, prop, { x: 0, z: 0 });
  ok(r.ok && r.text === 'OZ-13 warning' && state.log.length === 1, 'inspect logs text');
}

// Loot debit.
{
  const state = interact.createInteractState();
  const prop = {
    x: 0,
    z: 0,
    affordanceId: 'collect_pickup',
    material: 'parts',
    amount: 2
  };
  const r = interact.run(interact.affordanceById('collect_pickup'), state, prop, { x: 0, z: 0 });
  ok(r.ok && state.inv.parts === 2 && prop.taken, 'loot once');
  ok(!interact.run(interact.affordanceById('collect_pickup'), state, prop, { x: 0, z: 0 }).ok, 'no double loot');
}

// Switch toggle.
{
  const state = interact.createInteractState();
  const prop = { x: 0, z: 0, affordanceId: 'switch_device', on: false };
  const a = interact.affordanceById('switch_device');
  ok(interact.run(a, state, prop, { x: 0, z: 0 }).on === true, 'switch on');
  ok(interact.run(a, state, prop, { x: 0, z: 0 }).on === false, 'switch off');
}

// Claim / deposit.
{
  const state = interact.createInteractState({ inv: { wood: 3, stone: 1 } });
  const claim = interact.run(
    interact.affordanceById('claim_plot'),
    state,
    { x: 0, z: 0, name: 'WORKSHOP', affordanceId: 'claim_plot' },
    { x: 0, z: 0 }
  );
  ok(claim.ok && state.atBase && state.flags.claimed === 'WORKSHOP', 'claim');
  const dep = interact.run(interact.affordanceById('deposit_storage'), state, {}, { x: 0, z: 0 });
  ok(dep.ok && state.store.wood === 3 && state.inv.wood === 0, 'deposit');
}

// Host-owned kinds do not fake success.
{
  const state = interact.createInteractState();
  const r = interact.run(interact.affordanceById('harvest_node'), state, { x: 0, z: 0 }, { x: 0, z: 0 });
  ok(!r.ok && /Host-owned/.test(r.error), 'gather stays host-owned');
}

// Catalogue rejects bad additions.
assert.throws(
  () =>
    interact.catalogue(interact.CANONICAL_AFFORDANCES, [
      { id: 'harvest_node', kind: 'gather', label: 'dup', range: 1, usable: true }
    ]),
  /duplicate/
);
ok(true, 'rejects duplicate ids');

assert.throws(
  () =>
    interact.catalogue(interact.CANONICAL_AFFORDANCES, [
      { id: 'bad_kind', kind: 'explode', label: 'nope', range: 1, usable: true }
    ]),
  /kind/
);
ok(true, 'rejects unknown kinds');

const host = {};
interact.install(host);
ok(host.BWInteract && host.BWInteract.TASK === 'BW-INTERACT-01', 'opt-in install attaches lookup');


// Invalid loot amounts must not mutate taken / inventory / log.
{
  const state = interact.createInteractState();
  const a = interact.affordanceById('collect_pickup');
  for (const amount of [-2, 1.25, 0]) {
    const prop = { x: 0, z: 0, affordanceId: 'collect_pickup', material: 'wood', amount };
    const before = { taken: prop.taken, inv: { ...state.inv }, log: state.log.length };
    const r = interact.run(a, state, prop, { x: 0, z: 0 });
    ok(!r.ok && r.error === 'Invalid amount', 'reject amount ' + amount);
    ok(prop.taken !== true && state.log.length === before.log, 'no mutate on bad amount ' + amount);
    ok(Object.keys(state.inv).length === Object.keys(before.inv).length, 'inv unchanged ' + amount);
  }
  const okProp = { x: 0, z: 0, affordanceId: 'collect_pickup', material: 'wood' };
  const r = interact.run(a, state, okProp, { x: 0, z: 0 });
  ok(r.ok && r.amount === 1 && state.inv.wood === 1, 'missing amount defaults to 1');
}

// Module IIFE concatenates beside a peer TASK without parse failure.
{
  const fs = require('node:fs');
  const src = fs.readFileSync(path.join(__dirname, '..', 'gameplay', 'interact.js'), 'utf8');
  const peer = "'use strict';\nconst TASK = 'BW-PEER';\nglobalThis.BWPeer = { TASK };\n";
  let parsed = true;
  try { new Function(peer + src); } catch (err) { parsed = false; assert.fail(err.message); }
  ok(parsed, 'interact IIFE concatenates beside peer TASK');
}

console.log('BW-INTERACT-01 interact tests: ' + n + ' assertions PASS');
