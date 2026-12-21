// Node regression of the actual BW-39R source helpers; no save or browser access.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'..','source.html'),'utf8');
const a=src.indexOf('// BW-39: world-only lighting pilot.'),z=src.indexOf('// World-only finish.',a);
assert(a>=0&&z>a);
const warnings=[];
const {bwTryWorldLighting,bwShadowEnabled}=new Function('console',src.slice(a,z)+';return {bwTryWorldLighting,bwShadowEnabled};')({warn:(...args)=>warnings.push(args)});
const stub='uniform vec3 uEye,uPlayer;\nfloat shadow=0.;\nshadow=texture2D(shadowMap,st).a;\nmod(P.z-13.,8.)-4.\nmod(hit.y-13.,8.)-4.\nlight+=vec3(1.,.47,.16)*pool*8.6;\nvec3 R=reflect(-V,N);\nshine+=mist*wet*(.06+.39*rim);\nc*=.31+.69*smoothstep(.03,.73,min(dot(sh,sh),dot(sh2,sh2)));';
const modified=bwTryWorldLighting(stub);
assert(modified.includes('uniform vec4 uBWShadowFeet;')&&modified.includes('dot(offset,offset)<3.4')&&modified.includes('wet>.06'));
assert.equal(bwTryWorldLighting('changed shader'),'changed shader');
assert.equal(bwTryWorldLighting(stub+stub),stub+stub);assert.equal(warnings.length,2);
const v=(p={},underground=false,interior=false,blueprint=false,grip=false,bodyVisible=true,supportedHeight=0)=>bwShadowEnabled({z:30,y:0,...p},underground,interior,blueprint,grip,bodyVisible,supportedHeight);
assert(v());assert(v({y:2}));assert(!v({y:4},false,false,false,false,true,4));assert(!v({y:4.05},false,false,false,false,true,4));
assert(!v({},true));assert(!v({},false,true));assert(!v({},false,false,true));assert(!v({},false,false,false,true));assert(!v({},false,false,false,false,false));assert(!v({z:14}));assert(!v({y:-2.45}));
assert(src.includes('const originalFragment=bwCameraCutUniform===null?bwNoCameraCut(fs):fs;'));
console.log('BW-39R fallback and surface shadow eligibility passed');
