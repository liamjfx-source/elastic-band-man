"""Place real entrances and build an underground extension using browser touch."""
import os
import shutil
from playwright.sync_api import sync_playwright
from regression import start_game

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    for w,h,kind in [(390,844,'dungeon_hatch'),(844,390,'dungeon_ladder')]:
        page=browser.new_page(viewport={'width':w,'height':h},has_touch=True,is_mobile=True)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        start_game(page)
        ev=page.evaluate
        tap=page.touchscreen.tap
        ev("""reset();resetWorld();sandbox=true;
          __ebm.move(-13,36);claim();__ebm.move(-9,36);
          now=25;yaw=0;pitch=.35;update(0);render();""")
        assert ev("!enterDungeon()&&!underground")
        page.tap('#buildQuick')
        page.tap('[data-group=dungeon]')
        page.tap('[data-piece='+kind+']')
        assert ev("$('planPlace').disabled && !blueprint.point")
        spot=ev("""() => {
          for(const dz of [-2,-3,-4,1,2,-1])for(const dx of [2,2.5,3,1.5,1]){
            const b=buildingSpot(blueprint.kind,{x:p.x+dx,z:p.z+dz});
            const q=project(b.x,0,b.z);
            if(q&&document.elementFromPoint(q.x,q.y)===canvas&&!buildIssue(b))return {q,b};
          }
        }""")
        assert spot,ev("syncPlanner()")
        tap(spot['q']['x'],spot['q']['y'])
        assert ev("!$('planPlace').disabled"),ev("syncPlanner()")
        page.tap('#planPlace')
        assert ev("!!bwDungeonEntrance() && furniture.filter(q=>bwDungeonKind(q.kind)).length===1")
        actual=ev("({x:bwDungeonEntrance().x,z:bwDungeonEntrance().z})")
        assert actual=={k:spot['b'][k] for k in ('x','z')},(actual,spot)
        assert ev("!placeBuild(blueprint.kind,{x:p.x+3,z:p.z-2})")
        page.tap('[data-piece=dig]')
        page.tap('#planPlace')
        page.tap('#planCancel')
        assert ev("rooms===1&&!underground")
        point=ev("""() => {
          const a=bwDungeonEntrance();
          __ebm.move(a.x,a.z+2.4);yaw=0;pitch=.28;now+=1;update(0);render();
          const y=a.kind==='dungeon_ladder'?.82:.36;
          return project(a.x,y,a.z);
        }""")
        # Use visible contextual prompt if it covers the mesh on this viewport.
        prompt=page.locator('#worldPrompts button[aria-label^="Enter via"]:visible').first
        if prompt.count():
            prompt.tap()
        else:
            assert ev("document.elementFromPoint("+str(point['x'])+","+str(point['y'])+")===canvas"),point
            tap(point['x'],point['y'])
        page.wait_for_function("underground",timeout=5000)
        assert ev("bwDungeonHeight===16&&!blocked(0,220,12)&&blocked(0,220,14)")
        assert ev("""() => {
          bounce();let highest=p.y;
          for(let i=0;i<60;i++){now+=.02;update(.02);highest=Math.max(highest,p.y)}
          return highest>1.17&&highest<4&&p.y===0;
        }"""),"Dungeon bounce still hits the old invisible ceiling"
        ev("now++;update(0);render()")
        page.tap('#buildQuick')
        assert ev("blueprint.kind==='dig'&&$('planPlace').textContent==='Expand'")
        page.tap('#planPlace')
        page.tap('#planCancel')
        assert ev("rooms===2 && !outside(0,209) && outside(0,206)")
        # Reload while underground; the same entrance and extra bay persist.
        assert ev("saveWorld();reset();resetWorld();loadWorld()&&underground&&rooms===2&&!!bwDungeonEntrance()")
        ev("""__ebm.move(0,221);yaw=Math.PI;pitch=.25;now+=2;update(0);render()""")
        exit_prompt=page.locator('#worldPrompts button[aria-label="Exit dungeon"]:visible').first
        if exit_prompt.count():
            exit_prompt.tap()
        else:
            page.keyboard.press('q')
        assert ev("!underground&&Math.hypot(p.x-bwDungeonEntrance().x,p.z-bwDungeonEntrance().z)<.1&&gl.getError()===0")
        # Legacy saves already below ground must never require a surface hatch to get out.
        assert ev("""() => {
          const key='ebm-blackwater-03-sandbox',s=JSON.parse(localStorage.getItem(key));
          s.underground=true;s.p={x:0,z:213,y:0,hp:100,bands:0};
          s.furniture=s.furniture.filter(b=>!bwDungeonKind(b.kind));localStorage.setItem(key,JSON.stringify(s));
          reset();resetWorld();if(!loadWorld()||!underground||rooms!==2)return false;
          return enterDungeon()&&!underground&&!enterDungeon()&&rooms===2;
        }""")
        assert not errors,errors
        print(w,h,kind,'touch placement, visible entry, 16 m ceiling, expansion, reload and legacy exit passed',flush=True)
        page.close()
    browser.close()
