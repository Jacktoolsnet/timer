import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {createRacingRibbon} from '../src/lib/racing-ribbon.ts';
import {createRacingLine} from '../src/lib/racing-line.ts';
import {createRace} from '../src/lib/race-engine.ts';
import {CIRCUIT_LENGTH,circuitFrame} from '../src/lib/circuit-course.ts';
import {circuitIdealOffset,circuitRacingPoint,circuitLineCurvature,circuitLineTargetSpeed,CIRCUIT_LINE_LIMIT} from '../src/lib/circuit-racing-path.ts';

test('closed racing ribbon shares every cross-section and closes without gaps, flips or loose rectangles',()=>{
 const count=Math.ceil(CIRCUIT_LENGTH/2),ribbon=createRacingRibbon(count),points=Array.from({length:count+1},(_,i)=>circuitRacingPoint(i/count*CIRCUIT_LENGTH));
 ribbon.update(points,true);ribbon.pace(70,points.map((_,i)=>circuitLineTargetSpeed(i/count*CIRCUIT_LENGTH)),true);
 const positions=ribbon.geometry.attributes.position.array,colors=ribbon.geometry.attributes.color.array,index=ribbon.geometry.index!;
 assert.equal(positions.length,(count+1)*6);assert.equal(index.count,count*6);
 assert.deepEqual(Array.from(positions.slice(0,6)),Array.from(positions.slice(-6)));
 assert.deepEqual(Array.from(colors.slice(0,6)),Array.from(colors.slice(-6)));
 let sign=0;
 for(let i=0;i<=count;i++){
  const a=i*6;assert.ok(Math.abs(Math.hypot(positions[a+3]-positions[a],positions[a+5]-positions[a+2])-.9)<.0001);
  assert.ok(Math.hypot((positions[a]+positions[a+3])/2-points[i].x,(positions[a+2]+positions[a+5])/2-points[i].z)<.0001);
 }
 for(let i=0;i<index.count;i+=3){
  const a=index.getX(i)*3,b=index.getX(i+1)*3,c=index.getX(i+2)*3;
  const cross=(positions[b]-positions[a])*(positions[c+2]-positions[a+2])-(positions[b+2]-positions[a+2])*(positions[c]-positions[a]);
  assert.ok(Math.abs(cross)>.01);if(!sign)sign=Math.sign(cross);assert.equal(Math.sign(cross),sign,'all triangles follow one winding, including the lap seam');
 }
 assert.ok(Array.from(positions).every(Number.isFinite));ribbon.geometry.dispose();
});

test('circuit path is periodic, smoothly bounded and bends less than the road centre',()=>{
 let center=0,line=0,maxOffset=0;
 for(let s=0;s<CIRCUIT_LENGTH;s+=2){
  const offset=circuitIdealOffset(s);assert.ok(Math.abs(offset)<=CIRCUIT_LINE_LIMIT);maxOffset=Math.max(maxOffset,Math.abs(offset));
  assert.ok(Math.abs(circuitIdealOffset(s+1)-offset)<.25,'no sudden cross-road rectangle jumps');
  center+=circuitFrame(s).curvature**2;line+=circuitLineCurvature(s)**2;
  const target=circuitLineTargetSpeed(s);assert.ok(target>0&&target<=350/3.6);assert.ok(target*target*Math.abs(circuitLineCurvature(s))<=18.2);
 }
 assert.ok(maxOffset>4);assert.ok(line<center*.9);
 for(const s of [-10,0,1,100,1900,CIRCUIT_LENGTH]){
  assert.ok(Math.abs(circuitIdealOffset(s)-circuitIdealOffset(s+CIRCUIT_LENGTH))<1e-9);
  const slope=(d:number)=>(circuitIdealOffset(d+.01)-circuitIdealOffset(d-.01))/.02;
  assert.ok(Math.abs(slope(s)-slope(s+CIRCUIT_LENGTH))<1e-8);
 }
});

test('endless line is a continuous indexed ribbon anchored to the same world path in all biomes',()=>{
 const race=createRace(),line=createRacingLine(new Scene());
 for(const distance of [0,640,1200,4100,4300,9600,100000000]){
  race.distance=distance;race.speed=70;line.update(race,true);
  const geometry=line.mesh.geometry,p=geometry.attributes.position;
  assert.ok(geometry.index);assert.equal(p.count,430);assert.ok(Array.from(p.array).every(Number.isFinite));
  for(let i=0;i<p.count-2;i+=2){
   assert.ok(p.getZ(i+2)>p.getZ(i));
   assert.ok(Math.abs(Math.hypot(p.getX(i+1)-p.getX(i),p.getZ(i+1)-p.getZ(i))-.9)<.0001);
  }
  const previous=Array.from(p.array);line.update(race,true);assert.deepEqual(Array.from(p.array),previous);
 }
 line.update(race,false);assert.equal(line.mesh.visible,false);
});

test('ribbon colours interpolate at shared boundaries and retain blue/green/red pace feedback',()=>{
 const ribbon=createRacingRibbon(2);ribbon.update([{x:0,y:0,z:0},{x:0,y:0,z:2},{x:0,y:0,z:4}]);ribbon.pace(50,[100,50,25]);
 const c=ribbon.geometry.attributes.color;
 // Colours are linear RGB; compare the three distinct channels, not CSS byte values.
 assert.ok(c.getZ(0)>c.getX(0));assert.ok(c.getY(2)>c.getX(2));assert.ok(c.getX(4)>c.getY(4));
 for(let i=0;i<6;i+=2)assert.deepEqual([c.getX(i),c.getY(i),c.getZ(i)],[c.getX(i+1),c.getY(i+1),c.getZ(i+1)]);
 assert.throws(()=>ribbon.update([{x:0,y:0,z:0}]));
});
