import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {createInvaderModels,INVADER_DESIGNS} from '../src/lib/classic-invader-models.ts';
const signature=(g:T.BufferGeometry)=>createHash('sha256').update(Buffer.from(g.getAttribute('position').array.buffer)).digest('hex');

test('four original alien castes and a distinct carrier use four opaque batches with bounded solid detail',()=>{
 const models=createInvaderModels(),scene=new T.Scene(),signatures=new Set<string>();
 assert.equal(new Set(INVADER_DESIGNS.map(d=>d.id)).size,6);
 for(let i=0;i<5;i++){
  const model=models.create(scene,i);assert.equal(model.group.children.length,4);assert.equal(model.group.userData.kind,INVADER_DESIGNS[i].id);assert.equal(model.group.userData.underside,true);
  const armour=model.group.getObjectByName('carapace-armour') as T.Mesh;signatures.add(signature(armour.geometry));
  const bounds=new T.Box3().setFromObject(model.group),size=bounds.getSize(new T.Vector3());assert.ok(size.x<3.1&&size.z<3.3&&size.y>2,'detail stays inside the original visual envelope');
  let vertices=0;model.group.traverse(o=>{if(o instanceof T.Mesh){vertices+=o.geometry.getAttribute('position').count;const material=o.material as T.Material;assert.equal(material.transparent,false);assert.equal(material.depthWrite,true);assert.ok(Array.from(o.geometry.getAttribute('position').array).every(Number.isFinite));}});assert.ok(vertices>2500&&vertices<12000,'solid detail stays within the shared rendering budget');
 }assert.equal(signatures.size,5,'these are different geometries, not just colour swaps');assert.equal(models.resources.geometries.length,24);assert.equal(models.resources.materials.length,25);
});
test('columns and both views reuse shared assets and switching castes does not allocate new geometry',()=>{
 const models=createInvaderModels(),parent=new T.Group(),a=models.create(parent,3),b=models.create(parent,3),c=models.create(parent,0);
 for(let i=0;i<4;i++){assert.equal((a.group.children[i] as T.Mesh).geometry,(b.group.children[i] as T.Mesh).geometry);assert.equal((a.group.children[i] as T.Mesh).material,(b.group.children[i] as T.Mesh).material);}
 a.setVariant(0);for(let i=0;i<4;i++)assert.equal((a.group.children[i] as T.Mesh).geometry,(c.group.children[i] as T.Mesh).geometry);assert.equal(a.group.userData.kind,'overseer');assert.equal(b.group.userData.kind,'scarab');
});
test('the slanted alien sensor lenses actually face the gunner beneath every caste',()=>{
 const models=createInvaderModels(),scene=new T.Scene();
 for(let i=0;i<5;i++){
  const model=models.create(scene,i);scene.updateMatrixWorld(true);
  for(const side of [-1,1]){const eye=new T.Vector3(side*.42,1.27,-.42),camera=new T.Vector3(0,12,0),ray=new T.Raycaster(camera,eye.clone().sub(camera).normalize()),hit=ray.intersectObject(model.group,true)[0];assert.equal(hit.object.name,'invader-sensors','the luminous face must not be hidden on the upper side or behind its socket');}
 }
});
test('energy channels breathe gently without changing geometry, while reduced motion keeps their light steady',()=>{
 const models=createInvaderModels(),model=models.create(new T.Group(),3),energy=(model.group.getObjectByName('energy-channels') as T.Mesh).material as T.MeshBasicMaterial,before=models.resources.geometries.map(signature);
 models.animate(0);const first=energy.color.clone();models.animate(2);assert.notDeepEqual(energy.color,first);for(const n of energy.color.toArray())assert.ok(n>=0&&n<=1);
 models.animate(0,true);const fixed=energy.color.clone();models.animate(100,true);assert.deepEqual(energy.color,fixed);assert.deepEqual(models.resources.geometries.map(signature),before);
});


test('charging and broken armour use cached per-ship states, never recolouring other ships',()=>{
 const models=createInvaderModels(),parent=new T.Group(),a=models.create(parent,2),b=models.create(parent,2);
 const energy=(model:typeof a)=>(model.group.getObjectByName('energy-channels') as T.Mesh).material;
 const base=energy(b),geometries=models.resources.geometries.length,materials=models.resources.materials.length;
 a.setBattleState(1,.7);assert.notEqual(energy(a),base);assert.equal(energy(b),base);assert.equal(a.group.userData.charging,true);
 a.setBattleState(1,0);assert.equal(energy(a),base);assert.equal(a.group.userData.charging,false);
 a.setVariant(0);b.setVariant(0);a.setBattleState(1);b.setBattleState(2);
 assert.notEqual((a.group.getObjectByName('carapace-armour') as T.Mesh).material,(b.group.getObjectByName('carapace-armour') as T.Mesh).material);
 assert.equal(a.group.userData.armourBroken,true);assert.equal(b.group.userData.armourBroken,false);
 assert.equal(models.resources.geometries.length,geometries);assert.equal(models.resources.materials.length,materials);
});


test('armour and heavy guns have recognisably different opaque outlines, independent of colour',()=>{
 const models=createInvaderModels(),scene=new T.Scene();
 const outlines=[0,1,2,3].map(index=>{
  const model=models.create(scene,index);scene.updateMatrixWorld(true);
  const mask:boolean[]=[];
  for(let z=-1.5;z<=1.5;z+=.075)for(let x=-1.5;x<=1.5;x+=.075){
   const ray=new T.Raycaster(new T.Vector3(x,10,z),new T.Vector3(0,-1,0));
   mask.push(ray.intersectObject(model.group,true).length>0);
  }
  scene.remove(model.group);return mask;
 });
 for(const role of [0,2])for(const other of [0,1,2,3].filter(i=>i!==role)){
  const union=outlines[role].filter((v,i)=>v||outlines[other][i]).length;
  const difference=outlines[role].filter((v,i)=>v!==outlines[other][i]).length;
  assert.ok(difference/union>.12,'armoured shield and twin-pod gunner must not reuse a scout silhouette');
 }
});
