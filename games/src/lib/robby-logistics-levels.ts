/** Chapter two builds on the first ten workshops. One weight first, then a
 * clearly visible conveyor route, prepared receivers and finally two deliveries.
 * No switches, bombs, fragile floors, portals, timers or bonus deadlines. */
export function robbyLogisticsRows(level:number):string[]{
 if(!Number.isInteger(level)||level<10||level>=20)throw new Error('Unknown logistics level');
 const a:string[][]=Array.from({length:11},(_,y)=>Array.from({length:16},(_,x)=>x===0||x===15||y===0||y===10?'#':'m'));
 const put=(symbol:string,cells:number[][])=>{for(const [x,y] of cells)a[y][x]=symbol;};
 const divide=(x:number)=>{for(let y=1;y<10;y++)a[y][x]='#';};
 const shelf=(y:number,from:number,to:number)=>{for(let x=from;x<=to;x++)a[y][x]='#';};
 const source=(x:number,y:number)=>{put('C',[[x,y]]);put('#',[[x-1,y],[x+1,y],[x,y-1]]);};
 const commonHearts=()=>put('h',[[2,2],[6,2],[2,8],[6,8],[11,2],[13,4],[11,7],[13,8]]);
 put('R',[[2,9]]);put('E',[[13,2]]);
 switch(level){
 case 10: // Familiar fixed shelf, but approach and deliver from the right.
  divide(8);put('I',[[8,5]]);put('C',[[6,5]]);put('1',[[3,5]]);shelf(6,2,7);
  commonHearts();break;
 case 11: // Prepare a shaft before pushing the crate off its separate solid shelf.
  divide(9);put('I',[[9,5]]);put('C',[[4,4]]);put('1',[[6,7]]);
  shelf(5,3,5);put('#',[[5,7],[7,7],[6,8]]);
  put('h',[[2,2],[6,2],[2,8],[8,8],[11,2],[13,4],[11,7],[13,8]]);break;
 case 12: // First belt: drop onto it, short horizontal delivery, fixed receiver.
  divide(9);put('I',[[9,5]]);source(4,3);put('>',[[4,5],[5,5]]);put('1',[[6,5]]);shelf(6,4,6);
  put('h',[[2,2],[7,2],[2,8],[7,8],[11,2],[13,4],[11,7],[13,8]]);break;
 case 13: // More room to observe a left-running belt; never wait in its outlet.
  divide(10);put('I',[[10,7]]);source(8,3);put('<',[[8,5],[7,5],[6,5]]);put('1',[[5,5]]);shelf(6,5,8);
  put('#',[[2,4],[3,4],[3,5],[3,6]]);
  put('h',[[2,2],[5,2],[2,8],[8,8],[12,2],[13,4],[11,7],[13,8]]);break;
 case 14: // A deliberate rest: familiar manual delivery, no belt or new rule.
  divide(8);put('I',[[8,6]]);put('C',[[5,6]]);put('1',[[3,6]]);shelf(7,2,7);
  put('#',[[4,3],[5,3],[6,3],[11,5],[12,5]]);
  commonHearts();break;
 case 15: // First receiving shaft with a moss foundation that must be preserved.
  divide(10);put('I',[[10,5]]);source(4,2);put('>',[[4,4],[5,4],[6,4]]);shelf(5,4,6);
  put('1',[[7,6]]);put('#',[[6,6],[8,6],[6,7],[8,7],[7,8]]);
  put('h',[[2,2],[8,2],[2,8],[9,8],[12,2],[13,4],[11,7],[13,8]]);break;
 case 16: // The crate cannot be shoved onto a belt: drop from an upper shelf.
  divide(10);put('I',[[10,5]]);put('C',[[4,3]]);shelf(4,3,5);
  put('>',[[6,4],[7,4]]);shelf(5,6,7);put('1',[[8,5]]);put('#',[[8,6]]);
  put('h',[[2,2],[8,2],[2,8],[8,8],[12,2],[13,4],[11,7],[13,8]]);break;
 case 17: // One load, two clearly exposed belt stages, both with solid foundations.
  divide(10);put('I',[[10,5]]);source(4,2);put('>',[[4,4],[5,4],[6,4]]);shelf(5,4,6);
  put('<',[[7,6],[6,6]]);shelf(7,6,7);put('1',[[5,7]]);put('#',[[4,7],[5,8]]);
  put('h',[[2,2],[8,2],[2,8],[8,8],[12,2],[13,4],[11,7],[13,8]]);break;
 case 18: // Two readable workrooms: familiar push, then a separate belt delivery.
  divide(7);divide(12);put('I',[[7,5]]);put('J',[[12,5]]);
  put('C',[[3,5]]);put('1',[[5,5]]);shelf(6,2,6);
  source(9,2);put('>',[[9,4],[10,4]]);shelf(5,9,10);
  // Side access below the belt lets Robby prepare the entire receiver first.
  put('2',[[11,6]]);put('#',[[11,7]]);
  put('h',[[2,2],[5,2],[2,8],[8,8],[11,2],[9,7],[13,3],[13,8]]);break;
 case 19: // Chapter finale: prepare two receivers, then keep both plates I weighted.
  divide(10);put('I',[[10,5]]);source(3,2);source(8,2);
  put('>',[[3,4]]);put('<',[[8,4],[7,4]]);put('#',[[3,5],[7,5],[8,5]]);
  put('1',[[4,7],[6,7]]);put('#',[[3,7],[5,7],[7,7],[3,8],[5,8],[4,9],[6,8]]);
  put('h',[[1,2],[5,2],[2,8],[8,8],[12,2],[13,4],[11,7],[13,8]]);break;
 }
 return a.map(row=>row.join(''));
}
