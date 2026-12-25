/** Chapter one: a deliberate learning path, not the former feature-test sequence.
 * Moss fills every traversable cell. No bonus clock, bomb, belt or hidden switch.
 * Coordinates are grid coordinates; the outer collision ring is rendered invisibly.
 */
export function robbyIntroRows(level:number):string[]{
 if(!Number.isInteger(level)||level<0||level>=10)throw new Error('Unknown introductory level');
 const a:string[][]=Array.from({length:11},(_,y)=>Array.from({length:16},(_,x)=>x===0||x===15||y===0||y===10?'#':'m'));
 const put=(symbol:string,cells:number[][])=>{for(const [x,y] of cells)a[y][x]=symbol;};
 const divide=(x:number)=>{for(let y=1;y<10;y++)a[y][x]='#';};
 put('R',[[2,8]]);put('E',[[13,2]]);
 switch(level){
 case 0: // Walking and collection, without any hazard or irreversible decision.
  put('#',[[6,4],[7,4],[8,4],[9,4],[6,5]]);
  put('h',[[3,8],[5,8],[5,6],[3,5],[3,2],[8,2],[11,2],[13,4]]);break;
 case 1: // Read the two visible openings and find a gentle winding route.
  put('#',[[5,1],[5,2],[5,3],[5,4],[5,5],[5,6],[10,4],[10,5],[10,6],[10,7],[10,8],[10,9]]);
  put('h',[[2,6],[3,3],[4,2],[6,8],[8,7],[8,3],[12,7],[13,3]]);break;
 case 2: // Collect the heart supporting one sphere, then take one step sideways.
  put('O',[[5,3]]);put('#',[[4,6],[5,6],[6,6]]);
  put('h',[[5,4],[2,6],[3,2],[8,2],[8,6],[10,8],[12,6],[13,3]]);break;
 case 3: // The same rule with a longer, visible receiving shaft and side refuge.
  put('O',[[7,2]]);put('#',[[7,7],[6,6],[8,6],[3,3],[4,3],[11,6],[12,6]]);
  put('h',[[7,3],[3,6],[2,2],[5,8],[9,8],[10,3],[12,4],[13,7]]);break;
 case 4: // A sphere blocks the only entrance to a heart niche: roll it right.
  put('O',[[6,3]]);put('#',[[6,1],[5,2],[7,2],[5,3],[5,4],[6,4],[6,6],[7,6],[8,6]]);
  put('h',[[6,2],[2,6],[3,2],[4,8],[9,7],[10,3],[12,7],[13,3]]);break;
 case 5: // Breathing room: familiar direct fall, no new rule or timer.
  put('O',[[5,3]]);put('#',[[4,6],[5,6],[6,6],[9,3],[10,3],[11,3],[11,4]]);
  put('h',[[5,4],[2,3],[3,8],[7,7],[8,2],[10,6],[12,8],[13,3]]);break;
 case 6: // Clear a push destination on a solid shelf to enter the heart niche.
  put('C',[[4,5]]);put('#',[[4,3],[3,4],[5,4],[3,6],[4,6],[5,6],[6,6]]);
  put('h',[[4,4],[2,2],[2,6],[7,3],[8,8],[10,6],[12,7],[13,3]]);break;
 case 7: // First powered door: one crate, one plate, fixed foundation, no falling cargo.
  divide(8);put('I',[[8,5]]);put('C',[[3,5]]);put('1',[[6,5]]);
  put('#',[[2,6],[3,6],[4,6],[5,6],[6,6],[7,6]]);
  put('h',[[2,2],[6,2],[3,8],[6,8],[10,2],[13,3],[11,7],[13,8]]);break;
 case 8: // Same single circuit, now prepare the shaft and let the crate fall.
  divide(8);put('I',[[8,5]]);put('C',[[4,3]]);put('1',[[4,6]]);
  put('#',[[3,6],[5,6],[4,7]]);
  put('h',[[2,2],[6,2],[3,8],[6,8],[10,2],[13,3],[11,7],[13,8]]);break;
 case 9: // Chapter check: one familiar rolling niche and one short crate delivery.
  divide(10);put('I',[[10,5]]);put('C',[[7,3]]);put('1',[[7,6]]);
  put('O',[[3,3]]);put('#',[[3,1],[2,2],[4,2],[2,3],[2,4],[3,4],[3,6],[4,6],[5,6],[6,6],[8,6],[7,7]]);
  put('h',[[3,2],[2,6],[5,8],[8,2],[9,8],[12,3],[12,7],[13,8]]);break;
 }
 return a.map(row=>row.join(''));
}
