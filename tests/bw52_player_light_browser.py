"""Real WebGL visual certificate for the original player's lighting-only lift."""
import base64
import io
import os
import shutil
from pathlib import Path

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

from regression import start_game

URLS=[os.environ[k] for k in ("BASELINE_GAME_URL","GAME_URL")]
SCENES={
    "street_night":[0,30,110,-2.48,.38,False],
    "portrait_night":[0,30,110,0,.16,True],
    "portrait_day":[0,30,16,0,.16,True],
    "lab":[3,6,0,0,.20,True],
}
PROBE="""([x,z,world,look,angle,front])=>{
 reset();resetWorld();playing=true;quality=.65;bwScale=.65;now=33;worldTime=world;
 __ebm.move(x,z);p.bands=19;p.hp=100;zoom=1;yaw=look;pitch=angle;
 p.face=yaw+(front?Math.PI:0);arm=5.0;armTime=now;
 // Pin camera spring for all three captures and use the actual game shaders.
 render();
 if(!useMeshyPose()||!meshyPlayer.ready)throw Error('Current character missing');
 const capture=()=>canvas.toDataURL('image/png');
 const full=capture(),natural=meshyPlayer.draw;
 try{meshyPlayer.draw=()=>{};render()}
 finally{meshyPlayer.draw=natural}
 const worldOnly=capture();
 gl.clearColor(0,1,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 meshyPlayer.draw(cameraMatrix,cameraPose().eye,[p.x,bwPlayerLookY(),p.z],p.face,now,0,1,0,0,
   daylight(),p.z>14?1:0,.84+.067*stage());
 if(gl.getError())throw Error('Player render failed');
 return {full,worldOnly,isolated:capture()};
}"""


def decode(s):
    return base64.b64decode(s.split(",",1)[1])


def image(s):
    with Image.open(io.BytesIO(decode(s))) as im:
        return np.asarray(im.convert("RGB"))


def check(a,b,label):
    assert a["worldOnly"]==b["worldOnly"],(label,"Scenery changed without the player")
    old,new=image(a["isolated"]),image(b["isolated"])
    chroma=np.array([0,255,0])
    mask=(old!=chroma).any(axis=2)
    assert mask.sum()>160 and np.array_equal(mask,(new!=chroma).any(axis=2)),(label,"Silhouette changed")
    luma=lambda frame: frame[mask] @ np.array([.2126,.7152,.0722])
    lum,lit=luma(old),luma(new)
    mids=(lum>18)&(lum<150)
    dark=lum<10
    a,b=old[mask][mids],new[mask][mids]
    assert mids.sum()>100,(label,"Too few band pixels")
    assert np.min(b.astype(float)-a)>=-1,(label,"Lift darkened a band")
    hue_mean=np.abs(a/np.maximum(a.sum(axis=1,keepdims=True),1)-
                    b/np.maximum(b.sum(axis=1,keepdims=True),1)).mean()
    assert hue_mean<.012,(label,"Palette drift",hue_mean)
    uplift=float(np.median(lit[mids])/np.median(lum[mids])-1)
    assert .09<uplift<.55,(label,"Insufficient readability or excessive lift",uplift)
    if dark.sum()>8:
        assert np.quantile(lit[dark]-lum[dark],.9)<2,(label,"Black mouth/shadow detail lifted")
    return dict(pixel_count=int(mask.sum()),midband_luma_lift_pct=round(100*uplift,1),
                dark_pixels=int(dark.sum()),mean_chromaticity_change=round(float(hue_mean),4))


with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("chromium"),
                         args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"])
    for w,h in [(390,844),(844,390)]:
        pages=[];errors=[]
        for u in URLS:
            os.environ["GAME_URL"]=u
            p=b.new_page(viewport={"width":w,"height":h},has_touch=True,is_mobile=True)
            p.on("pageerror",lambda e:errors.append(str(e)))
            start_game(p)
            pages.append(p)
        for name,pose in SCENES.items():
            a,c=[p.evaluate(PROBE,pose) for p in pages]
            print(w,h,name,check(a,c,name),flush=True)
            if os.getenv("SCREENSHOT_DIR"):
                for tag,img in [("before",a),("after",c)]:
                    for kind in ("full","isolated"):
                        Path(os.environ["SCREENSHOT_DIR"],f"{w}-{name}-{tag}-{kind}.png").write_bytes(decode(img[kind]))
        assert not errors,errors
        for p in pages:p.close()
    b.close()
