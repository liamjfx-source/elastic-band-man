"""Run against the real Pages loader, with software WebGL in desktop and touch Chromium."""
import os

from playwright.sync_api import sync_playwright
from regression import start_game, controls, survival

URL = os.environ.get("GAME_URL", "http://127.0.0.1:3214/docs/Blackwater.html")
CHROME = os.environ.get("CHROME") or "chromium"

def ticks(page, n):
    page.evaluate("(n) => { for (let i=0;i<n;i++) update(.04); }",n)

def test_lab(page):
    page.evaluate("reset(); resetWorld(); __ebm.move(-5, 1.5); yaw=0;")
    page.keyboard.down("w")
    ticks(page, 18)
    page.keyboard.up("w")
    assert page.evaluate("p.y < -1.3 && bwPoolTrapped() && p.hp < 100"), "walk off lab lip and fall into damaged pool"
    page.keyboard.press("Space")
    assert page.evaluate("p.vy<=0 && !flight"), "jump cannot leave the chemicals"
    page.keyboard.press("e")
    assert page.evaluate("!charging && !flight"), "stretch cannot leave the chemicals"
    page.keyboard.down("s")
    ticks(page, 35)
    page.keyboard.up("s")
    assert page.evaluate("bwPoolTrapped() && p.y===bwPoolBottom && p.z<.501"), "bank denies walking out"
    page.keyboard.press("f")
    assert page.evaluate("grip?.pool && grip.h===0"), "grab the bank using the actual keyboard binding"
    ticks(page, 10)
    page.keyboard.press("Space")
    assert page.evaluate("flight?.visualMantle"), "climb with the keyboard"
    ticks(page, 21)
    assert page.evaluate("!flight && !grip && !bwPoolTrapped() && p.y===0 && dryFooting(p.x,p.z)"), "returns on top of dry bank"

def test_touch_cave(page):
    page.evaluate("reset(); resetWorld(); __ebm.move(3, -53.3); p.y=.15; yaw=0;")
    ticks(page, 16)
    assert page.evaluate("bwPoolTrapped() && p.y===bwPoolBottom && p.hp<100"), "flowing cave pool falls to same deep bottom"
    page.evaluate("syncAction(); render();")
    assert page.evaluate("gl.getError()===0 && cameraPose().eye[1]>.22"), "rendering from an above-rim camera in real WebGL"
    assert page.locator("#smart").text_content()=="Grab"
    page.locator("#smart").tap()
    assert page.evaluate("grip?.pool"), "contextual touch Grab"
    ticks(page, 10)
    page.evaluate("syncAction()")
    assert page.locator("#bounce").text_content()=="Climb"
    page.locator("#bounce").tap()
    ticks(page, 23)
    assert page.evaluate("!flight && !grip && !bwPoolTrapped() && p.y>=0"), "returns atop dry footing or stepping stone"
    assert page.evaluate("walkHeight(0,-55,.4)===.4 && !bwPoolShaft(0,-55) && !blocked(0,-55,.4)"), "stepping stone remains supported"
    page.evaluate("syncAction(); render();")
    assert page.evaluate("gl.getError()===0"), "rendering beyond the pool"

def test_escape_coverage(page):
    sizes=page.evaluate("""() => {
      let visited=0, ungrabbable=0;
      // Traverse each water component on a 0.5 m grid, from every bank into all valid cells.
      sandbox=true;
      for(const a of pools){
        __ebm.move(a.x,a.z);
        zoneEntry=annexes.find(b=>Math.abs(b.to[0]-a.x)<11)?.kind||"lab";
        const [l,r,b,f]=bwPoolRect(a.x,a.z,a.w,a.d);
        let wet=0, exits=0;
        for(let x=l+.25;x<r;x+=.5)for(let z=b+.25;z<f;z+=.5){
          if(blocked(x,z,bwPoolBottom)||!bwPoolShaft(x,z))continue;
          wet++;
          if(Math.min(x-l,r-x,z-b,f-z)>.76)continue;
          p.x=x;p.z=z;p.y=bwPoolBottom;p.hp=2;
          if(bwPoolGrip())exits++;
        }
        if(wet&&!exits) ungrabbable++;
        if(wet) visited++;
      }
      return {visited,ungrabbable};
    }""")
    assert sizes["visited"]>=20 and sizes["ungrabbable"]==0,sizes

def main():
    os.environ["GAME_URL"]=URL
    with sync_playwright() as pw:
        br=pw.chromium.launch(executable_path=CHROME,args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"])
        for phone in (False,True):
            pg=br.new_page(viewport={"width":390,"height":844} if phone else {"width":960,"height":540},is_mobile=phone,has_touch=phone)
            errors=[]
            pg.on("pageerror",lambda e:errors.append(str(e)))
            start_game(pg)
            if phone: test_touch_cave(pg)
            else:
                controls(pg)
                survival(pg)
                test_lab(pg)
                test_escape_coverage(pg)
            assert not errors,errors
            pg.close()
        print("Deep pools: real Chromium/WebGL keyboard lab and mobile touch cave, fall/current/damage/walls, Grab/Climb and dry footing passed")
if __name__=="__main__":main()
