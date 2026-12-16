# BW-02 — Chapter II: The Truth Beneath
Design specification, not playable implementation. Base dd4abc9ad0a2d346af0bd0bf21787b5b85f2631c (v0.14.1), 16 Dec 2026. Author ChatGPT; implementation Codex BW-04 following BW-03. Reviewed progression/story.js, interface.js, source.html, tests/progression_logic.js and CHANGELOG.md.

## Story
Blackwater Security wants its escaped subject back before evidence of falsified safety records becomes public. The Resistance helps him investigate the company and manufacture equipment to reach the annex. No civilian/protester harm required. Existing missions 1–5, save keys, world, controls and visuals remain intact.

## 6 — Buried Evidence (index 5)
Nia (46.6,36.5), Depot (52,32). Place a white-striped searchable archive locker at a tested accessible exterior location.
Opening: "They say you escaped because the doors failed. That's a lie. Someone opened them deliberately."
- Who let me out? "The name was redacted. The original report is in the depot."
- Why are they hunting me? "You're living evidence. If people learn the truth, Blackwater loses everything."
- I'll find it. "Look for a white stripe on the archive locker. Bring the original back."
Accept, track depot, collect unique report flag, return to Nia. Evidence: "Manual containment override. Subject E-01: recover alive. Civilian disclosure prohibited. Further records transferred to Research Annex."
Turn-in: "This signature belongs to Dr Vale. Find him. Remember he helped build that place."
Reward: existing +10 support, next contact. Optional protest line: WE KNOW WHAT BLACKWATER DID.

## 7 — The Missing Scientist (index 6)
Vale (-54.2,42.1); research bunker (0,18). Notebook at safe reachable lab location, track surface entrance.
Opening: "I did open the door. I thought you'd die before reaching the surface. I was wrong."
- Why did you make me? "We wanted material that could repair itself. Then it began to think. The directors refused to stop."
- Are there others? "They said you were the only survivor. I no longer trust their records."
- Can you stop the chemicals? "Find my notebook. We need a research station to study OZ-13."
Accept, learn research station blueprint, retrieve notebook, build station at any claimed base, analyse notebook by interacting within 5m, return to Vale. Analysis sets persistent flag once; no chemical immunity yet.
Turn-in: "The annex isn't on the official plans. Ellis knows the quarry tunnels."

## 8 — Beneath the Streets (index 7)
Ellis (11.2,52.1); quarry shaft (30,69). Survey marker at tested cave location.
Opening: "When people started asking questions, Blackwater moved underground."
- How do I get in? "Find the survey plate at the quarry. It'll show us where the old tunnels begin."
- Can I build underground? "Make a steel shovel. Excavate a room under your own base."
Accept, craft steel shovel, successfully excavate one room using existing dig() and survey quarry marker; return. Existing save at 12-room cap: allow verified existing room after crafted shovel, no destruction required. Do not block earlier ordinary digging.
Turn-in: "You can build down there, but you'll need power. I'll send word to Rowan."
Reward: quarry survey, next contact; no new traversable annex claimed until built.

## 9 — Powering Up (index 8)
New NPC Rowan, grid technician, near Substation (32,117), proposed exterior (28,121), verify accessibility and collision.
Opening: "Blackwater cut power to the villages but kept its labs running. I'm not switching them back on."
- I need power. "Make your own grid: generator, battery and cable."
- Where are the parts? "Find the regulator schematic in the service cabinet. Salvage ordinary parts at the existing loot sites."
Accept, retrieve unique schematic, craft/place generator, battery and lamp at base, install two cable connections, fuel generator, demonstrate actual powered lamp for 10 seconds, return.
Power prototype: same-zone linked generator/battery/lamp; generator supplies 4 units and consumes 1 fuel per 60 active seconds; battery capacity 120 unit-seconds, max rate 4; lamp draws 1. Clamp dt and energy; no offline drain. Persist fuel remainder, charge, machine/link IDs. Fuel refill deducts once. Cable used on connect, no refund on disconnect. No cross-zone links; moving machine invalidates impossible links. Sandbox bypasses fuel/material costs. Ten-second proof only advances with actual power.
Turn-in: "Now your lights answer to you, not Blackwater. Go to the sawmill."

## 10 — Industrial Revolution (index 9)
New NPC Tess, sawmill engineer, near Sawmill (-50,58), proposed exterior (-46,62), verify accessibility.
Opening: "A hand axe can build a shelter. A workshop can build a resistance."
- What can machines do? "Turn rough timber into boards and rubble into aggregate."
- Why a factory? "You can't repair everything by hand. Build these and we'll have a chance of reaching the annex."
Accept, craft/place sawmill and crusher, connect to local power, operate and collect 4 planks and 4 aggregate (two batches each). Sequential operation allowed. Return to Tess.
Turn-in: "You're building things Blackwater can't take away. Vale has a lead on OZ-13."
Reward: Chapter II complete; mission 11 planned until implemented.

## Provisional recipe balance
Mission acceptance unlocks blueprint, not free equipment. At base, workbench within existing 5m rule, valid placement before deduction. Existing resource sources only; verify supply sufficiency. Initialise added inv/store keys before pay().
| ID | Mission | Station | Cost | Result |
|---|---|---|---|---|
| research_station | 7 | workbench | wood 4, steel 2, parts 1 | machine |
| steel_shovel | 8 | workbench | steel 2, wood 1 | shovel tier 3 |
| generator | 9 | workbench | steel 4, parts 3 | machine |
| battery | 9 | workbench | metal 3, parts 2 | machine |
| cable | 9 | workbench | metal 1, rope 1 | cable x2 |
| lamp | 9 | workbench | metal 2, parts 1 | machine |
| sawmill | 10 | workbench | wood 6, steel 4, parts 2 | machine |
| crusher | 10 | workbench | stone 6, steel 4, parts 2 | machine |
| planks | 10 | powered sawmill | wood 2 | planks x2 |
| aggregate | 10 | powered crusher | stone 2 | aggregate x2 |
Both processors draw 3 units for 5 seconds per batch; charge input once, persist pending batch, pause when unpowered, collect output once. Block demolition during uncollected batch; moving cannot duplicate. Store boards/aggregate for future building recipes.

## Codex implementation contract
- Extend storyMissions indices 5–9, storyRecipes and storyContacts; remove implemented names from storyFuture. Old step=5 completed-chapter saves become mission 6 waiting acceptance; preserve gear, flags, rep, legacyTier/Build and localStorage keys. Additive version 1 or explicit migration.
- Persistent flags bw2.report, notebook, analyzed, excavated, survey, regulator, lampProof, planksCollected, aggregateCollected. Guard by accepted mission and actual successful actions. Quest records cannot be sold/dropped. No duplicate completion rewards or processing.
- Update journal for stage checklist, correct action labels (not every output Smelt), locked reasons and target distance. Coordinate changes to progression/map.js; preserve BW-07 NPC markers, manual tracking and gold objective; target contact, landmark, base, or accessible underground entrance.
- Register machine kinds in construction pieces, render/placement/cost/persistence; stable IDs and legacy migration. Prevent undefined inventory arithmetic in pay(). Costs single-source or tested consistent. Keep sandbox unrestricted.
- Implement in slices 6–7, 8, 9, 10; rebuild using assemble.py, preserve asset donor; don't edit only generated HTML. Avoid graphics pipeline conflicts with BW-01.
- Test old/new saves, quests 1–5 regressions, correct NPC/acceptance, evidence persistence/death, no duplicate rewards, invalid placement no cost, recipe gates, room cap, fuel/battery exhaustion, no cross-zone connection, processing save/load and duplicate prevention, sandbox, map and touch UI. Run existing tests plus new focused tests, generated JS parse and real browser/device checks as available. Record what wasn't tested.

## Optional side quests (later)
The Lost Names: interview protesters and recover missing-worker ledger. Lights for the Resistance: donate crafted lamps. A Quiet Place: repair a civilian shelter with manufactured boards. The Signal Below: discover a mysterious radio transmission. None required for main progression.
