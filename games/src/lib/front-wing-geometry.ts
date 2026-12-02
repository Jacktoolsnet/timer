import {BufferGeometry,Float32BufferAttribute,Shape,ExtrudeGeometry} from 'three';
const SPANS=40,CHORDS=8,END=.995;
/** +Z is forward. Swept, crescent-shaped halves with narrowing, raised tips. */
export function frontWingSection(t:number){
 const x=.12+1.22*t,bezier=(a:number,b:number,c:number,d:number)=>(1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d;
 return {x,front:bezier(.15,.30,.28,-.06),back:bezier(-.28,-.34,-.25,-.06),rise:.09*Math.min(1,Math.max(0,(x-.85)/.49))**2,thickness:.043*(1-.85*t*t)};
}
function surface(side:number,t:number,q:number,lower=false){
 const s=frontWingSection(t),chord=s.front-s.back;
 return [side*s.x,.085+s.rise+(-.020*q+.018*Math.sin(Math.PI*q))*Math.min(1,chord/.12)-(lower?s.thickness:0),s.front-q*chord];
}
/** Closed assembly split by material: silver upper skin/edges, carbon underside.
 * Chordwise rows avoid the large, visibly faceted triangles of an extrusion. */
export function createFrontWingSkin(side:number,lower=false){
 const p:number[]=[],uv:number[]=[],indices:number[]=[],row=CHORDS+1,layer=(SPANS+1)*row;
 for(const bottom of [false,true])for(let i=0;i<=SPANS;i++)for(let j=0;j<=CHORDS;j++){p.push(...surface(side,i/SPANS*END,j/CHORDS,bottom));uv.push(i/SPANS,j/CHORDS);}
 const tri=(a:number,b:number,c:number)=>indices.push(...(side>0?[a,b,c]:[a,c,b]));
 for(let i=0;i<SPANS;i++)for(let j=0;j<CHORDS;j++){
  const a=i*row+j,b=a+row,c=a+1,d=b+1;
  if(lower){tri(a+layer,c+layer,b+layer);tri(b+layer,c+layer,d+layer);}else{tri(a,b,c);tri(b,d,c);}
 }
 if(!lower){
  for(let i=0;i<SPANS;i++){
   let a=i*row,b=a+row;tri(a,a+layer,b);tri(a+layer,b+layer,b);
   a+=CHORDS;b+=CHORDS;tri(a,b,a+layer);tri(a+layer,b,b+layer);
  }
  for(let j=0;j<CHORDS;j++){
   let a=j,b=a+1;tri(a,b,a+layer);tri(a+layer,b,b+layer);
   a=SPANS*row+j;b=a+1;tri(a,a+layer,b);tri(a+layer,b+layer,b);
  }
 }
 const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
/** The only illuminated strip follows the FRONT face, inset into its upper edge.
 * No rear-edge light, no floating spline and no wrap around the trailing tip. */
export function createFrontWingLight(side:number){
 const p:number[]=[],uv:number[]=[],indices:number[]=[];
 for(let i=0;i<=SPANS;i++){
  const t=i/SPANS*END,top=surface(side,t,0),bottom=surface(side,t,0,true);
  for(const fraction of [.08,.45]){p.push(top[0],top[1]+(bottom[1]-top[1])*fraction,top[2]+.0015);uv.push(i/SPANS,fraction);}
 }
 for(let i=0;i<SPANS;i++){const a=i*2,b=a+1,c=a+2,d=a+3;indices.push(...(side>0?[a,b,c,b,d,c]:[a,c,b,b,c,d]));}
 const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
/** One steep, tapered aerodynamic pylon per half: root in blade, top in nose. */
export function createFrontWingMount(side:number){
 const shape=new Shape();shape.moveTo(side*.36,.074);shape.lineTo(side*.425,.074);shape.lineTo(side*.32,.24);shape.lineTo(side*.28,.24);shape.closePath();
 const g=new ExtrudeGeometry(shape,{depth:.065,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:2,steps:1});
 const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)-.0325-.19-(p.getY(i)-.074)/.166*.10);p.needsUpdate=true;g.computeVertexNormals();return g;
}
