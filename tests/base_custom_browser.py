"""WebGL checks for the optional base editor. Run with python -B and Playwright.

Requires candidate() from BW-CRAFT-01. Add that tests directory to PYTHONPATH
when running from an independent checkout. No generated files are committed.
"""

from pathlib import Path
import re
import shutil

from playwright.sync_api import sync_playwright

from crafting_browser import candidate
from regression import start_game

ROOT = Path(__file__).resolve().parents[1]


def seed(page):
    start_game(page)
    page.evaluate("""() => {
        __ebm.move(-13,43); yaw=Math.PI/2; claim();
        Object.assign(inv,{wood:6,stone:1});
        Object.assign(store,{wood:2,stone:1});
        if(!placeBuild('wall',{x:-11,z:44.5},1) ||
            !placeBuild('crate',{x:-11,z:42}))throw Error('Fixture placement failed');
        now++; update(0); render();
    }""")
    assert page.evaluate("""atBase() && base===cabinPlot && xp.build===80 &&
        inv.wood===0 && inv.stone===0 && blocked(-11,44.5,0)""")


def move_wall(page):
    # Use projected points and the real planner drag, including its validation and save.
    assert page.evaluate("""() => {
        const wall=structures.at(-1);
        openPlanner('wall');
        const start=project(wall.x,0,wall.z), end=project(-10,0,44.5);
        const drag=beginBuildDrag(start.x,start.y);
        if(drag?.moving!==wall)throw Error('Wall not picked up');
        updateBuildDrag(drag,end.x,end.y);
        const {error}=syncPlanner();
        if(error)throw Error(error);
        endBuildDrag(drag);
        closePlanner();
        now++;update(0);render();
        return wall.x===-10 && wall.z===44.5 && blocked(-10,44.5,0) &&
            !blocked(-11,44.5,0) && wall.turn===1 && xp.build===80;
    }"""), "drag, collision and rotation"


def exercise(page, mobile):
    ev = page.evaluate
    seed(page)

    def press(locator):
        if mobile:
            locator.tap()
        else:
            locator.click()

    def choose(kind, saved_label=None):
        press(page.locator("#menu"))
        press(page.locator('#kitTabs button[data-tab="base"]'))
        press(page.locator("#panelButtons button", has_text="Customise base"))
        listing = page.locator("#storyBody button", has_text=re.compile(kind, re.I))
        if saved_label:
            assert saved_label in listing.inner_text()
            assert not listing.locator("u").count(), "must render text literally"
        press(listing)
        assert page.locator("#bwLabel").is_visible()

    def apply_changes():
        press(page.get_by_role("button", name="Apply", exact=True))
        assert ev("playing && !blueprint")
        ev("now++;update(0);render()")

    choose("wall")
    page.select_option("#bwFinish", "stone")
    page.select_option("#bwTone", "sage")
    sign = "<u>East</u>"
    page.fill("#bwLabel", sign)
    apply_changes()
    assert ev("store.wood===1 && store.stone===0"), "stone finish and first sign"
    assert ev("""() => {
        const w=structures.at(-1);
        return w.decor.finish==='stone' && w.decor.tone==='sage' &&
            w.kind==='wall' && w.n===3 && w.mat==='wood' && blocked(w.x,w.z,0);
    }"""), "visual finish must preserve the original collider and salvage"
    choose("wall", sign)
    assert page.input_value("#bwLabel") == sign
    page.fill("#bwLabel", "")
    page.locator("#bwLabel").press_sequentially("East wing")
    assert page.input_value("#bwLabel") == "East wing" and ev("!playing && !mapOn")
    page.select_option("#bwTone", "blue")
    apply_changes()
    assert ev("store.wood===1 && store.stone===0"), "no repeat charge for a rename"

    choose("crate")
    page.select_option("#bwFitting", "cupboard")
    page.fill("#bwLabel", "Parts & ore")
    apply_changes()
    assert ev("store.wood===0 && xp.build===80"), "fitting payment and unchanged XP"
    choose("crate", "Parts & ore")
    page.select_option("#bwFitting", "bench")
    assert page.get_by_role("button", name="Apply", exact=True).is_disabled()
    press(page.locator("#storyClose"))
    move_wall(page)
    start_game(page)
    assert ev("""() => {
        const wall=structures.at(-1), crate=furniture.at(-1);
        return wall.x===-10 && wall.turn===1 && wall.decor.finish==='stone' &&
            wall.decor.tone==='blue' && wall.decor.label==='East wing' &&
            crate.kind==='crate' && crate.decor.fitting==='cupboard' &&
            crate.decor.label==='Parts & ore' && store.wood===0 && store.stone===0;
    }"""), "moved wall and labelled cupboard must survive a fresh page"
    assert ev("""() => {
        saveWorld();
        const saved=localStorage.getItem(bwMainSaveKey(false));
        if(!bwEnterTraining() || !bwTraining.active)return false;
        if(bwBaseEditor.open() || !playing || document.querySelector('dialog[open]'))return false;
        bwExitTraining({resume:true});
        return saved===localStorage.getItem(bwMainSaveKey(false)) &&
            structures.at(-1).decor.label==='East wing' && gl.getError()===0;
    }"""), "training guard and survival save isolation"


def main():
    with candidate("gameplay/base.js", root=ROOT), sync_playwright() as pw:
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
                print(f"Base editing, materials, drag, reload and training passed at {width}×{height}")
            finally:
                page.close()
        browser.close()


if __name__ == "__main__":
    main()
