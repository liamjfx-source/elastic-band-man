"""Play missions 1–8 in a fresh Chromium WebGL context against the assembled game.

Run python3 tests/story_browser.py with the repo served on port 3193, or set
GAME_URL. Uses regression.start_game's explicit frame stepping. Teleporting
between objectives and batching repeated gather actions saves walking time.
No grants of materials, quest flags or tools. The last check simulates a
pre-Resistance save in this isolated browser context.
"""

import os
from pathlib import Path
import shutil

from playwright.sync_api import sync_playwright

from regression import start_game


def open_bag(page, mobile=True):
    if mobile:
        page.tap("#menu")
        page.locator('#panelButtons button[data-tab="quick"]', has_text="Bag").tap()
    else:
        page.keyboard.press("i")
    assert page.evaluate("!playing && $('inventory').open && bagView==='bag'")


def check_locked(page, *names):
    """Unlearned recipes can be inspected, but should have no Make/Build action."""
    if not names:
        return
    details = page.locator("#storyBody details")
    details.locator("summary").click()
    for name in names:
        assert not page.get_by_role("heading", name=name, exact=True).count(), name
        entry = details.locator(".storyLocked", has_text=name + " — ")
        assert entry.is_visible() and entry.inner_text().split(" — ", 1)[-1].strip(), name
    details.locator("summary").click()


def play(page):
    ev = page.evaluate
    tap = page.tap

    def capture(name):
        if folder := os.getenv("SCREENSHOT_DIR"):
            Path(folder).mkdir(parents=True, exist_ok=True)
            page.screenshot(path=Path(folder) / f"story-{name}.jpg", quality=92)

    def at_base():
        ev("__ebm.move(-13,43); yaw=Math.PI/2; now++; update(0); syncAction()")

    def talk(step, *, finish=False, reminder=False):
        # Both the floating Talk prompt and context-sensitive thumb button.
        assert ev("story.step") == step
        ev("now++; yaw=0; __ebm.move(storyContact().x,storyContact().z+1.5); update(0); syncAction()")
        assert ev("storyNearby()===storyContact() && $('smart').textContent==='Talk'")
        if reminder:
            ev("now+=3; update(0); render(); bwPrompts()")
            # Slogans are now rendered on the world-space sign atlas.
            assert ev("""storyProtesters.some(n=>{
                const pt=project(n.x+.3,2.35,n.z+.18);
                return pt && pt.x>0 && pt.x<innerWidth && pt.y>0 && pt.y<innerHeight
                    && protestSigns.includes(n.sign);
            })""")
            assert "2 m" in page.inner_text("#missionTrackerRoute")
            capture("protest")
            page.locator("#worldPrompts button:visible", has_text="Talk").tap()
        else:
            tap("#smart")
        assert ev("!playing && storySpeaker===storyContact() && $('storyDialog').open")
        assert page.locator(".dialogueFrame.npc p").inner_text()
        page.keyboard.press("Space")
        if reminder:
            capture("responses")
            page.keyboard.press("2")
            assert page.locator(".dialogueFrame.player").is_visible()
            tap("#dialogueContinue")
            assert page.locator(".dialogueFrame.npc").is_visible()
            page.keyboard.press("Enter")
            assert ev("story.flags.mara && story.step===0 && !p.vy && !charging && !blueprint")
        if step % 2:
            tap('.dialogueChoice[data-choice="1"]')
        else:
            page.keyboard.press("1")
        assert page.locator(".dialogueFrame.player").is_visible()
        tap("#dialogueContinue")
        assert page.locator(".dialogueFrame.npc").is_visible()
        page.keyboard.press("Enter")
        if reminder:
            assert page.locator(".dialogueChoice").count() > 1
        else:
            message = page.inner_text(".dialogueFrame.system p")
            assert ev(f"storyMissions[{step}].name") in message, message
            assert ("complete" if finish else "started") in message.lower(), message
        tap("#storyClose")
        expected = step + int(finish)
        assert ev("story.step") == expected and ev("story.rep") == expected * 10
        assert ev("story.accepted") != finish and ev("playing && !blueprint && !charging")
        if finish:
            print("Completed", expected, ev(f"storyMissions[{step}].name"), flush=True)

    def craft_menu():
        tap("#missionTrackerTitle")
        tap("#storyCraftTab")
        assert ev("storyView==='craft' && !playing")

    def recipe(name):
        title = page.get_by_role("heading", name=name, exact=True)
        return page.locator(".storyRecipe", has=title).locator("button")

    def place(name, kind):
        recipe(name).tap()
        assert ev("blueprint.kind") == kind
        # Use a visible patch of clear ground. Project it through the real
        # planner camera, tap the canvas, then commit through its Place button.
        spot = ev("""() => {
            for(const z of [44.5,43,41.5,45.5,42,44])for(const x of [-11,-9.5,-10,-11.5]){
                const b=buildingSpot(blueprint.kind,{x,z}), pt=project(x,0,z);
                if(pt && document.elementFromPoint(pt.x,pt.y)===canvas && !buildIssue(b))
                    return {x,z,pt};
            }
        }""")
        assert spot, page.inner_text("#planInfo")
        page.touchscreen.tap(spot["pt"]["x"], spot["pt"]["y"])
        assert ev("blueprint.point") == {"x": spot["x"], "z": spot["z"]}
        assert page.is_enabled("#planPlace"), page.inner_text("#planInfo")
        tap("#planPlace")
        tap("#planCancel")
        assert ev("kind=>storyStation(kind) && furniture.filter(f=>f.kind===kind).length===1", kind)

    def collect(flag, zone):
        assert not ev("storyCollectEvidence(storyActiveEvidence())"), "remote evidence"
        if zone == "surface":
            ev("() => {const e=storyActiveEvidence(); __ebm.move(e.x,e.z)}")
        else:
            assert ev("""zone=>{
                const s=sites.find(s=>s.kind===zone);
                __ebm.move(s.x,s.z+2);
                return interactSite() && zoneEntry===zone && p.z<=14;
            }""", zone)
        ev("now++; update(0); syncAction(); render()")
        assert ev("storyEvidenceNearby()?.id") == flag
        assert page.inner_text("#smart") == "Collect"
        capture(zone)
        tap("#smart")
        assert ev("id=>story.flags[id] && !storyCollectEvidence(storyEvidence.find(e=>e.id===id))", flag)
        if zone != "surface":
            assert ev("storyTarget(region()).id==='quest-exit' && interactSite() && p.z>14")

    assert ev("!sandbox && !base && !story.step && !story.rep && !p.bands")
    ev("storyTalk(storyContact())")
    assert ev("playing && !$('storyDialog').open"), "remote NPC"
    assert ev("$('missionTrackerGoals').hidden && !$('missionTrackerNext').hidden")
    tap("#missionTrackerToggle")
    assert ev("!$('missionTrackerGoals').hidden && $('missionTrackerNext').hidden")
    tap("#missionTrackerToggle")
    assert ev("$('missionTrackerGoals').hidden && !$('missionTracker').hidden")
    talk(0, reminder=True)
    ev("""for(const b of pickups){
        if(p.bands>=3)break;
        if(!b.taken && b.z>14 && b.cache==null && !b.material && !blocked(b.x,b.z,0)){
            __ebm.move(b.x,b.z); update(.01);
        }
    }""")
    assert ev("p.bands>=3")
    talk(0, finish=True)
    talk(1)
    talk(1, finish=True)
    talk(2)

    # Gather actual nodes for all eight missions. No inventory fixtures.
    ev("""for(const [type,need] of Object.entries({wood:24,stone:20,metal:11})){
        for(const n of nodes){
            if(n.type!==type || n.n<=0)continue;
            __ebm.move(n.x,n.z+1);
            while(n.n>0 && inv[type]<need){
                const before=n.n; gather(n);
                if(n.n>=before)throw Error('Could not gather '+type);
            }
            if(inv[type]>=need)break;
        }
        if(inv[type]<need)throw Error('Insufficient nodes: '+type);
    }""")
    at_base()
    tap("#buildQuick")
    tap("#planPlace")
    tap("#planCancel")
    assert ev("atBase() && base.name==='FORESTER CABIN'")
    open_bag(page)
    timber = page.locator('#invRows [data-item="wood"] .bagQty')
    assert int(timber.inner_text()) == ev("inv.wood")
    tap("#storeAll")
    assert timber.inner_text() == "0"
    tap("#baseTab")
    assert int(timber.inner_text()) == ev("store.wood")
    assert ev("!inv.wood && store.wood>=24 && store.stone>=20 && store.metal>=11")
    tap("#invClose")
    talk(2, finish=True)

    at_base()
    craft_menu()
    check_locked(page, "Stone hammer")
    tap("#storyClose")
    talk(3)
    at_base()
    craft_menu()
    assert recipe("Workbench").is_disabled()
    check_locked(page, "Furnace")
    for name in ("Stone hammer", "Stone axe", "Stone pickaxe", "Stone shovel"):
        recipe(name).tap()
        assert recipe(name).is_disabled()
    assert ev("story.gear.hammer===2 && !storyMachineExists('workbench')")
    place("Workbench", "workbench")
    talk(3, finish=True)
    talk(4)
    at_base()
    craft_menu()
    assert recipe("Refine steel × 2").is_disabled()
    place("Furnace", "furnace")
    craft_menu()
    for amount in (2, 4, 6, 8):
        recipe("Refine steel × 2").tap()
        assert ev("inv.steel") == amount
    recipe("Steel axe").tap()
    recipe("Steel pickaxe").tap()
    check_locked(page, "Steel shovel", "Research station")
    tap("#storyClose")
    assert ev("inv.steel===4 && story.gear.axe===3 && story.gear.pickaxe===3")
    talk(4, finish=True)

    talk(5)
    collect("bw2Report", "surface")
    talk(5, finish=True)
    talk(6)
    collect("bw2Notebook", "lab")
    tap("#missionTrackerTitle")
    analyse = page.get_by_role("button", name="Analyse notebook at research station")
    assert analyse.is_disabled()
    tap("#storyClose")
    assert ev("""() => {
        const item=pickups.find(b=>b.material==='parts' && !b.taken);
        if(!item || blocked(item.x,item.z,0))return false;
        __ebm.move(item.x,item.z+1.4); yaw=0; now+=2; update(.01); render(); bwPrompts();
        return !item.taken && inv.parts===0;
    }"""), "No reachable mechanical parts for research"
    point=ev("() => {const b=pickups.find(b=>b.assetLoot==='parts');return project(b.x,b.y-.25,b.z)}")
    page.touchscreen.tap(point["x"],point["y"])
    assert ev("inv.parts===1 && pickups.find(b=>b.assetLoot==='parts').taken")

    at_base()
    craft_menu()
    place("Research station", "research_station")
    assert ev("inv.parts===0")
    craft_menu()
    recipe("Salvage parts × 3").tap()
    assert ev("inv.parts===3 && store.metal===0")
    tap("#storyClose")
    ev("__ebm.move(-13,30)")
    assert ev("atBase() && !storyAnalyse()"), "remote analysis"
    at_base()
    tap("#missionTrackerTitle")
    analyse.tap()
    assert ev("story.flags.bw2Analysed && !storyAnalyse() && inv.steel===2")
    tap("#storyClose")
    talk(6, finish=True)

    talk(7)
    collect("bw2Survey", "cave")
    at_base()
    craft_menu()
    recipe("Steel shovel").tap()
    tap("#storyClose")
    assert ev("story.gear.shovel===3 && !storyMissions[7].need()")
    open_bag(page)
    for key in ("axe", "pickaxe", "shovel", "hammer"):
        tier = page.inner_text(f'#invGear [data-item="{key}"] .bagQty')
        assert tier == ("Stone" if key == "hammer" else "Steel"), (key, tier)
    tap("#invClose")
    tap("#buildQuick")
    tap("[data-group=dungeon]")
    tap("[data-piece=dig]")
    tap("#planPlace")
    tap("#planCancel")
    assert ev("rooms===1 && storyMissions[7].need()")
    talk(7, finish=True)
    assert ev("gl.getError()===0")
    # Read the save actually written by the last quest turn-in, with fresh JS.
    page.set_default_timeout(90000)
    start_game(page)
    assert ev("""story.step===8 && story.rep===80 && !story.accepted && rooms===1 &&
        base.name==='FORESTER CABIN' && story.gear.shovel===3 &&
        ['bw2Survey','bw2Analysed','bw2Notebook','bw2Report'].every(k=>story.flags[k]) &&
        ['workbench','furnace','research_station'].every(storyMachineExists)""")
    if ev("storyMissions.length>8"):
        assert ev("storyContact()?.id==='rowan' && storyMissions[story.step].name==='Powering Up'")
    assert ev("""() => {
        const key='ebm-blackwater-03-survival', saved=JSON.parse(localStorage.getItem(key));
        delete saved.story; delete saved.inv.steel; delete saved.store.steel;
        saved.tool=4; localStorage.setItem(key,JSON.stringify(saved));
        reset(); resetWorld();
        return loadWorld() && story.step===0 && story.legacyBuild && storyGear('axe')===4 &&
            base.name===saved.base && rooms===1 && store.wood===saved.store.wood &&
            inv.steel===0 && store.steel===0 && storyMachineExists('workbench');
    }"""), "legacy save missing story fields"
    print("WebGL story checks passed including reload and legacy migration")
    # Continue from an isolated pre-Mission-9 fixture. The previous segment
    # exercised the real Mission 7 supply path without giving any resources.
    ev('''reset(); resetWorld(); __ebm.move(-13,43); claim();
       story.step=8; story.rep=80; story.accepted=false; story.gear.hammer=2;
       Object.assign(inv,{wood:36,stone:30,metal:25,steel:18,parts:20});
       if(!placeBuild('workbench',{x:-11,z:44.5}))throw Error('workbench fixture');
       now++; update(0); syncAction()''')
    assert ev("!storyKnown(storyRecipes.find(r=>r.id==='sawmill'))")
    for contact in ('rowan','tess'):
        assert ev('''id=>{const q=storyContacts.find(n=>n.id===id);
            return q&&!blocked(q.x,q.z,0)&&!blocked(q.x,q.z+1.5,0)}''', contact), contact
    talk(8)
    collect("bw2Regulator","surface")
    at_base()
    craft_menu()
    for label in ('Braid rope × 2','Electrical cable × 2','Electrical cable × 2','Press fuel × 2'):
        recipe(label).tap()
    tap("#storyClose")
    for name,kind in (('Generator','generator'),('Battery','battery'),('Grid lamp','grid_light')):
        at_base(); craft_menu(); place(name,kind)

    def machine(kind):
        assert ev('''kind=>{const b=furniture.find(b=>b.kind===kind);
            __ebm.move(b.x,b.z+1.5); update(0); syncAction(); gridOpen(b);
            return gridSelected===b && $('storyDialog').open}''',kind)
    def connect(kind):
        device_id=ev("kind=>furniture.find(b=>b.kind===kind).gridId",kind)
        page.locator(f'[data-connect="{device_id}"]').tap()
        assert ev("id=>gridSelected.links.includes(id)",device_id)
    def run_grid(seconds):
        ev("seconds=>{for(let k=0;k<seconds*20;k++)update(.05)}",seconds)
    machine('battery'); connect('generator'); connect('grid_light'); tap("#storyClose")
    machine('generator'); page.locator('[data-grid-action="refuel"]').tap()
    assert ev("gridSelected.fuel===60 && inv.fuel===1")
    tap("#storyClose"); run_grid(9)
    assert ev("!storyMissions[8].need() && story.flags.bw2LampProof>=8.99")
    run_grid(1)
    assert ev("storyMissions[8].need() && furniture.find(b=>b.kind==='grid_light').energized")
    talk(8,finish=True)
    assert ev("!storyKnown(storyRecipes.find(r=>r.id==='sawmill'))")
    talk(9)
    for name,kind in (('Sawmill','sawmill'),('Crusher','crusher')):
        at_base(); craft_menu(); place(name,kind)
        machine(kind)
        assert page.locator('[data-grid-action="start"]').is_disabled()
        connect('battery')
        for batch in (1,2):
            if batch==2: machine(kind)
            before=ev("kind=>storyOwned(gridProducts[kind].input)",kind)
            page.locator('[data-grid-action="start"]').tap()
            assert ev("gridSelected.batch.left===5")
            assert ev("kind=>storyOwned(gridProducts[kind].input)",kind)==before-2
            assert page.get_by_role('button',name='Collect before dismantling').is_disabled()
            tap("#storyClose")
            run_grid(2)
            assert ev("kind=>furniture.find(b=>b.kind===kind).batch.left>2.9",kind)
            if batch==1:
                ev("saveWorld()"); start_game(page)
                assert ev("kind=>furniture.find(b=>b.kind===kind).batch.left>2.9",kind)
            run_grid(4)
            machine(kind)
            page.locator('[data-grid-action="collect"]').tap()
            assert ev("()=>{const p=gridProducts[gridSelected.kind];return !gridSelected.batch&&inv[p.output]===story.flags[p.flag]}")
            assert not page.locator('[data-grid-action="collect"]').count()
            tap("#storyClose")
    assert ev("storyMissions[9].need() && inv.planks===4 && inv.aggregate===4")
    talk(9,finish=True)
    start_game(page)
    assert ev("story.step===10 && story.rep===100 && inv.planks===4 && inv.aggregate===4 && !storyQuestAction('tess')")
    print("Mission 9 power and Mission 10 production, paused batch reload and one-time turn-in passed")



def main():
    os.environ.setdefault("GAME_URL", "http://127.0.0.1:3193/docs/Blackwater.html")
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                    args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"])
        page = browser.new_page(viewport={"width": 960, "height": 540}, has_touch=True, is_mobile=True)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
        page.set_default_timeout(90000)
        start_game(page)
        page.set_default_timeout(20000)
        play(page)
        assert not errors, errors
        browser.close()


if __name__ == "__main__":
    main()
