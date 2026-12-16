"""Test projected doorway taps and physical stretch crossings at all four sites."""
import os,shutil
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 page=browser.new_page(viewport=dict(width=844,height=390),has_touch=True,is_mobile=True)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(os.environ.get('GAME_URL','http://127.0.0.1:3000/')+'?test')
 page.evaluate('quality=.42')
 page.tap('#start')
 page.evaluate("""()=>{
 reset();resetWorld();
 for(const s of annexes){
  __ebm.move(s.x,s.z+3);yaw=0;pitch=.21;render();
  const pt=project(s.x,1.4,s.z);
  pick(pt.x,pt.y)();
  if(annex()!==s)throw Error('door '+s.name);
  for(const z of [2,-6,-14]){
   __ebm.move(s.to[0],z);charge=1;aimPoint=[p.x,z-8,0];
   const plan=route();
   if(plan.bad)throw Error(s.name+' '+z+' '+plan.bad);
   flight=plan;
   for(let i=0;i<100&&flight;i++)advanceFlight(.02);
   if(Math.abs(p.z-z+8)>.1)throw Error('crossing '+s.name+' '+p.z);
  }
  __ebm.move(...s.to);
  if(!interactSite()||p.x!==s.x)throw Error('exit');
 }
 charge=0;aimPoint=null;
 }""")
 page.tap('#mini')
 page.screenshot(path='discoveries.jpg')
 assert not errors,errors
 print('door picks, stretch crossings and exits passed')
