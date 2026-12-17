"""Compare the actual assembled game's combat, rig output and frame timings."""
import base64
import os
import shutil
import statistics
from pathlib import Path
from playwright.sync_api import sync_playwright
from regression import start_game

URLS=[os.environ[key] for key in ("BASELINE_GAME_URL","GAME_URL")]
SCENE="""([candidate,frames])=>{
 const check=(yes,msg)=>{if(!yes)throw Error(msg)};
 const pose=()=>{arm=5.2;armTime=now;pitch=.23;yaw=0;p.face=Math.PI;};
 function setup(){
  sandbox=false;reset();resetWorld();playing=true;quality=.65;bwScale=.65;
  worldTime=55;now=30;__ebm.move(0,23);pose();
  check(!protectedPlayer()&&!blocked(p.x,p.z,p.y),'Need an exposed street fixture');
  render();
  check(useMeshyPose(),'Current rig must be visible');
 }
 function rig(){
  gl.clearColor(0,1,0,1);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  meshyPlayer.draw(cameraMatrix,cameraPose().eye,[p.x,p.y,p.z],p.face,now,0,p.hp/100,0,0,daylight(),1,.84+.067*stage());
  const img=canvas.toDataURL('image/png');
  gl.clearColor(0,0,0,1);
  return img;
 }
 function armStrike(){const e=fighter('qa','crawler','surface',0,23.4);planStrike(e,species.crawler);return e;}
 setup();
 const idle=rig(), trace=[];
 const e=armStrike(), hp=p.hp;
 for(let i=0;i<18&&p.hp===hp;i++){ now+=.045;stepFoe(e,.045,false);render();}
 check(hp-p.hp===10&&guardTime===.72,'Actual crawler strike must hurt exactly once');
 const record=()=>({p:{...p},guardTime,foe:{...e},inv:{...inv},gripped:!!grip,air:!!flight});
 trace.push(record());
 let peak=0,peakImg;
 for(let i=1;i<=17;i++){
  now+=.03;pose();guardTime=Math.max(0,guardTime-.03);render();
  check(useMeshyPose(),'A hit swapped the player rig');
  trace.push(record());
  if(i===3){peak=meshyPlayer.shape;peakImg=rig();}
 }
 check(candidate?peak>.08&&peak<.12:peak===0,'Unexpected WebGL deformation at hit peak');
 check(meshyPlayer.shape===0,'Hit animation failed to settle');
 saveWorld();
 const saves={...localStorage};
 reset();resetWorld();check(loadWorld(),'Existing save failed to reload');
 const reloaded={hp:p.hp,x:p.x,y:p.y,z:p.z};
 // Exercise the pool through real simulation, not just the suppression helper.
 setup();__ebm.move(-5,-2);
 for(let i=0;i<20;i++){now+=.04;update(.04);render();}
 check(bwPoolTrapped()&&p.hp<100,'Pool fixture must actually damage the player');
 if(candidate)check(bwHurtFrame===0,'No recoil in deep pool');
 const pool={hp:p.hp,x:p.x,y:p.y,z:p.z};
 check(gl.getError()===0,'WebGL error');
 return {trace,reloaded,saves,idle,peakImg,peak,pool};
}"""
TIMING="""frames=>{
 const pixels=new Uint8Array(4);
 reset();resetWorld();playing=true;__ebm.move(0,23);quality=.65;bwScale=.65;
 let values=[]; worldTime=55;now=30;
 for(let i=0;i<frames+8;i++){
  if(i%18===0){const e=fighter('qa','crawler','surface',0,23.4);planStrike(e,species.crawler);guardTime=0;impact(e,species.crawler);}
  now+=.03;arm=5.2;armTime=now;pitch=.23;yaw=Math.sin(i*.12)*.19;
  const t=performance.now();render();gl.readPixels(canvas.width>>1,canvas.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
  if(i>=8)values.push(performance.now()-t);
 }
 if(gl.getError())throw Error('timing WebGL error');
 return values;
}"""
def main():
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=shutil.which("chromium"), args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"])
        for w,h in [(390,844),(844,390)]:
            errors=[]; pages=[]; results=[]
            for i,url in enumerate(URLS):
                os.environ["GAME_URL"]=url
                p=b.new_page(viewport={"width":w,"height":h},has_touch=True,is_mobile=True)
                p.on("pageerror",lambda e:errors.append(str(e)))
                start_game(p)
                pages.append(p)
                results.append(p.evaluate(SCENE,[bool(i),0]))
            a,c=results
            for key in ("trace","reloaded","saves","idle","pool"):
                assert a[key]==c[key],(w,h,key)
            assert a["peakImg"]!=c["peakImg"]
            folder=os.getenv("SCREENSHOT_DIR")
            if folder:
                for i,r in enumerate(results):
                    Path(folder,f"{w}x{h}-hit-{i}.png").write_bytes(base64.b64decode(r["peakImg"].split(",")[1]))
            print(w,h,"actual damage/guard, motion, save and pool traces exact; idle pixels exact; recoil shape",c["peak"],flush=True)
            samples=[[],[]]
            batch=[[],[]]
            for o in [(0,1),(1,0),(0,1)]:
                for i in o:
                    s=pages[i].evaluate(TIMING,18); samples[i]+=s; batch[i].append(statistics.median(s))
            median=list(map(statistics.median,batch))
            p95=[sorted(s)[int(.95*(len(s)-1))] for s in samples]
            print(w,h,"software WebGL ms",{"median":median,"p95":p95,"batches":batch},flush=True)
            assert median[1]<=max(median[0]*1.12,median[0]+2),(w,h,median)
            assert p95[1]<=max(p95[0]*1.20,p95[0]+4),(w,h,p95)
            assert not errors,errors
            for p in pages:p.close()
        b.close()
if __name__=="__main__":main()
