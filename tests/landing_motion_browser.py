"""Actual WebGL/phone-touch landing checks; optional baseline compares physics."""
import os
import shutil
from playwright.sync_api import sync_playwright
from regression import start_game

GAME=os.getenv("GAME_URL","http://127.0.0.1:3201/Blackwater.html")
BASE=os.getenv("BASELINE_GAME_URL")

def new_game(browser,url,mobile):
    page=browser.new_page(viewport={'width':390,'height':844} if mobile else {'width':960,'height':540},
        has_touch=mobile,is_mobile=mobile)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    os.environ["GAME_URL"]=url
    start_game(page)
    return page,errors

def actions(page,mobile,new):
    ev=page.evaluate
    assert ev("""() => {
        reset();resetWorld();playing=true;now=100;__ebm.move(0,30);render();syncAction();
        return playing&&meshyPlayer.ready&&gl.getError()===0
    }""")
    if mobile: page.tap('#bounce')
    else: page.keyboard.press('Space')
    assert ev("p.vy===7.3")
    ev("now+=.14;update(.02);render()")
    if new:
        assert ev("meshyPlayer.clip==='jump'&&meshyPlayer.landing===0"),ev("({clip:meshyPlayer.clip,shape:meshyPlayer.landing,air:bwBounceAir,p,mesh:useMeshyPose(),arm,fightLift,charging})")
    walk=ev("""() => {
        const trace=[];
        for(let i=0;i<55;i++){
            now+=.02;update(.02);
            trace.push([p.x,p.y,p.z,p.vx,p.vy,p.vz,p.hp]);
            if(p.y===0&&p.vy===0)break;
        }
        return trace;
    }""")
    assert len(walk)>20 and walk[-1][1]==0
    if new:
        assert ev("""() => {
            now+=.055; const s=bwLandingShape(now);render();
            return s>.10 && Math.abs(meshyPlayer.landing-s)<1e-6 && p.y===0 &&
                !bwBounceAir&&meshyPlayer.clip==='idle'&&gl.getError()===0
        }""")
        assert ev("""() => {
            now+=.3;render();return meshyPlayer.landing===0&&bwLandingShape(now)===0;
        }""")
        assert ev("""() => {
            bwResetMotion();for(let i=0;i<40;i++){now+=.02;update(.02)}render();
            return meshyPlayer.landing===0&&!bwBounceAir&&gl.getError()===0;
        }""")
    roof=ev("""() => {
        reset();resetWorld();playing=true;now=200;__ebm.move(-16,31);yaw=Math.PI;
        charge=1;charging=true;release();
        if(!flight?.roofLaunch)throw Error('Expected known reachable roof');
        const trace=[];
        for(let i=0;flight&&i<180;i++){now+=.02;advanceFlight(.02);trace.push([p.x,p.y,p.z,p.vx,p.vy,p.vz])}
        return trace;
    }""")
    if new:
        assert ev("""() => {
            now+=.055;render();
            return !flight&&meshyPlayer.landing>.1&&p.y>=2&&!blocked(p.x,p.z,p.y)&&gl.getError()===0;
        }""")
        assert ev("""() => {
            saveWorld();
            const s=JSON.parse(localStorage.getItem('ebm-blackwater-03-survival'));
            if('bwLandingAt' in s||'bwBounceAir' in s)return false;
            reset();resetWorld();return loadWorld()&&p.y>=2&&bwLandingShape(now)===0;
        }""")
    return walk,roof

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"),args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"])
    for mobile in [True,False]:
        current,errs=new_game(browser,GAME,mobile)
        actual=actions(current,mobile,True)
        assert not errs,errs
        current.close()
        if BASE:
            baseline,errs=new_game(browser,BASE,mobile)
            expected=actions(baseline,mobile,False)
            assert actual==expected,("physics changed",mobile)
            assert not errs,errs
            baseline.close()
        print(("Phone-sized touch" if mobile else "Desktop keyboard")+
            ": jump clip, WebGL landing pose, roof and save recovery passed"+
            ("; exact movement trace matches the baseline" if BASE else ""),flush=True)
    browser.close()
