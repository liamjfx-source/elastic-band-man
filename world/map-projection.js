/**
 * BW-WORLD-02 — map projection / click-inverse contracts matching source plotMap.
 * Minimap stays local (39 m width). Full atlas uses region bounds. No pan/zoom UI yet.
 */
'use strict';

const { LIVE_SURFACE_BOUNDS } = require('./regions');

/** Surface atlas padding used by plotMap for Blackwater (one metre beyond limits). */
const LEGACY_SURFACE_MAP_BOUNDS = Object.freeze({
  left: -68,
  right: 68,
  top: 14,
  bottom: 139
});

const MINIMAP_WIDTH_M = 39;
const UNDERGROUND_MINIMAP_WIDTH_M = 21;

function legacySurfaceMapBounds() {
  return { ...LEGACY_SURFACE_MAP_BOUNDS };
}

function assertLegacyMapMatchesLimits(half = LIVE_SURFACE_BOUNDS.half, end = LIVE_SURFACE_BOUNDS.end) {
  const expected = {
    left: -(half + 1),
    right: half + 1,
    top: 14,
    bottom: end + 1
  };
  const b = LEGACY_SURFACE_MAP_BOUNDS;
  if (b.left !== expected.left || b.right !== expected.right || b.top !== expected.top || b.bottom !== expected.bottom) {
    throw new Error('legacy surface map bounds drifted from surfaceBounds padding contract');
  }
  return true;
}

/**
 * Build a projection state equivalent to plotMap's cx/cz/scale selection.
 * @param {object} opts
 * @param {boolean} opts.full
 * @param {number} opts.w canvas css width
 * @param {number} opts.h canvas css height
 * @param {number} opts.playerX
 * @param {number} opts.playerZ
 * @param {object} [opts.bounds] {left,right,top,bottom}
 * @param {boolean} [opts.underground]
 */
function createProjection(opts) {
  const bounds = opts.bounds || LEGACY_SURFACE_MAP_BOUNDS;
  const { left, right, top, bottom } = bounds;
  const full = !!opts.full;
  const w = opts.w;
  const h = opts.h;
  const underground = !!opts.underground;
  const scale = full
    ? Math.min((w - 36) / (right - left), (h - 36) / (bottom - top))
    : w / (underground ? UNDERGROUND_MINIMAP_WIDTH_M : MINIMAP_WIDTH_M);
  const cx = full ? (left + right) / 2 : opts.playerX;
  const cz = full ? (top + bottom) / 2 : opts.playerZ;
  return Object.freeze({
    full,
    w,
    h,
    left,
    right,
    top,
    bottom,
    cx,
    cz,
    scale,
    minimapWidthM: underground ? UNDERGROUND_MINIMAP_WIDTH_M : MINIMAP_WIDTH_M
  });
}

function worldToScreen(proj, x, z) {
  return {
    sx: proj.w / 2 + (x - proj.cx) * proj.scale,
    sy: proj.h / 2 + (z - proj.cz) * proj.scale
  };
}

function screenToWorld(proj, sx, sy) {
  return {
    x: proj.cx + (sx - proj.w / 2) / proj.scale,
    z: proj.cz + (sy - proj.h / 2) / proj.scale
  };
}

/** Round-trip check used by tests and future wiring. */
function projectionRoundTrip(proj, x, z, eps = 1e-9) {
  const { sx, sy } = worldToScreen(proj, x, z);
  const back = screenToWorld(proj, sx, sy);
  return Math.abs(back.x - x) <= eps && Math.abs(back.z - z) <= eps;
}

function inMapBounds(proj, x, z) {
  return x >= proj.left && x <= proj.right && z >= proj.top && z <= proj.bottom;
}

/**
 * Future full-map pan/zoom contract (not implemented in WORLD-02 UI).
 * District discovery stays data-only until a later claim wires the atlas.
 */
function fullMapDiscoveryContract() {
  return Object.freeze({
    minimapLocalWidthM: MINIMAP_WIDTH_M,
    fullMapNeedsPanZoom: true,
    discoverableDistricts: true,
    implementedInWorld02: false,
    deferredNote: 'pan/zoom + discoverable districts reserved after projection contracts land'
  });
}

module.exports = {
  LEGACY_SURFACE_MAP_BOUNDS,
  MINIMAP_WIDTH_M,
  UNDERGROUND_MINIMAP_WIDTH_M,
  legacySurfaceMapBounds,
  assertLegacyMapMatchesLimits,
  createProjection,
  worldToScreen,
  screenToWorld,
  projectionRoundTrip,
  inMapBounds,
  fullMapDiscoveryContract
};
