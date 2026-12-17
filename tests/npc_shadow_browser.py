"""BW-45: verify real mounted NPC contact shadows and unchanged character/performance."""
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
FRAMES=int(os.environ.get("TIMING_FRAMES",14))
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
 must(bwContactView!==null,'World shader fell back unexpectedly');
 const oldFB=gl.getParameter(gl.FRAMEBUFFER_BINDING),fb=gl.createFramebuffer();
 function pixels(){
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,shadeTex,0);
  must(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE,'Shadow map missing');
  const colours=[storyContacts,storyProtesters].map((group,k)=>group.map(n=>{
   const px=new Uint8Array(4);
   gl.readPixels(Math.floor((n.x+80)*6.4),Math.floor((n.z+.045-7)*6.4),1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
   return px[k];
  }));
  gl.bindFramebuffer(gl.FRAMEBUFFER,oldFB);return colours;
 }
 reset();resetWorld();playing=true;__ebm.move(0,41);now=45;pitch=.34;update(0);render();
 const before=pixels();must(before.flat().length===13&&before.flat().every(v=>v>220),'Contact/protester mask missing or misplaced');
 // Rebuilding the ordinary baked shadows after harvesting retains the NPC mask.
 const count=nodes[0].n;nodes[0].n=Math.max(0,count-1);render();
 must(JSON.stringify(before)===JSON.stringify(pixels()),'NPC mask was lost after harvesting');
 nodes[0].n=count;gl.deleteFramebuffer(fb);
 const live=()=>{render();return gl.getUniform(pr,bwContactView)[2]};
 must(live()===1,'Unobstructed surface NPCs must have shadows');
 openPlanner('wall');must(live()===0,'No contact shadow in planner');closePlanner();
 __ebm.move(-13,36);must(live()===0,'No contact shadow in cabin');
 __ebm.move(-5,-2);p.y=bwPoolBottom;must(live()===0,'No contact shadow in bunker');
 must(gl.getError()===0,'WebGL error testing map');
 return before;
}"""

scene="""([x,z,time,hide])=>{
 reset();resetWorld();playing=true;__ebm.move(x,z);quality=.8;worldTime=time;
 pitch=.49;yaw=0;p.face=yaw;now=26;arm=6.6;armTime=26;update(0);
 const uniform=gl.uniform3f.bind(gl),enabled=bwContactView;
 if(hide&&enabled)gl.uniform3f=(loc,x,z,active)=>uniform(loc,x,z,loc===enabled?0:active);
 try{render()}finally{if(hide&&enabled)gl.uniform3f=uniform}
 if(gl.getError())throw Error('scene WebGL error');
 return canvas.toDataURL('image/jpeg',.94).split(',')[1];
}"""
timing="""(frames)=>{
 reset();resetWorld();playing=true;__ebm.move(1.5,41);quality=.65;bwScale=.65;worldTime=70;pitch=.34;now=80;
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
        print(f"{w}x{h}: exact 0.15.8 player pixels, 13 feet and room/plan gates",current.evaluate(probe),flush=True)
        for name,x,z in [("Mara",0,41),("protesters",.15,100)]:
            for period,world_time in [("day",9),("night",113)]:
                a=current.evaluate(scene,[x,z,world_time,True])
                b=current.evaluate(scene,[x,z,world_time,False])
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
