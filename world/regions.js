/**
 * BW-WORLD-02 — region namespace contracts.
 * Interfaces only: no spatial index / chunk loader (those are BW-WORLD-03).
 * Live surface bounds stay at the legacy footprint; proposed extents are reserved plans.
 */
'use strict';

const LIVE_SURFACE_BOUNDS = Object.freeze({
  half: 67,
  end: 138,
  xMin: -67,
  xMax: 67,
  zMin: 15,
  zMax: 138
});

/** Proposed expansion from BW-WORLD-01 — not applied to gameplay in WORLD-02. */
const PROPOSED_SURFACE_BOUNDS = Object.freeze({
  xMin: -201,
  xMax: 201,
  zMin: 15,
  zMax: 261
});

const REGION_KINDS = Object.freeze([
  'surface',
  'lab',
  'annex',
  'dungeon',
  'training'
]);

const REGION_NAMESPACES = Object.freeze({
  surface: Object.freeze({
    id: 'surface',
    liveBounds: LIVE_SURFACE_BOUNDS,
    proposedBounds: PROPOSED_SURFACE_BOUNDS,
    liveExpanded: false
  }),
  lab: Object.freeze({
    id: 'lab',
    bounds: Object.freeze({ xMin: -14, xMax: 14, zMin: -96, zMax: 12 })
  }),
  annex: Object.freeze({
    id: 'annex',
    centers: Object.freeze([140, 192, 244, 296]),
    relative: Object.freeze({ xMin: -9.6, xMax: 9.6, zMin: -24.4, zMax: 8.4 })
  }),
  dungeon: Object.freeze({
    id: 'dungeon',
    x: Object.freeze([-4.54, 4.54]),
    zNote: '219-rooms*6 to 224; up to 12 rooms'
  }),
  training: Object.freeze({
    id: 'training',
    bounds: Object.freeze({ xMin: -9, xMax: 9, zMin: 380, zMax: 464 })
  })
});

function pointInRect(x, z, b) {
  return x >= b.xMin && x <= b.xMax && z >= b.zMin && z <= b.zMax;
}

/**
 * Classify a world point into a region namespace.
 * Uses existing coordinate conventions; does not enlarge live surface.
 */
function regionKindForPoint(x, z, opts = {}) {
  if (opts.underground) return 'dungeon';
  if (opts.facility || pointInRect(x, z, REGION_NAMESPACES.training.bounds)) return 'training';
  if (pointInRect(x, z, REGION_NAMESPACES.lab.bounds)) return 'lab';
  for (const cx of REGION_NAMESPACES.annex.centers) {
    const r = REGION_NAMESPACES.annex.relative;
    if (x >= cx + r.xMin && x <= cx + r.xMax && z >= r.zMin && z <= r.zMax) return 'annex';
  }
  if (pointInRect(x, z, LIVE_SURFACE_BOUNDS)) return 'surface';
  // Proposed districts are reserved — still report as surface-plan, not live.
  if (pointInRect(x, z, PROPOSED_SURFACE_BOUNDS)) return 'surface-proposed';
  return 'unknown';
}

function assertLiveSurfaceUnexpanded(bounds = LIVE_SURFACE_BOUNDS) {
  if (bounds.half !== 67 || bounds.end !== 138) {
    throw new Error('BW-WORLD-02 forbids live surfaceBounds expansion');
  }
  if (bounds.xMin !== -67 || bounds.xMax !== 67 || bounds.zMin !== 15 || bounds.zMax !== 138) {
    throw new Error('BW-WORLD-02 forbids live surface limit changes');
  }
  return true;
}

function regionIsolationRequired() {
  // WORLD-01 hard gate: proposed surface overlaps dungeon x/z and approaches training.
  return {
    required: true,
    reason: 'proposed surface overlaps dungeon coordinates and approaches training within far clip',
    deferredTo: 'BW-WORLD-03',
    liveExpanded: false
  };
}

module.exports = {
  LIVE_SURFACE_BOUNDS,
  PROPOSED_SURFACE_BOUNDS,
  REGION_KINDS,
  REGION_NAMESPACES,
  pointInRect,
  regionKindForPoint,
  assertLiveSurfaceUnexpanded,
  regionIsolationRequired
};
