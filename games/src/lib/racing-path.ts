import {roadAt,roadBank} from './race-course.ts';

// The whole car stays well inside the rails, including the wider wing tips.
export const RACING_LINE_LIMIT=6;
const STEP=20,CHUNK=640,PADDING=960,COUNT=97;
const paths=new Map<string,Float64Array>();

/** Bounded minimum-bending path, not a scaled centreline-curvature marker.
 * Solve a padded, fixed world window: minimise squared second differences with
 * a small centre preference on straights, constrained to the driving corridor.
 * Opposite bends are solved together, so an S-bend sets up the next apex rather
 * than forcing an unnecessary return to the outside between the two corners.
 */
function path(chunk:number,seed:number){
 const key=seed+':'+chunk,cached=paths.get(key);if(cached)return cached;
 const centre=Float64Array.from({length:COUNT},(_,i)=>roadAt(chunk*CHUNK-PADDING+i*STEP,seed).x);
 const points=centre.slice();
 for(let pass=0;pass<1400;pass++)for(let j=0;j<COUNT-4;j++){
  const i=pass%2?COUNT-3-j:j+2;
  const target=(4*(points[i-1]+points[i+1])-points[i-2]-points[i+2]+.0002*centre[i])/6.0002;
  points[i]=Math.max(centre[i]-RACING_LINE_LIMIT,Math.min(centre[i]+RACING_LINE_LIMIT,target));
 }
 for(let i=0;i<COUNT;i++)points[i]-=centre[i];
 if(paths.size>=24)paths.delete(paths.keys().next().value!);
 paths.set(key,points);return points;
}
function offsetIn(chunk:number,distance:number,seed:number){
 const points=path(chunk,seed),q=(distance-chunk*CHUNK+PADDING)/STEP,i=Math.floor(q),t=q-i;
 // Cubic B-spline: C²-continuous and a convex combination, so no overshooting
 // the safety corridor, unlike unconstrained Catmull-Rom interpolation.
 return ((1-t)**3*points[i-1]+(3*t**3-6*t*t+4)*points[i]+(-3*t**3+3*t*t+3*t+1)*points[i+1]+t**3*points[i+2])/6;
}
export function idealOffset(distance:number,seed:number){
 const chunk=Math.floor(distance/CHUNK),t=(distance-chunk*CHUNK)/CHUNK;
 const blend=t*t*t*(10+t*(-15+6*t));
 // Adjacent solutions overlap far from their pinned ends. Quintic blending
 // preserves position, slope and curvature as chunks enter/leave the cache.
 return offsetIn(chunk,distance,seed)*(1-blend)+offsetIn(chunk+1,distance,seed)*blend;
}
export function racingPathX(distance:number,seed:number){return roadAt(distance,seed).x+idealOffset(distance,seed)*Math.cos(roadBank(distance,seed));}
export function racingPathCurvature(distance:number,seed:number){
 const before=racingPathX(distance-1,seed),here=racingPathX(distance,seed),after=racingPathX(distance+1,seed);
 const slope=(after-before)/2;
 return (after-2*here+before)/(1+slope*slope)**1.5;
}
