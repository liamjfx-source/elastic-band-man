// Run: node tests/world-manifest.test.js
// BW-WORLD-02 — stable manifest, module/region contracts, map projection/inverse.
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const ROOT = path.join(__dirname, '..');
const manifest = require(path.join(ROOT, 'world', 'manifest.js'));
const regions = require(path.join(ROOT, 'world', 'regions.js'));
const modules = require(path.join(ROOT, 'world', 'modules.js'));
const mapProjection = require(path.join(ROOT, 'world', 'map-projection.js'));

let n = 0;
const ok = (cond, msg) => {
  assert.ok(cond, msg);
  n++;
};

const design = manifest.loadDesign();
const built = manifest.buildManifest(design);
const validated = manifest.validateDesignContracts(design);

ok(validated.passed >= 12, 'design contracts pass');
ok(built.version === 1 && built.task === 'BW-WORLD-02', 'manifest version/task');
ok(built.liveBoundsExpanded === false, 'live bounds not expanded');
ok(built.liveSurface.half === 67 && built.liveSurface.end === 138, 'live surfaceBounds match source');
ok(built.proposedSurface.xMin === -201 && built.proposedSurface.xMax === 201, 'proposed extents reserved');
ok(built.regionIsolation.required === true && built.regionIsolation.deferredTo === 'BW-WORLD-03', 'isolation gated to WORLD-03');

ok(built.districts.length === 6, 'six districts');
ok(built.districts.filter((d) => d.existing).length === 1, 'one existing core district live');
ok(built.districts.filter((d) => !d.existing).every((d) => d.live === false), 'new districts not live');
ok(built.legacyPlots.length === 11, 'eleven protected plots');
ok(built.legacyPlots[0].name === 'FORESTER CABIN' && built.legacyPlots[10].name === 'SUBSTATION', 'legacy plot order');
ok(built.legacySites.length === 6 && built.legacySites[0].name === 'RESEARCH BUNKER', 'legacy sites order');

const again = manifest.legacyPlotsFromDesign(design);
manifest.assertImmutableOrder(built.legacyPlots, again, 'legacy plots');
ok(true, 'immutable legacy plot order');

const id = manifest.stablePlacementId({
  district: 'ashwick',
  block: 'block01',
  building: 'shop01',
  piece: 'wall',
  slot: 'n:02'
});
ok(id === 'bw:ashwick:block01:shop01:wall:n:02', 'stable placement id format');
assert.throws(() => manifest.stablePlacementId({ district: 'ashwick', block: 'b', building: 's', piece: 'w' }), /missing slot/);
ok(true, 'stable id rejects incomplete parts');
// W1: ':' only allowed in slot — different tuples must not collide
const a = manifest.stablePlacementId({ district: 'a', block: 'b', building: 'd', piece: 'e', slot: 'c:f' });
assert.throws(
  () => manifest.stablePlacementId({ district: 'a', block: 'b:c', building: 'd', piece: 'e', slot: 'f' }),
  /invalid block/
);
assert.throws(
  () => manifest.stablePlacementId({ district: 'a:b', block: 'c', building: 'd', piece: 'e', slot: 'f' }),
  /invalid district/
);
ok(a === 'bw:a:b:d:e:c:f', 'slot may contain colon');
const ids = new Set([
  a,
  manifest.stablePlacementId({ district: 'a', block: 'bc', building: 'd', piece: 'e', slot: 'f' }),
  manifest.stablePlacementId({ district: 'ab', block: 'c', building: 'd', piece: 'e', slot: 'f' })
]);
ok(ids.size === 3, 'distinct tuples yield distinct durable ids');
assert.throws(
  () => manifest.stablePlacementId({ district: 'ash wick!', block: 'b', building: 'd', piece: 'e', slot: 'f' }),
  /invalid district/
);
ok(true, 'stable id rejects unsupported characters instead of rewriting');

ok(modules.MODULE_FAMILIES.length === 8, 'eight module families');
ok(modules.modulePieceId('residential_masonry', 'wall_2x3_brick', '01').startsWith('bw:mod:'), 'module piece id');
ok(modules.moduleContract().newAssetJobsAuthorized === 0, 'no Meshy spend authorized');
ok(modules.ENGINE_REUSE_FIRST.includes('doorway') && modules.ENGINE_REUSE_FIRST.includes('brick_wall'), 'engine reuse first');

ok(regions.REGION_KINDS.includes('surface') && regions.REGION_KINDS.includes('training'), 'region kinds');
ok(regions.regionKindForPoint(0, 30) === 'surface', 'spawn is live surface');
ok(regions.regionKindForPoint(0, 400, { facility: true }) === 'training', 'training namespace');
ok(regions.regionKindForPoint(0, -40) === 'lab', 'lab namespace');
ok(regions.regionKindForPoint(140, 0) === 'annex', 'annex namespace');
ok(regions.regionKindForPoint(-150, 80) === 'surface-proposed', 'proposed district not live surface');
regions.assertLiveSurfaceUnexpanded();
ok(true, 'assertLiveSurfaceUnexpanded');

mapProjection.assertLegacyMapMatchesLimits();
ok(mapProjection.MINIMAP_WIDTH_M === 39, '39m local minimap');
const mini = mapProjection.createProjection({
  full: false,
  w: 160,
  h: 160,
  playerX: 0,
  playerZ: 30
});
ok(mini.scale === 160 / 39 && mini.cx === 0 && mini.cz === 30, 'minimap centers on player');
ok(mapProjection.projectionRoundTrip(mini, 5, 40), 'minimap projection inverse');

const full = mapProjection.createProjection({
  full: true,
  w: 640,
  h: 480,
  playerX: 0,
  playerZ: 30
});
ok(full.cx === 0 && full.cz === (14 + 139) / 2, 'full map centers on bounds');
ok(mapProjection.projectionRoundTrip(full, -13, 36), 'full map projection inverse');
const click = mapProjection.screenToWorld(full, ...Object.values(mapProjection.worldToScreen(full, 15, 47)));
ok(Math.abs(click.x - 15) < 1e-9 && Math.abs(click.z - 47) < 1e-9, 'click inverse agrees');
ok(mapProjection.inMapBounds(full, 0, 30) && !mapProjection.inMapBounds(full, 0, 400), 'map bounds gate');
ok(mapProjection.fullMapDiscoveryContract().implementedInWorld02 === false, 'pan/zoom deferred');

// Source parity: live surfaceBounds and map padding still match without wiring world/ into assemble.
const source = fs.readFileSync(path.join(ROOT, 'source.html'), 'utf8');
ok(source.includes('surfaceBounds={half:67,end:138}'), 'source surfaceBounds unchanged');
// Test the actual gated atlas helper instead of matching an obsolete literal.
const sourceBoundsStart = source.indexOf('const surfaceBounds=');
const sourceBoundsEnd = source.indexOf('const annexes=', sourceBoundsStart);
const sourceBoundsCode = source.slice(sourceBoundsStart, sourceBoundsEnd);
const makeBounds = (enabled,urban=false) => new Function(sourceBoundsCode.replace(/const bwAshwickEnabled=(?:true|false);/, 'const bwAshwickEnabled=' + enabled + ';').replace(/const bwAshwickUrbanEnabled=(?:true|false);/, 'const bwAshwickUrbanEnabled=' + urban + ';') + '\nreturn bwSurfaceAtlasBounds();')();
ok(sourceBoundsStart >= 0 && sourceBoundsEnd > sourceBoundsStart &&
   source.includes('surface?bwSurfaceAtlasBounds():') &&
   JSON.stringify(makeBounds(false)) === JSON.stringify([-68,68,14,139]), 'source plotMap OFF bounds unchanged');
ok(JSON.stringify(makeBounds(true)) === JSON.stringify([-141,68,14,139]), 'source plotMap ON pilot-only bounds');
ok(JSON.stringify(makeBounds(true,true)) === JSON.stringify([-202,68,14,139]), 'source full western district atlas bounds');
ok(source.includes(':w/(underground?21:39)'), 'source minimap width 39 unchanged');
ok(!source.includes('world/manifest'), 'WORLD-02 not silently wired into source');
ok(!fs.existsSync(path.join(ROOT, 'world', 'chunks.js')), 'WORLD-03 chunk loader absent');

const area = manifest.footprintM2(design.surface.existing);
ok(area === 16482 && design.surface.targetFootprintM2 === 98892, 'footprint math');

console.log(`BW-WORLD-02 world-manifest: ${n} assertions passed`);
