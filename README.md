# Elastic Band Man — Blackwater v0.12.0

## Play

Open `index.html` in a WebGL browser and tap **Play**. On phones, start with **Performance**. The game is self-contained. For a local server, run `python3 -m http.server 3000 --bind 127.0.0.1` in this folder and open http://127.0.0.1:3000/. Continue saves in the same browser on the same origin. A downloaded file and a hosted preview have separate storage.

- Move with the left stick. Drag the scene to turn and pinch to zoom.
- Tap **Bounce** or double-tap the scene. Hold the scene, drag to aim and release to **Stretch**. After **Grab**, tap **Climb** or **Drop**.
- Hold **Attack** or **X** to lash the closest reachable enemy within 3.5 m. Move or Bounce out of a glowing circle before the countdown fills.
- Tap doors and resources directly. The gold button changes as you approach a ledge, materials or an enemy.
- Tap the minimap to mark a destination. **Build** opens construction. **Kit → Quick** includes Save, Center camera and Unstick. See **Base** for storage and **Controls** for camera options and extra buttons.
- On desktop use WASD, mouse drag, Space for Bounce, E for Stretch, F for Grab, X to attack and Q to interact. M opens the map, B opens construction and I opens the kit.

## 0.12.0 encounters

The two original Watchers now share combat and wall checks with 44 new enemies. Of the new patrols, 28 are on the surface, eight are in the bunker and cave network and two guard each of the four hidden sites. Eight surface patrols appear only at night. The new characters and animations use procedural geometry with distance-based detail. No external assets are required.

Try the road towards the bunker for a Spine crawler, or the south side of the Pump Station for a mad scientist. Look for red dots within 17 m on the map. An arrow beside the enemy name points relative to the camera. Attacks have visible windups and sound cues.

| Enemy | What to watch for |
|---|---|
| Spine crawler | It crouches and pounces at your last position. Sidestep or Bounce. |
| Hollow wraith | Leave the red circle around the wraith before its arms sweep out. |
| Mad scientist | The orange circle marks where the OZ-13 flask will land. Rush in and interrupt the throw with a lash or move out of the splash. |
| Director Voss | Search the Relay Lab in the southeast. Below half health he throws faster and keeps throwing through a lash. |

Defeats give metal. Scientists and Watchers also leave a band. Night patrols return on the next day cycle. Other defeats and remaining health persist, with surviving patrols returning to their posts on load. Old worlds get the new roster automatically. The starting spot, claimed base and private dungeon are protected. Sandbox keeps its damage immunity.

Run `python3 combat_test.py` to check spawn placement, damage and dodging, wall cover, the boss fight, safe zones, held attacks, respawn and save migration. The test uses the same HTTP server, Python Playwright and Chromium as the other checks. `python3 visuals_test.py scientist wraith crawler director labfight` captures in-game encounters in `views/`.

## 0.11.0 changes

All eleven building plots have new exterior details and interior props, with equipment, signs and roof details suited to each location. New foliage, mist, brighter daylight, underground fixtures and luminous chemical surfaces make paths and hazards easier to see. Scenery uses procedural geometry and distance culling. No new third-party assets or save keys are required.

The touch layout now keeps Bounce and one changing action within thumb reach. The Field kit groups actions into Quick, Build, Base and Controls. The previous double-tap and hold gestures still work.

With the local server running, use `python3 controls_test.py` for portrait and landscape touch checks and `python3 visuals_test.py` for WebGL screenshots in `views/`. Both use Python Playwright and Chromium. The screenshots use scripted camera positions and controlled game time. The gameplay suite below also covers the simulation independently of the new button layout.

## 0.10.1 wall checks

Walking, Stretch, climbing and chemical currents now use the same area limits. Added collision at the upper lab divider, door headers, support ribs and ceilings. The deep cave stops at the exit pad. Both ends of excavated rooms have visible walls.

Run python3 boundary_test.py against the server below. The automated sweep samples the perimeters at three heights, checks both directions of building impacts with and without Bounce, and checks doors, Stretch, demolished openings and constructed walls. It covers all eleven plots, six site entrances and dungeon lengths from one to twelve rooms. This samples routes and collision geometry, without testing every possible player-built layout.

## Blackwater expansion

Open index.html in a WebGL browser. For local HTTP use python3 -m http.server 3000 --bind 127.0.0.1 and visit http://127.0.0.1:3000/. Reuse the same browser and origin to continue an existing save.

The surface spans 134 × 123 metres, up from 82 × 67. Follow the main road south to the logging loop. Look for the red relay lights after dark. Six new buildings have workbenches, claimable interiors, salvage and rooftop supplies. The minimap and area map include the new roads.

Two new labs and two caverns appear on the map within eight metres and stay marked after entry. Tap the doorway from close by. Stretch across the spills, search for bands and materials and return to the green light to exit. Each is a separate single-level chamber. The original multi-level bunker and cave network remain.

Run python3 check.py and python3 expansion_test.py with the local server running. The latter checks projected door picks and twelve simulated Stretch trajectories in Chromium. Screenshots named frost, echo, signal, salt and discoveries reveal the hidden sites.

## Navigation in 0.9.0

Tap the round minimap, press M or choose Open area map in Field Kit. Gameplay pauses while the map is open. North stays up and the cyan arrow shows your position and camera direction. Close with ×, Escape or M.

Tap the map to place a waypoint. Follow the orange line and distance on the minimap. This is straight-line guidance and does not route around hazards or walls. Clear removes the pin. Each area keeps its own pin for this session. The lab and caves share an overhead view with stacked levels projected together. Entrances appear nearby or once discovered.

## 0.8.1 changes

Lab support posts and control desks now stop movement. Highlighted footings and instrument panels make their edges easier to see. The camera checks the entire sightline against slabs, doors, posts and desks to hide obstructions at shallow angles. This is a visual cutaway only.

Set FAST_RENDER=1 for the reduced-resolution browser regression run.

### Pinch zoom

Spread two fingers on the game scene to zoom in. Pinch together to zoom out. The camera remembers the zoom (0.72× to 1.85×) in this browser. Field Kit → Center camera or the C key restores 1×. Start both touches on the scene, clear of the joystick and buttons.

Run `python3 pinch_test.py` against the same server as check.py to verify two-finger gestures, Stretch cancellation and zoom persistence in both orientations.

### Growth and high rewards

Survival uses the total bands already recorded in each local save. The counter and growth stage persist after damage and respawn. Your current reach and next band threshold appear under the integrity bar. Damage shortens reach until healed. Sandbox starts at Overbound.

| Stage | Total bands | Full reach | Lash bonus | New targets |
|---|---:|---:|---:|---|
| Loose | 0 | 10 m | 0 | Scaffolds, cabin roofs and first underground tiers |
| Woven | 3 | 17 m | +8 | 14 m tower, upper catwalks and middle cave tier |
| Coiled | 8 | 27 m | +17 | 23 m tower and highest cave tier |
| Overbound | 15 | 42 m | +30 | 36 m tower |

Find bands along the ground and on low scaffolds. Tap the minimap to find tower markers. Follow the road away from the bunker. Look left near the cabin, right near the pump station, then left beyond the workshop. Stand on the road, face a tower and swipe upward until the ledge marker appears. Red means you need more bands. Hold the gold marker until LATCH appears and release. Tower rewards include a band and ten material units. Recovered elastic also strengthens the character visually through denser wraps, wider shoulders, heavier fists and trailing strands.

### Multi-level routes

Walk through the sliding entrances of the eleven surface buildings. Inside, a partition separates the front room from the workshop. Tap the bench nearby to claim the building, then use it for tool upgrades. Existing player modifications can prevent the new room layout from being added.

The research bunker has three levels with stairs, automatic doors, rooms and a connecting bridge. Follow the stairs to explore on foot or aim Stretch at a gallery edge for a shortcut. Elevated rewards still require enough elastic.

In the caves, follow seven rock shelves along the walls above the river. Aim at the shelf edge even after collecting the supplies. The highest shelf is 10.35 metres above the floor.

Use Grab (F) near a reachable edge to hang on with both hands. The grip stays attached when you stop pressing. Double-tap or press Space to climb up with Bounce. Use Drop (F) to let go.

Each elevated pickup restores up to 22 integrity and gives three metal in the lab or three stone in the caves. Saves retain the current deck and collected rewards. The route test starts with the required stage, projects each target, uses the aiming and movement functions, checks rewards and reloads all 11 landings. It disables the cave enemy for that traversal. Combat is tested separately. A focused touch run checked the first lab and cave climbs and 90 ms swipes using explicit input timestamps after slow rendering delayed the original swipe.

### Bounce and Stretch

Double-tap or press Space for a short Bounce. For Stretch, hold on the scene or hold E and move the mouse. Drag to choose a destination. The dotted arc previews the route. Red means blocked or out of reach, orange warns of chemicals. Aim at your feet to cancel. Wait for LATCH on a raised target, then release. Damage reduces maximum reach.

Try the gold band on the scaffold left of the bunker from the starting road. Five raised platforms and eleven building roofs have a band and three units of metal or wood each. Landing collects them automatically. A dismantled roof drops its reward. Save data uses the previous keys.

New graphics include projected shadows, wet road reflections, cable runs, pipework and brighter elevated bands.

The camera starts higher and farther back. Walk up to the illuminated bunker or quarry doors and click or tap the door itself. No Enter button is required. The keyboard shortcut Q remains available. Door picking uses the projected opening, with an adjacent-wall miss check in the browser suite.

Inside claimable buildings, the camera rises and the roof and near exterior walls cut away. Low wall edges mark solid boundaries. This is visual only. Walk through openings or tap a clear entrance. Bunker and quarry entrances now have collision, and fast movement checks intermediate positions. Checked 16 angles per building, bunker and quarry barriers, a cabin doorway and ceiling, and recovery from a saved position inside a wall.

Swipe right to look right. Field Kit lets you change camera speed, reverse horizontal swipes or center behind the character (also C). Speed and direction persist in local storage when available. The camera pulls in near obstacles, hides the character at extremely close range and eases back out. Drag immediately to turn. After Stretch locks, dragging moves the landing marker.

Pool recovery patch. Use Field Kit → Unstick in lab / caves or press R while in a pool. Hazardous saves move to nearby dry footing when loaded. Island saves keep their position. Overlapping currents now apply once per tick and check collision before pushing. Keep the same browser and origin for existing saves.

Open index.html in a WebGL browser or run `python3 -m http.server 3000 --bind 127.0.0.1` from this folder and visit http://127.0.0.1:3000/. For phones use a trusted private web server reachable from the device. The game is self-contained. Choose Performance, Balanced or High before entering. Touch defaults to Performance. Local saves use the v0.3 keys and depend on browser and origin. Back up important saves before testing. No multiplayer or public deployment.

Move with the left stick and drag the scene to look. Double-tap or double-click the scene within 450 ms to bounce. Hold for 550 ms to stretch, drag to choose a landing spot, then release. Single taps wait for the double-tap window. Tap or click nearby bunker and quarry entrances, open cabin doorways and resource nodes. Use the gold Exit action at the return point. The gold button changes with your surroundings. Escape moves you out of a pool. Attack takes priority near an active enemy. Tap the entrance itself. Gather and Use collect resources or salvage materials. Grab holds a nearby ledge. Open Field Kit for inventory, map, building and Show all controls. The simplified layout is the default on touch devices each time the page opens. Desktop controls include WASD, drag, Space, E, F, X, Q, I and M.

## Changes

- Continuous layered rubber strips, longer arms, rounded extremities, loose ends and health-dependent density. The existing embedded title artwork supplied the visual reference. No third-party assets added.
- Weathered roads, damp surfaces, amber utility lights, vegetation, rock formations, window trim, roof seams, rafters and bunker details. Procedural geometry remains stylized. Windows are decorative.
- Daylight haze, night lighting, fluorescent lab fixtures, cave formations and moving emissive OZ-13 surfaces.
- Spatial batching and culling, cached scenery, tree detail levels, packed procedural noise and selectable resolution. Existing simulation, progression and save format retained.

## Verification

Run the local server above and `python3 check.py` with Python Playwright and Chromium installed. The script writes gameplay JPEGs in the current directory. Use an isolated test environment. The runner launches Chromium with its sandbox disabled for Cloud compatibility.

Headless Linux Chromium, WebGL via SwiftShader. No page exceptions or WebGL errors observed. Desktop movement and touch bounce passed. Checked pool escape, control switching, double tap, door entry, camera dragging and hold-to-launch in simulated touch mode. Captured 960×540 desktop and simulated touch at 390×844 and 844×390. Automated gameplay checks used controlled positions, inventory and time for harvesting, skill advancement, claiming, storage, partial demolition, floor placement, excavation, travel, lash damage, OZ-13 damage, band healing, save/load and sandbox exemptions. Camera checks include simulated touch swipes in both orientations, aim adjustment after a hold, cabin clearance, recentering and reversed input. The double-tap timing test pauses drawing briefly because the software renderer can delay consecutive taps beyond the gesture window. Checked Bounce height, aimed rooftop and platform landings, high-save reload, and touch drag-to-latch with material collection. Growth tests check the three thresholds, locked targets, tower ascents, integrity loss and save/load. Simulated touch also reached the 36 m summit from the road at 15 bands. Walked the lab stairs through a door and across the bridge, tested surface interiors and checked persistent Grab, climb and touch release. The regression run used reduced rendering resolution for speed. Tested migration with a simulated previous save containing a demolished part. No full playthrough or test of a real device save.

In 0.12.0, Chromium passed the combat checks for all 44 new spawn locations, damage, timed Bounce, ranged dodges, interruptions, cover, the director's second phase, rewards, respawn and save migration. Held touch attacks passed at 390×844 and 844×390. Keyboard attacks passed at 960×540. Boundary checks sampled 66,108 points and 176 impacts. Entrance, Stretch, controls and pinch tests also passed. A 10-frame sample near the cabin at 960×540 on Performance ran slowly at about 1.1 FPS using CPU-only SwiftShader while other tests were running. Physical Android Chrome, iOS Safari, GPU performance, thermal behavior and sustained play remain untested.
