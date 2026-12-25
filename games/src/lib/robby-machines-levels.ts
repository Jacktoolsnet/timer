/** Chapter three continues level 20, rather than restarting the tutorial.
 * Two prepared deliveries are the baseline. Add one planning constraint at a time:
 * direction choice, shared routing, fragile release, extra freight, blast, interlocks.
 * Switches control separate belt circuits and never bypass required plate weights. */
export function robbyMachinesRows(level:number):string[]{
 if(!Number.isInteger(level)||level<20||level>=30)throw new Error('Unknown machines level');
 const a:string[][]=Array.from({length:11},(_,y)=>Array.from({length:16},(_,x)=>x===0||x===15||y===0||y===10?'#':'m'));
 const put=(symbol:string,cells:number[][])=>{for(const [x,y] of cells)a[y][x]=symbol;};
 const divide=(x:number)=>{for(let y=1;y<10;y++)a[y][x]='#';};
 const shelf=(y:number,from:number,to:number)=>{for(let x=from;x<=to;x++)a[y][x]='#';};
 const source=(symbol:string,x:number,y:number)=>{put(symbol,[[x,y]]);put('#',[[x-1,y],[x+1,y],[x,y-1]]);};
 const hearts=(cells:number[][])=>put('h',cells);
 const shared=(fragile=0,lower=false)=>{
  divide(11);put('I',[[11,6]]);source('C',5,2);source('C',7,2);
  if(fragile)put('F',[[5,3]]);if(fragile===2)put('F',[[7,3]]);
  put('[',[[4,4],[5,4],[6,4],[7,4],[8,4]]);shelf(5,4,8);put('b',[[6,8]]);
  put('1',[[3,7],lower?[7,7]:[9,7]]);put('#',[[2,7],[4,7],[3,9],lower?[7,8]:[9,8]]); // Preserve moss at (3,8), as learned in level 20.
  if(lower){put('<',[[9,6],[8,6]]);shelf(7,8,9);}
  hearts([[2,2],[9,2],[2,8],[5,8],[10,2],[10,8],[13,4],[13,8]]);
 };
 const triple=(blast=false)=>{
  divide(13);put('I',[[13,5]]);put('E',[[14,2]]);a[2][13]='#';
  source('C',3,2);source('C',7,2);source('C',9,2);
  put('>',[[3,blast?5:4]]);put('#',[[3,blast?6:5]]);
  put('[',[[6,4],[7,4],[8,4],[9,4],[10,4]]);shelf(5,6,10);put('b',[[8,8]]);
  put('1',[[4,7],blast?[5,5]:[5,7],[11,7]]);put('#',[[4,8],blast?[5,6]:[5,8],[11,8]]);
  if(blast){
   source('D',5,2);put('F',[[5,3],[3,3],[7,3]]);put('X',[[4,5],[4,6]]);put('#',[[3,7],[5,7]]);
  }else put('f',[[2,7],[12,7]]);
  hearts([[2,3],[5,blast?8:2],[2,8],[6,9],[11,2],[12,8],[14,4],[14,8]]);
 };
 const interlock=(twoRear=false)=>{
  divide(7);divide(12);put('X',[[7,5]]);put('J',[[12,6]]);
  source('C',3,2);source('C',5,2);put('F',[[3,3],[5,3]]);
  put('<',[[3,5],[5,5]]);put('#',[[3,6],[5,6],[2,8],[4,8],[6,6]]);put('1',[[2,7],[4,7]]);
  // The blast opens the preparation route, not the cargo interlock.
  put('D',[[6,2]]);put('#',[[6,1],[7,2]]);put('F',[[6,3]]);
  source('C',9,2);put('I',[[9,3]]);
  put('{',[[9,5],[10,5]]);put('#',[[9,6],[10,6],[11,8]]);put('c',[[9,8]]);put('2',[[11,7]]);
  if(twoRear){put('C',[[10,2]]);put('#',[[10,1],[11,2],[8,8]]);put('I',[[10,3]]);put('2',[[8,7]]);}
  hearts([[1,2],[2,3],[1,8],[5,8],[8,4],[11,3],[13,4],[13,8]]);
 };
 put('R',[[2,9]]);put('E',[[13,2]]);
 switch(level){
 case 20: // Level 20's two deliveries + ONE new choice: reverse the second belt.
  divide(11);put('I',[[11,6]]);source('C',3,2);source('C',8,2);
  put('>',[[3,4]]);put('[',[[7,4],[8,4]]);put('#',[[3,5],[7,5],[8,5],[9,8]]);put('b',[[6,8]]);
  put('1',[[4,7],[9,7]]);put('#',[[3,7],[5,7],[3,8],[5,8],[4,9]]);
  hearts([[1,2],[5,2],[2,8],[7,8],[10,2],[10,8],[13,4],[13,8]]);break;
 case 21:shared();break; // Two loads share the same reversible route.
 case 22:shared(1);break; // Change only one release to a fragile support.
 case 23:shared(2,true);break; // Second fragile support + lower receiving belt.
 case 24:triple();break; // Add one familiar delivery; all three weights matter.
 case 25: // Keep two deliveries; a deliberate blast must clear the first outlet.
  divide(11);put('I',[[11,6]]);source('C',3,2);source('C',8,2);source('D',5,3);
  put('>',[[3,4],[8,4]]);put('#',[[3,5],[8,5],[5,6],[6,6],[4,8],[9,8]]);
  put('X',[[4,5]]);put('#',[[3,6],[3,7],[5,7]]);put('1',[[4,7],[9,7]]);
  hearts([[1,2],[7,2],[2,8],[6,8],[10,2],[10,8],[13,4],[13,8]]);break;
 case 26: // The familiar shared line now has a fragile bomb opening its left outlet.
  divide(12);put('I',[[12,6]]);source('D',3,2);put('F',[[3,3]]);
  source('C',6,2);source('C',8,2);put('[',[[5,4],[6,4],[7,4],[8,4],[9,4]]);shelf(5,5,9);
  put('b',[[8,8]]);put('X',[[4,5]]);put('#',[[2,6],[3,6],[5,6],[3,7],[5,7],[4,8],[10,8]]);put('1',[[4,7],[10,7]]);
  hearts([[1,2],[1,4],[2,8],[6,8],[10,2],[11,8],[13,4],[13,8]]);break;
 case 27:triple(true);break; // Three weights, shared routing, blast first, two fragile cargo releases.
 case 28:interlock();break; // Two prepared front deliveries release the rear load automatically.
 case 29:interlock(true);break; // Finale adds one rear load: reserve its moss until the line is reversed.
 }
 return a.map(row=>row.join(''));
}
