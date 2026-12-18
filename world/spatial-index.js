/**
 * BW-WORLD-03A — region-keyed spatial index (pure module).
 * No gameplay wiring, no live bounds expansion, no save schema changes.
 *
 * Region namespaces isolate overlapping x/z (e.g. proposed surface vs dungeon).
 * Chunks are deterministic 32 m cells. Queries are bounded and tie-stable.
 */
'use strict';

const CHUNK_SIZE_M = 32;
const INDEX_VERSION = 1;
const TASK_ID = 'BW-WORLD-03A';

const REGION_KINDS = Object.freeze([
  'surface',
  'lab',
  'annex',
  'dungeon',
  'training',
  'surface-proposed'
]);

function assertFiniteNumber(name, value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`spatial-index invalid ${name}: ${JSON.stringify(value)}`);
  }
}

function assertRegion(region) {
  if (typeof region !== 'string' || !region) {
    throw new Error(`spatial-index invalid region: ${JSON.stringify(region)}`);
  }
  return region;
}

function assertId(id) {
  if (typeof id !== 'string' || !id) {
    throw new Error(`spatial-index invalid id: ${JSON.stringify(id)}`);
  }
  return id;
}

/**
 * Deterministic chunk key for a region + world point.
 * Floor division so negatives map correctly (e.g. x=-0.1 → chunk -1).
 */
function chunkKey(region, x, z, chunkSize = CHUNK_SIZE_M) {
  assertRegion(region);
  assertFiniteNumber('x', x);
  assertFiniteNumber('z', z);
  assertFiniteNumber('chunkSize', chunkSize);
  if (!(chunkSize > 0)) throw new Error('spatial-index chunkSize must be > 0');
  const cx = Math.floor(x / chunkSize);
  const cz = Math.floor(z / chunkSize);
  return `${region}:${cx}:${cz}`;
}

function chunkCoords(x, z, chunkSize = CHUNK_SIZE_M) {
  assertFiniteNumber('x', x);
  assertFiniteNumber('z', z);
  return Object.freeze({
    cx: Math.floor(x / chunkSize),
    cz: Math.floor(z / chunkSize)
  });
}

function parseChunkKey(key) {
  if (typeof key !== 'string' || !key) throw new Error('spatial-index invalid chunk key');
  const parts = key.split(':');
  if (parts.length < 3) throw new Error(`spatial-index malformed chunk key: ${key}`);
  const cz = Number(parts.pop());
  const cx = Number(parts.pop());
  const region = parts.join(':');
  if (!Number.isInteger(cx) || !Number.isInteger(cz) || !region) {
    throw new Error(`spatial-index malformed chunk key: ${key}`);
  }
  return Object.freeze({ region, cx, cz });
}

/** Stable tie-break: region, then id (lexicographic), then insertionSeq. */
function compareEntries(a, b) {
  if (a.region < b.region) return -1;
  if (a.region > b.region) return 1;
  if (a.id < b.id) return -1;
  if (a.id > b.id) return 1;
  return a.insertionSeq - b.insertionSeq;
}

function pointInAabb(x, z, aabb) {
  return x >= aabb.xMin && x <= aabb.xMax && z >= aabb.zMin && z <= aabb.zMax;
}

function circlesOverlap(ax, az, ar, bx, bz, br) {
  const dx = ax - bx;
  const dz = az - bz;
  const r = ar + br;
  return dx * dx + dz * dz <= r * r;
}

function createSpatialIndex(options = {}) {
  const chunkSize = options.chunkSize == null ? CHUNK_SIZE_M : options.chunkSize;
  assertFiniteNumber('chunkSize', chunkSize);
  if (!(chunkSize > 0)) throw new Error('spatial-index chunkSize must be > 0');

  /** @type {Map<string, object>} id → entry */
  const byId = new Map();
  /** @type {Map<string, Set<string>>} chunkKey → set of ids */
  const byChunk = new Map();
  let insertionSeq = 0;
  const stats = {
    inserts: 0,
    updates: 0,
    removes: 0,
    queries: 0,
    candidatesTouched: 0
  };

  function entrySnapshot(entry) {
    return Object.freeze({
      id: entry.id,
      region: entry.region,
      x: entry.x,
      z: entry.z,
      radius: entry.radius,
      meta: entry.meta,
      insertionSeq: entry.insertionSeq,
      chunk: entry.chunk
    });
  }

  function removeFromChunk(chunk, id) {
    const set = byChunk.get(chunk);
    if (!set) return;
    set.delete(id);
    if (set.size === 0) byChunk.delete(chunk);
  }

  function addToChunk(chunk, id) {
    let set = byChunk.get(chunk);
    if (!set) {
      set = new Set();
      byChunk.set(chunk, set);
    }
    set.add(id);
  }

  function insert(record) {
    const id = assertId(record && record.id);
    if (byId.has(id)) throw new Error(`spatial-index duplicate id: ${id}`);
    const region = assertRegion(record.region);
    assertFiniteNumber('x', record.x);
    assertFiniteNumber('z', record.z);
    const radius = record.radius == null ? 0 : record.radius;
    assertFiniteNumber('radius', radius);
    if (radius < 0) throw new Error('spatial-index radius must be >= 0');

    const chunk = chunkKey(region, record.x, record.z, chunkSize);
    const entry = {
      id,
      region,
      x: record.x,
      z: record.z,
      radius,
      meta: record.meta == null ? null : record.meta,
      insertionSeq: insertionSeq++,
      chunk
    };
    byId.set(id, entry);
    addToChunk(chunk, id);
    stats.inserts += 1;
    return entrySnapshot(entry);
  }

  function update(id, patch) {
    assertId(id);
    const prev = byId.get(id);
    if (!prev) throw new Error(`spatial-index missing id: ${id}`);
    const next = {
      id: prev.id,
      region: patch && patch.region != null ? assertRegion(patch.region) : prev.region,
      x: patch && patch.x != null ? patch.x : prev.x,
      z: patch && patch.z != null ? patch.z : prev.z,
      radius: patch && patch.radius != null ? patch.radius : prev.radius,
      meta: patch && Object.prototype.hasOwnProperty.call(patch, 'meta') ? patch.meta : prev.meta,
      insertionSeq: prev.insertionSeq,
      chunk: prev.chunk
    };
    assertFiniteNumber('x', next.x);
    assertFiniteNumber('z', next.z);
    assertFiniteNumber('radius', next.radius);
    if (next.radius < 0) throw new Error('spatial-index radius must be >= 0');
    next.chunk = chunkKey(next.region, next.x, next.z, chunkSize);
    if (next.chunk !== prev.chunk) {
      removeFromChunk(prev.chunk, id);
      addToChunk(next.chunk, id);
    }
    byId.set(id, next);
    stats.updates += 1;
    return entrySnapshot(next);
  }

  function remove(id) {
    assertId(id);
    const prev = byId.get(id);
    if (!prev) return false;
    byId.delete(id);
    removeFromChunk(prev.chunk, id);
    stats.removes += 1;
    return true;
  }

  function get(id) {
    assertId(id);
    const entry = byId.get(id);
    return entry ? entrySnapshot(entry) : null;
  }

  function size() {
    return byId.size;
  }

  function chunkCount() {
    return byChunk.size;
  }

  function operationCounts() {
    return Object.freeze({ ...stats });
  }

  function idsInChunk(key) {
    const set = byChunk.get(key);
    if (!set) return Object.freeze([]);
    return Object.freeze([...set].sort());
  }

  function gatherCandidateIds(region, xMin, xMax, zMin, zMax) {
    const cx0 = Math.floor(xMin / chunkSize);
    const cx1 = Math.floor(xMax / chunkSize);
    const cz0 = Math.floor(zMin / chunkSize);
    const cz1 = Math.floor(zMax / chunkSize);
    const ids = new Set();
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const key = `${region}:${cx}:${cz}`;
        const set = byChunk.get(key);
        if (!set) continue;
        for (const id of set) ids.add(id);
      }
    }
    stats.candidatesTouched += ids.size;
    return ids;
  }

  /**
   * Query entries whose centres lie inside the AABB, restricted to one region.
   * Results are sorted with stable tie order.
   */
  function queryAabb(region, aabb) {
    assertRegion(region);
    if (!aabb) throw new Error('spatial-index missing aabb');
    assertFiniteNumber('xMin', aabb.xMin);
    assertFiniteNumber('xMax', aabb.xMax);
    assertFiniteNumber('zMin', aabb.zMin);
    assertFiniteNumber('zMax', aabb.zMax);
    if (aabb.xMin > aabb.xMax || aabb.zMin > aabb.zMax) {
      throw new Error('spatial-index inverted aabb');
    }
    stats.queries += 1;
    const ids = gatherCandidateIds(region, aabb.xMin, aabb.xMax, aabb.zMin, aabb.zMax);
    const out = [];
    for (const id of ids) {
      const entry = byId.get(id);
      if (!entry || entry.region !== region) continue;
      if (pointInAabb(entry.x, entry.z, aabb)) out.push(entry);
    }
    out.sort(compareEntries);
    return Object.freeze(out.map(entrySnapshot));
  }

  /**
   * Query entries whose radius overlaps a circle, restricted to one region.
   */
  function queryRadius(region, x, z, radius) {
    assertRegion(region);
    assertFiniteNumber('x', x);
    assertFiniteNumber('z', z);
    assertFiniteNumber('radius', radius);
    if (radius < 0) throw new Error('spatial-index radius must be >= 0');
    stats.queries += 1;
    // Gather using query radius + max entry radius in this region so large-radius objects are not missed.
    let maxR = 0;
    for (const entry of byId.values()) {
      if (entry.region === region && entry.radius > maxR) maxR = entry.radius;
    }
    const reach = radius + maxR;
    const ids = gatherCandidateIds(region, x - reach, x + reach, z - reach, z + reach);
    const out = [];
    for (const id of ids) {
      const entry = byId.get(id);
      if (!entry || entry.region !== region) continue;
      if (circlesOverlap(x, z, radius, entry.x, entry.z, entry.radius)) out.push(entry);
    }
    out.sort(compareEntries);
    return Object.freeze(out.map(entrySnapshot));
  }

  /** Brute-force AABB query for parity tests (ignores chunks). */
  function bruteForceAabb(region, aabb) {
    assertRegion(region);
    const out = [];
    for (const entry of byId.values()) {
      if (entry.region !== region) continue;
      if (pointInAabb(entry.x, entry.z, aabb)) out.push(entry);
    }
    out.sort(compareEntries);
    return Object.freeze(out.map(entrySnapshot));
  }

  /** Brute-force radius query for parity tests. */
  function bruteForceRadius(region, x, z, radius) {
    assertRegion(region);
    const out = [];
    for (const entry of byId.values()) {
      if (entry.region !== region) continue;
      if (circlesOverlap(x, z, radius, entry.x, entry.z, entry.radius)) out.push(entry);
    }
    out.sort(compareEntries);
    return Object.freeze(out.map(entrySnapshot));
  }

  function allInRegion(region) {
    assertRegion(region);
    const out = [];
    for (const entry of byId.values()) {
      if (entry.region === region) out.push(entry);
    }
    out.sort(compareEntries);
    return Object.freeze(out.map(entrySnapshot));
  }

  return Object.freeze({
    version: INDEX_VERSION,
    task: TASK_ID,
    chunkSize,
    insert,
    update,
    remove,
    get,
    size,
    chunkCount,
    chunkKey: (region, x, z) => chunkKey(region, x, z, chunkSize),
    chunkCoords: (x, z) => chunkCoords(x, z, chunkSize),
    idsInChunk,
    queryAabb,
    queryRadius,
    bruteForceAabb,
    bruteForceRadius,
    allInRegion,
    operationCounts
  });
}

module.exports = {
  CHUNK_SIZE_M,
  INDEX_VERSION,
  TASK_ID,
  REGION_KINDS,
  chunkKey,
  chunkCoords,
  parseChunkKey,
  createSpatialIndex
};
