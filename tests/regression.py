"""Run against a local Blackwater server. Set GAME_URL and optionally SCREENSHOT_DIR."""

import os
from pathlib import Path
import shutil
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright


def start_game(page):
    # Step the simulation explicitly so slow software WebGL cannot change test timing.
    page.add_init_script("""
        const raf = window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame = cb => cb.name === 'tick' ? 0 : raf(cb);
    """)
    url = os.environ.get("GAME_URL", "http://127.0.0.1:3193/docs/Blackwater.html")
    page.goto(url + ("&" if "?" in url else "?") + "test")
    page.wait_for_selector("#start",timeout=90000)
    page.wait_for_function("""__ebm.modular.ready && __ebm.modular.assets.length===2 && meshyPlayer.ready && meshyCabin.ready &&
        bwAssets.size + bwErrors.size >= bwFiles.size""", timeout=90000)
    assert page.evaluate("gl && bwAssets.size >= 19 && !bwErrors.size"), "Meshy assets"
    page.click("#start")
    page.evaluate("quality=.65; now=15; update(0); render()")
    assert page.evaluate("playing && gl.getError()===0")


def controls(page):
    ev = page.evaluate
    page.keyboard.down("w")
    ev("update(.04)")
    page.keyboard.up("w")
    # The opening camera now faces Mara. Check movement along the heading.
    assert ev("p.x*Math.sin(yaw) - (p.z-30)*Math.cos(yaw) > .02"), "walk"
    page.keyboard.press("m")
    assert ev("mapOn && !playing")
    page.keyboard.press("Escape")
    assert ev("!mapOn && playing")
    page.keyboard.press("Space")
    assert ev("p.vy > 0"), "bounce"
    ev("reset(); resetWorld()")
    page.keyboard.down("e")
    assert ev("charging"), "stretch"
    page.keyboard.up("e")
    assert ev("!charging"), "release"
    ev("reset(); __ebm.move(15,54)")
    page.keyboard.press("f")
    assert ev("grip?.roof"), "grab the Pump Station roof"
    ev("holdGrip(1)")
    assert ev("grip.ready")
    page.keyboard.press("Space")
    assert ev("!!flight"), "climb"
    ev("for(let i=0;flight && i<80;i++)advanceFlight(.02)")
    assert ev("!flight && p.y>0 && p.y===topAt(p.x,p.z) && !blocked(p.x,p.z,p.y)")
    print("Walk, map, bounce, stretch, roof grab and climb passed")


def survival(page):
    page.evaluate("""() => {
        const check=(ok,reason)=>{if(!ok)throw Error(reason)}, move=__ebm.move;
        reset(); resetWorld();
        const tree=nodes.find(n=>n.type==='wood' && n.n);
        move(tree.x,tree.z); gather(tree);
        check(inv.wood===1 && level('wood')>1,'harvest and skill');
        move(-13,36); claim();
        check(base===cabinPlot && base.owned,'claim');
        deposit(); check(store.wood===1 && inv.wood===0,'store');
        deposit(true); check(store.wood===0 && inv.wood===1,'withdraw');
        const section=structures[0], before=section.n;
        move(section.x,section.z); gather(section);
        check(section.n===before-1 && level('demolition')>1,'salvage');
        move(-13,36); inv.wood=1; store.wood=3; store.stone=3;
        const point={x:-13,z:37};
        check(placeBuild('floor',point),'floor at cabin');
        check(!inv.wood && store.wood===2 && level('build')>1,'combined payment');
        check(!placeBuild('floor',point) && store.wood===2,'occupied floor');
        dig();
        check(!rooms && store.wood===2 && store.stone===3,'locked excavation costs nothing');
        story.step=3; story.accepted=true; inv.wood=1; inv.stone=1;
        check(storyCraft('shovel') && storyGear('shovel')===2,'stone shovel unlock');
        dig();
        inv.wood=2; inv.metal=2;move(-9,36);
        check(placeBuild("dungeon_hatch",{x:-8,z:38}),"hatch");
        enterDungeon();
        check(underground && rooms===1 && !store.wood && !store.stone,'dig');
        enterDungeon(); saveWorld(); reset(); resetWorld();
        check(loadWorld() && base?.owned && rooms===1 && !underground,'base reload');
        check(story.step===3 && storyGear('shovel')===2 && xp.crafting===20,'crafting reload');
        check(furniture.some(b=>b.kind==='floor' && b.x===point.x && b.z===point.z)
            && structures[0].n===before-1,'construction and salvage reload');
        move(0,18); gather(); check(p.z===8,'bunker entry');
        move(-5,-2); for(let i=0;i<13;i++)update(.04); check(p.hp<100,'OZ-13 damage after falling below the rim');
        story.flags.savedEvidence=true;
        saveWorld(); reset(); resetWorld();
        check(loadWorld() && dryFooting(p.x,p.z),'unsafe lab save relocated');
        reset(); resetWorld();
        check(loadWorld() && story.flags.savedEvidence && story.step===3 &&
            storyGear('shovel')===2 && rooms===1,'relocation preserves story on disk');
        move(0,8); update(.01); check(p.hp===100 && p.bands>0,'band healing');
        gather(); check(p.z>14,'surface return');
        move(30,69); gather(); check(checkpoint,'quarry entry');
        move(enemy.x-1,enemy.z); lash(); check(enemyHP<100,'combat');
        sandbox=true; reset(); resetWorld(); damage(99);
        check(p.hp===100 && level('wood')===99 && pay({wood:999}),'sandbox');
        saveWorld(); sandbox=false; reset(); resetWorld();
        check(loadWorld() && base?.owned && rooms===1,'separate mode saves');
    }""")
    print("Supplies, claiming, skills, construction, digging, travel, damage, healing, combat and saves passed")


def capture(page, folder):
    folder.mkdir(parents=True, exist_ok=True)
    for scene, pose in {
        "surface": "yaw=-.22",
        "character": "p.face=Math.PI; pitch=.04",
        "night": "worldTime=110",
        "lab": "__ebm.move(3,6); yaw=-.36; pitch=.06",
        "hazard": "__ebm.move(-5,1); pitch=.43",
        "cave": "__ebm.move(-7,-50); yaw=.42; pitch=.12",
    }.items():
        page.evaluate(f"""reset(); resetWorld(); now+=1; quality=1; {pose};
            noteUntil=0; update(0); render(); bwPrompts()""")
        assert page.evaluate("gl.getError()===0"), scene
        page.screenshot(path=folder / f"{scene}.jpg", quality=91)
    print("WebGL captures saved in", folder)


def main():
    errors = []

    def console(message):
        if message.type != "error":
            return
        # The standalone game probes for an optional, external GLB library.
        path = urlsplit(message.location["url"]).path
        if "404" in message.text and path.endswith(("/favicon.ico", "/assets/index.json")):
            print("Optional file missing", path)
        else:
            errors.append(message.text)

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"])
        page = browser.new_page(viewport={"width": 960, "height": 540})
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", console)
        start_game(page)
        controls(page)
        survival(page)
        if os.getenv("SCREENSHOT_DIR"):
            capture(page, Path(os.environ["SCREENSHOT_DIR"]))
        assert not errors, errors
        browser.close()


if __name__ == "__main__":
    main()
