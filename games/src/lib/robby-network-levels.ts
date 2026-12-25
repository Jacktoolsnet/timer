/** Chapter four: ten different work sites, one readable portal pair per board.
 * Three meaningful weights continue chapter three; the finale uses four.
 * Permanent receivers and staging ledges reward preparation, not fast input. */
export function robbyNetworkRows(level:number):string[]{
 if(!Number.isInteger(level)||level<30||level>=40)throw new Error('Unknown network level');
 const a:string[][]=Array.from({length:11},(_,y)=>Array.from({length:16},(_,x)=>!x||x===15||!y||y===10?'#':'m'));
 const put=(s:string,cells:number[][])=>{for(const [x,y] of cells)a[y][x]=s;};
 const row=(y:number,from:number,to:number)=>{for(let x=from;x<=to;x++)a[y][x]='#';};
 const col=(x:number,from=1,to=9)=>{for(let y=from;y<=to;y++)a[y][x]='#';};
 const rect=(x1:number,y1:number,x2:number,y2:number)=>{for(let y=y1;y<=y2;y++)row(y,x1,x2);};
 const source=(s:string,x:number,y:number)=>{put(s,[[x,y]]);put('#',[[x-1,y],[x+1,y],[x,y-1]]);};
 switch(level){
 case 30: // Inspection annex, central fragile delivery, lower ledge; not a portal tutorial reset.
  col(6);col(11);rect(11,5,14,9);put('I',[[6,7],[13,7]]);put('J',[[11,7]]);put('K',[[12,7]]);
  put('m',[[12,8],[14,7],[14,8]]);put('E',[[13,8]]);put('p',[[4,2],[14,1]]);
  put('C',[[3,6]]);row(7,2,4);put('1',[[5,8]]);put('#',[[4,8],[5,9]]);
  source('C',10,1);put('F',[[10,2]]);put('<',[[10,3],[9,3]]);row(4,9,10);
  put('2',[[8,6]]);put('#',[[7,6],[9,6],[8,7]]);
  put('O',[[12,2]]);put('#',[[12,3]]);put('3',[[13,4]]);
  put('R',[[2,9]]);put('h',[[1,2],[5,1],[1,8],[8,2],[10,7],[7,9],[14,3],[14,8]]);break;
 case 31: // First freight warp: inspect its receiver, deliver, then use the opened service doorway.
  col(5);rect(6,2,10,6);put('I',[[5,8],[8,6]]);put('J',[[8,5]]);put('K',[[8,4]]);put('E',[[8,3]]);
  put('p',[[3,3],[12,2]]);source('C',3,1);put('F',[[3,2]]);
  put('1',[[12,5]]);put('#',[[13,5],[12,6]]);
  put('C',[[7,8]]);row(9,6,9);put('2',[[9,8]]);
  put('O',[[12,7]]);put('#',[[11,7],[12,8]]);put('3',[[13,9]]);
  put('R',[[2,9]]);put('h',[[1,2],[4,6],[2,8],[8,1],[14,3],[8,7],[10,9],[14,8]]);break;
 case 32: // Horizontal gallery; the sphere crosses the portal and takes a lower leftward railway.
  row(4,1,14);put('I',[[6,4]]);rect(11,5,14,9);put('I',[[11,7]]);put('J',[[12,7]]);put('K',[[13,7]]);
  put('E',[[13,8]]);put('m',[[12,8],[14,7],[14,8]]);
  put('C',[[3,2]]);row(3,2,4);put('1',[[5,3]]);
  put('O',[[8,2]]);put('#',[[8,3],[9,2]]);put('p',[[7,3],[4,6]]);
  put('<',[[4,7],[3,7]]);row(8,3,4);put('2',[[2,9]]);put('#',[[1,9],[3,9]]);
  put('C',[[7,7]]);row(8,5,9);put('3',[[5,7]]);
  put('R',[[2,1]]);put('h',[[1,2],[6,1],[10,2],[14,2],[1,7],[6,6],[10,9],[14,8]]);break;
 case 33: // Cargo returns to the starting room; a third job lies in the central service spine.
  col(6);col(10,1,7);put('I',[[6,6]]);put('J',[[10,7]]);
  rect(1,1,4,4);put('I',[[4,3]]);put('J',[[3,3]]);put('K',[[2,3]]);put('E',[[2,2]]);
  put('C',[[3,5]]);row(6,2,4);put('1',[[5,7]]);put('#',[[5,8]]);
  put('p',[[3,7],[12,3]]);source('C',12,1);put('F',[[12,2]]);put('2',[[3,8]]);put('#',[[2,8],[3,9]]);
  source('C',7,2);put('F',[[7,3]]);put('>',[[7,4],[8,4]]);put('#',[[8,5]]);
  put('3',[[9,6]]);put('#',[[9,7]]);
  put('R',[[2,9]]);put('h',[[1,5],[5,2],[1,8],[8,1],[8,8],[14,2],[14,6],[13,9]]);break;
 case 34: // A quieter rotunda: three familiar jobs, no fragile release; optional flowers only.
  rect(6,3,9,6);row(4,4,11);put('m',[[10,4]]);row(5,5,9);put('3',[[7,3]]);
  rect(11,1,14,4);put('I',[[11,3]]);put('J',[[12,3]]);put('K',[[13,3]]);put('E',[[13,2]]);
  put('p',[[3,2],[8,5]]);put('C',[[3,6]]);row(7,2,4);put('1',[[5,8]]);put('#',[[5,9]]);
  put('C',[[11,6]]);row(7,10,13);put('2',[[13,6]]);
  put('O',[[8,1]]);put('#',[[8,2],[9,1]]);
  put('f',[[4,8],[10,8]]);put('R',[[2,9]]);
  put('h',[[1,2],[5,1],[1,8],[7,5],[10,2],[14,5],[8,8],[14,9]]);break;
 case 35: // Two deliveries share one address; a two-load chute keeps its arrival accessible even after early dispatch.
  col(7);put('K',[[7,8]]);rect(12,5,14,9);put('I',[[12,7]]);put('m',[[13,7]]);put('K',[[14,7]]);
  put('m',[[13,8]]);put('E',[[14,8]]);put('p',[[2,3],[9,1]]);put('.',[[9,2],[9,3]]);put('#',[[9,4]]);
  source('C',3,1);source('C',5,1);put('F',[[3,2],[5,2]]);put(']',[[3,3],[4,3],[5,3]]);row(4,4,5);put('b',[[6,7]]);
  put('1',[[8,5],[10,6]]);put('#',[[8,6],[10,7]]);
  put('C',[[9,8]]);row(9,8,11);put('3',[[11,8]]);
  put('R',[[2,9]]);put('h',[[1,2],[6,2],[2,7],[6,9],[10,1],[11,4],[9,6],[13,8]]);break;
 case 36: // Clear the receiving dock by parking its resident crate, then deliver into it.
  col(8);row(6,1,7);put('I',[[3,6]]);put('J',[[8,8]]);put('K',[[8,4]]);
  rect(12,6,14,9);put('I',[[12,7]]);put('J',[[13,7]]);put('K',[[14,7]]);put('m',[[13,8]]);put('E',[[14,8]]);
  put('p',[[3,4],[10,2]]);source('C',3,1);put('F',[[3,2]]);
  put('C',[[10,4]]);row(5,10,12);put('1',[[12,4]]);
  put('2',[[9,6]]);put('#',[[9,7]]);
  put('O',[[5,7]]);put('#',[[4,8],[5,8],[5,9]]);put('3',[[6,9]]);
  put('R',[[2,2]]);put('h',[[1,1],[6,2],[1,8],[5,9],[11,1],[14,3],[10,8],[13,8]]);break;
 case 37: // Remote blast opens the dividing wall; the final lock still needs all three weights.
  col(8);put('X',[[8,4]]);put('p',[[3,4],[7,4]]);source('D',3,1);put('F',[[3,2]]);
  col(4,3,5);put('#',[[3,5],[7,5]]);
  put('C',[[3,7]]);row(8,2,5);put('1',[[5,7]]);
  put('C',[[10,2]]);row(3,10,11);put('2',[[12,4]]);put('#',[[12,5]]);
  put('O',[[10,7]]);put('#',[[9,7],[9,8],[9,9],[10,8],[10,9]]);put('3',[[11,9]]);
  rect(13,3,14,7);put('I',[[13,6]]);put('J',[[14,6]]);put('K',[[14,5]]);put('E',[[14,4]]);
  put('R',[[2,9]]);put('h',[[1,2],[6,1],[1,8],[6,7],[9,1],[14,2],[10,6],[14,8]]);break;
 case 38: // The returning freight waits ABOVE the work floor, never on the travelling crate.
  col(6);put('I',[[6,5],[6,6]]);rect(11,5,14,9);put('I',[[11,6]]);put('J',[[12,6]]);put('K',[[13,6]]);
  put('m',[[12,7],[14,6],[14,7]]);put('E',[[13,7]]);
  row(7,2,9);put('C',[[3,6]]);put('1',[[5,6]]);put('2',[[9,6]]);
  source('C',2,1);put('F',[[2,2]]);put('p',[[2,4],[4,2]]);put('#',[[2,5],[3,4],[4,3]]);
  put('O',[[9,1]]);put('#',[[10,2],[9,2],[7,4],[9,4],[8,4]]);put('3',[[8,3]]);
  put('R',[[2,9]]);put('h',[[1,2],[5,1],[1,8],[5,8],[8,1],[10,4],[7,9],[14,7]]);break;
 case 39: // Four deliveries in a clockwise factory tour; service portal, remote freight, blast return.
  col(7);row(5,1,14);put('I',[[7,3]]);put('J',[[13,5]]);put('X',[[7,8]]);
  rect(1,6,4,9);put('K',[[4,8]]);put('I',[[3,8]]);put('J',[[2,8]]);put('E',[[2,7]]);
  put('C',[[2,2]]);row(3,1,3);put('1',[[4,4]]);
  source('C',5,1);put('F',[[5,2]]);put('p',[[5,3],[9,2]]);put('>',[[9,3],[10,3]]);row(4,9,10);put('1',[[11,4]]);
  put('C',[[13,2]]);put('#',[[13,3]]);put('2',[[14,4]]);
  source('D',8,6);put('#',[[8,9]]);
  put('O',[[11,6]]);put('#',[[10,6],[11,7],[11,9]]);put('3',[[12,9]]);
  put('R',[[2,1]]);put('h',[[1,1],[6,2],[6,4],[8,1],[14,1],[9,7],[14,9],[5,9]]);break;
 }
 return a.map(row=>row.join(''));
}
