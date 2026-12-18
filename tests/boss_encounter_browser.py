"""Verify the Voss candidate in the real Relay Lab using Chromium WebGL.

Run with python -B and Playwright. Add the BW-CRAFT-01 tests directory to
PYTHONPATH if running from an independent checkout. The fixture teleports
between encounters and steps frames without injecting HP, damage or loot.
"""

from pathlib import Path
import shutil

from playwright.sync_api import sync_playwright

from crafting_browser import candidate
from regression import start_game

ROOT = Path(__file__).resolve().parents[1]


def approach(page):
    page.evaluate("""() => {
        const site=annexes.find(s=>s.name==='RELAY LAB');
        __ebm.move(site.x,site.z+2);
        if(!interactSite() || annex()!==site)throw Error('Relay Lab entry');
        const boss=director();
        if(boss.area!==site.kind)throw Error('Unexpected director area');
        __ebm.move(boss.x,boss.z+1.3);
        if(blocked(p.x,p.z,0) || !dryFooting(p.x,p.z))throw Error('Unsafe fixture');
        now++;update(0);render();
    }""")


def steps(page, frames, physical=False):
    page.evaluate("""([frames,physical]) => {
        for(let i=0;i<frames;i++){
            now+=.04;
            if(physical)update(.04);
            else updateEncounters(.04);
        }
    }""", [frames, physical])


def tap_boss(page):
    point = page.evaluate("""() => {
        render();
        const e=director();
        for(const h of [1.25,1.8,.65]){
            const pt=project(e.x,e.y+h,e.z);
            if(pt && document.elementFromPoint(pt.x,pt.y)===canvas && pickFoe(pt.x,pt.y)===e)
                return pt;
        }
        throw Error('Voss has no tappable projected target');
    }""")
    page.touchscreen.tap(point["x"], point["y"])


def hud(page, phase, warning):
    assert page.locator("#encounter").is_visible()
    assert page.inner_text("#foeName") == f"Voss · {phase}"
    assert ("Dodge" in page.inner_text("#foeTell")) == warning
    assert page.evaluate("$('encounter').classList.contains('danger')") == warning
    assert page.evaluate("""() => {
        const fraction=$('foeLife').getBoundingClientRect().width/$('foeRail').getBoundingClientRect().width;
        return Math.abs(fraction-director().hp/species.director.hp)<.01 &&
            Number($('foeRail').getAttribute('aria-valuenow'))===director().hp;
    }"""), "boss health"
    overlaps = page.evaluate("""() => {
        const b=$('encounter').getBoundingClientRect();
        const check=['#health','#missionTracker','#stick','#runToggle','#mini',
                     '#actions button','#survivalActions button'];
        const collisions=[];
        if(b.left<0||b.right>innerWidth||b.top<0||b.bottom>innerHeight)
            collisions.push(['off-screen',b]);
        for(const el of document.querySelectorAll(check.join(','))){
            const r=el.getBoundingClientRect();
            if(r.width && r.height && getComputedStyle(el).visibility==='visible' &&
                b.left<r.right && r.left<b.right && b.top<r.bottom && r.top<b.bottom)
                collisions.push([el.id,r,b]);
        }
        return collisions;
    }""")
    assert not overlaps, overlaps


def exercise(page, mobile):
    page.add_init_script("window.director=()=>hostiles.find(e=>e.kind==='director')")
    ev = page.evaluate
    start_game(page)
    approach(page)
    count = ev("pickups.length")
    assert ev("director().wind>0 && p.hp===100 && !inv.metal")
    hud(page, "I", True)
    print("Voss panel", page.locator("#encounter").bounding_box())
    steps(page, 33)
    assert ev("p.hp===82 && !director().wind && !director().goal"), "first splash"
    hud(page, "I", False)
    steps(page, 61)
    assert ev("director().wind>.7")
    if mobile:
        page.tap("#bounce")
    else:
        page.keyboard.press("Space")
    steps(page, 9, physical=True)
    assert ev("p.y>1.02 && !director().wind && p.hp===82"), "bounce dodges splash"
    steps(page, 22, physical=True)

    def attack_three_times():
        if mobile:
            tap_boss(page)
            steps(page, 28)  # The selected target gets two more automatic attacks.
        else:
            page.keyboard.down("x")
            steps(page, 28)
            page.keyboard.up("x")

    attack_three_times()
    assert ev("director().hp===92 && enraged(director()) && director().wind>0")
    hud(page, "II", True)
    # Exit the encounter while the attack is pending, retaining damage but no strike.
    ev("__ebm.move(...exitPoint());updateEncounters(.04)")
    assert ev("""$('encounter').hidden && !director().wind && !director().goal &&
        !director().alert && director().hp===92 && inv.metal===0""")
    ev("interactSite();updateEncounters(.04);saveWorld();reset();resetWorld()")
    assert ev("$('encounter').hidden && loadWorld() && director().hp===92")
    approach(page)
    hud(page, "II", True)
    assert ev("""() => {
        saveWorld();
        const saved=localStorage.getItem(bwMainSaveKey(false));
        if(!bwEnterTraining() || !bwTraining.active || !$('encounter').hidden)return false;
        updateEncounters(.04);
        if(!$('encounter').hidden)return false;
        bwExitTraining({resume:true});
        return !bwTraining.active && director().hp===92 &&
            saved===localStorage.getItem(bwMainSaveKey(false));
    }"""), "training transition and survival save isolation"
    ev("now++;update(0);render()")
    hud(page, "II", True)
    attack_three_times()
    assert ev("""director().hp===0 && $('encounter').hidden && !selectedFoe &&
        inv.metal===10 && !pickups.at(-1).material && !pickups.at(-1).taken &&
        pickups.at(-1).x===director().x && pickups.at(-1).z===director().z"""), "single drop"
    assert ev("pickups.length") == count + 1
    start_game(page)
    ev("now++;lash();updateEncounters(.04)")
    assert ev("""director().hp===0 && inv.metal===10 && $('encounter').hidden &&
        !pickups.at(-1).taken""") and ev("pickups.length") == count + 1, "no repeat rewards"
    ev("__ebm.move(director().x,director().z);update(0);render()")
    assert ev("pickups.at(-1).taken && p.bands===1 && gl.getError()===0")


def main():
    with candidate("gameplay/voss.js", root=ROOT), sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                     args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        for width, height, mobile in [(844, 390, True), (390, 844, True), (1280, 720, False)]:
            errors = []
            page = browser.new_page(viewport=dict(width=width, height=height), has_touch=mobile, is_mobile=mobile)
            page.on("pageerror", lambda exc: errors.append(str(exc)))
            page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
            try:
                exercise(page, mobile)
                assert not errors, errors
                print(f"Voss combat, dodge, HUD, training, reload and loot passed at {width}×{height}")
            finally:
                page.close()
        browser.close()


if __name__ == "__main__":
    main()
