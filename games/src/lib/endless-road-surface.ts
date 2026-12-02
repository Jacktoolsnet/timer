import {endlessSurface} from './race-course.ts';
export const ENDLESS_ROAD_STEP=8;
type Point={x:number;y:number;z:number};
const frames=new Map<string,{left:Point;right:Point}>();
function frame(s:number,seed:number){
 const key=seed+':'+s,cached=frames.get(key);if(cached)return cached;
 const value={left:endlessSurface(s,-10,0,seed),right:endlessSurface(s,10,0,seed)};
 if(frames.size>=512)frames.delete(frames.keys().next().value!);frames.set(key,value);return value;
}
/** Follow the actual two asphalt triangles, not the analytic road beneath their
 * eight-metre chords. Otherwise thin markings disappear on crests/bank changes. */
export function renderedRoadSurface(s:number,q:number,height=0,seed=8417):Point{
 const base=Math.floor(s/ENDLESS_ROAD_STEP)*ENDLESS_ROAD_STEP,t=(s-base)/ENDLESS_ROAD_STEP,u=(q+10)/20,a=frame(base,seed),b=frame(base+ENDLESS_ROAD_STEP,seed);
 const blend=(v:'x'|'y')=>t+u<=1?(1-t-u)*a.left[v]+t*b.left[v]+u*a.right[v]:(1-t)*a.right[v]+(1-u)*b.left[v]+(t+u-1)*b.right[v];
 return {x:blend('x'),y:blend('y')+height,z:s};
}
