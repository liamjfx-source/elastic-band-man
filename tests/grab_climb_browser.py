"""Compare baseline and current grip physics, with real WebGL and touch controls."""
import os
import shutil
from playwright.sync_api import sync_playwright
from regression import start_game

current=os.environ.get('GAME_URL','http://127.0.0.1:3228/Blackwater.html')
baseline_url=os.environ.get('BASELINE_GAME_URL')
probe="""() => {
  const rig=meshyPlayer.draw, legacy=model;
  window.bw38Draw=()=>{
    let r=0,l=0;
    meshyPlayer.draw=(...a)=>{r++;return rig(...a)};
    model=(...a)=>{if(!a[6])l++;return legacy(...a)};
    try{render();return {r,l,clip:meshyPlayer.clip,gl:gl.getError()}}
    finally{meshyPlayer.draw=rig;model=legacy}
  };
}"""

def run(b,url,w,h,patched):
    page=b.new_page(viewport={'width':w,'height':h},has_touch=True,is_mobile=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    os.environ['GAME_URL']=url
    start_game(page)
    ev=page.evaluate
    ev(probe)
    def ready():
        ev("reset();resetWorld();playing=true;now=40;__ebm.move(15,54);render()")
        page.keyboard.press('f')
        assert ev("grip?.roof"),'actual roof grab failed'
        ev("holdGrip(1);now+=.15;syncAction()")
        assert ev("grip?.ready")
    ready()
    hanging=ev("bw38Draw()")
    assert hanging['gl']==0
    assert (hanging['r'],hanging['l'])==((1,0) if patched else (0,1)),hanging
    if patched:
        assert hanging['clip']=='grabHold',hanging
        assert ev("useMeshyCharacter=false;const d=bw38Draw();useMeshyCharacter=true;d.r===0&&d.l===1&&d.gl===0")
    hung=ev("({p:{...p},grip:{...grip}})")
    page.tap('#bounce')
    assert ev("!!flight&&!grip"),'touch climb did not start'
    arc0=ev("(() => {const {visualMantle,...other}=flight;return other})()")
    ev("advanceFlight(.24);now+=.24")
    climbing=ev("bw38Draw()")
    assert climbing['gl']==0
    assert (climbing['r'],climbing['l'])==((1,0) if patched else (0,1)),climbing
    if patched: assert climbing['clip']=='mantle',climbing
    mid=ev("({...p})")
    ev("for(let i=0;flight&&i<100;i++)advanceFlight(.02);now+=1")
    assert ev("!flight && p.y>0 && p.y===topAt(p.x,p.z)&&!blocked(p.x,p.z,p.y)")
    landed=ev("({...p})")
    assert ev("bw38Draw().r===1&&gl.getError()===0")
    ready()
    page.get_by_text('Let go',exact=True).tap()
    assert ev("!grip&&!flight"),'touch let-go failed'
    dropped=ev("update(.02);({...p})")
    assert ev("bw38Draw().r===1&&gl.getError()===0")
    assert not errors,errors
    page.close()
    return hung,arc0,mid,landed,dropped

with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
  for w,h in [(390,844),(844,390)]:
    baseline=run(b,baseline_url,w,h,False) if baseline_url else None
    candidate=run(b,current,w,h,True)
    if baseline_url: assert candidate==baseline,(baseline,candidate)
    print(f'{w}x{h}: grip and climb rig draws, deliberate fallback, touch climb/drop, collision and WebGL passed; baseline compared={bool(baseline_url)}',flush=True)
  b.close()
