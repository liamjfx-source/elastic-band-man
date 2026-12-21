"""Run python -B tests/crafting_browser.py with Chromium and Playwright.

The disposable game is assembled from source without touching the checkout's
launcher or the real user's saves. The fixture seeds Mission 7 with a notebook
and supplies, teleports between test locations and explicitly steps the renderer.
"""

from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
from threading import Thread
from unittest.mock import patch

from playwright.sync_api import sync_playwright

from regression import start_game
from story_browser import open_bag

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@contextmanager
def candidate(*modules, root=ROOT):
    """Serve a temporary Pages assembly with additional gameplay scripts."""
    root = Path(root)
    with TemporaryDirectory(prefix="bw-candidate-") as temp:
        stage = Path(temp)
        for folder in ("progression", "construction", "tutorial", "docs/assets"):
            shutil.copytree(root / folder, stage / folder)
        for file in ("assemble.py", "docs/Blackwater-v0.12.7.html"):
            shutil.copyfile(root / file, stage / file)
        source = (root / "source.html").read_text(encoding="utf-8")
        marker = "@@PROGRESSION@@"
        assert source.count(marker) == 1
        extra = "\n".join((root / name).read_text(encoding="utf-8") for name in modules)
        (stage / "source.html").write_text(source.replace(marker, marker + "\n" + extra), encoding="utf-8")
        subprocess.run([sys.executable, "-B", "assemble.py"], cwd=stage, check=True)
        serve = partial(QuietHandler, directory=str(stage / "docs"))
        with ThreadingHTTPServer(("127.0.0.1", 0), serve) as server:
            worker = Thread(target=server.serve_forever, daemon=True)
            worker.start()
            url = f"http://127.0.0.1:{server.server_port}/Blackwater.html"
            try:
                with patch.dict(os.environ, GAME_URL=url):
                    yield url
            finally:
                server.shutdown()
                worker.join()


def exercise(page, mobile):
    ev = page.evaluate
    press = page.tap if mobile else page.click
    start_game(page)
    # Use a normal player-built workbench and research station near the cabin.
    ev("""() => {
        __ebm.move(-13,43); claim();
        Object.assign(story, {step:6, accepted:true, rep:60,
            gear:{axe:3,pickaxe:3,hammer:2,shovel:2},
            flags:{bw2Report:true,bw2Notebook:true}});
        storyUpdateTool();
        Object.assign(inv,{wood:8,stone:2,parts:1,steel:3});
        for (const kind of ['workbench','research_station']) {
            let built=false;
            for(let x=-10;x>=-16&&!built;x-=.5)for(let z=41;z<=46;z+=.5){
                const b=buildingSpot(kind,{x,z});
                if(!buildIssue(b)&&placeBuild(kind,{x,z})){built=true;break}
            }
            if(!built || !storyStation(kind))throw Error('Fixture placement failed '+kind);
        }
        store.wood=1; store.steel=1;
        now++;update(0);render();
    }""")
    assert ev("inv.wood===0 && inv.steel===1 && !story.flags.bw2Analysed")
    assert ev("!storyCraft('steel_crowbar') && !story.gear.crowbar"), "research gate"
    # Same gather() path and target type on both sides of the upgrade.
    harvest = """() => {
        const n=nodes.find(n=>n.type==='metal'&&n.n>=3);
        if(!n)throw Error('Missing metal node');
        __ebm.move(n.x,n.z);const prior=n.n,stock=inv.metal;
        gather(n);
        return [prior-n.n,inv.metal-stock,selectedTool];
    }"""
    assert ev(harvest) == [1, 1, "crowbar"]
    ev("__ebm.move(-13,43);now++;update(0);render()")
    press("#missionTrackerTitle")
    press("#storyCraftTab")
    press("#storyBody details summary")
    lock = page.locator("#storyBody details .storyLocked", has_text="Steel crowbar")
    assert lock.is_visible() and "notebook" in lock.inner_text().lower()
    assert not page.get_by_role("heading", name="Steel crowbar", exact=True).count()
    press("#storyJournalTab")
    analyse = page.get_by_role("button", name="Analyse notebook at research station")
    analyse.tap() if mobile else analyse.click()
    assert ev("story.flags.bw2Analysed && !storyAnalyse()")
    press("#storyClose")
    ev("__ebm.move(-13,30)")
    assert ev("atBase() && !storyStation('workbench') && !storyCraft('steel_crowbar')"), "station gate"
    ev("__ebm.move(0,30)")
    assert ev("!atBase() && !storyCraft('steel_crowbar')"), "base gate"
    ev("__ebm.move(-13,43);store.wood=0")
    assert ev("!storyCraft('steel_crowbar') && store.steel===1 && inv.steel===1"), "no partial payments"
    ev("store.wood=1;now++;update(0);render()")
    press("#missionTrackerTitle")
    press("#storyCraftTab")
    title = page.get_by_role("heading", name="Steel crowbar", exact=True)
    make = page.locator(".storyRecipe", has=title).locator("button")
    assert make.is_enabled()
    make.tap() if mobile else make.click()
    assert ev("""storyGear('crowbar')===3 && story.gear.crowbar===3 &&
        inv.steel===0 && store.steel===0 && inv.wood===0 && store.wood===0""")
    assert ev("""() => {
        inv.wood=1;store.steel=2;
        const before=xp.crafting;
        return !storyCraft('steel_crowbar') && inv.wood===1 && store.steel===2 &&
            xp.crafting===before;
    }"""), "duplicate craft"
    press("#storyClose")
    open_bag(page, mobile)
    card = page.locator('#invGear [data-item="crowbar"]')
    assert card.is_visible() and "Steel" in card.inner_text(), "equipment card"
    press("#invClose")
    assert ev(harvest) == [3, 3, "crowbar"]
    start_game(page)
    assert ev("""story.gear.crowbar===3 && story.flags.bw2Analysed &&
        story.step===6 && story.accepted && story.rep===60"""), "reload"
    # Enter real tutorial isolation mode, then compare its protected keys byte for byte.
    assert ev("""() => {
        saveWorld();
        const snapshot=()=>[false,true].map(s=>localStorage.getItem(bwMainSaveKey(s)));
        const saved=snapshot();
        if(!bwEnterTraining()||!bwTraining.active||story.gear.crowbar)return false;
        if(storyCraft('steel_crowbar') || story.gear.crowbar)return false;
        saveWorld();
        bwExitTraining({resume:true});
        return saved.every((v,i)=>snapshot()[i]===v) && story.gear.crowbar===3 &&
            !bwTraining.active && !sandbox && gl.getError()===0;
    }"""), "training save isolation"
    assert ev("""() => {
        const survival=localStorage.getItem(bwMainSaveKey(false));
        sandbox=true;reset();resetWorld();
        const before=JSON.stringify([inv,store]);
        return !base && !story.flags.bw2Analysed && storyCraft('steel_crowbar') &&
            story.gear.crowbar===3 && before===JSON.stringify([inv,store]) &&
            survival===localStorage.getItem(bwMainSaveKey(false));
    }"""), "unrestricted sandbox and separate survival saves"


def main():
    with candidate("gameplay/crafting.js"), sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        for width, height, mobile in [(1280, 720, False), (390, 844, True), (844, 390, True)]:
            errors = []
            page = browser.new_page(viewport=dict(width=width, height=height), has_touch=mobile, is_mobile=mobile)
            page.on("pageerror", lambda exc: errors.append(str(exc)))
            page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
            try:
                exercise(page, mobile)
                assert not errors, errors
                print(f"Craft, gather, bag, reload, training and sandbox passed at {width}×{height}")
            finally:
                page.close()
        browser.close()


if __name__ == "__main__":
    main()
