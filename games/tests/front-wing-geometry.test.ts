import {test} from 'node:test';import assert from 'node:assert/strict';
import {createFrontWingSkin,createFrontWingMount,frontWingSection} from '../src/lib/front-wing-geometry.ts';
test('crescent blades taper into swept-back raised tips and form a closed silver/carbon shell',()=>{
 const mid=frontWingSection(.5),tip=frontWingSection(.995),root=frontWingSection(0);
 assert.ok(root.x<.15,'narrow central split close to the nose keel');assert.ok(mid.front-mid.back>root.front-root.back);assert.ok(tip.front-tip.back<(mid.front-mid.back)*.03);assert.ok(tip.front<mid.front-.2&&tip.rise>.08);
 for(const side of [-1,1]){
  const edges=new Map<string,number>(),geometries=[createFrontWingSkin(side),createFrontWingSkin(side,true)];
  for(const g of geometries){const p=g.attributes.position,index=g.index!;
   const key=(i:number)=>[p.getX(i),p.getY(i),p.getZ(i)].map(n=>n.toFixed(6)).join(',');
   for(let i=0;i<index.count;i+=3)for(let j=0;j<3;j++){const pair=[key(index.getX(i+j)),key(index.getX(i+(j+1)%3))].sort().join('|');edges.set(pair,(edges.get(pair)??0)+1);}
  }
  assert.ok([...edges.values()].every(count=>count===2),'upper skin, underside, root and tip caps close without holes');geometries.forEach(g=>g.dispose());
 }
});
test('the two tapered nose pylons rise steeply rather than resembling horizontal rear flaps',()=>{
 for(const side of [-1,1]){
  const g=createFrontWingMount(side),p=g.attributes.position,top:number[][]=[],bottom:number[][]=[];
  for(let i=0;i<p.count;i++){const point=[p.getX(i),p.getY(i),p.getZ(i)];if(point[1]>.235)top.push(point);if(point[1]<.079)bottom.push(point);}
  const mean=(points:number[][],axis:number)=>points.reduce((sum,p)=>sum+p[axis],0)/points.length,dy=mean(top,1)-mean(bottom,1),dx=mean(top,0)-mean(bottom,0),dz=mean(top,2)-mean(bottom,2);
  assert.ok(dy/Math.abs(dx)>1.5,'more than 56 degrees in the front view');assert.ok(dy/Math.abs(dz)>1.5,'steeply inclined in side view too');assert.ok(dy/Math.hypot(dx,dz)>1.15);g.dispose();
 }
});
