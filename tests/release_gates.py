"""Deterministic Blackwater image captures and paired, fixed-scale WebGL timings."""
import argparse
import json
import os
import shutil
from pathlib import Path
from statistics import median

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
from regression import start_game

SCENES = json.loads((Path(__file__).parent / "fixtures/release_scenes.json").read_text())
PREPARE = """(fixture)=>{
 reset();resetWorld();playing=true;zoom=1;noteUntil=0;now=fixture.clock;
 bwScale=.65;bwFrameMs=33.3;
 // Fixture statements are versioned in the repository, never supplied by a URL.
 new Function(fixture.setup)();
 arm=6.6;armTime=now;
 for(let i=0;i<40;i++)update(0);
 render();bwPrompts();
 const pos=[p.x,p.y,p.z], camera=cameraPose();
 if(gl.isContextLost()||gl.getError())throw Error('Scene WebGL failed');
 return {viewport:[innerWidth,innerHeight],buffer:[canvas.width,canvas.height],
   scale:Math.min(quality<=.65?bwScale:quality,devicePixelRatio),
   pos,arm,eye:camera.eye,target:camera.target,daylight:daylight(),rig:useMeshyPose()};
}"""
TIMING = """([warm,samples])=>{
 const draws=[],sync=[],pixel=new Uint8Array(4),basis=yaw;
 const w=canvas.width,h=canvas.height,scale=bwScale;
 for(let i=0;i<warm+samples;i++){
   yaw=basis+Math.sin(i*.16)*.13;now+=.04;arm=6.6;armTime=now;
   const t=performance.now();
   render();
   const submitted=performance.now();
   gl.readPixels(w>>1,h>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
   if(i>=warm){draws.push(submitted-t);sync.push(performance.now()-t)}
   if(w!==canvas.width||h!==canvas.height||scale!==bwScale)throw Error('Backing scale changed');
 }
 if(gl.isContextLost()||gl.getError())throw Error('Timed WebGL failed');
 return {draws,sync};
}"""


def percentile(samples, quantile):
    s = sorted(samples)
    return s[int(quantile * (len(s) - 1))]


def bring_up(browser, url, width, height, mobile):
    page = browser.new_page(viewport={"width": width, "height": height},
                            device_scale_factor=1, has_touch=mobile, is_mobile=mobile)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    os.environ["GAME_URL"] = url
    start_game(page)
    return page, errors


def prepare(page, fixture):
    data = page.evaluate(PREPARE, fixture)
    assert data["viewport"] == [fixture["width"], fixture["height"]], data
    expected = [int(fixture["width"] * fixture["scale"]), int(fixture["height"] * fixture["scale"])]
    assert data["buffer"] == expected and abs(data["scale"] - fixture["scale"]) < 1e-8, data
    position = fixture["checks"]["player"]
    assert all(abs(v - position[k]) < .025 for k, v in zip(("x","y","z"), data["pos"])), data
    if fixture.get("require_rig", True):
        assert data["rig"], "Approved rig missing from capture"
    return data


def mask_report(base, candidate, masks):
    if base.shape != candidate.shape:
        raise ValueError("Viewport image sizes differ")
    report = {}
    for name, (x, y, w, h) in masks.items():
        a, b = (v[y:y+h,x:x+w].astype(np.float32) for v in (base,candidate))
        assert a.shape == (h,w,3) and min(w,h)>0, name
        diff = np.abs(a-b)
        luma = b @ np.array([.2126,.7152,.0722])
        def green(c):
            r,g,b=c.transpose(2,0,1)
            return float(np.mean((g>1.16*r)&(g>1.2*b)&(g>46))*100)
        report[name] = {"mae":float(diff.mean()),"diff_pct":float((diff.max(2)>24).mean()*100),
            "luma_p05":float(np.percentile(luma,5)),"luma_median":float(np.median(luma)),
            "luma_p95":float(np.percentile(luma,95)),"nonblack_pct":float((luma>8).mean()*100),
            "hazard_green_base_pct":green(a),"hazard_green_candidate_pct":green(b)}
        v=report[name]
        v["unexpected"] = v["mae"]>(8 if name=="character" else 6) or v["diff_pct"]>(4 if name=="character" else 2.5)
        if name=="pool" and v["hazard_green_base_pct"]>2:
            v["unexpected"] |= v["hazard_green_candidate_pct"] < .6*v["hazard_green_base_pct"]
    return report


def capture(browser, urls, scene, out):
    fixture=SCENES[scene]
    frames=[]; images=[]
    for name,url in zip(("baseline","candidate"),urls):
        page,errors=bring_up(browser,url,fixture["width"],fixture["height"],fixture["mobile"])
        frame=prepare(page,fixture)
        camera=frame["eye"]+frame["target"]
        assert all(np.isfinite(v) for v in camera),frame
        filename=out/f"{scene}-{name}.png"
        page.screenshot(path=filename)
        assert not errors, errors
        with Image.open(filename) as image:
            images.append(np.asarray(image.convert("RGB")))
        frames.append(frame)
        page.close()
    assert frames[0]==frames[1], (scene,"Same scene metadata did not match",frames)
    if scene.startswith("oz13_"):
        assert mask_report(images[0],images[1],fixture["masks"])["pool"]["hazard_green_candidate_pct"]>2, (scene,"Pool not visible in the reviewed mask")
    masks=mask_report(images[0],images[1],fixture["masks"])
    baseline_is_blank=np.std(images[0].astype(np.float32))<2
    candidate_is_blank=np.std(images[1].astype(np.float32))<2
    return {"metadata":frames[0],"masks":masks,"unexpected":baseline_is_blank or candidate_is_blank
            or any(m["unexpected"] for m in masks.values())}


def perf_pass(browser, urls, width, height, frames, pairs, smoke):
    cases=[]; fixture=dict(SCENES["starter_road_night"],width=width,height=height)
    for url in urls:
        p,errors=bring_up(browser,url,width,height,True)
        prepare(p,fixture)
        cases.append((p,errors))
    batches=[[],[]];sync=[[],[]];draws=[[],[]]
    for j in range(pairs):
        for i in ((0,1) if j%2==0 else (1,0)):
            p,_=cases[i]
            prepare(p,fixture)
            series=p.evaluate(TIMING,[max(8,frames//2),frames])
            sync[i]+=series["sync"];draws[i]+=series["draws"]
            batches[i].append(median(series["sync"]))
    for p,errors in cases:
        assert not errors,errors
        p.close()
    mid=list(map(median,batches))
    tail=[percentile(v,.95) for v in sync]
    spread=(max(batches[0])-min(batches[0]))/mid[0]
    status="smoke" if smoke else "inconclusive" if spread>.04 else (
        "fail" if mid[1]>mid[0]*1.08 or tail[1]>tail[0]*1.2 else "pass")
    return {"status":status,"viewport":[width,height],"scale":.65,
            "buffer":[int(width*.65),int(height*.65)],"frames_each":frames*pairs,
            "baseline_spread":spread,"batch_medians_ms":batches,"sync_median_ms":mid,
            "sync_p95_ms":tail,"submit_median_ms":list(map(median,draws)),
            "frames_over_50ms":[sum(v>50 for v in group) for group in sync],
            "frames_over_100ms":[sum(v>100 for v in group) for group in sync]}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--baseline",required=True)
    parser.add_argument("--candidate",required=True)
    parser.add_argument("--out",required=True,type=Path)
    parser.add_argument("--scene",action="append",choices=SCENES,help="Repeat to select scenes")
    parser.add_argument("--skip-timing",action="store_true")
    parser.add_argument("--smoke",action="store_true",help="Exercise the pipeline; does not certify performance")
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    urls=[args.baseline,args.candidate]
    report={"renderer":"Chromium software WebGL / ANGLE SwiftShader; not physical phone FPS",
            "visual":{},"timing":[]}
    chrome=os.getenv("CHROME") or shutil.which("chromium")
    if not chrome:
        parser.error("Set CHROME to a Chromium executable")
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=chrome,args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"])
        report["chromium"]=browser.version
        for scene in args.scene or SCENES:
            result=capture(browser,urls,scene,args.out)
            report["visual"][scene]=result
            print(scene, "visual review needed" if result["unexpected"] else "visual pass",flush=True)
        if not args.skip_timing:
            for w,h in [(390,844),(844,390)]:
                timing=perf_pass(browser,urls,w,h,8 if args.smoke else 30,2 if args.smoke else 5,args.smoke)
                report["timing"].append(timing)
                print(w,h,timing["status"],timing["sync_median_ms"],flush=True)
        browser.close()
    (args.out/"report.json").write_text(json.dumps(report,indent=2)+"\n")
    if any(r["unexpected"] for r in report["visual"].values()) or any(r["status"]=="fail" for r in report["timing"]):
        return 1
    if any(r["status"]=="inconclusive" for r in report["timing"]):
        return 2
    return 0


if __name__=="__main__":
    raise SystemExit(main())
