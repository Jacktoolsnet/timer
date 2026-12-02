import * as THREE from 'three';

/** Collapsed section tips and cancelling surface normals can leave zero-length
 * vertex normals. normalize(0) is undefined in GLSL. Repair only invalid normals
 * from a real adjacent face, preserving positions, topology and semantic ranges. */
export function repairInvalidNormals(geometry:THREE.BufferGeometry){
 const position=geometry.getAttribute('position'),normal=geometry.getAttribute('normal');
 if(!position||!normal)return 0;
 const invalid=new Set<number>();
 for(let i=0;i<normal.count;i++){
  const length=Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i));
  if(!Number.isFinite(length)||length<1e-8)invalid.add(i);
 }
 const count=invalid.size;if(!count)return 0;
 const index=geometry.index,a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),face=new THREE.Vector3();
 const length=index?.count??position.count;
 for(let i=0;i+2<length&&invalid.size;i+=3){
  const ids=index?[index.getX(i),index.getX(i+1),index.getX(i+2)]:[i,i+1,i+2];
  if(!ids.some(id=>invalid.has(id)))continue;
  a.fromBufferAttribute(position,ids[0]);b.fromBufferAttribute(position,ids[1]);c.fromBufferAttribute(position,ids[2]);
  face.crossVectors(b.sub(a),c.sub(a));const magnitude=face.length();
  if(!Number.isFinite(magnitude)||magnitude<1e-12)continue;
  face.divideScalar(magnitude);
  for(const id of ids)if(invalid.delete(id))normal.setXYZ(id,face.x,face.y,face.z);
 }
 // Vertices used exclusively by collapsed triangles never rasterize, but still
 // need a finite nonzero fallback if a driver evaluates their vertex shader.
 for(const id of invalid)normal.setXYZ(id,0,1,0);
 normal.needsUpdate=true;return count;
}
