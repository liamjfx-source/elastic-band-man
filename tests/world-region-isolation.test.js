// Run: node tests/world-region-isolation.test.js
// BW-WORLD-03A — region-keyed spatial index, isolation, chunk keys, brute-force parity.
'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const spatial = require(path.join(ROOT, 'world', 'spatial-index.js'));
const regions = require(path.join(ROOT, 'world', 'regions.js'));

let n = 0;
const ok = (cond, msg) => {
  assert.ok(cond, msg);
  n += 1;
};

const idx = spatial.createSpatialIndex();
ok(idx.version === 1 && idx.task === 'BW-WORLD-03A', 'index version/task');
ok(idx.chunkSize === 32, 'default 32m chunks');
ok(spatial.CHUNK_SIZE_M === 32, 'exported chunk size');
ok(Array.isArray(spatial.REGION_KINDS) && spatial.REGION_KINDS.includes('dungeon'), 'region kinds');

ok(spatial.chunkKey('surface', 0, 30) === 'surface:0:0', 'chunk key origin');
ok(spatial.chunkKey('surface', 31.9, 63.9) === 'surface:0:1', 'chunk key near edge');
ok(spatial.chunkKey('surface', 32, 64) === 'surface:1:2', 'chunk key positive boundary');
ok(spatial.chunkKey('dungeon', -0.1, -0.1) === 'dungeon:-1:-1', 'negative chunk floor');
ok(spatial.chunkKey('dungeon', -32, -64) === 'dungeon:-1:-2', 'negative multiples');
ok(spatial.chunkKey('training', -33, 400) === 'training:-2:12', 'training negative x');

const parsed = spatial.parseChunkKey('surface-proposed:-3:4');
ok(parsed.region === 'surface-proposed' && parsed.cx === -3 && parsed.cz === 4, 'parse chunk key');

const a = idx.insert({ id: 's1', region: 'surface', x: 0, z: 30, radius: 1 });
ok(a.chunk === 'surface:0:0' && a.insertionSeq === 0, 'insert surface');
const d = idx.insert({ id: 'd1', region: 'dungeon', x: 0, z: 30, radius: 1 });
ok(d.chunk === 'dungeon:0:0', 'insert dungeon same xz different region');
ok(idx.size() === 2, 'two entries after dual-region insert');

const surfaceHit = idx.queryAabb('surface', { xMin: -1, xMax: 1, zMin: 29, zMax: 31 });
ok(surfaceHit.length === 1 && surfaceHit[0].id === 's1', 'surface aabb sees only surface');
const dungeonHit = idx.queryAabb('dungeon', { xMin: -1, xMax: 1, zMin: 29, zMax: 31 });
ok(dungeonHit.length === 1 && dungeonHit[0].id === 'd1', 'dungeon aabb sees only dungeon');
ok(idx.queryRadius('surface', 0, 30, 2).length === 1, 'surface radius isolated');
ok(idx.queryRadius('dungeon', 0, 30, 2).length === 1, 'dungeon radius isolated');

idx.insert({ id: 's2', region: 'surface', x: 0.5, z: 30.2, radius: 0 });
idx.insert({ id: 's0', region: 'surface', x: 0.2, z: 30.1, radius: 0 });
const tied = idx.queryAabb('surface', { xMin: -1, xMax: 1, zMin: 29, zMax: 31 });
ok(
  tied.map((e) => e.id).join(',') === 's0,s1,s2',
  'stable tie order by id within region'
);

const moved = idx.update('s1', { x: 40, z: 10 });
ok(moved.chunk === 'surface:1:0', 'update moves chunk');
ok(!idx.idsInChunk('surface:0:0').includes('s1'), 'old chunk cleared');
ok(idx.idsInChunk('surface:1:0').includes('s1'), 'new chunk listed');
ok(idx.remove('s1') === true && idx.get('s1') === null, 'remove');
ok(idx.remove('missing') === false, 'remove missing');

assert.throws(() => idx.insert({ id: 's0', region: 'surface', x: 1, z: 1 }), /duplicate/);
ok(true, 'duplicate id rejected');
assert.throws(() => idx.insert({ id: 'bad', region: 'surface', x: NaN, z: 0 }), /invalid x/);
ok(true, 'non-finite rejected');
assert.throws(() => idx.queryAabb('surface', { xMin: 2, xMax: 1, zMin: 0, zMax: 1 }), /inverted/);
ok(true, 'inverted aabb rejected');

// Overlapping proposed-surface vs dungeon x/z (WORLD-01 hard gate scenario)
idx.insert({ id: 'prop1', region: 'surface-proposed', x: 0, z: 220, radius: 2 });
idx.insert({ id: 'dung2', region: 'dungeon', x: 0, z: 220, radius: 2 });
ok(idx.queryAabb('surface-proposed', { xMin: -5, xMax: 5, zMin: 215, zMax: 225 }).length === 1, 'proposed isolation');
ok(idx.queryAabb('dungeon', { xMin: -5, xMax: 5, zMin: 215, zMax: 225 }).map((e) => e.id).includes('dung2'), 'dungeon at overlap');

// Edge / multi-chunk AABB
idx.insert({ id: 'edge1', region: 'lab', x: 31.5, z: -0.5, radius: 0.5 });
idx.insert({ id: 'edge2', region: 'lab', x: 32.5, z: -0.5, radius: 0.5 });
const edgeQ = idx.queryAabb('lab', { xMin: 30, xMax: 34, zMin: -2, zMax: 1 });
ok(edgeQ.length === 2, 'edge spans two chunks');
ok(edgeQ[0].id === 'edge1' && edgeQ[1].id === 'edge2', 'edge tie order');

// Large radius gather parity
idx.insert({ id: 'big', region: 'annex', x: 140, z: 0, radius: 40 });
idx.insert({ id: 'near', region: 'annex', x: 150, z: 5, radius: 1 });
const rad = idx.queryRadius('annex', 140, 0, 5);
const radBf = idx.bruteForceRadius('annex', 140, 0, 5);
ok(rad.length === radBf.length, 'radius count parity');
ok(rad.map((e) => e.id).join(',') === radBf.map((e) => e.id).join(','), 'radius id parity');

// Brute-force AABB parity over random inserts
const parity = spatial.createSpatialIndex({ chunkSize: 16 });
const rng = (() => {
  let s = 0xC0FFEE;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
})();
for (let i = 0; i < 120; i++) {
  const region = i % 2 === 0 ? 'surface' : 'training';
  parity.insert({
    id: `p${i}`,
    region,
    x: (rng() - 0.5) * 200,
    z: (rng() - 0.5) * 200,
    radius: rng() * 3
  });
}
const aabb = { xMin: -40, xMax: 25, zMin: -10, zMax: 55 };
const q = parity.queryAabb('surface', aabb);
const bf = parity.bruteForceAabb('surface', aabb);
ok(q.length === bf.length, 'aabb count parity');
ok(q.map((e) => e.id).join(',') === bf.map((e) => e.id).join(','), 'aabb id/order parity');

const counts = idx.operationCounts();
ok(counts.inserts >= 8 && counts.queries >= 1 && counts.removes >= 1, 'operation counts tracked');
ok(counts.candidatesTouched >= 1, 'candidates touched');

// WORLD-02 regions contract still forbids live expansion; isolation still required
ok(regions.regionIsolationRequired().required === true, 'WORLD-02 isolation still required');
ok(regions.assertLiveSurfaceUnexpanded(), 'live surface still unexpanded');
ok(regions.regionKindForPoint(0, 30) === 'surface', 'regions classify surface');
ok(regions.regionKindForPoint(0, 400) === 'training', 'regions classify training');

console.log(`BW-WORLD-03A world-region-isolation: ${n} assertions passed`);
