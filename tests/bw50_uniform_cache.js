const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const s=fs.readFileSync(path.join(__dirname,'..','source.html'),'utf8');
const a=s.indexOf('// BW-50: shared world uniforms'),b=s.indexOf('function createMeshyRenderer',a);
assert(a>=0&&b>a);
const helper=s.slice(a,b);
const c=s.indexOf('const shared=bwPrShared||bwReadPrShared();'),d=s.indexOf('for(let i=0;i<3;i++){gl.activeTexture',c);
assert(c>=0&&d>c);
const forwarding=s.slice(c,d);
const start=s.indexOf('bwPrShared=bwReadPrShared();try{'),end=s.indexOf('}finally{bwPrShared=null;}',start);
assert(start>=0&&end>start);
const window=s.slice(start,end);
for(const anchor of ['meshyCabin.draw','meshyPlayer.draw','bwDrawWorld','bwDrawBuildings','bwDecor','bwDrawEquipment','bwDrawAsset(bwPreview'])assert(window.includes(anchor),anchor);
const names=['uPlayer','uPlot','uWet','uEnemyFeet','grain','shadowMap','signs','soil'];
let reads=0,lookups=0,output=[],state={};
const gl={getUniformLocation:(p,n)=>(lookups++,n),getUniform:(p,n)=>(reads++,state[n]),uniform3fv:(n,v)=>output.push([n,Array.from(v)]),uniform4fv:(n,v)=>output.push([n,Array.from(v)]),uniform1i:(n,v)=>output.push([n,v])};
const locations=Object.fromEntries(names.map(n=>[n,n]));
const api=new Function('gl','pr','locations',helper+';return {draw(){'+forwarding+'},frame(fn){bwPrShared=bwReadPrShared();try{fn()}finally{bwPrShared=null;}},clear(){return bwPrShared===null}}')(gl,{},locations);
for(let i=0;i<30;i++){
 for(let j=0;j<8;j++)state[names[j]]=j<4?Array.from({length:j===0?3:4},(_,k)=>i+j+k*.1):j-4;
 output=[];const expected=names.map(n=>[n,state[n]]);
 api.frame(()=>{for(let k=0;k<37;k++)api.draw()});
 assert.deepEqual(output,Array.from({length:37},()=>expected).flat());assert.equal(reads,(i+1)*8);assert.equal(lookups,8);assert(api.clear());
}
state.uPlayer=[9,8,7];output=[];api.draw();assert.deepEqual(output[0],['uPlayer',[9,8,7]]);assert.equal(reads,248);
assert.throws(()=>api.frame(()=>{api.draw();throw Error('probe')}),/probe/);assert(api.clear());assert.equal(lookups,8);
console.log('BW-50: 30 frames x 37 draws, exact uniform forwarding; 296 -> 8 reads/frame; 8 total location lookups; fallback and exception cleanup passed.');