"""BW-39 R5: render the real loader and compare stock/candidate under matched software WebGL."""
import base64
import os
import shutil
import statistics
from pathlib import Path
from playwright.sync_api import sync_playwright
from regression import start_game

CURRENT=os.environ["GAME_URL"]
BASE=os.environ["BASELINE_GAME_URL"]
REFERENCE=os.environ["CHARACTER_REFERENCE_URL"]
FRAMES=int(os.environ.get("TIMING_FRAMES",16))
PICTURES=os.environ.get("SCREENSHOT_DIR")

def ready(browser,url,w,h):
    p=browser.new_page(viewport={"width":w,"height":h},has_touch=True,is_mobile=True)
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    os.environ["GAME_URL"]=url
    start_game(p)
    return p,errors

def isolated_rig(page,light):
    return page.evaluate("""async (light)=>{
      reset();resetWorld();playing=true;now=18;quality=.8;arm=4.6;armTime=18;pitch=.17;yaw=0;p.face=Math.PI;
      update(0);render();
      const eye=cameraPose().eye;
      gl.clearColor(0,1,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      meshyPlayer.draw(cameraMatrix,eye,[p.x,p.y,p.z],p.face,now,0,1,0,0,light,1,.84+.067*stage());
      const pixels=new Uint8Array(canvas.width*canvas.height*4);
      gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',pixels)),v=>v.toString(16).padStart(2,'0')).join('');
      return {hash,err:gl.getError()};
    }""",light)

probe="""() => {
 const must=(v,msg)=>{if(!v)throw Error(msg)};
 must(fsWorld!==fs&&bwShadowFeet!==null,'World shader fell back unexpectedly');
 const loc=gl.getUniformLocation(pr,'uBWStreetLookup');
 must(loc!==null&&gl.getUniform(pr,loc)===6,'Street light lookup not connected to the live shader');
 const before=gl.getParameter(gl.ACTIVE_TEXTURE),oldFB=gl.getParameter(gl.FRAMEBUFFER_BINDING);
 gl.activeTexture(gl.TEXTURE6);
 const tex=gl.getParameter(gl.TEXTURE_BINDING_2D);
 gl.activeTexture(before);
 const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
 must(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE,'Street texture missing');
 const px=new Uint8Array(4),positions={};
 for(const [side,row] of [[-1,0],[1,1]]){
  const poles=bwRoadUtilities.poles.filter(q=>q.side===side);
  positions[side]=[];
  for(const {z} of poles){
   gl.readPixels(Math.round(z*4),row,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
   must(Math.abs(px[0]+px[1]/4-z)<.001,'Light does not follow its fixture');
   positions[side].push(z);
  }
 }
 gl.bindFramebuffer(gl.FRAMEBUFFER,oldFB);gl.deleteFramebuffer(fb);
 const fx=()=>{
  render();return Array.from(gl.getUniform(pr,bwShadowFeet));
 };
 reset();resetWorld();playing=true;__ebm.move(0,32);worldTime=20;now=40;pitch=.26;arm=6.6;armTime=40;update(0);
 must(fx()[3]>.1,'Open-road visible player should cast a shadow');
 openPlanner('wall');must(fx()[3]===0,'No planner shadow');closePlanner();
 const roof=perches[1];__ebm.move(roof.x,roof.z);p.y=roof.h;
 must(fx()[3]===0,'No shadow stranded below a supported roof');
 __ebm.move(0,32);p.y=1.1;pitch=.26;arm=6.6;armTime=now;
 must(fx()[3]>.1,'Bouncing over the road keeps a soft moving shadow');
 p.y=0; pitch=-.45;
 must(fx()[3]===0,'Hidden first-person body should not cast the directional shadow');
 pitch=.28;__ebm.move(-13,36);
 must(fx()[3]===0,'No directional shadow inside the cabin');
 __ebm.move(-5,-2);p.y=bwPoolBottom;
 must(fx()[3]===0&&gl.getError()===0,'No surface shadow in the chemical basin');
 return positions;
}"""

scene="""([x,z,time])=>{
 reset();resetWorld();playing=true;__ebm.move(x,z);quality=.8;worldTime=time;
 pitch=.31;yaw=.05;p.face=yaw;now=26;arm=6.6;armTime=26;
 update(0);render();
 if(gl.getError())throw Error('scene WebGL error');
 return canvas.toDataURL('image/jpeg',.9).split(',')[1];
}"""
timing="""(frames)=>{
 reset();resetWorld();playing=true;__ebm.move(1.5,39);quality=.65;bwScale=.65;worldTime=70;pitch=.34;now=80;
 const pixels=new Uint8Array(4);
 const step=i=>{yaw=Math.sin(i*.12)*.24;now+=.03;arm=6.6;armTime=now;render();
 gl.readPixels(canvas.width>>1,canvas.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixels);};
 for(let i=0;i<8;i++)step(i);
 let samples=[];
 for(let i=0;i<frames;i++){const t=performance.now();step(i+8);samples.push(performance.now()-t);}
 if(gl.getError())throw Error('timing WebGL error');
 return samples;
}"""

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
        args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"])
    for w,h in [(390,844),(844,390)]:
        current,ce=ready(browser,CURRENT,w,h)
        base,be=ready(browser,BASE,w,h)
        ref,re=ready(browser,REFERENCE,w,h)
        assert [isolated_rig(current,n) for n in (0,1)]==[isolated_rig(ref,n) for n in (0,1)]
        ref.close()
        print(f"{w}x{h}: exact 0.15.8 player pixels, lamp moves and shadow gates",current.evaluate(probe),flush=True)
        for name,x,z in [("Mara",0,32),("street",2.3,53)]:
            for period,world_time in [("day",9),("night",113)]:
                a=base.evaluate(scene,[x,z,world_time])
                b=current.evaluate(scene,[x,z,world_time])
                assert a!=b,(name,period)
                if PICTURES:
                    for version,data in [("base",a),("candidate",b)]:
                        Path(PICTURES,f"{w}-{name}-{period}-{version}.jpg").write_bytes(base64.b64decode(data))
        samples={"base":[],"candidate":[]}
        medians={"base":[],"candidate":[]}
        for i in range(3):
            cases=(("base",base),("candidate",current))
            for k,p in (cases if i%2==0 else reversed(cases)):
                values=p.evaluate(timing,FRAMES)
                samples[k].extend(values)
                medians[k].append(statistics.median(values))
        def percentile(xs,q):
            return sorted(xs)[int((len(xs)-1)*q)]
        median={k:statistics.median(v) for k,v in medians.items()}
        p95={k:percentile(v,.95) for k,v in samples.items()}
        print(w,h,"software WebGL synchronized frame times (ms)",{"batches":medians,"median":median,"p95":p95},flush=True)
        assert median["candidate"]<=max(median["base"]*1.12,median["base"]+2.0),(w,h,median)
        assert p95["candidate"]<=max(p95["base"]*1.20,p95["base"]+4.0),(w,h,p95)
        assert not ce and not be and not re,(ce,be,re)
        base.close()
        current.close()
    browser.close()
