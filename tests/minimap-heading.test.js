'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'../source.html'),'utf8'),moduleCode=fs.readFileSync(path.join(__dirname,'../progression/map.js'),'utf8');
const begin=src.indexOf('function bwRadarPoint('),end=src.indexOf('function plotMap(full){',begin);
const point=new Function(src.slice(begin,end)+'\nreturn bwRadarPoint;')();
let count=0;
function near(a,b){assert.ok(Math.abs(a-b)<1e-8,a+' != '+b);count++}
for(let i=0;i<128;i++){
 const h=i*Math.PI/64,cx=-120,cz=97,w=126,hgt=126,scale=3.5;
 const forward=point(cx+10*Math.sin(h),cz-10*Math.cos(h),cx,cz,scale,w,hgt,h);
 near(forward.x,w/2);near(forward.y,hgt/2-35);
 const right=point(cx+10*Math.cos(h),cz+10*Math.sin(h),cx,cz,scale,w,hgt,h);
 near(right.x,w/2+35);near(right.y,hgt/2);
 const north=point(cx,cz-10,cx,cz,scale,w,hgt,h);
 near(north.x,w/2-35*Math.sin(h));near(north.y,hgt/2-35*Math.cos(h));
 const center=point(cx,cz,cx,cz,scale,w,hgt,h);near(center.x,w/2);near(center.y,hgt/2);
}
const a=point(15,47,0,30,2,640,480,0);near(a.x,350);near(a.y,274);
const calls=[];const g=new Proxy({}, {get(_,k){return (...args)=>calls.push([k,...args])},set(){return true}});
const contacts=new Function(moduleCode+'\nreturn storyMapContacts;')();
const target={id:'a',x:100,z:0,name:'test'},player={x:0,z:0};
contacts(g,x=>63+x,z=>63+z,126,126,false,player,[],target,null,()=>{},(x,z)=>point(x,z,0,0,1,126,126,Math.PI/2));
const line=calls.find(c=>c[0]==='lineTo');near(line[1],63);near(line[2],13);
const trans=calls.find(c=>c[0]==='translate');near(trans[1],63);near(trans[2],13);
assert.ok(src.includes('g.rotate(-heading)')&&src.includes('g.rotate(full?yaw:0)'));count++;
assert.ok(src.includes('const heading=full?0:Number.isFinite(p.face)?p.face:yaw;'));count++;
console.log('Heading-up minimap: '+count+' checks passed');
