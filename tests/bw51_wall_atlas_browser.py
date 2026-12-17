"""Read actual GPU atlas texels and test intact doorway gameplay in WebGL."""
import base64
import os
import shutil
from pathlib import Path

from playwright.sync_api import sync_playwright
from regression import start_game

URLS=[os.environ[k] for k in ("BASELINE_GAME_URL","GAME_URL")]
ATLAS="""(fixed)=>{
 const check=(v,m)=>{if(!v)throw Error(m)};
 const unit=gl.getParameter(gl.ACTIVE_TEXTURE),prior=gl.getParameter(gl.FRAMEBUFFER_BINDING);
 gl.activeTexture(gl.TEXTURE0+5);
 const texture=gl.getParameter(gl.TEXTURE_BINDING_2D),f=gl.createFramebuffer();
 gl.bindFramebuffer(gl.FRAMEBUFFER,f);
 try{
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
  check(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE,'Actual atlas attachment');
  const bytes=new Uint8Array(1024*1024*4);
  gl.readPixels(0,0,1024,1024,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
  const at=(x,y)=>Array.from(bytes.subarray((y*1024+x)*4,(y*1024+x)*4+4));
  const equal=(p,q)=>p.every((v,i)=>v===q[i]);
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  let tiles=0,checked=0;
  for(const y of [0,512])for(const x of [0,512]){
   if(at(x+256,y+256)[3]===0)continue;
   tiles++;
   for(let j=0;j<512;j++)for(let i=0;i<512;i++){
    if(i>=2&&i<=509&&j>=2&&j<=509)continue;
    const edge=at(x+i,y+j),nearest=at(x+clamp(i,2,509),y+clamp(j,2,509));
    check(nearest[3]===255,'A source edge texel was transparent');
    check(fixed?equal(edge,nearest):edge[3]===0,'GPU atlas gutter mismatch: '+JSON.stringify({fixed,x:x+i,y:y+j,edge,nearest}));
    checked++;
   }
  }
  check(tiles===3&&checked===12240,'Expected three populated 512px tiles with 2px gutters');
  check(gl.getTexParameter(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER)===gl.LINEAR,'Unexpected filter/mipmap switch');
  check(gl.getError()===0,'Atlas WebGL errors');
  return {tiles,checked};
 }finally{gl.bindFramebuffer(gl.FRAMEBUFFER,prior);gl.deleteFramebuffer(f);gl.activeTexture(unit)}
}"""
SCENE="""()=>{
 const check=(v,m)=>{if(!v)throw Error(m)};
 sandbox=true;reset();resetWorld();playing=true;const e=__ebm;let door;
 const geometry=[];
 for(let turn=0;turn<4;turn++){
  let q;
  for(let z=26;z<=90&&!q;z+=4)for(let x=-8;x<=8&&!q;x+=4){
   e.move(x,z+3);
   const a=buildingSpot('doorway',{x,z},turn);
   if(!buildIssue(a)&&!blocked(a.x,a.z,0))q=a;
  }
  check(q&&placeBuild('doorway',{x:q.x,z:q.z},turn),'Place doorway '+turn);
  const b=structures.at(-1),a=bwModuleFrame(b);
  check(!blocked(b.x,b.z,0)&&blocked(b.x+.8*a.c,b.z+.8*a.s,0)&&blocked(b.x,b.z,.35),'Door opening, pier and lintel '+turn);
  const hold=mesh;mesh=[];
  try{check(bwModuleWall(b,b.h)&&mesh.length===648,'Actual doorway draw vertices');}
  finally{mesh=hold;}
  geometry.push([b.x,b.z,b.w,b.d,b.h,b.turn,b.n]);
  if(turn===0)door={x:b.x,z:b.z};
  structures.pop();
 }
 e.move(door.x,door.z+3);
 check(placeBuild('doorway',door,0),'Saveable door');
 saveWorld();const save=localStorage.getItem('ebm-blackwater-03-sandbox');
 reset();resetWorld();check(loadWorld(),'Sandbox reload');
 const b=structures.find(o=>o.kind==='doorway');
 check(b&&b.x===door.x&&b.z===door.z&&!blocked(b.x,b.z,0),'Reloaded doorway passage');
 now=33;worldTime=15;quality=.65;bwScale=.65;zoom=1;
 e.move(b.x+1.25,b.z+2.5);yaw=Math.atan2(b.x-p.x,p.z-b.z);pitch=.13;arm=2.8;armTime=now;
 // Isolate the doorway in the capture: no rig between camera and the jambs.
 const playerDraw=meshyPlayer.draw;meshyPlayer.draw=()=>{};
 try{render()}finally{meshyPlayer.draw=playerDraw}
 check(gl.getError()===0,'Composed doorway rendering');
 return {geometry,save,png:canvas.toDataURL('image/png')};
}"""
FALLBACK="""()=>{
 sandbox=true;reset();resetWorld();playing=true;
 for(let z=26;z<70;z+=4)for(let x=-8;x<=8;x+=4){
  __ebm.move(x,z+3);
  if(buildIssue(buildingSpot('doorway',{x,z},0)))continue;
  if(!placeBuild('doorway',{x,z},0))continue;
  const b=structures.at(-1);
  if(bwModuleWall(b,b.h)||blocked(b.x,b.z,0))throw Error('Fallback should use procedural doorway with open centre');
  now=20;render();
  return playing&&gl.getError()===0;
 }
 return false;
}"""

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("chromium"),
                          args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"])
    for w,h in [(390,844),(844,390)]:
        results=[];errors=[]
        for i,u in enumerate(URLS):
            os.environ["GAME_URL"]=u
            p=b.new_page(viewport={"width":w,"height":h},has_touch=True,is_mobile=True)
            p.on("pageerror",lambda e:errors.append(str(e)))
            start_game(p)
            assert p.evaluate(ATLAS,bool(i))=={"tiles":3,"checked":12240}
            results.append(p.evaluate(SCENE))
            p.close()
        old,new=results
        assert old["save"]==new["save"] and old["geometry"]==new["geometry"]
        assert old["png"]!=new["png"],"No visible atlas change in the doorway fixture"
        if os.getenv("SCREENSHOT_DIR"):
            for i,r in enumerate(results):
                Path(os.environ["SCREENSHOT_DIR"],f"{w}-door-{i}.png").write_bytes(base64.b64decode(r["png"].split(",")[1]))
        assert not errors,errors
        print(w,h,"all 12240 atlas gutter texels, visible doorway, four rotations, collision and exact reload passed",flush=True)
    p=b.new_page(viewport={"width":390,"height":844},has_touch=True,is_mobile=True)
    p.add_init_script("""const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>cb.name==='tick'?0:raf(cb);""")
    p.route("**/brick-planar.jpg",lambda route:route.fulfill(status=404,body="test missing material"))
    p.goto(URLS[1]+"?test")
    p.wait_for_function("!!window.__ebm && !!__ebm.modular.error && meshyPlayer.ready",timeout=90000)
    p.locator("#start").click()
    assert p.evaluate(FALLBACK)
    print("Missing atlas material: procedural doorway still displays, opens and collides",flush=True)
    b.close()
