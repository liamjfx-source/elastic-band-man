"""Exercise small phones, construction safeguards, old saves and full inventory."""
import os,shutil,time
from pathlib import Path
from playwright.sync_api import sync_playwright
url=os.getenv('GAME_URL','http://127.0.0.1:3161/docs/Blackwater.html')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page=browser.new_page(viewport=dict(width=320,height=568),has_touch=True,is_mobile=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text[:120]) if m.type=='error' else None)
    page.add_init_script("""const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=cb=>cb.name==='tick'?0:raf(cb)""")
    ev=page.evaluate
    page.goto(url+'?test')
    page.wait_for_selector('#start',timeout=60000)
    page.wait_for_function('meshyPlayer.ready && meshyCabin.ready && bwAssets.size===19',timeout=90000)
    page.tap('#start')
    def shot(name):
        if os.getenv('SCREENSHOT_DIR'):
            path=Path(os.environ['SCREENSHOT_DIR'])
            path.mkdir(parents=True,exist_ok=True)
            page.screenshot(path=path/(name+'.jpg'),quality=91)
    ev("""()=>{reset();resetWorld();__ebm.move(-13,36);now=10;claim();inv.wood=18;inv.metal=2;store.stone=10;
      saveWorld();const key='ebm-blackwater-03-survival',old=JSON.parse(localStorage.getItem(key));
      old.furniture=[{kind:'crate',x:-11,z:37,w:1.2,d:.8,h:.85,dungeon:false}];
      localStorage.setItem(key,JSON.stringify(old));reset();resetWorld();
      if(!loadWorld()||!base||inv.wood!==18||store.stone!==10||furniture.length!==1)throw Error('legacy fields');
      update(.01);render()}""")
    for w,h in [(320,568),(568,320),(360,740),(740,360)]:
        page.set_viewport_size(dict(width=w,height=h))
        ev("now++;update(.01);render();bwPrompts()")
        page.tap("#buildQuick")
        page.tap('[data-piece=floor]')
        ev("render()")
        shot(f'cabin-{w}')
        assert ev("""[...$('planner').querySelectorAll('button'),$('planStock')].every(b=>{
           const r=b.getBoundingClientRect();
           return r.x>=0&&r.y>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2).closest('button')===b;})"""), (w,h)
        assert ev("!$('planPlace').disabled"),ev("syncPlanner()")
        ev("inv.rope=2;inv.parts=3;store.seeds=1")
        page.tap('#planStock')
        assert ev("$('invRows').rows.length===6&&$('inventory').open")
        shot(f'extra-{w}')
        page.tap('#invClose')
        page.tap('#planCancel')
        assert ev('playing&&!blueprint&&!charging&&gl.getError()===0')
        print('Small display OK',w,h)
    ev("""()=>{__ebm.move(-13,42);openPlanner();
      for(const b of plots){__ebm.move(b.x,b.z+6);sandbox=true;
       if(!buildIssue(buildingSpot('wall',{x:b.x,z:b.z+4})))throw Error('unprotected door '+b.name)}
      sandbox=false;__ebm.move(-13,36);closePlanner();dig();enterDungeon();openPlanner('dig');
      $('planPlace').click();if(rooms!==2)throw Error('second room');
      __ebm.move(0,209);$('planUndo').click();if(rooms!==2)throw Error('undo on player');
      __ebm.move(0,215);$('planUndo').click();if(rooms!==1)throw Error('undo from first room');
      blueprint.kind='crate';blueprint.point={x:1.5,z:215};render()}""")
    shot('underground')
    page.tap('#planCancel')
    ev("enterDungeon();reset();now++;update(.02);render();bwPrompts()")
    page.tap('#inventoryQuick')
    assert ev("$('storeAll').disabled&&$('takeAll').disabled&&$('invRows').rows[1].cells[3].textContent==='0'")
    page.tap('#invClose')
    assert not errors,errors
    print('Older furniture, extended stock, remote storage, protected entries and excavation undo OK')
    browser.close()
