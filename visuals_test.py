"""Capture repeatable full-resolution WebGL views, including the actual game HUD."""
import os, shutil, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.environ.get('SHOTS','views'))
out.mkdir(parents=True,exist_ok=True)
views={
 'approach':'yaw=-.13;pitch=.17',
 'cabin':'__ebm.move(-13,47);yaw=.06;pitch=.18',
 'inside':'__ebm.move(-13,36);yaw=.27;pitch=.42',
 'character':'p.face=Math.PI;pitch=.055;zoom=1.65',
 'night':'worldTime=110;pitch=.14',
 'woods':'__ebm.move(-20,53);yaw=-.35;pitch=.13',
 'lab':'__ebm.move(3,6);yaw=-.36;pitch=.12',
 'vault':'p.bands=8;__ebm.move(1,-47);p.y=6.9;yaw=-.32;pitch=.31',
 'spill':'__ebm.move(-7,-50);yaw=.42;pitch=.2',
 'relay':'__ebm.move(27,103);yaw=-.21;pitch=.09',
 'scientist':'__ebm.move(10.7,57.8);yaw=.02;pitch=.04;zoom=1.5;advance(21)',
 'crawler':'__ebm.move(1,24);yaw=-.1;pitch=.18;zoom=1.32;advance(9)',
 'wraith':'__ebm.move(-16.6,48.8);worldTime=110;yaw=-.16;pitch=.05;zoom=1.45;advance(14)',
 'director':"zoneEntry='annex3';__ebm.move(295.5,-20.7);yaw=.45;pitch=.11;zoom=1.25;advance(15)",
 'labfight':'__ebm.move(2.7,1.5);yaw=.23;pitch=.18;zoom=1.46;advance(17)',
 'dungeon':'rooms=3;underground=true;__ebm.move(0,221);pitch=.08'
}
for i,name in enumerate(['frost','echo','salt','signal']):
 views[name]=f'__ebm.move(annexes[{i}].x,annexes[{i}].z+3);interactSite();pitch=.23'
for i in range(11):
 views[f'outside{i}']=f'__ebm.move(plots[{i}].x,plots[{i}].z+10);pitch=.17'
 views[f'inside{i}']=f'__ebm.move(plots[{i}].x,plots[{i}].z);pitch=.42;yaw=.22'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 page=b.new_page(viewport=dict(width=1024,height=576))
 errors=[]
 page.on('pageerror',lambda e: errors.append(str(e)))
 page.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
 # Advance the game clock only at the chosen camera positions.
 page.add_init_script('''const raf=window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame=cb=>cb.name==='tick'?0:raf(cb)''')
 page.goto(os.environ.get('GAME_URL','http://127.0.0.1:3000/')+'?test')
 assert not errors,errors
 ev=page.evaluate
 ev("quality=1;$('start').click()")
 for name in sys.argv[1:] or views:
  stats=ev("""()=>{reset();resetWorld();now=12;lastMini=-1;zoom=1;
  const advance=n=>{for(let i=0;i<n;i++){now+=.05;update(.05)}};
  """+views[name]+""";update(0);noteUntil=0;$('notice').textContent='';render();
  return [gl.getError(),Math.round(sceneryCount/18),Math.round(mesh.length/18)]}""")
  page.screenshot(path=str(out/(name+'.jpg')),quality=94)
  print(name,stats,flush=True)
  assert stats[0]==0 and not errors,errors
 b.close()
