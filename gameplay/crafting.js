// BW-CRAFT-01. Load once after the existing progression definitions.
// Keep the current mission, payment, machine placement and save code authoritative.
const BWRecipes = (() => {
  const safeKey = key => typeof key === 'string' && /^[a-z][a-z0-9_]*$/i.test(key)
    && !Object.hasOwn(Object.prototype, key);
  function requireValid(condition, message) {
    if (!condition) throw new Error('Recipe data: ' + message);
  }

  function catalogue(stock, missions, existing, additions) {
    const materials = new Set(stock);
    const recipes = new Map();
    const equipment = new Map();
    const machines = new Set(existing.map(r => r.machine).filter(Boolean));
    function quantities(data, id) {
      requireValid(data && typeof data === 'object' && !Array.isArray(data)
        && Object.keys(data).length, id + ' needs materials');
      for (const [k, n] of Object.entries(data)) {
        requireValid(materials.has(k) && safeKey(k) && Number.isSafeInteger(n) && n > 0,
          id + ' invalid quantity for ' + k);
      }
    }
    // Validate the entire batch before making any changes to the game.
    for (const r of [...existing, ...additions]) {
      requireValid(r && safeKey(r.id) && !recipes.has(r.id), 'duplicate or invalid ID ' + r?.id);
      requireValid(Number.isInteger(r.step) && r.step >= 0 && r.step < missions.length, r.id + ' mission');
      requireValid(typeof r.name === 'string' && r.name.trim().length > 0, r.id + ' name');
      quantities(r.cost, r.id);
      requireValid([r.machine, r.gear, r.output].filter(Boolean).length === 1, r.id + ' result');
      if (r.station) requireValid(machines.has(r.station), r.id + ' station');
      if (r.machine) requireValid(machines.has(r.machine) && !additions.includes(r), r.id + ' needs placement support');
      if (r.output) quantities(r.output, r.id);
      if (r.gear) {
        requireValid(safeKey(r.gear) && Number.isInteger(r.tier) && r.tier >= 1 && r.tier <= 8, r.id + ' equipment');
        requireValid(!r.slot || ['tool','weapon'].includes(r.slot), r.id + ' slot');
        const levels = equipment.get(r.gear) || new Map();
        requireValid(!levels.has(r.tier), r.id + ' duplicate equipment tier');
        levels.set(r.tier, r);
        equipment.set(r.gear, levels);
      }
      if (r.requires) {
        requireValid(Array.isArray(r.requires), r.id + ' requirements');
        for (const gate of r.requires) {
          requireValid(safeKey(gate?.flag) && typeof gate.hint === 'string' && gate.hint.trim(),
            r.id + ' research gate');
        }
      }
      recipes.set(r.id, r);
    }
    return {
      recipes,
      equipment,
      missing(r, flags) {
        return r.requires?.find(gate => flags[gate.flag] !== true)?.hint || '';
      },
      // A lookup shared by equipment displays and action handlers. Reading an
      // older save never writes a fabricated item into the player's inventory.
      equipped(gear, kind) {
        return equipment.get(kind)?.get(gear[kind]) || null;
      }
    };
  }

  const extensions = [{
    id:'steel_crowbar', name:'Steel crowbar', step:6, station:'workbench',
    requires:[{flag:'bw2Analysed',hint:'Analyse Vale’s notebook at the research station'}],
    gear:'crowbar', slot:'tool', tier:3, cost:{steel:2,wood:1},
    desc:'Pry up to three pieces of metal or salvage with each pull.'
  }];

  function install(extra = extensions) {
    const book = catalogue(Object.keys(resourceNames), storyMissions, storyRecipes, extra);
    const added = new Set(extra);
    const known = storyKnown, issue = storyRecipeIssue, drawBag = showInventory;
    const training = () => typeof bwTraining !== 'undefined' && bwTraining.active;
    const extraGear = new Set(extra.filter(r => r.gear && !storyRecipes.some(q => q.gear === r.gear)).map(r => r.gear));
    storyRecipes.push(...extra);
    storyKnown = function(r) {
      if (!added.has(r)) return known(r);
      return !training() && known(r) && (sandbox || !book.missing(r,story.flags));
    };
    storyRecipeIssue = function(r, placement = false) {
      if (added.has(r)) {
        if (training()) return 'Available outside training';
        if (!sandbox && known(r)) {
          const hint = book.missing(r, story.flags);
          if (hint) return hint;
        }
      }
      return issue(r, placement);
    };
    showInventory = function() {
      drawBag();
      if (training()) return;
      for (const key of extraGear) {
        const r = book.equipped(story.gear,key);
        if (r || sandbox) bagCard($('invGear'),key,titleCase(key),r?.name || 'Unlocked');
      }
    };
    return book;
  }
  return { catalogue, install, extensions, TASK: 'BW-CRAFT-01' };
})();
if (typeof storyRecipes !== 'undefined' && typeof showInventory === 'function') BWRecipes.install();
// Node tests import the same registry helpers without installing into a browser host.
if (typeof module !== 'undefined' && module.exports) module.exports = BWRecipes;
