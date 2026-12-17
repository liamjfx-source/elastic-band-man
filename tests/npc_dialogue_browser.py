"""Exercise the assembled Talk render loop and compare ordinary play timings."""
import os
import shutil
import statistics
from pathlib import Path
from playwright.sync_api import sync_playwright
from regression import start_game

URLS=[os.environ[k] for k in ("BASELINE_GAME_URL","GAME_URL")]
SETUP="""()=>{
 reset();resetWorld();playing=true;quality=.65;bwScale=.65;worldTime=50;
 const n=storyContacts[0];__ebm.move(n.x-.65,n.z+2.7);yaw=0;pitch=.16;
 now=30;arm=6.6;armTime=30;last=29960;render();syncAction();
 const original=render;window.qaFrames=[];render=function(talk=false){qaFrames.push([talk,now]);return original(talk)};
 window.qaState=()=>JSON.stringify([p,worldTime,story,inv,store,xp,rooms,
   nodes.map(n=>n.n),pickups,hostiles,enemy,enemySurface,guardTime,{...localStorage}]);
 return storyNearby()===n;
}"""
FRAMES="""([a,b])=>{for(let i=a;i<=b;i+=10)tick(i);return qaFrames.length}"""
TIMING="""frames=>{
 reset();resetWorld();playing=true;quality=.65;bwScale=.65;
 const n=storyContacts[0];__ebm.move(n.x-.65,n.z+2.7);
 const px=new Uint8Array(4);let samples=[];worldTime=50;pitch=.16;
 for(let i=0;i<frames+7;i++){
  now=40+.04*i;arm=6.6;armTime=now;yaw=Math.sin(i*.12)*.19;
  const start=performance.now();
  if(typeof bwNpcFrame==='function')bwNpcFrame(now*1000,null);
  render();gl.readPixels(canvas.width>>1,canvas.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
  if(i>=7)samples.push(performance.now()-start);
 }
 if(gl.getError())throw Error('WebGL error');
 return samples;
}"""
PROBE="""()=>{
 const before=mesh.length;
 drawStoryHuman(storyContacts[0],false,bwNpcClock,bwNpcTalkWeights.get(storyContacts[0])||0);
 const result=mesh.slice(before);
 mesh.length=before;
 return JSON.stringify(result);
}"""

def run_talk(page,candidate,pictures):
    assert page.evaluate(SETUP)
    page.locator("#smart").dispatch_event("pointerdown",{"pointerType":"touch"})
    assert page.evaluate("!playing && storyView==='talk' && storyDialogue[0].speaker==='npc'")
    state=page.evaluate("qaState()")
    # The production rAF function is stepped at 100 Hz so we can verify its cap.
    start=page.evaluate(FRAMES,[30000,30000])
    before=page.evaluate(PROBE) if candidate else None
    count=page.evaluate(FRAMES,[30010,30700])
    assert page.evaluate("qaState()")==state, "paused world, stock, dialogue and saves"
    if candidate:
        assert start==1 and 15<=count<=20,(start,count)
        assert page.evaluate("qaFrames.every(([talk,time])=>talk&&time===30)")
        assert page.evaluate("bwNpcTalkWeights.get(storySpeaker)===1")
        assert page.evaluate(PROBE)!=before
        stats=page.evaluate("""()=>{
          const n=storyContacts[0],q=storyProtesters[0],cmd=drawProtestPlacard;
          let calls=[];drawProtestPlacard=(...a)=>calls.push(a);
          const k=mesh.length;drawStoryHuman(q,true,bwNpcClock,1);mesh.length=k;
          drawStoryHuman(q,true,bwNpcClock,0);mesh.length=k;
          drawProtestPlacard=cmd;
          return JSON.stringify(calls[0])===JSON.stringify(calls[1])&&gl.getError()===0;
        }""")
        assert stats
        if pictures:
            page.screenshot(path=pictures/"talk.png")
    else:
        assert start==count==0
    page.locator("#dialogueContinue").tap()
    assert page.evaluate("storyDialogue.length===0 && !playing")
    page.evaluate(FRAMES,[30710,31120])
    if candidate:
        assert page.evaluate("bwNpcTalkWeights.size===0"),"speaker settles while listening"
    # Open a normal dialogue choice, show a player line then a reply.
    choice=page.locator(".dialogueChoice").filter(has_not_text="Open mission journal").filter(has_not_text="Goodbye").first
    choice.tap()
    assert page.evaluate("storyDialogue[0].speaker==='player'")
    page.evaluate(FRAMES,[31130,31530])
    if candidate:
        assert page.evaluate("bwNpcTalkWeights.size===0")
    page.locator("#dialogueContinue").tap()
    assert page.evaluate("storyDialogue[0].speaker==='npc'")
    page.evaluate(FRAMES,[31540,31830])
    before=page.evaluate("bwNpcClock") if candidate else 0
    page.keyboard.press("Escape")
    assert page.evaluate("playing && !$('storyDialog').open")
    page.evaluate("tick(31840);tick(31870)")
    if candidate:
        assert 0<=page.evaluate("bwNpcClock")-before<=.10
        assert 0<page.evaluate("bwNpcTalkWeights.get(storyContacts[0])||0")<1
    page.evaluate("storyOpen('journal');qaFrames.length=0")
    clock=page.evaluate("bwNpcClock") if candidate else 0
    page.evaluate("tick(36000);tick(40000)")
    assert page.evaluate("qaFrames.length===0")
    page.keyboard.press("Escape")
    page.evaluate("tick(40040)")
    if candidate:
        assert page.evaluate("bwNpcClock")==clock, "no phase jump after covered pause"
    assert page.evaluate("gl.getError()===0")

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
      args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"])
    for w,h in [(390,844),(844,390)]:
        errors=[];pages=[]
        for i,u in enumerate(URLS):
            os.environ["GAME_URL"]=u
            page=browser.new_page(viewport={"width":w,"height":h},has_touch=True,is_mobile=True)
            page.on("pageerror",lambda e:errors.append(str(e)))
            start_game(page);pages.append(page)
            folder=os.environ.get("SCREENSHOT_DIR")
            path=Path(folder,str(w)) if folder and i else None
            if path:path.mkdir(parents=True,exist_ok=True)
            run_talk(page,bool(i),path)
        print(w,h,"real Talk button and lines passed: speaker only, capped draw, paused world, exact signs, smooth close",flush=True)
        samples=[[],[]];batch=[[],[]]
        for order in [(0,1),(1,0),(0,1)]:
            for i in order:
                vals=pages[i].evaluate(TIMING,14)
                samples[i]+=vals;batch[i].append(statistics.median(vals))
        med=list(map(statistics.median,batch))
        p95=[sorted(v)[int(.95*(len(v)-1))] for v in samples]
        print(w,h,"ordinary-play software WebGL ms",{"median":med,"p95":p95,"batch":batch},flush=True)
        assert med[1]<=max(med[0]*1.12,med[0]+2),(w,h,med)
        assert p95[1]<=max(p95[0]*1.2,p95[0]+4),(w,h,p95)
        assert not errors,errors
        for p in pages:p.close()
    browser.close()
