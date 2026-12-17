"""Real WebGL check for shared reads, live frame values, Talk and exception recovery."""
import os
import shutil
from playwright.sync_api import sync_playwright
from regression import start_game

URLS=[os.environ[key] for key in ("BASELINE_GAME_URL","GAME_URL")]
PROBE="""(cached)=>{
 const check=(v,m)=>{if(!v)throw Error(m)};
 reset();resetWorld();playing=true;now=30;quality=.65;bwScale=.65;worldTime=108;
 const mara=storyContacts[0];__ebm.move(mara.x+1.4,mara.z-2.3);
 yaw=Math.PI+.18;pitch=.24;arm=6.6;armTime=now;
 const foe=fighter('cache-qa','watcher','surface',p.x+.8,p.z+1.0,false,p.y);
 hostiles.push(foe);
 const lamp={kind:'grid_light',gridId:991,x:p.x+1.8,z:p.z+1.2,links:[],energized:false,dungeon:false};
 gridDevices.set(lamp.gridId,lamp);
 const raw=gl.getUniform.bind(gl),loc=gl.getUniformLocation.bind(gl);
 let reads=0;gl.getUniform=(prg,location)=>{if(prg===pr)reads++;return raw(prg,location)};
 let records=[];
 function grab(fn,name){
  reads=0;fn();check(gl.getError()===0,'WebGL error in '+name);
  const count=reads,u=Array.from(raw(pr,loc(pr,'uEnemyFeet'))),grid=Array.from(gridLightData);
  if(cached)check(count===8&&bwPrShared===null,'Render should read the eight shared uniforms once, then clear');
  else check(count>=16&&count%8===0,'Expected several Meshy draws in '+name);
  records.push({name,count,u,grid,png:canvas.toDataURL('image/png')});
 }
 try{
  grab(()=>render(),'before');
  now+=.08;foe.x+=.4;foe.z-=.2;lamp.energized=true;
  grab(()=>render(),'lamp and enemy movement');
  check(records[0].grid[3]===0&&records[1].grid[3]>0,'Grid state must change');
  check(JSON.stringify(records[0].u)!==JSON.stringify(records[1].u),'Enemy feet must change');
  storyTalk(mara);check(!playing&&storyDialogue[0]?.speaker==='npc','Talk fixture');
  bwNpcFrame(30080,mara);bwNpcFrame(30120,mara);
  grab(()=>render(true),'paused Talk');
  if(cached){
   const decor=bwDecor;bwDecor=()=>{throw Error('injected render-window failure')};
   let hit=false;
   try{render(true)}catch(e){hit=e.message==='injected render-window failure'}finally{bwDecor=decor}
   check(hit&&bwPrShared===null,'Cache leaked after exception');
  }
  reads=0;
  const eye=cameraPose().eye;
  meshyPlayer.draw(cameraMatrix,eye,[p.x,p.y,p.z],p.face,now,0,1,0,0,daylight(),1,.84+.067*stage());
  check(reads===8&&gl.getError()===0,'Direct draw outside render must read live uniforms');
  return records;
 }finally{gl.getUniform=raw}
}"""

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("chromium"),
        args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"])
    for w,h in [(390,844),(844,390)]:
        seen=[];errors=[]
        for i,url in enumerate(URLS):
            os.environ["GAME_URL"]=url
            p=b.new_page(viewport={"width":w,"height":h},has_touch=True,is_mobile=True)
            p.on("pageerror",lambda e:errors.append(str(e)))
            start_game(p)
            seen.append(p.evaluate(PROBE,bool(i)))
            p.close()
        for base,candidate in zip(*seen):
            print(w,h,base["name"],base["count"],"->",candidate["count"],"world uniform reads",flush=True)
            assert {k:v for k,v in base.items() if k!="count"}=={k:v for k,v in candidate.items() if k!="count"},(w,h,base["name"])
        assert not errors,errors
    b.close()
