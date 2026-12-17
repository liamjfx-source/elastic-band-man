"""Check live geometry footprints and parkour/save behaviour in real WebGL."""
import os
import shutil
from playwright.sync_api import sync_playwright
from regression import start_game

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),
        args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    for w,h in [(390,844),(844,390)]:
        page=browser.new_page(viewport={'width':w,'height':h},has_touch=True,is_mobile=True)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        start_game(page)
        stats=page.evaluate("""() => {
          const verify=(v,m)=>{if(!v)throw Error(m)};
          const pTest=(x,z,w,d,other)=>!other.some(q=>Math.abs(q.x-x)<(q.w+w)/2&&Math.abs(q.z-z)<(q.d+d)/2);
          const oldHits=[];
          for(let z=17;z<=81;z+=8)for(const side of [-1,1]){
            if(!pTest(side*5.2,z,1.2,.5,perches))oldHits.push([side,z]);
          }
          verify(oldHits.length>=3,'The old layout must reproduce the photographed class of overlap');
          verify(bwRoadUtilities.poles.length===18,'Keep the original number of roadside lights');
          verify(bwRoadUtilities.spans.length>12,'Keep safe overhead spans');
          for(const pole of bwRoadUtilities.poles){
            verify(pTest(pole.x,pole.z,1.64,.94,bwRoadClearance),'Pole footprint intersects protected geometry');
          }
          for(const span of bwRoadUtilities.spans){
            verify(pTest(span.x,(span.a+span.b)/2,.33,span.b-span.a+.30,bwRoadClearance),'Wire crosses protected geometry');
            verify([span.a,span.b].every(z=>bwRoadUtilities.poles.some(p=>p.z===z&&Math.abs(p.x-span.x)<.46)),'Detached wire end');
          }
          const logs=[[14,12.35,78.30,.878,1.035],[30,21.55,31.00,1.064,.625]];
          const props=bwPlanDecor();
          verify(props.every(q=>pTest(q.x,q.z,2*q.radius,2*q.radius,blocks)),'Decor footprint conflicts with static geometry');
          for(const [id,x,z,w,d] of logs){
            verify(nodes[id].x===x&&nodes[id].z===z&&bwNodeName(nodes[id])==='fallen-log'&&
             pTest(x,z,2*w+.16,2*d+.16,structures.filter(q=>q.n>0&&(q.y||0)<1.2)),'Log '+id+' intersects or lost appearance');
          }
          const originalPerches=[[-3.15,22,3.7],[4.95,32,4.4],[-5,44,5.2],[5,58,4],[-5,73,5.6]];
          reset();resetWorld();
          for(const [x,z,h] of originalPerches){
            __ebm.move(x,z);p.y=h;pitch=.32;yaw=.42;now+=1;update(0);render();
            verify(topAt(x,z)===h&&p.y===h&&!blocked(x,z,h),'Parkour deck height or collision changed');
            verify(gl.getError()===0,'WebGL error from the platform');
          }
          nodes[14].n=2;nodes[30].n=1;
          const r=perches[1];
          __ebm.move(r.x,r.z);p.y=r.h;saveWorld();reset();resetWorld();
          verify(loadWorld()&&p.x===r.x&&p.z===r.z&&Math.abs(p.y-r.h)<.001,'Legacy rooftop position did not persist');
          verify(nodes[14].n===2&&nodes[30].n===1,'Existing resource indices lost saved stock');
          return {oldHits,poles:bwRoadUtilities.poles.length,spans:bwRoadUtilities.spans.length,loaded:bwAssets.size};
        }""")
        assert not errors,errors
        print(w,h,stats,flush=True)
        page.close()
    browser.close()
