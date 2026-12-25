/** Chapter three: persistent switches, fragile supports, then deliberate blasts.
 * Each new rule has its own workshop; the finale pairs only familiar tasks.
 * All receivers have permanent foundations and ample preparation/escape space. */
export function robbyMachinesRows(level:number):string[]{
 if(!Number.isInteger(level)||level<20||level>=30)throw new Error('Unknown machines level');
 const a:string[][]=Array.from({length:11},(_,y)=>Array.from({length:16},(_,x)=>x===0||x===15||y===0||y===10?'#':'m'));
 const put=(symbol:string,cells:number[][])=>{for(const [x,y] of cells)a[y][x]=symbol;};
 const divide=(x:number)=>{for(let y=1;y<10;y++)a[y][x]='#';};
 const shelf=(y:number,from:number,to:number)=>{for(let x=from;x<=to;x++)a[y][x]='#';};
 const source=(symbol:string,x:number,y:number)=>{put(symbol,[[x,y]]);put('#',[[x-1,y],[x+1,y],[x,y-1]]);};
 const hearts=()=>put('h',[[2,2],[6,2],[2,8],[6,8],[11,2],[13,4],[11,7],[13,8]]);
 put('R',[[2,9]]);put('E',[[13,2]]);
 switch(level){
 case 20: // A switch keeps its state after Robby leaves; no cargo to distract.
  divide(8);put('I',[[8,5]]);put('a',[[4,6]]);hearts();break;
 case 21: // Two separate circuits: persistent switch, then a familiar solid shelf.
  divide(7);divide(11);put('I',[[7,5]]);put('a',[[4,7]]);
  put('J',[[11,4]]);put('C',[[9,5]]);put('2',[[10,5]]);shelf(6,9,10);
  put('h',[[2,2],[5,2],[2,8],[5,8],[9,2],[9,8],[13,4],[13,8]]);break;
 case 22: // First fragile support: the plate is directly below, already prepared.
  divide(9);put('I',[[9,5]]);source('C',5,3);put('F',[[5,4]]);put('1',[[5,5]]);put('#',[[5,6]]);
  hearts();break;
 case 23: // Same rule, now clear the receiving shaft BEFORE touching the support.
  divide(10);put('I',[[10,6]]);source('C',5,2);put('F',[[5,3]]);put('1',[[5,7]]);put('#',[[5,8]]);
  put('h',[[2,2],[8,2],[2,8],[8,8],[12,2],[13,4],[11,7],[13,8]]);break;
 case 24: // Rest workshop: one switch, two entirely optional ordinary flowers.
  divide(8);put('I',[[8,6]]);put('a',[[5,5]]);put('f',[[3,7],[5,7]]);
  put('#',[[3,3],[4,3],[11,5],[12,5]]);hearts();break;
 case 25: // One bomb, one cracked doorway. Solid landing prevents a runaway bomb.
  divide(8);put('X',[[8,5]]);source('D',7,3);shelf(6,6,8);hearts();break;
 case 26: // A longer receiving shaft, no additional mechanic or time pressure.
  divide(9);put('X',[[9,6]]);source('D',8,2);shelf(7,7,9);
  put('h',[[2,2],[5,2],[2,8],[6,8],[11,2],[13,4],[11,7],[13,8]]);break;
 case 27: // First switch, then a separate blast chamber with its own safe retreat.
  divide(7);divide(12);put('a',[[4,6]]);put('I',[[7,5]]);put('X',[[12,5]]);
  source('D',11,3);shelf(6,10,12);
  put('h',[[2,2],[5,2],[2,8],[5,8],[9,2],[9,8],[13,4],[13,8]]);break;
 case 28: // Familiar conveyor fed by a fragile support, not a new machine.
  divide(10);put('I',[[10,5]]);source('C',4,2);put('F',[[4,3]]);
  put('>',[[4,5],[5,5]]);shelf(6,4,5);put('1',[[6,6]]);put('#',[[6,7]]);
  put('h',[[2,2],[8,2],[2,8],[8,8],[12,2],[13,4],[11,7],[13,8]]);break;
 case 29: // Finale: open a blast passage, then deliver a crate safely beyond it.
  divide(7);divide(12);put('X',[[7,5]]);source('D',6,3);shelf(6,5,7);
  put('J',[[12,6]]);source('C',10,2);put('F',[[10,3]]);put('2',[[10,7]]);put('#',[[10,8]]);
  // Blast reaches only x5..7, safely separated from the second delivery.
  put('h',[[2,2],[4,2],[2,8],[4,8],[9,8],[11,4],[13,4],[13,8]]);break;
 }
 return a.map(row=>row.join(''));
}
