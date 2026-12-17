"""Verify the title and pause tutorial in the assembled game using real taps."""
import os
import shutil
from playwright.sync_api import sync_playwright

URL=os.environ.get("GAME_URL","http://127.0.0.1:3197/Blackwater.html")+"?test"

def verify(page,w,h):
    ev=page.evaluate
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.add_init_script("""const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=cb=>cb.name==='tick'?0:raf(cb)""")
    page.goto(URL)
    page.wait_for_function("typeof __ebm!=='undefined'&& !!$('tutorialFromMenu')")
    initial=ev("()=>JSON.stringify(Object.entries(localStorage))")
    page.tap('#tutorialLaunch')
    assert page.locator('#fgStart').is_visible()
    assert ev("""() => {
        const d=$('fieldGuide'),r=d.getBoundingClientRect(),b=$('fieldGuideClose').getBoundingClientRect();
        return d.open&&!playing&&r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&b.height>=44
    }""")
    page.tap('[data-fg-tab=controls]')
    assert page.locator('#fgControls').is_visible() and not page.locator('#fgStart').is_visible()

    # Native mobile scroll inside the guide, even though the game canvas doesn't scroll.
    session=page.context.new_cdp_session(page)
    spot=ev("""() => {
      const s=$('fieldGuideScroll'),r=s.getBoundingClientRect();
      return [r.x+r.width*.62,r.bottom-14,r.top+16,s.scrollHeight-s.clientHeight];
    }""")
    assert spot[3]>30,(w,h,spot)
    x,bottom,top,_=spot
    ev("window.guideScrollEnded=false; $('fieldGuideScroll').addEventListener('scrollend',()=>{window.guideScrollEnded=true},{once:true})")
    session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':bottom}]})
    for i in range(1,7):
        session.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':bottom+(top-bottom)*i/6}]})
    session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    page.wait_for_function("$('fieldGuideScroll').scrollTop>0 && window.guideScrollEnded",timeout=6000)

    page.tap('[data-fg-tab=resources]')
    assert page.locator('#fgMap').is_visible()
    expected=ev("Object.fromEntries(['wood','stone','metal'].map(k=>[k,nodes.filter(n=>n.type===k&&n.z>14&&n.z<=139&&Math.abs(n.x)<=68).length]))")
    for kind,count in {**expected,'parts':1}.items():
        page.tap(f'[data-fg-resource={kind}]')
        assert page.locator("svg [data-fg-node]").count()==count,(kind,count)
        assert page.locator(f"svg [data-fg-node={kind}]").count()==count
        assert page.locator("#fgResourceTip").inner_text()
        if kind!='parts':
            assert ev("""kind=>[...$('fgMapDrawing').querySelectorAll('[data-fg-node='+kind+']')]
              .every(m=>nodes.some(n=>n.type===kind&&n.x===Number(m.dataset.x)&&n.z===Number(m.dataset.z)))""",kind)
    if w>h:
        page.keyboard.press('Escape')
    else:
        page.tap('#fieldGuideClose')
    assert ev("!$('fieldGuide').open&&!playing&&document.activeElement.id==='tutorialLaunch'")
    assert ev("()=>JSON.stringify(Object.entries(localStorage))")==initial
    assert page.locator('#start').is_visible()
    page.tap('#start')
    page.wait_for_function("typeof __ebm!=='undefined'&&__ebm.modular.ready&&meshyPlayer.ready&&bwAssets.size>=19",timeout=90000)
    ev("""inv.wood=7;saveWorld();update(0);render()""")
    saved=ev("localStorage.getItem('ebm-blackwater-03-survival')")
    page.tap('#menu');page.tap('#tutorialFromMenu')
    assert ev("$('fieldGuide').open&&!playing&&$('panel').style.display==='flex'")
    page.tap('[data-fg-tab=resources]');assert 'still available' in page.locator('#fgMapNote').inner_text()
    page.tap('#fieldGuideClose')
    assert ev("!$('fieldGuide').open&&!playing&&$('panel').style.display==='flex'")
    page.tap('#closePanel')
    assert ev("playing&&inv.wood===7&&gl.getError()===0")
    assert ev("localStorage.getItem('ebm-blackwater-03-survival')")==saved
    assert not errors,errors
    print(f'{w}x{h}: start and pause guide, touch scroll, exact resource data and save intact',flush=True)

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    for w,h in [(320,568),(568,320)]:
        page=browser.new_page(viewport={'width':w,'height':h},is_mobile=True,has_touch=True)
        page.set_default_timeout(15000)
        verify(page,w,h)
        page.close()
    # Verify the separate Pages landing-screen shortcut uses the same guide.
    page=browser.new_page()
    page.goto(URL.split('/Blackwater.html',1)[0]+'/index.html')
    page.get_by_role('link',name='Tutorial').click()
    page.wait_for_function("document.getElementById('fieldGuide')?.open")
    assert page.locator('#fgStart').is_visible()
    page.get_by_role('button',name='Back',exact=True).click()
    assert page.locator('#start').is_visible()
    page.close()
    print('Pages launcher tutorial shortcut passed',flush=True)
    browser.close()
