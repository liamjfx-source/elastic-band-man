"""Actual assembled WebGL: walls go out of view, but never out of collision."""
import os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = os.environ.get('GAME_URL', 'http://127.0.0.1:3562/docs/Blackwater.html')
W, H = map(int, sys.argv[1:]) if len(sys.argv) > 1 else (390,844)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROME_PATH') or None,
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page = browser.new_page(viewport={'width':W,'height':H}, has_touch=True, is_mobile=True)
    errors = []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.add_init_script("const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>cb.name==='tick'?0:raf(cb)")
    page.goto(URL+'?test',wait_until='domcontentloaded')
    page.wait_for_function('!!window.__ebm && !!window.__bwTut')
    page.evaluate("""() => {
      localStorage.setItem('ebm-blackwater-03-survival','{"v":3,"p":{"x":4,"z":30}}');
      localStorage.setItem('ebm-blackwater-03-sandbox','{"v":3,"sandbox":true}');
      window.testMainSave=JSON.stringify([localStorage.getItem('ebm-blackwater-03-survival'),localStorage.getItem('ebm-blackwater-03-sandbox')]);
    }""")
    page.tap('#trainingLaunch')
    bad=page.evaluate("""() => {
      __ebm.step(.025); __bwTut.frame();
      const original=bwRenderFacility;
      window.facMasks=[];
      bwRenderFacility=function(mask){facMasks.push(mask);return original(mask)};
      p.x=0;p.y=0;p.z=463; yaw=0; pitch=.38; arm=6.6; armTime=now;
      const {eye,target}=cameraPose();
      render();
      return {mask:facMasks.at(-1), eye,target, key:sceneryKey,
        collision:bwFacilityBlocked(0,464,0),err:gl.getError()};
    }""")
    assert bad['mask'] & 4 and bad['collision'] and bad['err']==0,bad
    cut_image=page.locator('canvas').first.screenshot()
    forced=page.evaluate("""() => {
      const cut=bwFacilityCutawayMask;
      bwFacilityCutawayMask=()=>0;
      render();
      bwFacilityCutawayMask=cut;
      return facMasks.at(-1);
    }""")
    assert forced==0,forced
    wall_image=page.locator('canvas').first.screenshot()
    assert cut_image!=wall_image, 'open view must change the actual canvas pixels'
    if os.environ.get('SHOT_DIR'):
        out=Path(os.environ['SHOT_DIR']);out.mkdir(parents=True,exist_ok=True)
        (out/f'{W}x{H}-cut.png').write_bytes(cut_image)
        (out/f'{W}x{H}-wall.png').write_bytes(wall_image)
    paths=page.evaluate("""() => {
      sceneryKey=null;
      const pose=(x,z,a)=>{p.x=x;p.y=0;p.z=z;yaw=a;arm=6.6;armTime=now;
        render();return {mask:facMasks.at(-1),count:facMasks.length,key:sceneryKey}};
      const intoWest=pose(-8.4,457,Math.PI/2);
      const intoEast=pose(8.4,457,-Math.PI/2);
      const divider=pose(0,447.5,0);
      const gate=pose(4.5,447.5,0);
      const clear=pose(0,460,Math.PI);
      const stable=pose(0,460,Math.PI);
      return {intoWest:intoWest.mask,intoEast:intoEast.mask,divider:divider.mask,gate:gate.mask,
        clear:clear.mask,stable:clear.count===stable.count&&clear.key===stable.key,
        interiorCollision:bwFacilityBlocked(0,450,0),gatePass:!bwFacilityBlocked(4.5,450,0)};
    }""")
    assert paths['intoWest']&1 and paths['intoEast']&2 and paths['divider']&16,paths
    assert not paths['gate'] & (16|32) and paths['clear']==0 and paths['stable'],paths
    assert paths['interiorCollision'] and paths['gatePass'],paths
    modes=page.evaluate("""() => {
      const e=[0,3,468],t=[0,1.5,461];
      underground=true; const below=bwFacilityCutawayMask(e,t);underground=false;
      p.x=-8.4;p.z=398;p.y=0;yaw=Math.PI/2;
      const plan=constructionCamera(), building=bwFacilityCutawayMask(plan.eye,plan.target);
      __bwTut.leave({resume:false});
      return {below,building,outside:bwFacilityCutawayMask(e,t),error:gl.getError(),same:JSON.stringify([
        localStorage.getItem('ebm-blackwater-03-survival'),localStorage.getItem('ebm-blackwater-03-sandbox')])===testMainSave};
    }""")
    assert modes['below']==modes['outside']==modes['error']==0 and modes['building']&1 and modes['same'],modes
    assert not errors,errors
    print(f'{W}×{H} cutaway vs opaque canvas; both side walls; divider, open gate, build camera; restoration/caching; solid walls; exact saves: PASS')
    browser.close()
