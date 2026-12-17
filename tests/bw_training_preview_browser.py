"""Run against the assembled GitHub Pages preview using a disposable browser save."""
import os
import shutil

from playwright.sync_api import sync_playwright

URL=os.environ["PREVIEW_URL"]
SEED="""(()=>{
 const prefix='ebm-blackwater-03-';
 const sentinels={
  [prefix+'survival']:'{"sample":"original-survival","inv":{"wood":12}}',
  [prefix+'sandbox']:'{"sample":"original-sandbox","inv":{"wood":85}}',
  [prefix+'training']:'{"sample":"original-training"}',
  'ebm-camera':'{"reverse":true,"zoom":0.8}',
  'ebm-mission-tracker-simple':'0'
 };
 if(!sessionStorage.getItem('preview-test-seeded')){
   for(const [k,v] of Object.entries(sentinels))localStorage.setItem(k,v);
   sessionStorage.setItem('preview-test-seeded','yes');
 }
 window.qaUnchanged=()=>Object.entries(sentinels).every(([k,v])=>localStorage.getItem(k)===v);
 const raf=window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame=cb=>cb.name==='tick'?0:raf(cb);
})()"""

def step(page,count=4):
    page.evaluate("""count=>{for(let i=0;i<count;i++){now+=.04;
      if(playing)update(.04)}render();if(gl.getError())throw Error('preview WebGL failure')}""",count)

def touch(cdp,typ,*points):
    cdp.send("Input.dispatchTouchEvent",{"type":typ,"touchPoints":[{"x":x,"y":y} for x,y in points]})

def setup(page):
    page.goto(URL+("&" if "?" in URL else "?")+"test")
    page.wait_for_function("window.__bwTut && meshyPlayer.ready && meshyCabin.ready && __ebm.modular.ready",timeout=90000)
    page.wait_for_function("document.getElementById('trainingLaunch')?.textContent==='PLAY TUTORIAL'")
    assert page.locator("#trainingLaunch").is_visible() and not page.locator("#start").is_visible()
    page.tap("#trainingLaunch")
    step(page,1)
    assert page.evaluate("__ebm.training.state.active && __bwTut.facility.on && __bwTut.facility.bay===1 && qaUnchanged()")

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv("CHROME") or shutil.which("chromium"),
         args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"])
    for w,h in ([(844,390)] if os.getenv('LANDSCAPE_ONLY') else [(390,844),(844,390)]):
        ctx=b.new_context(viewport={"width":w,"height":h},has_touch=True,is_mobile=True)
        ctx.add_init_script(SEED)
        page=ctx.new_page()
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        setup(page)
        assert page.evaluate("""()=>{
          const ids=['bwTutHead','bwTutHintBtn','bwTutMenuBtn','bwTutSkipBtn'];
          return ids.every(id=>{const r=$(id).getBoundingClientRect();
            return r.width>=44&&r.height>=44&&r.left>=0&&r.right<=innerWidth+.5&&r.top>=0&&r.bottom<=innerHeight+.5});
        }""")
        cdp=ctx.new_cdp_session(page)
        x0,x1=w*.18,w*.82
        def swipe(y):
            assert page.evaluate("([x,y])=>document.elementFromPoint(x,y)?.id==='game'",[x0,y])
            touch(cdp,"touchStart",(x0,y))
            touch(cdp,"touchMove",(x1,y))
            page.evaluate("if(playing){now+=.04;update(.04)}")
            touch(cdp,"touchEnd")
            step(page,2)
        ys=page.evaluate("x=>[.37,.43,.49,.55,.61,.67].map(v=>innerHeight*v).filter(y=>document.elementFromPoint(x,y)?.id==='game')",x0)
        assert ys,"No visible canvas for swipe"
        for y in ys:
            if page.evaluate("__bwTut.engine.current()?.id!=='b1-look'"):break
            swipe(y)
        assert page.evaluate("__bwTut.engine.current()?.id==='b1-walk'"), page.evaluate("({yaw,drag:!!drag,playing,step:__bwTut.engine.current()?.id, p:{x:p.x,z:p.z},doc:innerWidth})")
        page.evaluate("yaw=0")
        stick=page.locator("#stick").bounding_box()
        sx,sy=stick["x"]+stick["width"]/2,stick["y"]+stick["height"]/2

        def drive(goal, phase):
            touch(cdp,"touchStart",(sx,sy))
            try:
                for _ in range(54):
                    state=page.evaluate("""goal=>{
                      const t=__bwTut.anchors[goal];
                      return {step:__bwTut.engine.current()?.id,dx:t.x-p.x,dz:t.z-p.z};
                    }""",goal)
                    if state["step"]!=phase:break
                    d=max(.01,(state["dx"]**2+state["dz"]**2)**.5)
                    touch(cdp,"touchMove",(sx+42*state["dx"]/d,sy+42*state["dz"]/d))
                    page.evaluate("for(let i=0;i<3;i++){if(playing){now+=.04;update(.04)}}")
            finally:
                touch(cdp,"touchEnd")
            step(page,1)

        drive("b1-ring","b1-walk")
        assert page.evaluate("__bwTut.engine.current()?.id==='b1-run'"), "Real joystick did not reach ring"
        page.tap("#runToggle")
        assert page.evaluate("touchRun")
        drive("b1-console","b1-run")
        assert page.evaluate("__bwTut.engine.current()?.id==='b1-bands'"), "Real sprint did not reach console"
        if page.evaluate("touchRun"):
            page.tap("#runToggle")
        step(page,1)
        assert page.evaluate("p.hp===72"), "Healing demonstration must reduce training health"
        drive("b1-bands","b1-bands")
        assert page.evaluate("p.hp===100&&p.bands>=3&&__bwTut.engine.current()?.id==='b1-map'"), page.evaluate("({p,stage:__bwTut.progress})")
        mapid=page.evaluate("$('mapToggle').offsetParent!==null?'#mapToggle':'#mini'")
        assert page.locator(mapid).evaluate("(n)=>n.classList.contains('bw-tut-glow')")
        page.tap(mapid)
        assert page.evaluate("__bwTut.engine.current()?.id==='b1-gate'"),page.evaluate("({step:__bwTut.engine.current()?.id,mapOn})")
        if page.evaluate("mapOn"):
            page.keyboard.press("Escape")
        assert page.evaluate("!mapOn&&playing")
        drive("gate-1","b1-gate")
        assert page.evaluate("__bwTut.engine.current()?.id==='b2-jump'&&!$('bwTutSheet').hidden"),page.evaluate("({p,step:__bwTut.engine.current()?.id})")
        page.locator("#bwTutEnterFromBay1").click()
        assert page.evaluate("!playing&&!bwTraining.active&&$('bwTutCard').hidden&&qaUnchanged()")
        page.evaluate("window.dispatchEvent(new PageTransitionEvent('pagehide'))")
        assert page.evaluate("qaUnchanged()&&!!localStorage.getItem('ebm-orientation-preview-01-training')")
        page.reload()
        page.wait_for_function("window.__bwTut && meshyPlayer.ready && __ebm.modular.ready",timeout=90000)
        page.tap("#trainingLaunch")
        step(page,2)
        assert page.evaluate("__bwTut.engine.current()?.id==='b2-jump'&&qaUnchanged()")
        page.locator("#bwTutMenuBtn").click()
        page.locator("#bwTutDiscard").click()
        page.locator("#bwTutDiscardYes").click()
        assert page.evaluate("qaUnchanged()&&!bwTraining.active&&localStorage.getItem('ebm-orientation-preview-01-training')===null")
        assert not errors,errors
        print(w,h,"real touchscreen look, walk, run, heal and map; finish Bay 1; restartable checkpoint; original saves and preferences byte-identical",flush=True)
        ctx.close()
    b.close()
