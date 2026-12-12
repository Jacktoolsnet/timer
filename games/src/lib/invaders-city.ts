import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {STATION_RADIUS,ORBIT_RADIUS,newInvaders,type InvadersRun} from './invaders-engine.ts';
const R=STATION_RADIUS;
const normal=(theta:number,phi:number)=>new T.Vector3(-Math.sin(theta)*Math.cos(phi),Math.cos(theta),Math.sin(theta)*Math.sin(phi));
const latitude=[Math.PI*.25,Math.PI*.5,Math.PI*.75];
/** A spherical city. Static districts are batched; traffic and defence are simulation-clock driven. */
export function createInvadersCity(scene:T.Scene,textures:T.Texture[]){
 const city=new T.Group();scene.add(city);
 const metal=new T.MeshStandardMaterial({color:'#8298ab',metalness:.65,roughness:.5}),asphalt=new T.MeshStandardMaterial({color:'#101f2d',roughness:.95,metalness:.1});
 const cyan=new T.MeshBasicMaterial({color:'#64dfe9',toneMapped:false}),warm=new T.MeshBasicMaterial({color:'#ffd68c',toneMapped:false}),green=new T.MeshStandardMaterial({color:'#27665c',roughness:1});
 const mesh=(g:T.BufferGeometry,m:T.Material,parent:T.Object3D=city)=>{const o=new T.Mesh(g,m);parent.add(o);return o;};
 let seed=87315;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const windowCanvas=document.createElement('canvas');windowCanvas.width=128;windowCanvas.height=256;const wc=windowCanvas.getContext('2d')!;
 wc.fillStyle='#192e43';wc.fillRect(0,0,128,256);for(let y=8;y<256;y+=16)for(let x=8;x<128;x+=22){wc.fillStyle=random()>.22?(random()>.5?'#80b7c8':'#d6bd8b'):'#1b3347';wc.fillRect(x,y,10,7);}
 const windows=new T.CanvasTexture(windowCanvas);windows.colorSpace=T.SRGBColorSpace;textures.push(windows);
 const facade=new T.MeshStandardMaterial({map:windows,emissiveMap:windows,emissive:'#87cee6',emissiveIntensity:.7,roughness:.38,metalness:.7});
 const parkCenters=Array.from({length:18},(_,i)=>{const theta=[.4,1.16,2.0][i%3],phi=(Math.floor(i/3)+.5)*Math.PI/3+.12;return normal(theta,phi);});
 const turretLayout=newInvaders().turrets;
 function roadDistance(n:T.Vector3){const theta=Math.acos(n.y),phi=Math.atan2(n.z,-n.x);let distance=Math.min(...latitude.map(t=>Math.abs(theta-t)))*R;for(let i=0;i<8;i++){const a=i*Math.PI/4;distance=Math.min(distance,Math.abs(Math.sin(phi-a))*Math.sin(theta)*R);}return distance;}
 const buildings:{n:T.Vector3;w:number;d:number;h:number}[]=[];
 for(let i=0;i<960;i++){
  const y=1-2*(i+.5)/960,a=i*2.399963,n=new T.Vector3(Math.cos(a)*Math.sqrt(1-y*y),y,Math.sin(a)*Math.sqrt(1-y*y));
  if(roadDistance(n)<1.9||parkCenters.some(p=>p.dot(n)>.994)||turretLayout.some(t=>n.dot(new T.Vector3(t.n.x,t.n.y,t.n.z))>.995))continue;
  const h=.7+random()**1.4*5.7;buildings.push({n,w:.8+random()*1.25,d:.8+random()*1.25,h});
 }
 const towers=new T.InstancedMesh(new T.BoxGeometry(1,1,1),facade,buildings.length),roofs=new T.InstancedMesh(new T.BoxGeometry(1,.045,1),cyan,buildings.length),edges=new T.InstancedMesh(new T.BoxGeometry(.035,1,.035),cyan,buildings.length*2);
 city.add(towers,roofs,edges);const dummy=new T.Object3D(),up=new T.Vector3(0,1,0),color=new T.Color();let edgeCount=0;
 buildings.forEach((b,i)=>{
  dummy.position.copy(b.n).multiplyScalar(R+b.h/2);dummy.quaternion.setFromUnitVectors(up,b.n);dummy.rotateY(i*.7);dummy.scale.set(b.w,b.h,b.d);dummy.updateMatrix();towers.setMatrixAt(i,dummy.matrix);towers.setColorAt(i,color.set(i%4?'#a1bbd1':'#c3b4a1'));
  dummy.position.copy(b.n).multiplyScalar(R+b.h+.06);dummy.scale.set(b.w,1,b.d);dummy.updateMatrix();roofs.setMatrixAt(i,dummy.matrix);roofs.setColorAt(i,color.set(i%4?'#73dce5':'#ffd18e'));
  if(b.h>3.5)for(const side of [-1,1]){const offset=new T.Vector3(side*b.w*.505,b.h/2,side*b.d*.505).applyQuaternion(dummy.quaternion);dummy.position.copy(b.n).multiplyScalar(R).add(offset);dummy.scale.set(1,b.h,1);dummy.updateMatrix();edges.setMatrixAt(edgeCount++,dummy.matrix);}
 });edges.count=edgeCount;
 // Projected road ribbons conform to the hull rather than floating tangent to it.
 const roadGeometries:T.BufferGeometry[]=[],curbPositions:number[]=[],lanePositions:number[]=[];
 function road(path:(t:number,offset:number)=>T.Vector3){
  const positions:number[]=[],indices:number[]=[],segments=180,width=.018;
  for(let i=0;i<=segments;i++)for(const side of [-1,1]){const p=path(i/segments,side*width).multiplyScalar(R+.07);positions.push(p.x,p.y,p.z);}
  for(let i=0;i<segments;i++){const k=i*2;indices.push(k,k+1,k+2,k+1,k+3,k+2);for(const side of [-1,1]){const a=path(i/segments,side*(width+.002)).multiplyScalar(R+.11),b=path((i+1)/segments,side*(width+.002)).multiplyScalar(R+.11);curbPositions.push(...a.toArray(),...b.toArray());}if(i%3===0){const a=path(i/segments,0).multiplyScalar(R+.085),b=path((i+.55)/segments,0).multiplyScalar(R+.085);lanePositions.push(...a.toArray(),...b.toArray());}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();roadGeometries.push(g);
 }
 for(const theta of latitude)road((t,offset)=>normal(theta+offset,t*Math.PI*2));
 for(let i=0;i<4;i++)road((t,offset)=>{const theta=t*Math.PI*2,phi=i*Math.PI/4;return normal(theta,phi+offset/Math.max(.15,Math.abs(Math.sin(theta))));});
 // Ribbons use a double-sided surface so changing polar winding never creates road gaps.
 asphalt.side=T.DoubleSide;const roads=mergeGeometries(roadGeometries);if(roads)mesh(roads,asphalt);for(const g of roadGeometries)g.dispose();
 for(const [positions,m] of [[curbPositions,new T.LineBasicMaterial({color:'#48a3af',transparent:true,opacity:.65})],[lanePositions,new T.LineBasicMaterial({color:'#d2ceae'})]] as const){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));city.add(new T.LineSegments(g,m));}
 // Biodomes, planted recreation decks and oval sports arenas in the spaces between roads.
 const glass=new T.MeshStandardMaterial({color:'#5db6c8',transparent:true,opacity:.25,roughness:.25,metalness:.25,depthWrite:false});
 parkCenters.forEach((n,i)=>{
  const district=new T.Group();district.position.copy(n).multiplyScalar(R+.12);district.quaternion.setFromUnitVectors(up,n);city.add(district);
  const lawn=mesh(new T.CircleGeometry(3.1,28),green,district);lawn.rotation.x=-Math.PI/2;
  const walkway=mesh(new T.TorusGeometry(2.8,.07,5,36),warm,district);walkway.rotation.x=Math.PI/2;walkway.position.y=.08;
  if(i%3===0){
   const dome=mesh(new T.SphereGeometry(1.65,20,12,0,Math.PI*2,0,Math.PI/2),glass,district);dome.position.y=.12;
   for(let j=0;j<3;j++){const arch=mesh(new T.TorusGeometry(1.67,.035,5,24,Math.PI),metal,district);arch.rotation.y=j*Math.PI/3;arch.position.y=.12;}
   for(let j=0;j<7;j++){const shrub=mesh(new T.IcosahedronGeometry(.35,1),green,district);shrub.position.set(Math.sin(j*2.4)*1.15,.42,Math.cos(j*2.4)*1.15);}
  }else if(i%3===1){
   const court=mesh(new T.BoxGeometry(2.5,.08,1.35),green,district);court.position.y=.15;
   for(const radius of [1.65,1.95]){const seats=mesh(new T.TorusGeometry(radius,.16,5,32),metal,district);seats.rotation.x=Math.PI/2;seats.scale.x=1.2;seats.position.y=.28;}
   const marks=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(2.25,.04,1.18)),new T.LineBasicMaterial({color:'#b9e2c6'}));marks.position.y=.21;district.add(marks);
  }else {
   const pool=mesh(new T.CircleGeometry(1.4,28),new T.MeshStandardMaterial({color:'#237c9a',emissive:'#154c64',emissiveIntensity:.35,roughness:.22}),district);pool.rotation.x=-Math.PI/2;pool.position.y=.06;
   for(let j=0;j<8;j++){const pergola=mesh(new T.CylinderGeometry(.07,.1,.7,6),metal,district);pergola.position.set(Math.sin(j*Math.PI/4)*2.1,.35,Math.cos(j*Math.PI/4)*2.1);}
  }
 });
 // Bake recreation structures by material; translucent domes keep individual sorting.
 city.updateMatrixWorld(true);const batches=new Map<T.Material,T.Mesh[]>();city.traverse(o=>{if(o instanceof T.Mesh&&!(o instanceof T.InstancedMesh)&&!Array.isArray(o.material)&&!o.material.transparent){const list=batches.get(o.material)??[];list.push(o);batches.set(o.material,list);}});
 for(const [m,objects] of batches){if(objects.length<2)continue;const parts=objects.map(o=>{let g=o.geometry.clone();if(g.index){const expanded=g.toNonIndexed();g.dispose();g=expanded;}return g.applyMatrix4(o.matrixWorld);});const merged=mergeGeometries(parts);if(merged){for(const o of objects){o.removeFromParent();o.geometry.dispose();}mesh(merged,m);}for(const g of parts)g.dispose();}
 // Tiny civilian traffic is decorative and uses no collision/targeting budget.
 const count=56,traffic=new T.InstancedMesh(new T.BoxGeometry(.5,.23,.95),metal,count),headlights=new T.InstancedMesh(new T.BoxGeometry(.36,.055,.05),warm,count),tails=new T.InstancedMesh(new T.BoxGeometry(.32,.055,.05),new T.MeshBasicMaterial({color:'#fa657c',toneMapped:false}),count);scene.add(traffic,headlights,tails);for(const o of [traffic,headlights,tails]){o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.frustumCulled=false;}
 for(let i=0;i<count;i++)traffic.setColorAt(i,color.set(['#82dce5','#d497bc','#d5d9c6','#9eaed5'][i%4]));
 const gunMetal=new T.MeshStandardMaterial({color:'#abbec7',metalness:.7,roughness:.4}),gunDark=new T.MeshStandardMaterial({color:'#20344b',metalness:.5,roughness:.6}),gunGlow=new T.MeshBasicMaterial({color:'#a2ffc3',toneMapped:false});
 const guns=turretLayout.map(t=>{
  const n=new T.Vector3(t.n.x,t.n.y,t.n.z),base=mesh(new T.CylinderGeometry(.9,1.35,.8,12),gunMetal);base.position.copy(n).multiplyScalar(R+.4);base.quaternion.setFromUnitVectors(up,n);
  const collar=mesh(new T.SphereGeometry(.7,12,8),gunDark);collar.position.copy(n).multiplyScalar(R+1.25);
  const root=new T.Group();root.position.set(t.p.x,t.p.y,t.p.z);scene.add(root);mesh(new T.BoxGeometry(1.1,.55,1.35),gunMetal,root);
  for(const side of [-1,1]){const barrel=mesh(new T.CylinderGeometry(.11,.15,1.7,8),gunDark,root);barrel.rotation.x=Math.PI/2;barrel.position.set(side*.4,0,.9);const ring=mesh(new T.TorusGeometry(.13,.03,5,10),gunGlow,root);ring.position.set(side*.4,0,1.73);}
  const flash=mesh(new T.SphereGeometry(.3,8,6),gunGlow,root);flash.position.z=1.8;return {root,flash,base,collar};
 });
 const origin=new T.Vector3(),trafficLook=new T.Matrix4(),lightMatrix=new T.Matrix4(),headOffset=new T.Matrix4().makeTranslation(0,.01,-.49),tailOffset=new T.Matrix4().makeTranslation(0,.01,.49),gunTarget=new T.Vector3();
 let lastTime=NaN;
 function draw(s:InvadersRun,reduced:boolean){
  if(s.time!==lastTime){lastTime=s.time;for(let i=0;i<count;i++){
   const lane=i%2?1:-1,t=i*2.399963+s.time*.035*lane;
   const path=(a:number)=>i%7<3?normal(latitude[i%7]+lane*.008,a):normal(a,(i%7-3)*Math.PI/4+lane*.009);
   const n=path(t),ahead=path(t+.002*lane),direction=ahead.sub(n).normalize();dummy.position.copy(n).multiplyScalar(R+.27);dummy.quaternion.setFromRotationMatrix(trafficLook.lookAt(origin,direction,n));dummy.scale.set(1,1,1);dummy.updateMatrix();traffic.setMatrixAt(i,dummy.matrix);
   headlights.setMatrixAt(i,lightMatrix.multiplyMatrices(dummy.matrix,headOffset));tails.setMatrixAt(i,lightMatrix.multiplyMatrices(dummy.matrix,tailOffset));
  }for(const o of [traffic,headlights,tails])o.instanceMatrix.needsUpdate=true;}
  for(let i=0;i<guns.length;i++){const t=s.turrets[i],o=guns[i];if(!t){o.root.visible=o.base.visible=o.collar.visible=false;continue;}o.root.visible=o.base.visible=o.collar.visible=true;o.root.lookAt(gunTarget.set(t.p.x+t.aim.x,t.p.y+t.aim.y,t.p.z+t.aim.z));o.flash.visible=t.flash>0&&!reduced;o.flash.scale.setScalar(Math.max(.01,t.flash/.12));}
 }
 return {draw,buildingCount:buildings.length,maxBuildingRadius:R+6.5,orbitRadius:ORBIT_RADIUS};
}
