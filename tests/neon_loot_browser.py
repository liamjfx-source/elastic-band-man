"""Neon rendered colour and explicit pickup, with touch and real WebGL."""
import os
import shutil
from playwright.sync_api import sync_playwright
from regression import start_game

CURRENT=os.environ.get("GAME_URL","http://127.0.0.1:3212/Blackwater.html")
BASE=os.environ.get("BASELINE_GAME_URL")

def ready(b,url,width=844,height=390):
    p=b.new_page(viewport={"width":width,"height":height},has_touch=True,is_mobile=True)
    os.environ["GAME_URL"]=url
    start_game(p)
    return p

def colour(p,light):
    return p.evaluate("""(light) => {
      reset();resetWorld();playing=true;now=18;quality=.8;arm=4.6;pitch=.17;yaw=0;p.face=Math.PI;
      update(0);render();
      const eye=cameraPose().eye;
      gl.clearColor(0,1,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      meshyPlayer.draw(cameraMatrix,eye,[p.x,p.y,p.z],p.face,now,0,1,0,0,light,1,.84+.067*stage());
      const pixels=new Uint8Array(canvas.width*canvas.height*4);
      gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      let red=0,yellow=0,blue=0,other=0,dark=0;
      for(let i=0;i<pixels.length;i+=4){
       const r=pixels[i],g=pixels[i+1],b=pixels[i+2],hi=Math.max(r,g,b),lo=Math.min(r,g,b);
       if(r===0&&g===255&&b===0)continue; // isolated clear colour
       if(hi<32)dark++;
       if(hi<180||hi-lo<95)continue;
       if(r>180&&g<110&&b<115)red++;
       else if(r>170&&g>145&&g>r*.70&&b<110)yellow++;
       else if(b>180&&r<110&&g<153)blue++;
       else other++;
      }
      return {red,yellow,blue,other,dark,err:gl.getError()};
    }""",light)

def assert_primary(colours):
    assert colours["err"]==0 and colours["dark"]>3,colours
    assert min(colours[k] for k in ("red","yellow","blue"))>=9,colours
    assert sum(colours[k] for k in ("red","yellow","blue"))>8*colours["other"],colours


def loot_and_salvage(p):
    ev=p.evaluate
    spot=ev("""() => {
      reset();resetWorld();playing=true;now=140;yaw=0;pitch=.38;
      __ebm.move(0,33);
      const q={x:0,z:31,y:.72,material:'parts',assetLoot:'parts',taken:false};
      pickups.push(q);window.testLoose=q;
      __ebm.move(q.x,q.z);update(.01);
      if(q.taken||inv.parts)throw Error('walking over supplies collected them');
      const band={x:0,z:31,y:.7,taken:false};pickups.push(band);update(.01);
      if(!band.taken||p.bands!==1||q.taken)throw Error('plain band was not automatic');
      __ebm.move(0,33);update(0);render();
      const pt=project(q.x,q.y-.25,q.z);
      if(document.elementFromPoint(pt.x,pt.y)!==canvas||!pickLooseSupply(pt.x,pt.y))throw Error('loot is not a reachable tap target');
      return pt;
    }""")
    p.touchscreen.tap(spot['x'],spot['y'])
    assert ev("!testLoose.taken && !!bwWalkTask")
    assert ev("""() => {
      for(let i=0;i<80&&!testLoose.taken;i++){now+=.03;update(.03)}
      if(!testLoose.taken||inv.parts!==1||p.bands!==1)return false;
      bwTapCollect(testLoose);
      if(inv.parts!==1)return false;
      const cache={x:0,z:32,y:.72,material:'wood',taken:false};pickups.push(cache);
      __ebm.move(cache.x,cache.z);update(0);
      if(cache.taken||inv.wood||p.bands!==1)return false;
      bwTapCollect(cache); if(!cache.taken||inv.wood!==3||p.bands!==2)return false;
      saveWorld();reset();resetWorld();
      return loadWorld() && pickups.some(q=>q.assetLoot==='parts'&&q.taken&&q.z===31) && inv.parts===1;
    }""")
    point=ev("""() => {
      reset();resetWorld();playing=true;now=200;p.face=yaw=0;pitch=.29;
      __ebm.move(0,37);
      const q={x:0,z:34,w:2,d:.35,h:2.6,n:3,mat:'metal'};structures.push(q);
      window.testSalvage=q;
      update(0);render();
      const pt=project(q.x,1.3,q.z);
      if(document.elementFromPoint(pt.x,pt.y)!==canvas)throw Error('salvage not visible');
      return pt;
    }""")
    p.touchscreen.tap(point['x'],point['y'])
    assert ev("!!bwWalkTask"),ev("({p,testSalvage})")
    assert ev("""() => {
      for(let i=0;i<35&&testSalvage.n===3;i++){now+=.03;update(.03)}
      if(testSalvage.n!==2||inv.metal!==1||bwWorkPose()?.kind!=='crowbar')return false;
      now+=.22;clearWalkTask();
      let rig=0,legacy=0,draw=meshyPlayer.draw,f=model;
      meshyPlayer.draw=(...a)=>{rig++;return draw(...a)};
      model=(...a)=>{if(!a[6])legacy++;return f(...a)};
      try{render();return rig===1&&legacy===0&&meshyPlayer.clip==='toolStroke'&&gl.getError()===0}
      finally{meshyPlayer.draw=draw;model=f}
    }"""),ev("({clip:meshyPlayer.clip,work:bwWorkPose(),n:testSalvage.n,metal:inv.metal})")

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
        args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"])
    for viewport in ((844,390),(390,844)):
        p=ready(browser,CURRENT,*viewport)
        for light in (0,1):
            bright=colour(p,light)
            assert_primary(bright)
            print("Primary neon",viewport,"day" if light else "night",bright,flush=True)
        if viewport==(844,390):
            loot_and_salvage(p)
        p.close()
    if BASE:
        old=ready(browser,BASE)
        original=colour(old,0)
        assert original["red"]+original["yellow"]+original["blue"]<original["other"],original
        print("Previous palette at night",original,flush=True)
    print("Touch salvage uses only current rig; only plain bands auto-collect; supplies and caches require explicit tap, award once, and persist",flush=True)
    browser.close()
