"""Blackwater release checks: BW-47 gait trace and QA-08 real WebGL link."""
import os
import shutil
import statistics
from playwright.sync_api import sync_playwright
from regression import start_game

URLS=[os.environ[k] for k in ("BASELINE_GAME_URL","GAME_URL")]
FORCE="""()=>{
 const proto=WebGLRenderingContext.prototype,src=proto.shaderSource,link=proto.linkProgram,
       get=proto.getShaderPrecisionFormat,att=proto.attachShader;
 const worldVS=new WeakSet(),pairs=new WeakSet();window.qaWorldLinks=[];
 proto.shaderSource=function(shader,source){
  if(source.includes('attribute vec3 aPos,aCol;')&&source.includes('uEye'))worldVS.add(shader);
  return src.call(this,shader,source.replaceAll('GL_FRAGMENT_PRECISION_HIGH','BW_TEST_NO_FRAGMENT_HIGHP'));
 };
 proto.getShaderPrecisionFormat=function(type,precision){
  if(type===this.FRAGMENT_SHADER&&[this.HIGH_FLOAT,this.HIGH_INT].includes(precision))
    return {precision:0,rangeMin:0,rangeMax:0};
  return get.call(this,type,precision);
 };
 proto.attachShader=function(program,shader){if(worldVS.has(shader))pairs.add(program);return att.call(this,program,shader)};
 proto.linkProgram=function(program){link.call(this,program);if(pairs.has(program))
  qaWorldLinks.push({ok:this.getProgramParameter(program,this.LINK_STATUS),log:this.getProgramInfoLog(program)});
 };
}"""
SCENE="""()=>{
 reset();resetWorld();playing=true;now=30;quality=.65;bwScale=.65;worldTime=40;
 yaw=0;pitch=.22;arm=6.6;armTime=now;__ebm.move(0,38);render();
 if(!useMeshyPose()||gl.getError())throw Error('Scene WebGL error');
 return canvas.toDataURL('image/png');
}"""
MOTION="""()=>{
 const check=(x,m)=>{if(!x)throw Error(m)};
 const trace=[],frames={},save=()=>{saveWorld();return {...localStorage};};
 function setup(x,z,t){reset();resetWorld();playing=true;now=t;quality=.65;bwScale=.65;
  worldTime=35;__ebm.move(x,z);yaw=0;pitch=.20;keys.KeyW=false;keys.ShiftLeft=false;joy[1]=0;}
 function step(label,count){
  const clips=[];
  for(let i=0;i<count;i++){
   now+=.04;update(.04);arm=6.6;armTime=now;render();
   check(useMeshyPose(),'No old character in '+label);
   trace.push([p.x,p.y,p.z,p.vx,p.vy,p.vz,p.hp,p.bands,guardTime,worldTime]);
   clips.push(meshyPlayer.clip);
  }
  frames[label]=clips;return clips;
 }
 setup(0,52,30);step('idle',4);keys.KeyW=true;step('walk',17);
 keys.ShiftLeft=true;step('run',16);keys.ShiftLeft=false;step('walkAgain',15);
 keys.KeyW=false;step('stop',20);
 const saved=save();reset();resetWorld();check(loadWorld(),'reload');
 const restored=[p.x,p.y,p.z,p.hp,p.bands,story.step];
 setup(0,48,40);joy[1]=-.104;step('creep',26);
 // Use the existing cabin wall and its actual collision query, not a mocked velocity.
 const x=cabinPlot.x-1.8,z=cabinPlot.z-6;
 setup(x,z,50);yaw=Math.PI;
 check(!blocked(x,z,0)&&Array.from({length:10},(_,i)=>blocked(x,z+(i+1)*.4,0)).some(Boolean),'Wall fixture');
 keys.KeyW=true;const wall=step('wall',34);keys.KeyW=false;
 const hit=trace.slice(-8);
 check(Math.max(...hit.map(p=>p[2]))-Math.min(...hit.map(p=>p[2]))<.04,'Wall not reached');
 check(gl.getError()===0,'WebGL error');
 return {trace,frames,saved,restored};
}"""
PERF="""n=>{
 reset();resetWorld();playing=true;quality=.65;bwScale=.65;worldTime=35;now=30;__ebm.move(0,40);pitch=.21;
 let px=new Uint8Array(4),out=[];
 for(let i=0;i<n+6;i++){
  p.vz=-(i%20<8?5.6:i%20<14?8.1:0);yaw=Math.sin(i*.12)*.14;
  now+=.04;arm=6.6;armTime=now;
  const t=performance.now();render();gl.readPixels(canvas.width>>1,canvas.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
  if(i>=6)out.push(performance.now()-t);
 }
 if(gl.getError())throw Error('WebGL error');
 return out;
}"""
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("chromium"),args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"])
    for i,u in enumerate(URLS):
        p=b.new_page(viewport={"width":390,"height":844},has_touch=True,is_mobile=True)
        p.add_init_script("("+FORCE+")()")
        os.environ["GAME_URL"]=u
        if i:
            start_game(p)
            assert p.evaluate("qaWorldLinks.some(s=>s.ok) && bwContactView!==null")
            print("Forced mediump: candidate booted WebGL world, NPC shadow shader and assets",flush=True)
        else:
            p.goto(u+"?test")
            p.wait_for_function("(window.qaWorldLinks?.length||0)>=2",timeout=60000)
            results=p.evaluate("qaWorldLinks")
            assert all(not s["ok"] and "uEye" in s["log"] for s in results),results
            print("Forced mediump: reproduced original uEye link error in primary and fallback",flush=True)
        p.close()
    performance_failures=[]
    for w,h in [(390,844),(844,390)]:
        pages=[];results=[];hashes=[];errors=[]
        for u in URLS:
            os.environ["GAME_URL"]=u
            p=b.new_page(viewport={"width":w,"height":h},has_touch=True,is_mobile=True)
            p.on("pageerror",lambda e:errors.append(str(e)))
            start_game(p);pages.append(p)
            hashes.append(p.evaluate(SCENE))
            results.append(p.evaluate(MOTION))
        assert hashes[0]==hashes[1],"High precision idle frame changed"
        a,c=results
        for name in ("trace","saved","restored"):
            assert a[name]==c[name],(w,h,name)
        expected={"idle":"idle","walk":"walk","run":"run","walkAgain":"walk","stop":"idle","creep":"walk","wall":"idle"}
        for name,value in expected.items():
            assert c["frames"][name][-4:]==[value]*4,(w,h,name,c["frames"][name])
        print(w,h,"idle pixels, movement trace and save exact; walk/run/creep and wall idle passed",flush=True)
        measures=[[],[]];runmed=[[],[]]
        for order in ((1,0),(0,1),(1,0),(0,1),(0,1)):
            for i in order:
                x=pages[i].evaluate(PERF,18);measures[i]+=x;runmed[i].append(statistics.median(x))
        med=list(map(statistics.median,runmed));p95=[sorted(x)[int(.95*(len(x)-1))] for x in measures]
        print(w,h,"software WebGL ms",{"median":med,"p95":p95,"batches":runmed},flush=True)
        if med[1]>max(med[0]*1.08,med[0]+2) or p95[1]>max(p95[0]*1.2,p95[0]+4):
            performance_failures.append((w,h,med,p95))
        assert not errors,errors
        for p in pages:p.close()
    b.close()
    assert not performance_failures,performance_failures
