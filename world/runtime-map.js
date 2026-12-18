/* BW-WORLD-03B2: region-specific atlas/minimap projection host.
 * No discovery, persistence, UI or collision state is owned here. */
'use strict';
function createRuntimeMap(projection){
 function create(opts){
  const {facilityLimits,underground,rooms,surface,annexCenter}=opts;
  const box=facilityLimits?{left:facilityLimits[0],right:facilityLimits[1],top:facilityLimits[2],bottom:facilityLimits[3]}:
   underground?{left:-5,right:5,top:219-rooms*6,bottom:225}:
   surface?projection.legacySurfaceMapBounds():
   annexCenter!=null?{left:annexCenter-10,right:annexCenter+10,top:-25,bottom:9}:
   {left:-15,right:15,top:-100,bottom:13};
  return projection.createProjection({full:opts.full,w:opts.w,h:opts.h,playerX:opts.playerX,playerZ:opts.playerZ,underground,bounds:box});
 }
 return Object.freeze({create,screenToWorld:projection.screenToWorld,inMapBounds:projection.inMapBounds});
}
module.exports={createRuntimeMap};
