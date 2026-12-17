// Full-game Chromium smoke test. No npm dependencies, network calls or API keys.
const {spawn,spawnSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'../docs');
const contentType={'.html':'text/html; charset=utf-8','.js':'application/javascript','.json':'application/json','.glb':'model/gltf-binary','.jpg':'image/jpeg'};
const server=http.createServer((req,res)=>{const name=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!name.startsWith(root+path.sep)){res.writeHead(404).end();return}fs.stat(name,(e,s)=>{if(e||!s.isFile()){res.writeHead(404).end();return}res.writeHead(200,{'content-type':contentType[path.extname(name)]||'application/octet-stream','content-length':s.size});fs.createReadStream(name).pipe(res)})});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const assert=(x,m)=>{if(!x)throw Error(m)};
async function wait(fn,ms=30000){const end=Date.now()+ms;let last;while(Date.now()<end){try{last=await fn();if(last)return last}catch(e){last=e.message}await sleep(250)}throw Error('Timed out: '+String(last))}
async function run(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port;
 const chrome=['google-chrome','google-chrome-stable','chromium','chromium-browser'].find(x=>spawnSync('which',[x],{encoding:'utf8'}).status===0);
 assert(chrome,'Chromium executable not installed');const profile=fs.mkdtempSync(path.join(os.tmpdir(),'bw28-'));
 const child=spawn(chrome,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=412,850','about:blank'],{stdio:'ignore'});
 let ws;
 try{
  const debugPort=await wait(()=>{try{return Number(fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0])}catch{return 0}});
  const targets=await (await fetch('http://127.0.0.1:'+debugPort+'/json/list')).json(),target=targets.find(t=>t.type==='page');assert(target,'No browser page');
  ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
  let id=0,pending=new Map(),errors=[];
  ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const [r,j]=pending.get(m.id);pending.delete(m.id);m.error?j(Error(m.error.message)):r(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);};
  const cdp=(method,params={})=>new Promise((r,j)=>{const n=++id;pending.set(n,[r,j]);ws.send(JSON.stringify({id:n,method,params}))});
  const evaluate=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
  await cdp('Runtime.enable');await cdp('Page.enable');await cdp('Emulation.setDeviceMetricsOverride',{width:412,height:820,deviceScaleFactor:1,mobile:true});await cdp('Page.navigate',{url:'http://127.0.0.1:'+port+'/Blackwater.html?test'});
  await wait(()=>evaluate('!!window.__ebm'),90000);
  await wait(()=>evaluate('window.__ebm.modular.ready || window.__ebm.modular.error'),90000);
  const ready=await evaluate('window.__ebm.modular');assert(ready.ready,'Module loading failed: '+ready.error);assert(ready.assets.length===2,'Expected both wall models');console.log('Full game boot, shaders and both actual module textures loaded.');
  const tests=await evaluate(`(()=>{const e=window.__ebm;document.getElementById('sandbox').checked=true;document.getElementById('start').click();let checks=0;const check=(v,m)=>{if(!v)throw Error(m);checks++};check(e.state.sandbox,'sandbox mode');for(const t of [0,1,2,3]){let q=null;for(let z=24;z<110&&!q;z+=4)for(let x=-58;x<=58&&!q;x+=4){e.move(x,z+3);const candidate=buildingSpot('doorway',{x,z},t);if(!buildIssue(candidate)&&!blocked(candidate.x,candidate.z,0))q=candidate;}check(!!q,'find legal build position');check(placeBuild('doorway',{x:q.x,z:q.z},t),'place doorway');const placed=e.state.structures.at(-1),a=bwModuleFrame(placed);check(placed.kind==='doorway'&&placed.turn===t,'saved type and rotation');check(!blocked(placed.x,placed.z,0),'center opening');check(blocked(placed.x+.8*a.c,placed.z+.8*a.s,0),'solid pier');check(blocked(placed.x,placed.z,.35),'solid lintel');const saved=mesh;mesh=[];check(bwModuleWall(placed,placed.h),'textured doorway');check(mesh.length===648,'door geometry count');mesh=saved;e.state.structures.pop();}check(e.state.structures.every(q=>q.kind!=='doorway'),'isolated tests removed');const q=e.state.structures.find(q=>!q.kind&&q.mat==='stone');const saved=mesh;mesh=[];check(bwModuleWall(q,q.h),'existing wall imported mesh');check(mesh.length===522*18,'actual brick mesh triangle count');mesh=saved;saveWorld();return checks})()`);
  console.log('Browser geometry, placement and collision assertions: '+tests);
  await sleep(1000);assert(!errors.length,'Runtime errors: '+errors.slice(0,3).join(' | '));
  console.log('PASS: full game WebGL boot and modular wall/door placement checks at mobile viewport.');
 } finally {ws?.close();child.kill('SIGTERM');server.close();setTimeout(()=>{try{fs.rmSync(profile,{recursive:true,force:true})}catch{}},200).unref()}
}
run().catch(e=>{console.error(e.message);server.close();process.exitCode=1});
