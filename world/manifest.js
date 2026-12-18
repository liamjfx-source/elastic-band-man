/**
 * BW-WORLD-02 — stable placement manifest built from design/BW-WORLD-01.json.
 * Does not mutate live gameplay arrays or expand surfaceBounds.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const regions = require('./regions');
const modules = require('./modules');
const mapProjection = require('./map-projection');

const ROOT = path.join(__dirname, '..');
const DESIGN_PATH = path.join(ROOT, 'design', 'BW-WORLD-01.json');

const MANIFEST_VERSION = 1;
const LIVE_BOUNDS_EXPANDED = false;

function loadDesign(filePath = DESIGN_PATH) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const design = JSON.parse(raw);
  if (!design || !design.surface || !Array.isArray(design.zones)) {
    throw new Error('BW-WORLD-01 design JSON missing required fields');
  }
  return design;
}

function freezeList(list) {
  return Object.freeze(list.map((row) => (Array.isArray(row) ? Object.freeze(row.slice()) : Object.freeze({ ...row }))));
}

function legacyPlotsFromDesign(design) {
  return freezeList(
    design.protected.plots.map(([name, x, z]) => ({
      name,
      x,
      z,
      owned: false
    }))
  );
}

function legacySitesFromDesign(design) {
  return freezeList(
    design.protected.sites.map(([name, x, z, toX, toZ]) => ({
      name,
      x,
      z,
      to: Object.freeze([toX, toZ])
    }))
  );
}

/**
 * Durable placement ID: bw:<district>:<block>:<building>:<piece>:<slot>
 * Matches WORLD-01 example style (bw:ashwick:block01:shop01:wall:n:02).
 * Colon is the segment separator; only `slot` may contain ':' (e.g. n:02).
 * Other segments reject ':' and other non-[a-z0-9_-] characters (no silent rewrite).
 */
function sanitizePlacementSegment(name, value, { allowColon = false } = {}) {
  if (value == null || value === '') throw new Error(`stablePlacementId missing ${name}`);
  const s = String(value).trim().toLowerCase().replace(/\s+/g, '_');
  const re = allowColon ? /^[a-z0-9_.:-]+$/ : /^[a-z0-9_-]+$/;
  if (!re.test(s)) {
    throw new Error(`stablePlacementId invalid ${name}: ${JSON.stringify(value)}`);
  }
  return s;
}

function stablePlacementId(parts) {
  const district = sanitizePlacementSegment('district', parts.district);
  const block = sanitizePlacementSegment('block', parts.block);
  const building = sanitizePlacementSegment('building', parts.building);
  const piece = sanitizePlacementSegment('piece', parts.piece);
  const slot = sanitizePlacementSegment('slot', parts.slot, { allowColon: true });
  return `bw:${district}:${block}:${building}:${piece}:${slot}`;
}

function assertImmutableOrder(original, candidate, label) {
  if (!Array.isArray(original) || !Array.isArray(candidate)) {
    throw new Error(`${label}: expected arrays`);
  }
  if (original.length !== candidate.length) {
    throw new Error(`${label}: length changed (${original.length} → ${candidate.length})`);
  }
  for (let i = 0; i < original.length; i++) {
    const a = original[i];
    const b = candidate[i];
    const aKey = typeof a === 'string' ? a : a.name || a.id || JSON.stringify(a);
    const bKey = typeof b === 'string' ? b : b.name || b.id || JSON.stringify(b);
    if (aKey !== bKey) {
      throw new Error(`${label}: order/id changed at ${i}: ${aKey} → ${bKey}`);
    }
  }
  return true;
}

function footprintM2(bounds) {
  // bounds: [xMin,xMax,zMin,zMax]
  return (bounds[1] - bounds[0]) * (bounds[3] - bounds[2]);
}

function zonesNonOverlapping(zones) {
  for (let i = 0; i < zones.length; i++) {
    for (let j = i + 1; j < zones.length; j++) {
      const a = zones[i].bounds;
      const b = zones[j].bounds;
      const overlapX = a[0] < b[1] && a[1] > b[0];
      const overlapZ = a[2] < b[3] && a[3] > b[2];
      if (overlapX && overlapZ) {
        throw new Error(`zones overlap: ${zones[i].id} vs ${zones[j].id}`);
      }
    }
  }
  return true;
}

function landmarkInZone(zone, landmarks) {
  for (const [name, x, z] of landmarks || []) {
    const b = zone.bounds;
    if (!(x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3])) {
      throw new Error(`landmark ${name} outside zone ${zone.id}`);
    }
  }
  return true;
}

function validateDesignContracts(design = loadDesign()) {
  const checks = [];
  const existing = design.surface.existing;
  const proposed = design.surface.proposed;
  const baseArea = footprintM2(existing);
  const targetArea = footprintM2(proposed);
  checks.push(['baseline footprint', baseArea === design.surface.baselineFootprintM2]);
  checks.push(['target footprint', targetArea === design.surface.targetFootprintM2]);
  checks.push(['sixfold target', targetArea === baseArea * 6]);
  checks.push(['live expansion flag off', LIVE_BOUNDS_EXPANDED === false]);
  checks.push(['keep plot names', design.protected.keepOriginalPlotNames === true]);
  checks.push(['keep node order', design.protected.keepOriginalNodesOrder === true]);
  checks.push(['keep cache ids', design.protected.keepOriginalCacheIds === true]);
  checks.push(['no paid jobs', (design.proposedBudgets?.newAssetJobsAuthorized ?? 0) === 0]);

  zonesNonOverlapping(design.zones);
  checks.push(['zones non-overlapping', true]);

  let plannedBuildings = 0;
  for (const zone of design.zones) {
    plannedBuildings += zone.buildings || 0;
    landmarkInZone(zone, zone.landmarks);
  }
  checks.push(['planned building count', plannedBuildings === 91]);

  const legacyPlots = legacyPlotsFromDesign(design);
  checks.push(['legacy plot count', legacyPlots.length === 11]);
  assertImmutableOrder(legacyPlots, legacyPlotsFromDesign(design), 'legacy plots');

  regions.assertLiveSurfaceUnexpanded();
  mapProjection.assertLegacyMapMatchesLimits();
  checks.push(['live surface unexpanded', true]);
  checks.push(['legacy map padding', true]);

  const failed = checks.filter(([, ok]) => !ok);
  if (failed.length) {
    throw new Error('design contract failures: ' + failed.map(([n]) => n).join(', '));
  }
  return { passed: checks.length, checks };
}

function buildManifest(design = loadDesign()) {
  const isolation = regions.regionIsolationRequired();
  const districts = design.zones.map((z) =>
    Object.freeze({
      id: z.id,
      name: z.name,
      bounds: Object.freeze(z.bounds.slice()),
      existing: !!z.existing,
      buildings: z.buildings || 0,
      landmarks: freezeList(z.landmarks || []),
      routes: Object.freeze((z.routes || []).slice()),
      live: !!z.existing && !LIVE_BOUNDS_EXPANDED
    })
  );

  const roads = freezeList(
    (design.roads || []).map((r) => ({
      id: r.id,
      from: Object.freeze(r.from.slice()),
      to: Object.freeze(r.to.slice()),
      width: r.width,
      kind: r.kind
    }))
  );

  return Object.freeze({
    version: MANIFEST_VERSION,
    task: 'BW-WORLD-02',
    liveBoundsExpanded: LIVE_BOUNDS_EXPANDED,
    liveSurface: regions.LIVE_SURFACE_BOUNDS,
    proposedSurface: regions.PROPOSED_SURFACE_BOUNDS,
    regionIsolation: isolation,
    districts: Object.freeze(districts),
    roads,
    legacyPlots: legacyPlotsFromDesign(design),
    legacySites: legacySitesFromDesign(design),
    modules: modules.moduleContract(),
    map: Object.freeze({
      legacySurfaceMapBounds: mapProjection.LEGACY_SURFACE_MAP_BOUNDS,
      minimapWidthM: mapProjection.MINIMAP_WIDTH_M,
      discovery: mapProjection.fullMapDiscoveryContract()
    }),
    budgets: Object.freeze({ ...(design.proposedBudgets || {}) }),
    sourceDesignCommit: design.sourceCommit || null
  });
}

module.exports = {
  MANIFEST_VERSION,
  LIVE_BOUNDS_EXPANDED,
  DESIGN_PATH,
  loadDesign,
  legacyPlotsFromDesign,
  legacySitesFromDesign,
  stablePlacementId,
  assertImmutableOrder,
  footprintM2,
  zonesNonOverlapping,
  validateDesignContracts,
  buildManifest,
  regions,
  modules,
  mapProjection
};
