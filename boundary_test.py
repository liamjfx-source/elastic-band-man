"""Check perimeter seams, high-speed impacts, doors, bounce and Stretch."""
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
 print(page.evaluate("""()=>{
 reset();resetWorld();
 const move=__ebm.move,ok=(v,msg)=>{if(!v)throw Error(msg)};
 let probes=0,impacts=0;
 function edge(left,right,back,front){
  function check(x,z){
   for(const y of [0,1.3,6.9]){
    ok(blocked(x,z,y),'leak '+[x,z,y]);probes++;
   }
  }
  for(let x=left;x<=right;x+=.125){check(x,back-.01);check(x,front+.01)}
  for(let z=back;z<=front;z+=.125){check(left-.01,z);check(right+.01,z)}
  for(const [x,z,dx,dz] of [[left,back,-1,-1],[right,back,1,-1],[left,front,-1,1],[right,front,1,1]]){
   move(x-dx,z-dz);p.vx=dx*80;p.vz=dz*80;moveBody(.05);
   ok(p.x>=left&&p.x<=right&&p.z>=back&&p.z<=front,'corner');
   aimPoint=[x+dx,z+dz,0];charge=1;ok(route().bad,'stretch edge');
   aimPoint=null;charge=0;
  }
 }
 edge(-67,67,15,138);
 for(const b of plots){
  const {x,z}=b;
  for(let i=-4;i<=4;i+=.125){
   for(const y of [0,1.35]){
    ok(blocked(x-4,z+i,y)&&blocked(x+4,z+i,y)&&blocked(x+i,z-4,y),'shell '+b.name);
    if(Math.abs(i)>=2)ok(blocked(x+i,z+4,y),'front '+b.name);
    if(Math.abs(i)>=1.5)ok(blocked(x+i,z-1.25,y),'partition '+b.name);
   }
  }
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const X=x+(dz===1?3:0),Z=z;
   for(const dir of [1,-1])for(const jumping of [false,true]){
    move(X+dx*(4-dir),Z+dz*(4-dir));
    if(jumping){bounce();for(let j=0;j<6;j++)moveBody(.05)}
    p.vx=dx*dir*100;p.vz=dz*dir*100;moveBody(.05);
    ok(dir*((p.x-X)*dx+(p.z-Z)*dz-4)<0,'wall '+b.name);impacts++;
   }
   move(X+dx*6,Z+dz*6);aimPoint=[X+dx*2,Z+dz*2,0];charge=1;
   ok(route().bad==='BLOCKED','stretch through '+b.name);
   charge=0;aimPoint=null;
  }
  move(x,z+6);p.vz=-80;moveBody(.05);ok(p.z<z+4,'front door');
 }
 const b=plots[0];
 const part=structures.find(q=>q.plot===b.name&&q.x===b.x-4&&q.z===b.z+1);
 part.n=0;move(b.x-6,b.z+1);p.vx=80;moveBody(.05);
 ok(p.x>b.x-4,'salvaged gap');part.n=3;
 move(45,105);structures.push({x:45,z:103,w:2,d:.35,h:2.8,n:3,kind:'wall'});
 p.vz=-100;moveBody(.05);ok(p.z>103,'constructed wall');structures.pop();
 for(const s of sites){
  move(s.x,s.z+3);p.vz=-95;moveBody(.05);ok(p.z>s.z,'portal '+s.name);
  ok(interactSite(),'enter '+s.name);
  if(annex()){
   const u=s.to[0];edge(u-9.6,u+9.6,-24.4,8.4);
   move(u,0);ok(blocked(u,0,6),'ceiling');
  }else edge(-14,14,-96,12);
  leaveSite();
 }
 zoneEntry='lab';move(0,-23);
 for(let x=-14;x<=14;x+=.125){
  for(const y of [0,1,3,5,7,10])if(Math.abs(x)>=5||y>=3)ok(blocked(x,-25,y),'bulkhead '+[x,y]);
 }
 ok(!blocked(0,-25,0),'passage');
 p.vz=-100;moveBody(.05);ok(p.z<-26,'passage crossing');
 for(const a of roomsAbove){
  ok(!blocked(a.x,a.z,a.h)&&blocked(a.x,a.z,a.h+.7),'lintel');
  for(const s of [-1,1])ok(blocked(a.x,a.z+s*1.4,a.h),'lab wall');
 }
 underground=true;
 for(rooms=1;rooms<=12;rooms++){move(0,221);edge(-4.54,4.54,219-rooms*6,224)}
 rooms=3;move(0,221);
 furniture.push({x:0,z:219,w:2,d:.35,h:2.8,kind:'wall',dungeon:true});
 p.vz=-100;moveBody(.05);ok(p.z>219,'dungeon construction');
 return {probes,impacts,plots:plots.length,portals:sites.length}
 }"""))
 assert not errors,errors
