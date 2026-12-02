import {test} from 'node:test';import assert from 'node:assert/strict';
import {smoothBodySections,createBodyInlayGeometry,BODY_INLAY_CLEARANCE} from '../src/lib/body-inlay.ts';
test('body and inlay share a smooth shape-preserving loft without overshooting its control sections',()=>{
 const sections=[[-1.62,.1,.79,.19,.4],[-1.06,.16,.96,.16,.49],[-.65,.24,.85,.14,.59],[-.15,.21,.65,.14,.63],[.35,.19,.6,.17,.56],[.64,.12,.54,.2,.48]],before=structuredClone(sections),rows=smoothBodySections(sections);
 assert.equal(rows.length,31);assert.deepEqual(sections,before);
 for(let i=0;i<sections.length-1;i++){
  assert.deepEqual(rows[i*6],sections[i]);
  for(let j=0;j<6;j++)for(let col=0;col<5;col++)assert.ok(rows[i*6+j][col]>=Math.min(sections[i][col],sections[i+1][col])-1e-10&&rows[i*6+j][col]<=Math.max(sections[i][col],sections[i+1][col])+1e-10);
 }
 assert.deepEqual(rows.at(-1),sections.at(-1));
});
test('both mirrored inlays wrap the upper chamfer and face upward, rather than disappearing from side views',()=>{
 for(const side of [-1,1]){
  const sections=smoothBodySections([[0,.2,.7,.2,side*.5],[1,.3,.9,.3,side*.6],[2,.2,.8,.2,side*.5]]),geometry=createBodyInlayGeometry(sections,side),p=geometry.attributes.position,n=geometry.attributes.normal;
  let wrapped=false;
  for(let i=0;i<p.count;i++){
   assert.ok(Number.isFinite(p.getX(i))&&Number.isFinite(p.getY(i)));assert.ok(n.getY(i)>0);
   if(Math.abs(p.getZ(i))<1e-6&&side*(p.getX(i)-side*.5)>.2*.78+.001)wrapped=true;
  }
  assert.ok(wrapped,'light extends onto the side-facing chamfer');assert.equal(BODY_INLAY_CLEARANCE,.0015);geometry.dispose();
 }
});
