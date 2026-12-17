const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'../construction/render.js'),'utf8'),pieces=fs.readFileSync(path.join(__dirname,'../construction/pieces.js'),'utf8');
const cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i);return s.slice(i,j)};
const code=cut(pieces,'function bwModuleFrame','function bwDoorBlocked')+cut(src,'function bwModuleUV','function bwModuleVertex')+cut(src,'function bwModuleDoor','async function bwModuleBitmap')+cut(src,'function bwModuleGutter','async function bwInitModules');
let vertices=[];
const api=new Function('bwModuleVertex',code+';return {bwModuleUV,bwModuleDoor,bwModuleGutter,bwDoorSegments}')( (q,a,u,y,v,tu,tv,tile)=>vertices.push({u,y,v,tu,tv,tile,x:q.x+a.c*u-a.s*v,z:q.z+a.s*u+a.c*v}));
let n=0;function check(v,m){assert(v,m);n++}const close=(a,b)=>Math.abs(a-b)<1e-8;
for(let tile=0;tile<4;tile++){
 const x=tile%2*512,y=Math.floor(tile/2)*512;
 for(const u of [-1,0,.1,.5,.9,1,2])for(const v of [-1,0,.5,1,2]){
 const p=api.bwModuleUV(tile,u,v);check(p[0]*1024>=x+2.5&&p[0]*1024<=x+509.5&&p[1]*1024>=y+2.5&&p[1]*1024<=y+509.5,'tile bounds');}
 const p=api.bwModuleUV(tile,0,1);check(close(p[0]*1024,x+2.5)&&close(p[1]*1024,y+509.5),'texel centres');
 const calls=[],canvas={};api.bwModuleGutter({drawImage:(...a)=>calls.push(a)},canvas,x,y);check(calls.length===8,'four edges and four corners');
 const hits=new Uint8Array(512*512);
 for(const [c,sx,sy,sw,sh,dx,dy,dw,dh] of calls){
 check(c===canvas&&sx>=x+2&&sx+sw<=x+510&&sy>=y+2&&sy+sh<=y+510,'copy source is content');
 check(dx>=x&&dy>=y&&dx+dw<=x+512&&dy+dh<=y+512,'copy within own tile');
 for(let yy=dy-y;yy<dy-y+dh;yy++)for(let xx=dx-x;xx<dx-x+dw;xx++)hits[yy*512+xx]++;
 }
 check(hits.every((v,i)=>{const xx=i%512,yy=Math.floor(i/512);return v===((xx<2||xx>=510||yy<2||yy>=510)?1:0)}),'exactly all gutter pixels, no content overwritten');
}
for(const turn of [0,1,2,3])for(const damage of [1,2,3]){
 const q={x:10,z:20,h:2.8,turn,w:turn%2?.35:2,d:turn%2?2:.35,n:damage},h=q.h*damage/3;
 vertices=[];check(api.bwModuleDoor(q,h),'door rendered');check(vertices.length===api.bwDoorSegments(q,h).length*36,'same triangle count');
 for(const v of vertices){check(v.tu>=-1e-8&&v.tu<=1+1e-8&&v.tv>=-1e-8&&v.tv<=1+1e-8&&v.tile===2,'door UV valid');
 if(close(v.v,-.175))check(close(v.tu,v.u/2.8+.5),'front reveal seam continuous');
 check(!(Math.abs(v.u)<.55-1e-8&&v.y<Math.min(2.2,h)-1e-8),'opening vertices clear');
 }
 if(damage===3){const front=vertices.find(v=>close(v.v,-.175)&&close(v.u,1)&&close(v.y,0)&&close(v.tv,1));
 const upper=vertices.find(v=>close(v.v,-.175)&&close(v.u,1)&&close(v.y,2.8)&&close(v.tv,0));
 check(front&&upper&&close((front.tv-upper.tv)/2.8,1/2.8),'vertical/horizontal texture scale equal');}
}
check(src.includes('bwModuleGutter(ctx,canvas,x,y);'),'actual atlas init calls gutter');
console.log('BW-51:',n,'focused UV/gutter/doorway geometry assertions passed (mock canvas, real doorway segments).');