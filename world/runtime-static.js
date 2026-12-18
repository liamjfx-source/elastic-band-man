/* BW-WORLD-03B1: static collision bridge. Region keys are selected by
 * current gameplay context, never by the queried point alone. Existing exact
 * rectangle/height tests remain the authority. No save or physics changes. */
'use strict';
function createStaticCollisionHost(spatial, regions) {
  const ns = regions.REGION_NAMESPACES, pad = .31;
  const r = ns.annex.relative;
  const bounds = {
    surface: [ns.surface.liveBounds],
    lab: [ns.lab.bounds],
    annex: ns.annex.centers.map(x=>({xMin:x+r.xMin,xMax:x+r.xMax,zMin:r.zMin,zMax:r.zMax}))
  };
  const valid = b=>b && [b.x,b.z,b.w,b.d,b.h].every(Number.isFinite) && b.w>=0 && b.d>=0;
  const inRect=(x,z,b)=>x>=b.xMin&&x<=b.xMax&&z>=b.zMin&&z<=b.zMax;
  function overlaps(b,a) {
    return b.x+b.w/2+pad>=a.xMin && b.x-b.w/2-pad<=a.xMax &&
           b.z+b.d/2+pad>=a.zMin && b.z-b.d/2-pad<=a.zMax;
  }
  let source=null, length=-1, index=null;
  function invalidate(){source=null;length=-1;index=null;}
  function build(blocks) {
    source=blocks;length=blocks.length;index=null;
    if (!blocks.every(valid)) return;
    const next=spatial.createSpatialIndex();
    for (let i=0;i<blocks.length;i++) {
      const b=blocks[i],radius=Math.hypot(b.w/2+pad,b.d/2+pad)+1e-8;
      for (const region of Object.keys(bounds)) {
        // A legacy collider crossing a boundary is registered in both
        // affected regions, not dropped based on its centre.
        if(bounds[region].some(a=>overlaps(b,a)))
          next.insert({id:region+':block:'+i,region,x:b.x,z:b.z,radius,meta:b});
      }
    }
    index=next;
  }
  function blocked(blocks,region,x,z,y,inside) {
    const exact=b=>inside(b,x,z,pad)&&y<b.h-.05;
    const rects=Object.prototype.hasOwnProperty.call(bounds,region)?bounds[region]:null;
    // Fallback on unexpected/out-of-bounds context. Training and dungeon
    // have their own collision routes and never call this host.
    if (!rects || !rects.some(a=>inRect(x,z,a))) return blocks.some(exact);
    if(source!==blocks||length!==blocks.length) {
      try{build(blocks);}catch(e){index=null;}
    }
    if(!index)return blocks.some(exact);
    return index.queryRadius(region,x,z,0).some(e=>exact(e.meta));
  }
  return Object.freeze({blocked,invalidate,stats:()=>index?index.operationCounts():null});
}
module.exports={createStaticCollisionHost};
