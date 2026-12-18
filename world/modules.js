/**
 * BW-WORLD-02 — reusable construction module library contracts.
 * Catalog + ID helpers only; no Meshy jobs, no runtime placement into source.html.
 */
'use strict';

const MODULE_PITCH_M = 2;
const STOREY_HEIGHT_M = 3;
const DOOR_CLEARANCE_M = Object.freeze([1.2, 2.4]);

const MODULE_FAMILIES = Object.freeze([
  'residential_masonry',
  'commercial_street',
  'industrial',
  'woodland',
  'civic_laboratory',
  'underground',
  'shared_signs',
  'interactive_tools'
]);

/** Piece templates: visual/collision authority stays with the engine; Meshy is material only. */
const MODULE_LIBRARY = Object.freeze({
  residential_masonry: Object.freeze([
    'wall_2x3_brick',
    'window_bay',
    'lintel',
    'corner',
    'party_wall',
    'boarded_window',
    'gutter',
    'slate_eave',
    'slate_ridge'
  ]),
  commercial_street: Object.freeze([
    'shopfront_aperture',
    'signboard_frame',
    'roller_shutter',
    'display_window',
    'counter',
    'shelf'
  ]),
  industrial: Object.freeze([
    'corrugated_panel',
    'i_beam',
    'column',
    'gantry_deck',
    'loading_door_surround',
    'pipe_elbow',
    'roof_truss',
    'vent_fan',
    'chain_barrier'
  ]),
  woodland: Object.freeze([
    'timber_plank',
    'cabin_post',
    'porch_step',
    'boardwalk_deck',
    'railing',
    'stone_retaining',
    'rock_cluster'
  ]),
  civic_laboratory: Object.freeze([
    'smooth_stone_wall',
    'plaster_partition',
    'concrete_panel',
    'sealed_door_surround',
    'safety_railing',
    'equipment_socket',
    'locker',
    'control_panel',
    'vent_grille'
  ]),
  underground: Object.freeze([
    'tunnel_ring',
    'tunnel_straight',
    'tunnel_corner',
    'tunnel_junction',
    'cable_tray',
    'ladder',
    'hatch_surround',
    'pipe_access',
    'floor_grate'
  ]),
  shared_signs: Object.freeze([
    'signboard_blank',
    'house_number',
    'road_direction',
    'fence_section',
    'bin',
    'work_light'
  ]),
  interactive_tools: Object.freeze([
    'crowbar',
    'axe',
    'pickaxe',
    'shovel',
    'tool_rack',
    'resource_bundle',
    'keycard_case',
    'repair_kit'
  ])
});

/** Existing engine build kinds that WORLD pilots must reuse before new meshes. */
const ENGINE_REUSE_FIRST = Object.freeze([
  'wall',
  'brick_wall',
  'doorway',
  'floor',
  'crate',
  'light',
  'barricade',
  'workbench',
  'furnace',
  'research_station',
  'generator',
  'battery',
  'grid_light',
  'sawmill',
  'crusher',
  'dungeon_hatch',
  'dungeon_ladder'
]);

function modulePieceId(family, piece, variant = '01') {
  if (!MODULE_FAMILIES.includes(family)) throw new Error(`unknown module family: ${family}`);
  const pieces = MODULE_LIBRARY[family];
  if (!pieces.includes(piece)) throw new Error(`unknown piece ${piece} in ${family}`);
  const v = String(variant).replace(/[^a-z0-9_-]/gi, '').toLowerCase() || '01';
  return `bw:mod:${family}:${piece}:${v}`;
}

function listFamilyPieces(family) {
  if (!MODULE_FAMILIES.includes(family)) throw new Error(`unknown module family: ${family}`);
  return MODULE_LIBRARY[family].slice();
}

function moduleContract() {
  return Object.freeze({
    pitchM: MODULE_PITCH_M,
    storeyHeightM: STOREY_HEIGHT_M,
    doorClearanceM: DOOR_CLEARANCE_M,
    collisionAuthority: 'engine',
    meshyRole: 'visual_material_only',
    newAssetJobsAuthorized: 0,
    families: MODULE_FAMILIES.slice(),
    reuseFirst: ENGINE_REUSE_FIRST.slice()
  });
}

module.exports = {
  MODULE_PITCH_M,
  STOREY_HEIGHT_M,
  DOOR_CLEARANCE_M,
  MODULE_FAMILIES,
  MODULE_LIBRARY,
  ENGINE_REUSE_FIRST,
  modulePieceId,
  listFamilyPieces,
  moduleContract
};
