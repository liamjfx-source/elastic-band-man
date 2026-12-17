"""Exercise small phones, construction safeguards, old saves and full inventory."""
import os,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
url=os.getenv('GAME_URL','http://127.0.0.1:3191/docs/Blackwater.html')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page=browser.new_page(viewport=dict(width=320,height=568),has_touch=True,is_mobile=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text[:120]) if m.type=='error' else None)
    page.add_init_script("""const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=cb=>cb.name==='tick'?0:raf(cb)""")
    ev=page.evaluate
    page.goto(url + ("&" if "?" in url else "?") + "test")
    page.wait_for_selector('#start',timeout=60000)
    page.wait_for_function('meshyPlayer.ready && meshyCabin.ready && bwAssets.size>=19 && bwAssets.size===bwFiles.size && !bwErrors.size',timeout=90000)
    page.tap('#start')
    def shot(name):
        if os.getenv('SCREENSHOT_DIR'):
            path=Path(os.environ['SCREENSHOT_DIR'])
            path.mkdir(parents=True,exist_ok=True)
            page.screenshot(path=path/(name+'.jpg'),quality=91)
    ev("""()=>{reset();resetWorld();__ebm.move(-13,36);now=10;claim();inv.wood=18;inv.metal=2;store.stone=10;
      saveWorld();const key='ebm-blackwater-03-survival',old=JSON.parse(localStorage.getItem(key));
      delete old.story; delete old.inv.steel; delete old.store.steel; delete old.xp.crafting;
      old.furniture=[{kind:'crate',x:-11,z:37,w:1.2,d:.8,h:.85,dungeon:false}];
      localStorage.setItem(key,JSON.stringify(old));reset();resetWorld();
      if(!loadWorld()||!base||inv.wood!==18||store.stone!==10||furniture.length!==1)throw Error('legacy fields');
      if(!story.legacyBuild||buildLocked('dig')||xp.crafting!==0||inv.steel!==0||store.steel!==0)throw Error('legacy builder migration');
      saveWorld();reset();resetWorld();
      if(!loadWorld()||!story.legacyBuild||!base||furniture[0].kind!=='crate')throw Error('migration reload');
      quality=.65;update(.01);render()}""")
    for w,h in [(320,568),(568,320),(360,740),(740,360)]:
        page.set_viewport_size(dict(width=w,height=h))
        ev("now++;update(.01);render();bwPrompts()")
        page.tap("#buildQuick")
        page.tap('[data-piece=floor]')
        ev("render()")
        shot(f'cabin-{w}')
        def check_planner():
            missed = ev("""[...$('planner').querySelectorAll('button:not([hidden])'),$('planStock')].filter(b=>{
               const r=b.getBoundingClientRect();
               return r.x<0||r.y<0||r.right>innerWidth||r.bottom>innerHeight||!r.width||!r.height||
                 document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')!==b;
            }).map(b=>b.dataset.piece||b.dataset.group||b.id)""")
            assert not missed, (w,h,missed)
        check_planner()
        assert ev("!$('planPlace').disabled"),ev("syncPlanner()")
        page.tap('[data-group=machines]')
        check_planner()
        assert ev("""blueprint.kind==='workbench' && $('planPlace').disabled &&
          $('planInfo').textContent.includes('Tools of Survival') &&
          ['workbench','furnace','research_station'].every(kind=>{
            const item=document.querySelector('[data-piece='+kind+']');
            return !item.hidden && item.dataset.locked==='true';
          })""")
        page.tap('[data-piece=research_station]')
        assert ev("$('planPlace').disabled && $('planInfo').textContent.includes('The Missing Scientist')")
        shot(f'machines-{w}')
        page.tap('[data-group=structures]')
        assert ev("blueprint.kind==='wall' && document.querySelector('[data-piece=research_station]').hidden")
        ev("inv.rope=2;inv.parts=3;store.seeds=1;store.steel=4")
        page.tap('#planStock')
        assert ev("""$('inventory').open && $('invRows').rows.length===7 &&
          [...$('invRows').rows].every(r=>{
            const key=r.dataset.material;
            return +r.cells[1].textContent===(inv[key]||0)&&+r.cells[2].textContent===(store[key]||0)
              && +r.cells[3].textContent===(inv[key]||0)+(store[key]||0);
          })""")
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
