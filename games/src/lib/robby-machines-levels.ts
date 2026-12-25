/** Ten authored spatial puzzles, not parameter variants of one freight template.
 * Difficulty continues chapter two; architecture and solution style deliberately vary.
 * Switches route cargo, never replace the weights required by an exit circuit. */
export function robbyMachinesRows(level:number):string[]{
 if(!Number.isInteger(level)||level<20||level>=30)throw new Error('Unknown machines level');
 const a:string[][]=Array.from({length:11},(_,y)=>Array.from({length:16},(_,x)=>x===0||x===15||y===0||y===10?'#':'m'));
 const put=(s:string,cells:number[][])=>{for(const [x,y] of cells)a[y][x]=s;};
 const row=(y:number,from:number,to:number)=>{for(let x=from;x<=to;x++)a[y][x]='#';};
 const col=(x:number,from=1,to=9)=>{for(let y=from;y<=to;y++)a[y][x]='#';};
 const rect=(x1:number,y1:number,x2:number,y2:number)=>{for(let y=y1;y<=y2;y++)row(y,x1,x2);};
 const source=(s:string,x:number,y:number)=>{put(s,[[x,y]]);put('#',[[x-1,y],[x+1,y],[x,y-1]]);};
 switch(level){
 case 20: // Two successive workrooms; ledge push first, left-running delivery second.
  col(7);row(8,8,14);put('I',[[7,5]]);put('J',[[11,8]]);
  put('C',[[3,3]]);row(4,2,4);put('1',[[5,6]]);put('#',[[4,6],[6,6],[5,7]]);
  source('C',10,2);put('<',[[10,5],[9,5]]);row(6,9,10);put('2',[[8,7]]);
  put('R',[[2,9]]);put('E',[[14,9]]);
  put('h',[[2,2],[6,2],[2,8],[9,2],[13,3],[12,7],[9,9],[13,9]]);break;
 case 21: // Staggered terraces: an S-shaped crate route and a captured steel sphere.
  row(4,1,3);a[4][2]='m';row(4,7,9);row(4,13,14);
  row(7,1,3);a[7][2]='m';row(7,5,7);row(7,10,14);col(10,8,9);put('I',[[10,9]]);
  source('C',4,2);put('>',[[4,4],[5,4]]);row(5,4,5);
  put('<',[[6,6],[5,6]]);row(7,5,6);put('1',[[4,8]]);put('#',[[3,8],[5,8],[4,9]]);
  source('O',12,2);put('<',[[12,4],[11,4]]);row(5,11,12);
  put('1',[[10,6]]);put('#',[[9,6],[11,6],[13,5],[14,5],[12,6],[13,6],[14,6]]);
  put('R',[[2,2]]);put('E',[[13,9]]);
  put('h',[[2,1],[7,2],[10,2],[2,6],[8,5],[2,9],[8,9],[14,8]]);break;
 case 22: // A central vault with two locks; cargo runs around opposite sides of its mass.
  rect(5,3,10,6);for(let y=3;y<=6;y++)a[y][5]='m';
  put('E',[[8,4]]);put('J',[[8,5]]);put('I',[[8,6]]);
  put('C',[[3,3]]);row(4,2,4);put('1',[[5,7]]);put('#',[[5,8]]);
  source('C',12,2);put('{',[[11,5],[12,5]]);row(6,11,12);put('c',[[3,8]]);
  put('2',[[13,7]]);put('#',[[13,8]]);put('R',[[2,9]]);
  put('h',[[2,2],[6,1],[10,1],[14,4],[12,8],[6,8],[2,7],[8,7]]);break;
 case 23: // A fork: each wing contains necessary hearts, either can be opened first.
  col(7);row(6,8,14);put('I',[[7,3]]);put('J',[[7,8]]);
  source('C',3,2);put('F',[[3,3]]);put('>',[[3,4],[4,4]]);row(5,3,4);
  put('1',[[5,6]]);put('#',[[5,7]]);
  put('C',[[4,8]]);row(9,2,6);put('2',[[2,8]]);
  put('R',[[1,9]]);put('E',[[13,8]]);
  put('h',[[1,2],[5,2],[1,8],[9,2],[13,2],[12,5],[9,8],[13,9]]);break;
 case 24: // A serpentine tour through three rooms, then back along the lower gallery.
  col(6,1,5);col(10,1,5);row(6,1,14);put('I',[[6,4]]);put('J',[[10,3]]);put('K',[[14,6]]);
  put('C',[[3,3]]);row(4,2,4);put('1',[[5,5]]);
  source('C',8,2);put('#',[[7,1],[9,1],[11,1]]);put('F',[[8,3]]);put('2',[[8,5]]);
  source('C',12,2);put('>',[[12,4]]);put('#',[[12,5]]);put('3',[[13,5]]);
  put('f',[[2,5],[4,2]]);put('R',[[2,2]]);put('E',[[13,8]]);
  put('h',[[1,1],[5,2],[9,5],[14,2],[14,4],[2,8],[7,9],[13,9]]);break;
 case 25: // A horizontal blast opening leads down to two different lower deliveries.
  row(5,1,14);put('X',[[8,5]]);source('D',8,2);
  put('C',[[3,6]]);row(7,2,4);put('1',[[5,8]]);put('#',[[5,9]]);
  put('O',[[9,7]]);row(8,8,10);put('2',[[7,9]]);put('#',[[6,9],[8,9],[9,9],[10,9]]);
  rect(11,6,14,9);put('I',[[11,7]]);put('J',[[12,7]]);put('m',[[13,7],[12,8]]);put('E',[[13,8]]);
  put('R',[[2,2]]);put('h',[[2,1],[5,2],[12,3],[1,8],[4,9],[9,6],[12,8],[13,7]]);break;
 case 26: // Route the bomb on an upper railway, then supply a separate lower exit bay.
  col(8);put('X',[[8,6]]);row(8,9,14);col(9,9,9);put('I',[[11,8]]);put('J',[[11,9]]);
  source('D',4,2);put('F',[[4,3]]);put('{',[[3,5],[4,5],[5,5],[6,5]]);row(6,3,6);a[6][3]='m';
  put('c',[[6,8]]);put('#',[[7,7],[9,9]]);
  put('C',[[2,7]]);row(8,1,3);put('1',[[4,8]]);put('#',[[4,9]]);
  source('C',11,2);put('>',[[11,5]]);put('#',[[11,6]]);put('2',[[12,7]]);
  put('R',[[2,9]]);put('E',[[14,9]]);
  put('h',[[1,2],[6,2],[1,8],[5,9],[10,2],[14,4],[10,7],[13,9]]);break;
 case 27: // Reuse the first weight; a solid staging ledge keeps the backfill safe.
  col(6);col(11);col(12);put('I',[[6,4],[6,5],[12,4]]);put('J',[[11,4]]);
  row(6,2,9);put('C',[[3,5]]);put('1',[[5,5]]);put('2',[[8,5]]);
  // The upper delivery stops on a ledge, NOT on top of the first crate.
  // Only a deliberate push sends it down the cleared shaft to I. The left
  // passage stays clear; the fragile support can be crossed in one safe walk.
  source('C',2,1);put('F',[[2,2]]);put('>',[[2,3],[3,3]]);row(4,2,4);
  put('R',[[2,9]]);put('E',[[13,5]]);
  put('h',[[3,2],[5,1],[1,8],[8,2],[10,7],[7,9],[13,2],[13,8]]);break;
 case 28: // Two upper jobs release a lower load, with a service door and a moss buffer.
  row(5,1,14);put('I',[[6,5],[11,5]]);rect(5,1,6,2);a[2][6]='m';
  put('C',[[2,2]]);row(3,1,3);put('1',[[4,4]]);
  put('C',[[7,3]]);row(4,7,9);put('1',[[9,3]]);
  source('C',11,4);put('I',[[11,5]]);
  put('<',[[11,7],[10,7],[9,7]]);row(8,9,11);put('2',[[8,8]]);put('#',[[8,9]]);
  row(7,12,14);col(12,8,9);rect(9,8,11,9);put('J',[[13,7]]);put('R',[[2,1]]);put('E',[[14,9]]);
  put('h',[[1,1],[4,1],[9,1],[13,2],[2,8],[6,9],[10,6],[13,8]]);break;
 case 29: // Clockwise tour: NW ledge, NE fragile freight, SE blast + sphere, SW vault.
  col(7);row(5,1,14);put('I',[[7,3]]);put('J',[[14,5]]);put('X',[[7,8]]);
  put('C',[[2,2]]);row(3,1,3);put('1',[[4,4]]);
  source('C',10,1);put('F',[[10,2]]);put('>',[[10,3],[11,3]]);row(4,10,11);put('2',[[12,4]]);
  source('D',8,6);put('#',[[8,9],[9,9]]);
  source('O',10,6);put('F',[[10,7]]);put('3',[[10,9]]);put('#',[[11,9]]);
  rect(1,6,4,9);put('K',[[4,8]]);put('m',[[2,7],[3,7],[3,8]]);put('E',[[2,8]]);
  put('R',[[2,1]]);put('h',[[1,1],[5,2],[8,1],[13,2],[13,7],[12,9],[6,9],[2,7]]);break;
 }
 return a.map(row=>row.join(''));
}
