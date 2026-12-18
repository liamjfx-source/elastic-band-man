// BW-ROAD-01: actual source shader transformation + numeric contract checks.
// Not a browser, screenshot, physical-device or performance certification.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'..','source.html'),'utf8');
let checks=0;
const check=(v,m)=>{assert.ok(v,m);checks++;};
const near=(a,b,eps=1e-10)=>Math.abs(a-b)<=eps;
const start=src.indexOf('const fs='),end=src.indexOf('// BW-39:',start);
const a=src.indexOf('function bwWorldLightingFragment('),b=src.indexOf('function bwTryWorldLighting(',a);
check(start>=0&&end>start&&a>=0&&b>a,'extract real source');
const raw=deriv=>new Function('deriv',src.slice(start,end)+';return fs;')(deriv);
const transform=new Function(src.slice(a,b)+';return bwWorldLightingFragment;')();
const smooth=(lo,hi,x)=>{const t=Math.max(0,Math.min(1,(x-lo)/(hi-lo)));return t*t*(3-2*t);};
const step=(edge,x)=>x>=edge?1:0;
const old=z=>step(13,z)*step(z,84);
const street=z=>smooth(13,15,z)*(1-smooth(80,92,z));
for(const deriv of [true,false]){
 const r=raw(deriv),w=transform(r);
 check(r.includes('float street=step(13.,P.z)*step(P.z,84.);'),'shared shader fallback remains unchanged');
 check(r.includes('vec3(.54,.56,.58)'),'shared original wet material remains');
 check(w.includes('float street=road?smoothstep(13.,15.,P.z)*(1.-smoothstep(80.,92.,P.z)):step(13.,P.z)*step(P.z,84.);'),'road-only gradual falloff');
 check(w.includes('if(wet>.06&&street>0.){'),'no mid-fade reflection cutoff');
 check(w.includes('*street*wet*smoothstep(.06,.12,wet)*1.16/'),'smooth reflection threshold');
 check(w.includes('}\n    shine+=mist*wet*(.06+.39*rim);'),'sky reflection independent of street light cutoff');
 check(w.includes('albedo*=mix(vec3(.96,.99,1.03),vec3(.74,.76,.79),wet)*(.88+tex.b*.28);\n    light+=vec3(.085,.095,.105)*(1.-clamp(day,0.,1.));'),'road-only wet and night fill');
 check(w.includes('if(road){'),'road branch exists');
 check((w.match(/texture2D\(uBWStreetLookup/g)||[]).length===1,'reuse same lamp sampler function');
 check((w.match(/uniform sampler2D/g)||[]).length===(r.match(/uniform sampler2D/g)||[]).length+1,'only existing BW-39 extra sampler');
 check(w.includes('shadow=shade.a;')&&w.includes('bwContact=max('),'prior shadow/contact features retained');
 check(w.includes('if(uBWShadowFeet.w>0.'),'prior player shadow retained');
 check(w.includes('float fog=1.-exp(')&&w.includes('if(dirt){'),'fog and dirt path retained');
 check(deriv?w.includes('dFdx(P)'):!w.includes('dFdx(P)'),'both shader paths generated');
 let thrown=false;try{transform(r.replace('float street=step(13.,P.z)*step(P.z,84.);','float street=0.;'));}catch(e){thrown=true;}check(thrown,'anchor failure rather than partial shader mutation');
}
check(src.includes('roadBox(0,-.015,48,7,.06,70,[.25,.25,.24])'),'legacy road matching asphalt datum');
check(src.includes('roadBox(x,-.015,z,w,.06,d,[.25,.25,.24])'),'extension road matching asphalt datum');
check(near(48+70/2,110-54/2),'legacy and extension touch at z83');
check(near(-.015+.06/2,.015),'common top level remains below crack and marker geometry');
check(old(84)===1&&old(84.001)===0,'reproduce old hard mathematical cutoff');
check(street(13)===0&&street(15)===1&&street(80)===1&&street(92)===0,'new range endpoints');
let maxStep=0;
for(let j=0;j<=1200;j++){
 const z=80+j/100,cur=street(z),next=street(z+.01);
 check(cur>=0&&cur<=1,'bounded falloff');
 check(next<=cur+1e-12,'monotone fade');
 maxStep=Math.max(maxStep,Math.abs(next-cur));
}
check(maxStep<.0013,'no abrupt z84 lighting drop at 1cm samples');
check(Math.abs(street(84.001)-street(84))<.0002,'old seam continuous');
let reflectionMaxStep=0;
for(let j=0;j<=1000;j++){
 const wet=j/1000,next=Math.min(1,wet+.001);
 const f=w=>w*smooth(.06,.12,w);
 check(f(wet)>=0&&f(wet)<=wet+1e-12,'reflection energy bounded');
 check(f(next)>=f(wet)-1e-12,'reflection smoothly monotone');
 reflectionMaxStep=Math.max(reflectionMaxStep,f(next)-f(wet));
 for(let k=0;k<3;k++){
  const dry=[.96,.99,1.03][k],prior=[.54,.56,.58][k],now=[.74,.76,.79][k];
  const before=dry+(prior-dry)*wet,after=dry+(now-dry)*wet;
  check(after>=before-1e-12&&after<=dry+1e-12,'wet road lighter but not brighter than dry road');
 }
}
check(reflectionMaxStep<.003,'no reflection step at wet threshold');
for(let j=0;j<=100;j++){
 const day=j/100;
 for(const v of [.085,.095,.105]){
  const fill=v*(1-day);
  check(fill>=0&&fill<=v+1e-12,'bounded fill');
  check(day===1?fill===0:true,'no full-day fill');
 }
}
console.log('BW-ROAD-01: '+checks+' checks passed; maximum 1cm fade delta '+maxStep.toFixed(6)+', wetness reflection increment '+reflectionMaxStep.toFixed(6)+'. Source/numeric checks only.');
