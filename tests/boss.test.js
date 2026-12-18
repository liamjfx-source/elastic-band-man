// Run: node tests/boss.test.js
// BW-BOSS-01 — multi-stage telegraphs, checkpoint/escape, supplies, rewards.
'use strict';

const path = require('node:path');
const assert = require('node:assert/strict');
const boss = require(path.join(__dirname, '..', 'gameplay', 'boss.js'));

let n = 0;
const ok = (cond, msg) => {
  assert.ok(cond, msg);
  n++;
};

const validated = boss.validateCatalogue();
ok(validated.ok, 'catalogue validates: ' + validated.errors.join('; '));
ok(validated.count === boss.DISTRICT_ENCOUNTERS.length, 'count matches');
ok(boss.EXTENSION_SLOTS.encounters.length === 0, 'no fake extensions');

const audit = boss.auditSnapshot();
ok(audit.wiredToRuntime === false, 'not wired');
ok(audit.changesLiveDamage === false, 'no live damage change');
ok(audit.exactSecretLocations === false, 'no secret coords');
ok(audit.storyRewardsGateMissions === false, 'rewards do not gate story');
ok(audit.encounterCount === 5, 'five district encounters');
ok(audit.stageCount >= 10, 'multi-stage total');

// All rewards are non-story-gated; no coordinates on stages.
for (const enc of boss.DISTRICT_ENCOUNTERS) {
  ok(enc.reward.storyGate === false, enc.id + ' reward ungated');
  ok(enc.stages.length >= 2, enc.id + ' multi-stage');
  ok(enc.escape.alwaysOpenAfterCheckpoint === true, enc.id + ' escape after checkpoint');
  for (const stage of enc.stages) {
    ok(stage.x === undefined && stage.z === undefined, stage.id + ' no coords');
    ok(boss.TELEGRAPH_PATTERNS.includes(stage.pattern), stage.id + ' pattern');
    ok(typeof stage.telegraph === 'string' && stage.telegraph.length > 8, stage.id + ' telegraph');
  }
}

// Begin + telegraph windup / safe window.
{
  const state = boss.createBossState();
  ok(state.liveDamageUnchanged === true, 'damage flag');
  const start = boss.beginEncounter(state, 'ashwick_bellkeeper');
  ok(start.ok && state.phase === 'engaged', 'begin ashwick');
  const tell0 = boss.currentTelegraph(state);
  ok(tell0 && tell0.phase === 'windup' && tell0.gory === false, 'windup telegraph');
  ok(!boss.advanceStage(state).ok, 'blocked during windup');
  boss.tick(state, 1.4);
  const tell1 = boss.currentTelegraph(state);
  ok(tell1 && tell1.phase === 'safe', 'safe window');
  const adv = boss.advanceStage(state);
  ok(adv.ok && state.stageIndex === 1, 'advance to stage 1');
  ok(state.checkpointReached && state.escapeOpen, 'checkpoint opens escape');
}

// Escape mid-fight after checkpoint.
{
  const state = boss.createBossState();
  boss.beginEncounter(state, 'ironworks_furnace_sentinel');
  boss.advanceStage(state, { force: true });
  ok(state.escapeOpen, 'escape open');
  const esc = boss.escapeEncounter(state);
  ok(esc.ok && state.phase === 'escaped' && !state.activeId, 'escaped');
  ok(!boss.escapeEncounter(state).ok, 'cannot double-escape');
}

// Full clear → supply recover → reward claim; save/restore.
{
  const state = boss.createBossState();
  boss.beginEncounter(state, 'greyfen_rootbound');
  while (state.phase === 'engaged') {
    boss.advanceStage(state, { force: true });
  }
  ok(state.phase === 'cleared' && state.cleared.greyfen_rootbound, 'cleared');
  const supply = boss.recoverSupply(state, 'greyfen_bands');
  ok(supply.ok && state.inv.bands === 3, 'recover bands');
  ok(!boss.recoverSupply(state, 'greyfen_bands').ok, 'no double recover');
  const reward = boss.claimReward(state, 'greyfen_rootbound');
  ok(reward.ok && reward.reward.kind === 'cosmetic' && reward.reward.storyGate === false, 'cosmetic');
  ok(!boss.claimReward(state, 'greyfen_rootbound').ok, 'no double reward');

  const bag = boss.serialize(state);
  const again = boss.restore(bag);
  ok(again.cleared.greyfen_rootbound && again.inv.bands === 3, 'restore cleared+inv');
  ok(again.rewardsClaimed.greyfen_rootbound.id === 'moss_band_tint', 'restore reward');
  ok(again.liveDamageUnchanged === true, 'restore damage flag');
}

// Supply unavailable before stage completes.
{
  const state = boss.createBossState();
  boss.beginEncounter(state, 'hollowgate_archive_wraith');
  ok(!boss.recoverSupply(state, 'hollowgate_parts').ok, 'supply gated');
  boss.advanceStage(state, { force: true });
  ok(boss.recoverSupply(state, 'hollowgate_parts').ok, 'supply after stage');
}

// Tick auto-advances when window expires.
{
  const state = boss.createBossState();
  boss.beginEncounter(state, 'quarantine_containment_warden');
  const stage = boss.currentStage(state);
  boss.tick(state, stage.windupSec + stage.safeWindowSec + 0.01);
  ok(state.stageIndex === 1 || state.phase === 'cleared', 'tick timeout advances');
}

// Training isolation.
{
  const state = boss.createBossState({ training: true });
  ok(!boss.beginEncounter(state, 'ashwick_bellkeeper').ok, 'training blocks begin');
}

// Unknown encounter / install surface.
{
  const state = boss.createBossState();
  ok(!boss.beginEncounter(state, 'not_real').ok, 'unknown id');
  const host = {};
  boss.install(host);
  ok(host.BWBoss && host.BWBoss.TASK === 'BW-BOSS-01', 'install attaches');
}

// Reject story-gated reward injection via catalogue.
{
  const bad = {
    id: 'fake_boss',
    district: 'Test',
    codename: 'Fake',
    chamber: 'lab',
    stages: [
      {
        id: 'a',
        telegraph: 'telegraph text here',
        windupSec: 1,
        safeWindowSec: 1,
        pattern: 'lash'
      },
      {
        id: 'b',
        telegraph: 'second telegraph text',
        windupSec: 1,
        safeWindowSec: 1,
        pattern: 'dodge'
      }
    ],
    checkpoint: { label: 'nook', afterStage: 0 },
    escape: { label: 'door', alwaysOpenAfterCheckpoint: true },
    reward: { kind: 'blueprint', id: 'bad_gate', label: 'Bad', storyGate: true }
  };
  let threw = false;
  try {
    boss.catalogue(boss.DISTRICT_ENCOUNTERS, [bad]);
  } catch {
    threw = true;
  }
  ok(threw, 'rejects storyGate reward');
}

// B1 — malformed restore must not leave tick/advance throwable.
{
  const bad = [
    { v: 1, activeId: 'ghost', phase: 'engaged', stageIndex: 0 },
    { v: 1, activeId: null, phase: 'engaged', stageIndex: 0 },
    { v: 1, activeId: 'ashwick_bellkeeper', phase: 'engaged', stageIndex: 99 },
    { v: 1, activeId: 'ashwick_bellkeeper', phase: 'engaged', stageIndex: -1 },
    { v: 1, activeId: 'ashwick_bellkeeper', phase: 'hacked', stageIndex: 0 },
    {
      v: 1,
      activeId: 'ashwick_bellkeeper',
      phase: 'engaged',
      stageIndex: 0,
      stageElapsed: -3,
      inv: { metal: -50, wood: 'lots' }
    }
  ];
  for (const bag of bad) {
    const s = boss.restore(bag);
    ok(s.phase !== 'engaged' || (s.activeId && boss.encounterById(s.activeId)), 'safe restore');
    ok(boss.tick(s, 0.1) !== undefined || s.phase === 'idle', 'tick after bad restore');
    ok(!boss.advanceStage(s).ok || s.phase === 'engaged', 'advance after bad restore');
  }
  const unclearedReward = boss.restore({
    v: 1,
    phase: 'idle',
    cleared: {},
    rewardsClaimed: {
      ashwick_bellkeeper: { kind: 'record', id: 'ashwick_bell_log', label: 'x', storyGate: false }
    }
  });
  ok(!unclearedReward.rewardsClaimed.ashwick_bellkeeper, 'drop reward for uncleared');
  ok(unclearedReward.inv.metal === undefined && unclearedReward.inv.wood === undefined, 'drop bad inv');
}

// B2 — training blocks reward; serialize preserves training.
{
  const state = boss.createBossState({ training: true });
  state.cleared.ashwick_bellkeeper = true;
  state.phase = 'cleared';
  state.activeId = 'ashwick_bellkeeper';
  ok(!boss.claimReward(state, 'ashwick_bellkeeper').ok, 'training blocks reward');
  const bag = boss.serialize(state);
  ok(bag.training === true, 'serialize training');
  ok(boss.restore(bag).training === true, 'restore training');
}

// force must be boolean true; null opts must not throw.
{
  const state = boss.createBossState();
  boss.beginEncounter(state, 'ashwick_bellkeeper');
  ok(!boss.advanceStage(state, null).ok, 'null opts no throw');
  ok(!boss.advanceStage(state, { force: 1 }).ok, 'truthy non-boolean force ignored during windup');
  ok(boss.advanceStage(state, { force: true }).ok, 'boolean force works');
}

// Concatenation with another library that also uses a top-level TASK must parse.
{
  const fs = require('node:fs');
  const src = fs.readFileSync(path.join(__dirname, '..', 'gameplay', 'boss.js'), 'utf8');
  const peer =
    "'use strict';\nconst TASK = 'BW-PEER';\nglobalThis.BWPeer = { TASK };\n";
  let parsed = true;
  try {
    new Function(peer + src);
  } catch (err) {
    parsed = false;
    assert.fail('concat parse failed: ' + err.message);
  }
  ok(parsed, 'boss IIFE concatenates beside peer TASK');
}

console.log('BW-BOSS-01 boss.test.js PASS ' + n);
