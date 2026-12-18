const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'source.html'), 'utf8');
const rules = source.match(/^const bwSceneRules=.*;$/m)?.[0];
const plan = source.match(/^function bwPlanDecor\(\)\{.*\}$/m)?.[0];
assert.ok(rules && plan, 'extract actual scene rules and planner');
const plots = Array.from({ length: 9 }, (_, i) => ({
  x: -39 + i % 3 * 34, z: 30 + Math.floor(i / 3) * 42, name: 'legacy ' + i
}));
const ashwick = [
  { x: -119, z: 79, ashwick: true }, { x: -93, z: 80, ashwick: true },
  { x: -93, z: 112, ashwick: true }, { x: -119, z: 110, ashwick: true }
];
function scene(anchors, roads = []) {
  return JSON.parse(vm.runInNewContext(rules + '\n' + plan + '\nJSON.stringify(bwPlanDecor())', {
    plots: anchors, roads, surfaceBounds: { half: 67, end: 138 },
    sites: [], nodes: [], thickets: [], platforms: [], pickups: [], structures: [],
    furniture: [], bwRoadUtilities: { poles: [] }, blocks: [],
    bwRenderAllows: () => true, bwRectNear: () => false, blocked: () => false
  }));
}
const legacy = scene(plots);
assert.ok(legacy.length >= 15, 'representative decor is placed');
assert.deepEqual(scene(plots.concat(ashwick)), legacy, 'Ashwick plots do not reassign legacy decor');
const prop = legacy[0];
const road = [prop.x, prop.z, 2, 2];
const next = scene(plots.concat(ashwick), [road]);
assert.ok(!next.some(q => q.n === prop.n && q.x === prop.x && q.z === prop.z),
  'the road clearance rule still removes or moves a conflicting object');
console.log('Ashwick decor: legacy positions and road clearance passed');
