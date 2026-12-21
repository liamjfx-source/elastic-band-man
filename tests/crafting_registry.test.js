// Run: node tests/crafting_registry.test.js
// BW-CRAFT-01 — live recipe parity + catalogue validation without browser host.
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const BWRecipes = require(path.join(__dirname, '..', 'gameplay', 'crafting.js'));

let n = 0;
const ok = (cond, msg) => {
  assert.ok(cond, msg);
  n++;
};

const ROOT = path.join(__dirname, '..');
const storySrc = fs.readFileSync(path.join(ROOT, 'progression', 'story.js'), 'utf8');
const stockSrc = fs.readFileSync(path.join(ROOT, 'construction', 'stock.js'), 'utf8');
const resourceNames = Function(
  stockSrc.match(/^const resourceNames=.*$/m)[0] + '; return resourceNames;'
)();
const stock = Object.keys(resourceNames);

const missionCount = (storySrc.match(/const storyMissions=\[/) &&
  [...storySrc.matchAll(/\{name:'[^']+'/g)].length) || 10;
// Missions are the first array of named mission objects before storyRecipes.
const missionsBlock = storySrc.match(/const storyMissions=\[([\s\S]*?)\];\nconst storyRecipes/);
ok(!!missionsBlock, 'found storyMissions');
const missionNames = [...missionsBlock[1].matchAll(/\{name:'([^']+)'/g)].map((m) => m[1]);
ok(missionNames.length === 10, 'ten live missions');

const recipesBlock = storySrc.match(/const storyRecipes=\[([\s\S]*?)\];\nconst storyFuture/);
ok(!!recipesBlock, 'found storyRecipes');
const liveObjects = [];
{
  const body = recipesBlock[1];
  let depth = 0;
  let start = -1;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === '{') {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0 && start >= 0) {
        liveObjects.push(body.slice(start, i + 1));
        start = -1;
      }
    }
  }
}
ok(liveObjects.length === 20, 'twenty live recipes');

function parseRecipe(text) {
  const id = text.match(/id:'([^']+)'/)[1];
  const name = text.match(/name:'((?:\\'|[^'])*)'/)[1];
  const step = Number(text.match(/step:(\d+)/)[1]);
  const cost = Object.fromEntries(
    [...text.match(/cost:\{([^}]+)\}/)[1].matchAll(/(\w+):(\d+)/g)].map((m) => [m[1], Number(m[2])])
  );
  const r = { id, name, step, cost };
  const gear = text.match(/gear:'(\w+)'/);
  if (gear) r.gear = gear[1];
  const tier = text.match(/tier:(\d+)/);
  if (tier) r.tier = Number(tier[1]);
  const machine = text.match(/machine:'(\w+)'/);
  if (machine) r.machine = machine[1];
  const station = text.match(/station:'(\w+)'/);
  if (station) r.station = station[1];
  const output = text.match(/output:\{([^}]+)\}/);
  if (output) {
    r.output = Object.fromEntries(
      [...output[1].matchAll(/(\w+):(\d+)/g)].map((m) => [m[1], Number(m[2])])
    );
  }
  const gearNeed = text.match(/gearNeed:'(\w+)'/);
  if (gearNeed) r.gearNeed = gearNeed[1];
  const desc = text.match(/desc:'((?:\\'|[^'])*)'/);
  if (desc) r.desc = desc[1];
  return r;
}

const existing = liveObjects.map(parseRecipe);
ok(existing.every((r) => r.id), 'parsed recipe ids');

const book = BWRecipes.catalogue(stock, missionNames, existing, []);
ok(book.recipes.size === 20, 'catalogue indexes 20');
ok(BWRecipes.extensions.length === 1 && BWRecipes.extensions[0].id === 'steel_crowbar', 'steel crowbar extension');

const withCrow = BWRecipes.catalogue(stock, missionNames, existing, BWRecipes.extensions);
ok(withCrow.recipes.size === 21, 'catalogue accepts crowbar extension');
ok(withCrow.equipped({ crowbar: 3 }, 'crowbar').id === 'steel_crowbar', 'equipped lookup');
ok(withCrow.equipped({}, 'crowbar') === null, 'missing gear is null');
ok(
  withCrow.missing(BWRecipes.extensions[0], {}) ===
    'Analyse Vale’s notebook at the research station',
  'research hint'
);
ok(withCrow.missing(BWRecipes.extensions[0], { bw2Analysed: true }) === '', 'research satisfied');

assert.throws(
  () =>
    BWRecipes.catalogue(stock, missionNames, existing, [
      { ...BWRecipes.extensions[0], id: 'stone_axe' }
    ]),
  /duplicate/
);
ok(true, 'rejects duplicate ids');

assert.throws(
  () =>
    BWRecipes.catalogue(stock, missionNames, existing, [
      { ...BWRecipes.extensions[0], id: 'bad_cost', cost: { tin: 1 } }
    ]),
  /invalid quantity/
);
ok(true, 'rejects unknown materials');

assert.throws(
  () =>
    BWRecipes.catalogue(stock, missionNames, existing, [
      {
        id: 'fake_machine',
        name: 'Fake',
        step: 3,
        machine: 'teleporter',
        cost: { wood: 1 }
      }
    ]),
  /placement support|station/
);
ok(true, 'rejects unsupported machine additions');

ok(BWRecipes.TASK === 'BW-CRAFT-01', 'task tag');
ok(typeof BWRecipes.install === 'function', 'install available for assembled candidate');

console.log('BW-CRAFT-01 crafting_registry tests: ' + n + ' assertions PASS');
