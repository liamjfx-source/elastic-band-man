"""Test live build mode and full construction footprints in WebGL."""
import os
import shutil
from playwright.sync_api import sync_playwright

url = os.environ.get("GAME_URL", "http://127.0.0.1:3191/docs/Blackwater.html")
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"), args=[
        "--no-sandbox", "--enable-unsafe-swiftshader", "--use-angle=swiftshader"])
    page = browser.new_page(viewport=dict(width=390,height=844),has_touch=True,is_mobile=True)
    errors = []
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    page.add_init_script("""const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=cb=>cb.name==='tick'?0:raf(cb)""")
    page.goto(url + ("&" if "?" in url else "?") + "test")
    page.wait_for_selector("#start", timeout=60000)
    page.wait_for_function("meshyPlayer.ready && meshyCabin.ready && bwAssets.size>=19 && bwAssets.size===bwFiles.size && !bwErrors.size",timeout=90000)
    page.set_default_timeout(15000)
    shots=os.environ.get("SCREENSHOT_DIR")
    if shots: os.makedirs(shots,exist_ok=True)
    def capture(name):
        if shots: page.screenshot(path=f"{shots}/{name}.jpg",quality=94)
    ev=page.evaluate
    cdp=page.context.new_cdp_session(page)
    def drag_piece(start,end,moving=False,cancel=False):
        """Inject actual touch events over the WebGL canvas, including pointer capture."""
        def touch(kind,point=None):
            touches=[] if point is None else [dict(x=point["x"],y=point["y"],id=1)]
            cdp.send("Input.dispatchTouchEvent",dict(type="touch"+kind,touchPoints=touches))
        src,dst=[ev("([x,z])=>project(x,0,z)",pt) for pt in (start,end)]
        assert ev("({x,y})=>document.elementFromPoint(x,y)===canvas",src),src
        touch("Start",src)
        touch("Move",dst)
        assert ev("drag?.build?.active && !charging"),ev("drag")
        assert ev("!!blueprint.moving") == moving
        if moving:
            assert ev("$('planPlace').disabled && $('planUndo').disabled && $('planCost').textContent==='Free move'")
        touch("Cancel" if cancel else "End")
        assert ev("!drag && !blueprint.moving && !charging")
    assert not errors,errors
    page.tap('#start')
    ev('quality=.65;now=5;update(.01);render();bwPrompts()')
    capture("normal")
    page.tap('#inventoryQuick')
    assert ev("!playing && $('inventory').open && $('takeAll').disabled && $('storeAll').disabled")
    page.tap('#invBuild')
    assert ev("!!blueprint && $('planPlace').textContent==='Mark base'")
    page.tap('#planPlace')
    assert ev('!!pins.Blackwater && playing && !blueprint')
    for width,height in [(390,844),(844,390)]:
        page.set_viewport_size(dict(width=width,height=height))
        ev("""reset();resetWorld();quality=.84;now=12;__ebm.move(-13,43);
        inv.wood=2;store.wood=10;store.stone=5;inv.metal=4;yaw=Math.PI/2;update(.01);render()""")
        page.tap('#buildQuick')
        assert ev("blueprint && $('planPlace').textContent==='Claim'")
        page.tap('#planPlace')
        assert ev('!!base && atBase()')
        ev("update(.01);render()")
        assert ev("blueprint && !charging && !$('planner').hidden")
        assert ev("""[...$('planner').querySelectorAll('button')].every(b=>{
        const r=b.getBoundingClientRect();return r.x>=0&&r.y>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})""")
        page.tap('[data-piece=wall]')
        page.tap('#planRotate')
        pt=ev('project(-11,0,44.5)')
        assert ev(f'document.elementFromPoint({pt["x"]},{pt["y"]}).id')=='game'
        page.touchscreen.tap(pt['x'],pt['y'])
        assert ev("blueprint.point && syncPlanner().b.x===-11 && syncPlanner().b.z===44.5 && !$('planPlace').disabled")
        ev('render()')
        capture(f'build-{width}')
        page.tap('#planStock')
        assert ev("""!playing && $('inventory').open && $('invRows').rows[0].innerText.includes('12')""")
        capture(f'inventory-{width}')
        page.tap('#invClose')
        assert ev("blueprint.turn===1&&blueprint.point.x===-11&&playing")
        page.tap('#planPlace')
        assert ev('structures.at(-1).turn===1&&structures.at(-1).d===2&&structures.at(-1).w===.35')
        assert ev('inv.wood===0&&store.wood===9&&store.stone===4&&xp.build===40&&blocked(-11,44.5,0)')
        page.touchscreen.tap(pt['x'],pt['y'])
        assert ev("$('planPlace').disabled")
        ev("render()")
        capture(f'blocked-{width}')
        page.tap('#planUndo')
        assert ev("inv.wood===2&&store.wood===10&&store.stone===5&&xp.build===0&&!blocked(-11,44.5,0)")
        page.tap('#planPlace')
        page.tap('[data-piece=wall]')
        drag_piece((-10.5,43),(-10,41))
        assert ev("blueprint.point.x===-10 && blueprint.point.z===41 && xp.build===40 && !$('planPlace').disabled")
        page.tap('#planPlace')
        page.wait_for_function("xp.build===80",timeout=3000)
        assert ev("blocked(-10,41,0) && store.wood===6 && store.stone===3 && xp.build===80")
        drag_piece((-10,41),(-11,44.5),moving=True)
        assert ev("blocked(-10,41,0) && blueprint.undo.length===2"), "move onto occupied wall"
        drag_piece((-10,41),(-10.55,42.35),moving=True,cancel=True)
        assert ev("blocked(-10,41,0) && blueprint.undo.length===2"), "cancelled move"
        # Off-grid drop would round to -10.5 without a neighbouring wall.
        drag_piece((-10,41),(-10.55,42.35),moving=True)
        assert ev("""structures.at(-1).x===-11 && structures.at(-1).z===42.5 &&
          !blocked(-10,41,0) && blocked(-11,42.5,0) && blocked(-11,44.5,0) &&
          store.wood===6 && store.stone===3 && xp.build===80 && blueprint.undo.length===3""")
        assert ev("JSON.parse(localStorage.getItem('ebm-blackwater-03-survival')).structures.at(-1).z===42.5")
        ev("render()")
        capture(f'snapped-{width}')
        page.tap('#planUndo')
        assert ev("blocked(-10,41,0) && !blocked(-11,42.5,0) && xp.build===80 && store.wood===6")
        page.tap('#planUndo')
        assert ev("!blocked(-10,41,0) && xp.build===40 && store.wood===9 && store.stone===4")
        page.tap('#planCancel')
        assert ev("!blueprint&&playing&&loadWorld()&&structures.at(-1).turn===1&&blocked(-11,44.5,0)")
        assert ev('gl.getError()===0')
        assert not errors,errors
        page.tap('#inventoryQuick')
        page.tap('#storeAll')
        assert ev("store.metal===4 && inv.metal===0 && $('storeAll').disabled")
        page.tap('#takeAll')
        assert ev("!store.metal&&inv.metal===4&&inv.wood===9&&inv.stone===4&&$('takeAll').disabled")
        page.tap('#invClose')
        assert ev("playing&&loadWorld()&&inv.metal===4&&!store.wood")
        print(width,'touch placement, rotation, drag, occupied/cancelled move, snap, undo, inventory and reload passed')
    ev("""()=>{
     function must(v,m){if(!v)throw Error(m)}
     reset();resetWorld();sandbox=false;
     __ebm.move(-13,36);claim();inv.wood=20;
     must(placeBuild('floor'),'legacy cabin floor');
     reset();resetWorld();sandbox=true;
     must(placeBuild('wall',{x:0,z:27}),'free surface building');
     must(!placeBuild('light',{x:0,z:48}),'out of reach');
     __ebm.move(0,32);
     must(!placeBuild('wall',{x:0,z:30}),'starting position');
     __ebm.move(0,8);
     must(!placeBuild('wall',{x:1,z:6}),'lab');
     reset();resetWorld();__ebm.move(-13,36);claim();
     must(placeBuild('floor'),'floor');
     dig();enterDungeon();must(underground&&rooms===1,'dungeon');
     must(!placeBuild('wall',{x:4,z:220}),'edge');
     must(!placeBuild('wall',{x:0,z:221}),'spawn');
     must(placeBuild('wall',{x:1,z:219}),'wall A');
     must(placeBuild('wall',{x:-1,z:219}),'adjacent wall B');
     must(!placeBuild('wall',{x:2,z:219}),'edge overlap');
     must(placeBuild('floor',{x:2,z:216}),'dungeon floor');
     must(placeBuild('crate',{x:2,z:216},1),'crate on floor');
     must(placeBuild('light',{x:3,z:221}),'lamp');
     must(placeBuild('barricade',{x:0,z:216},1),'barricade');
     must(inv.wood===0&&store.wood===0&&xp.build===330,'sandbox stock or xp');
     render();enterDungeon();
     reset();resetWorld();sandbox=false;
    }""")
    ev('reset();resetWorld();inv.wood=10;inv.stone=10;__ebm.move(-13,36);claim();update(.01)')
    page.keyboard.press("b")
    page.keyboard.press("Tab")
    page.keyboard.press("2")
    assert ev("blueprint.kind==='furnace' && $('planPlace').disabled && $('planInfo').textContent.includes('Strength in Steel')")
    page.keyboard.press("Tab")
    page.keyboard.press("6")
    assert ev("blueprint.kind==='dig' && $('planPlace').disabled && $('planInfo').textContent.includes('shovel')")
    page.keyboard.press("Enter")
    assert ev("!rooms && inv.wood===10 && inv.stone===10 && !storyCraft('shovel')")
    ev("story.step=3;story.accepted=true;inv.wood++;inv.stone++")
    assert ev("storyCraft('shovel') && !syncPlanner().error")
    page.keyboard.press("Enter")
    assert ev("rooms===1&&xp.build===50&&inv.wood===8&&inv.stone===7")
    page.keyboard.press("z")
    assert ev("!rooms&&xp.build===0&&inv.wood===10&&inv.stone===10")
    page.keyboard.press("i")
    assert ev("$('inventory').open && !playing")
    page.keyboard.press("Escape")
    assert ev("!!blueprint && playing && !$('inventory').open")
    page.keyboard.press("Escape")
    ev("reset();resetWorld()")
    page.keyboard.press("b")
    assert ev("!!blueprint")
    page.keyboard.press("r")
    assert ev("blueprint.turn===1&&p.z===30")
    page.keyboard.press("Escape")
    assert ev("!blueprint&&playing")
    assert not errors,errors
    print('keyboard, bounds, adjacent walls and dungeon placement passed')
    browser.close()
