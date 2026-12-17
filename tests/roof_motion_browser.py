"""Exercise the assembled WebGL build with touch input and disposable saves."""
import shutil
from playwright.sync_api import sync_playwright
from regression import start_game

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
        args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
    for width,height in [(390,844),(844,390)]:
        page=browser.new_page(viewport={'width':width,'height':height},has_touch=True,is_mobile=True)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        start_game(page)
        ev=page.evaluate
        # Observe the two actual player draw paths, not just the pose selector.
        probe="""() => {
            const rig=meshyPlayer.draw, legacy=model;
            window.checkDraw=()=>{
                let r=0,l=0;
                meshyPlayer.draw=(...a)=>{r++;return rig(...a)};
                model=(...a)=>{if(!a[6])l++;return legacy(...a)};
                try{render();return {r,l,clip:meshyPlayer.clip,shape:meshyPlayer.shape}}
                finally{meshyPlayer.draw=rig;model=legacy}
            };
        }"""
        ev(probe)
        session=page.context.new_cdp_session(page)
        pt=ev("""() => {
            __ebm.move(-16,31);yaw=Math.PI;pitch=.08;
            for(const tilt of [.08,.28,-.14,.45]){
                pitch=tilt; update(0); render();
                for(const z of [33.15,33.7,34.5,35.5]){
                    const h=bwRoofHeight(-16,z),point=project(-16,h,z);
                    if(h&&point&&document.elementFromPoint(point.x,point.y)===canvas&&!pick(point.x,point.y)&&!pickFoe(point.x,point.y)){
                        point.x=Math.round(point.x);point.y=Math.round(point.y);
                        const roof=bwRoofAim(point.x,point.y);if(!roof)continue;
                        charge=1;aimAt(point.x,point.y);const plan=route();charge=0;aimPoint=null;
                        if(plan.roofLaunch&&!plan.bad)return point;
                    }
                }
            }
        }""")
        assert pt,(width,height)
        session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':pt['x'],'y':pt['y']}]})
        page.wait_for_function('charging && drag?.stretch && aimPoint?.[2]>2',timeout=6000)
        ev('charge=1')
        drawn=ev('checkDraw()')
        assert drawn['r']==1 and drawn['l']==0 and drawn['clip']=='stretchCharge' and drawn['shape']>.09,drawn
        assert ev("route().roofLaunch && !route().bad"), ev("({aimPoint,charge,plan:route()})")
        session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        ev("now+=.1;advanceFlight(.28)")
        drawn=ev('checkDraw()')
        assert drawn['r']==1 and drawn['l']==0 and drawn['clip']=='jump' and drawn['shape']<0,drawn
        assert ev("""() => {
           if(!flight?.roofLaunch)return false;
           for(let i=0;i<200&&flight;i++)advanceFlight(.02);
           render();return p.y>=2&&!blocked(p.x,p.z,p.y)&&gl.getError()===0;
        }""")
        ev("saveWorld()");start_game(page);ev(probe)
        assert ev("p.y>=2 && !blocked(p.x,p.z,p.y)")
        # The dedicated Jump button can also be held to stretch. A cancelled
        # hold restores the normal pose without moving the character.
        ev("reset();resetWorld();playing=true;now=40;syncAction();render()")
        box=page.locator('#bounce').bounding_box()
        session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':box['x']+box['width']/2,'y':box['y']+box['height']/2}]})
        page.wait_for_function('charging && bouncePointer!==null',timeout=6000)
        drawn=ev('charge=.7;checkDraw()')
        assert drawn['r']==1 and drawn['l']==0 and drawn['clip']=='stretchCharge',drawn
        session.send('Input.dispatchTouchEvent',{'type':'touchCancel','touchPoints':[]})
        page.wait_for_function('!charging && !flight')
        assert ev("p.x===0 && p.z===30 && p.y===0")
        # The deliberate legacy-model toggle is still respected.
        assert ev("useMeshyCharacter=false;const d=checkDraw();useMeshyCharacter=true;d.r===0&&d.l===1")

        # Real harvest/dig paths drive only transient visual state.
        assert ev("""() => {
            reset();resetWorld();now=200;playing=true;
            const n=nodes.find(b=>b.type==='wood'&&b.n);__ebm.move(n.x,n.z+1);
            const before=n.n;gather(n);if(inv.wood!==1||n.n!==before-1||bwWorkPose()?.kind!=='axe')return false;
            now+=.22;render();if(gl.getError()!==0||!useMeshyPose()||meshyPlayer.clip!=='toolStroke')return false;
            now+=1;render();return useMeshyPose()&&gl.getError()===0;
        }""")
        ev("""__ebm.move(-13,43); claim(); story.gear.shovel=2; inv.wood=5;inv.stone=5;
          now++;update(0);render();syncAction()""")
        page.tap('#buildQuick');page.tap('[data-group=dungeon]');page.tap('[data-piece=dig]');page.tap('#planPlace')
        assert ev("""now+=.22;render(); rooms===1&&bwWorkPose()?.kind==='shovel'&&gl.getError()===0""")
        page.tap('#planCancel')
        ev("now+=2; __ebm.move(0,37); yaw=0; render()")
        assert ev("!bwWorkPose() && gl.getError()===0"),errors
        assert not errors,errors
        print(f'{width}x{height}: current rig drawn for both Stretch inputs and flight; roof/save/animation checks passed',flush=True)
        page.close()
    browser.close()
