import {BufferGeometry,Float32BufferAttribute} from 'three';
/** [z, half-width, top, bottom, optional centre-x], increasing z. */
export const BODY_INLAY_CLEARANCE=.0015;
/** Shape-preserving Hermite loft: body and light use precisely the same samples.
 * Unlike an independent spline tube, an inlay cannot bow away from its panel. */
export function smoothBodySections(sections:number[][],steps=6):number[][]{
 const slopes=Array.from({length:sections.length},()=>Array(5).fill(0));
 for(let column=1;column<5;column++){
  const values=sections.map(row=>row[column]??0),gaps=sections.slice(1).map((row,i)=>row[0]-sections[i][0]),deltas=gaps.map((gap,i)=>(values[i+1]-values[i])/gap);
  for(let i=0;i<sections.length;i++){
   if(i===0)slopes[i][column]=deltas[0];else if(i===sections.length-1)slopes[i][column]=deltas[i-1];
   else if(deltas[i-1]*deltas[i]>0){const a=2*gaps[i]+gaps[i-1],b=gaps[i]+2*gaps[i-1];slopes[i][column]=(a+b)/(a/deltas[i-1]+b/deltas[i]);}
  }
 }
 const result:number[][]=[];
 for(let i=0;i<sections.length-1;i++){
  const a=sections[i],b=sections[i+1],gap=b[0]-a[0];
  for(let j=0;j<steps;j++){
   const t=j/steps,t2=t*t,t3=t2*t,row=[a[0]+t*gap];
   for(let column=1;column<5;column++)row.push((2*t3-3*t2+1)*(a[column]??0)+(t3-2*t2+t)*gap*slopes[i][column]+(-2*t3+3*t2)*(b[column]??0)+(t3-t2)*gap*slopes[i+1][column]);
   result.push(row);
  }
 }
 result.push([...sections.at(-1)!.slice(0,4),sections.at(-1)![4]??0]);return result;
}
/** Wrap the top edge and its upper chamfer, so the inlay remains visible
 * from the side. Clip against the body's exact diagonal: a loft quad need not
 * be planar, so an independent spanning ribbon could otherwise cut through it. */
export function createBodyInlayGeometry(sections:number[][],side:number,width=.026){
 const positions:number[]=[],uv:number[]=[];
 type Point=[number,number,number];
 const point=(row:number[],u:number):Point=>{const [z,w,top,bottom,x=0]=row;return [x+side*w*(.78+.22*u),top-(top-bottom)*.22*u,z];};
 const inner=(row:number[]):Point=>{const [z,w,top,_bottom,x=0]=row;return [x+side*(w*.78-width/2),top,z];};
 const mix=(a:Point,b:Point,t:number):Point=>a.map((v,i)=>v+(b[i]-v)*t) as Point;
 function triangle(a:Point,b:Point,c:Point){
  if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)[b,c]=[c,b];
  for(const p of [a,b,c]){positions.push(p[0],p[1]+BODY_INLAY_CLEARANCE,p[2]);uv.push(0,0);}
 }
 for(let i=0;i<sections.length-1;i++){
  const a=point(sections[i],0),b=point(sections[i],1),c=point(sections[i+1],0),d=point(sections[i+1],1),ia=inner(sections[i]),ic=inner(sections[i+1]);
  triangle(ia,ic,a);triangle(a,ic,c);
  // Upper 16% of the chamfer, respecting sculpt()'s mirrored diagonals.
  const q=mix(a,b,.16),r=mix(c,d,.16);
  if(side>0){const p=mix(c,b,.16);triangle(a,c,p);triangle(a,p,q);triangle(p,c,r);}
  else {const p=mix(a,d,.16);triangle(a,c,r);triangle(a,r,p);triangle(a,p,q);}
 }
 const geometry=new BufferGeometry();geometry.setAttribute('position',new Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new Float32BufferAttribute(uv,2));geometry.computeVertexNormals();return geometry;
}
