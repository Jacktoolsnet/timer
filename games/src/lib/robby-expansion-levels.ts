/** Authored workshop puzzles, not random variations. Existing levels 01–24 stay frozen. */
export const ROBBY_LEVEL_COUNT=34;
export const ROBBY_CAMPAIGN_TARGET=100;
export const ROBBY_CHAPTER_SIZE=10;
export function robbyExpansionRows(level:number):string[]{
 if(!Number.isInteger(level)||level<24||level>=ROBBY_LEVEL_COUNT)throw new Error('Unknown level');
 const a:string[][]=Array.from({length:11},(_,y)=>Array.from({length:16},(_,x)=>x===0||x===15||y===0||y===10?'#':'m'));
 const put=(symbol:string,cells:number[][])=>{for(const [x,y] of cells)a[y][x]=symbol;};
 const divide=(x:number)=>{for(let y=1;y<10;y++)a[y][x]='#';};
 const hearts=(cells:number[][])=>put('h',cells);
 a[9][1]='R';a[1][14]='E';
 switch(level){
 case 24: // Remove the receiving shaft BEFORE releasing the sphere.
  divide(8);put('I',[[8,5]]);put('O',[[5,3]]);put('1',[[5,6]]);put('#',[[4,3],[6,3],[5,7],[4,6],[6,6]]);
  hearts([[2,2],[6,2],[2,6],[6,8],[10,2],[13,3],[10,7],[13,8]]);put('f',[[3,5],[12,7]]);break;
 case 25: // Two deliveries with different drop depths; each opens the next room.
  divide(5);divide(10);put('I',[[5,6]]);put('J',[[10,4]]);
  put('C',[[3,3],[8,2]]);put('1',[[3,6]]);put('2',[[8,5]]);put('#',[[3,7],[8,6]]);
  hearts([[1,2],[4,2],[1,8],[6,2],[9,8],[12,2],[13,6],[12,8]]);break;
 case 26: // A blast opens the switch chamber; the switch opens the final chamber.
  divide(6);divide(11);put('X',[[6,4]]);put('D',[[5,3]]);put('#',[[5,5]]);
  put('a',[[9,7]]);put('I',[[11,5]]);
  hearts([[2,2],[4,7],[2,8],[8,2],[9,3],[8,8],[13,2],[13,8]]);put('G',[[12,7]]);break;
 case 27: // A remote switch unlocks a permanent return route.
  divide(8);put('p',[[4,4],[11,7]]);put('a',[[12,3]]);put('I',[[8,5]]);
  put('#',[[10,4],[11,4],[12,4]]);
  hearts([[2,2],[6,2],[2,6],[6,8],[10,2],[13,3],[10,6],[13,8]]);put('i',[[3,6],[12,6]]);break;
 case 28: // Cracked support gives time to leave; do not dig below the loaded plate.
  divide(8);put('I',[[8,6]]);put('C',[[5,3]]);put('F',[[5,4]]);put('1',[[5,6]]);
  put('#',[[5,7],[4,3],[6,3]]);
  hearts([[2,2],[6,2],[2,6],[6,8],[10,2],[13,3],[10,7],[13,8]]);put('f',[[3,8],[12,6]]);break;
 case 29: // Chapter finale: a sphere, a timed crossing and a second switch circuit.
  divide(7);divide(12);put('I',[[7,6]]);put('J',[[12,5]]);
  put('O',[[4,3]]);put('1',[[4,6]]);put('#',[[3,3],[5,3],[4,7],[3,6],[5,6]]);
  divide(9);put('Z',[[9,6]]);put('b',[[10,3]]);
  hearts([[2,2],[5,8],[8,2],[8,8],[11,8],[13,2],[14,6],[13,8]]);put('e',[[2,4],[8,4],[13,7]]);break;
 case 30: // Switchable production line: deliver left, reverse, then deliver right.
  divide(11);put('I',[[11,6]]);put('1',[[3,6],[9,6]]);put('C',[[5,2],[7,2]]);
  put('(',[[4,4],[5,4],[6,4],[7,4],[8,4]]);put('a',[[6,8]]);
  put('#',[[3,7],[9,7]]);
  hearts([[1,2],[4,2],[2,8],[8,8],[10,2],[13,2],[12,7],[14,8]]);break;
 case 31: // Freight portal and separate service return; the last room has no shortcut.
  divide(7);divide(12);put('p',[[3,4],[10,3]]);put('q',[[4,8],[9,8]]);
  put('C',[[3,2]]);put('>',[[2,4]]);put('#',[[1,4],[10,7]]);
  put('1',[[10,6]]);put('I',[[12,5]]);
  hearts([[1,2],[5,2],[2,8],[6,8],[8,2],[11,2],[13,6],[13,8]]);put('s',[[5,6],[11,8]]);break;
 case 32: // Expose the magnetic corridor only after preparing the receiving shaft.
  divide(11);put('J',[[11,6]]);put('N',[[10,3]]);put('O',[[6,3]]);
  put('2',[[9,5]]);put('#',[[9,6],[5,3],[8,5],[10,5],[6,4],[7,4],[8,4]]);put('b',[[3,7]]);
  hearts([[2,2],[5,2],[2,6],[6,8],[10,2],[10,8],[13,3],[13,8]]);put('G',[[4,8]]);break;
 case 33: // Combined finale: blast, belt, falling delivery, final energy gate.
  divide(5);divide(11);put('X',[[5,4]]);put('D',[[4,3]]);put('#',[[4,5],[9,8]]);
  put('C',[[8,3]]);put('>',[[8,5]]);put('1',[[9,7]]);put('I',[[11,6]]);
  hearts([[1,2],[3,7],[2,9],[7,2],[10,2],[7,8],[13,2],[13,8]]);
  put('e',[[2,3],[6,7],[12,6]]);put('G',[[14,7]]);break;
 }
 return a.map(row=>row.join(''));
}
