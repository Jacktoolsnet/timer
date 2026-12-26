/** Chapter five follows the four-weight factory finale without a tutorial reset.
 * Five, then six final weights; shared docks, support bridges and circuit-locked
 * work routes couple the deliveries. Mowers enter in 45/48. */
export function robbyBalanceRows(level:number):string[]{
 if(!Number.isInteger(level)||level<40||level>=50)throw new Error('Unknown balance level');
 const a:string[][]=Array.from({length:11},(_,y)=>Array.from({length:16},(_,x)=>!x||x===15||!y||y===10?'#':'m'));
 const put=(s:string,cells:number[][])=>{for(const [x,y] of cells)a[y][x]=s;};
 const row=(y:number,l:number,r:number)=>{for(let x=l;x<=r;x++)a[y][x]='#';};
 const col=(x:number,t=1,b=9)=>{for(let y=t;y<=b;y++)a[y][x]='#';};
 const rect=(l:number,t:number,r:number,b:number)=>{for(let y=t;y<=b;y++)row(y,l,r);};
 const source=(s:string,x:number,y:number)=>{put(s,[[x,y]]);put('#',[[x-1,y],[x+1,y],[x,y-1]]);};
 switch(level){
 case 40: // Clear the resident dock, retain a soft receiver, then blast the way back.
  col(8);put('J',[[8,3]]);put('m',[[8,5]]);put('I',[[8,6],[8,7]]);
  row(6,1,7);put('X',[[4,6]]);put('#',[[4,8]]);
  rect(12,6,14,9);put('I',[[12,7]]);put('J',[[13,7]]);put('K',[[14,7]]);put('E',[[14,8]]);
  put('C',[[3,2]]);row(3,2,4);put('1',[[5,4]]);put('#',[[6,5],[4,6],[6,6],[5,8]]);
  source('C',6,1);put('F',[[6,2]]);put('p',[[6,3],[10,2]]);put('#',[[10,4],[9,6]]);put('1',[[9,5]]);
  put('C',[[10,3]]);put('2',[[11,5]]);put('#',[[11,6]]);
  source('D',10,6);put('F',[[10,7]]);put('q',[[10,8],[4,7]]);put('X',[[4,6],[3,7]]);
  put('C',[[2,8]]);row(9,1,4);put('3',[[3,8]]);
  put('O',[[13,2]]);put('#',[[12,2],[13,3],[14,5]]);put('3',[[14,4]]);
  put('R',[[2,1]]);put('h',[[1,1],[7,1],[1,7],[7,7],[9,1],[14,1],[11,8],[11,7]]);break;
 case 41: // Long cross hall: preserve a cracked staging ledge, then push into the lower shaft.
  row(5,1,14);put('I',[[3,5]]);put('m',[[10,5]]);
  rect(11,1,14,4);put('I',[[11,3]]);put('J',[[12,3]]);put('K',[[13,3]]);put('E',[[13,2]]);
  put('C',[[2,2]]);put('#',[[2,3]]);put('1',[[1,4]]);
  source('C',5,1);put('F',[[5,2],[5,5]]);row(5,6,7);put('m',[[8,5]]);put('1',[[8,7]]);put('#',[[8,8]]);
  put('C',[[12,7]]);row(8,10,13);put('2',[[10,7]]);
  put('O',[[2,7]]);put('#',[[1,7],[2,8]]);put('3',[[3,9]]);
  // The crate over the freight shaft must move first; III then opens both service entries.
  put('C',[[8,3]]);put('3',[[9,4]]);col(9,6,9);put('K',[[9,7],[10,5]]);
  put('R',[[1,1]]);put('h',[[4,1],[7,2],[10,4],[14,3],[1,6],[6,8],[8,9],[14,9]]);break;
 case 42: // A central vault with two approaches; remote blast exposes a side workshop.
  rect(5,3,9,6);put('I',[[5,5]]);put('J',[[6,5]]);put('K',[[7,5]]);put('m',[[8,5]]);put('E',[[8,4]]);
  col(11);put('X',[[11,4]]);put('p',[[3,4],[10,4]]);source('D',3,1);put('F',[[3,2]]);put('#',[[3,5],[10,5]]);
  put('C',[[3,7]]);row(8,2,4);put('1',[[5,9]]);
  put('C',[[8,1]]);row(2,7,9);put('1',[[6,2]]);
  put('C',[[13,2]]);put('#',[[13,3]]);put('2',[[12,5]]);put('#',[[12,6]]);
  put('O',[[12,7]]);put('#',[[12,8],[12,9]]);put('3',[[13,9]]);
  // Empty the I delivery shaft before loading it; II controls the lower side wing.
  put('C',[[5,7]]);put('2',[[6,7]]);put('#',[[6,8]]);row(6,12,14);put('J',[[14,6]]);
  put('R',[[1,9]]);put('h',[[1,1],[5,2],[1,6],[6,9],[10,1],[12,1],[14,6],[14,9]]);break;
 case 43: // Two left deliveries share a dock; unload the first before dispatching the second.
  row(4,4,10);source('C',5,1);source('C',7,1);source('C',9,1);put('F',[[5,2],[7,2],[9,2]]);
  put('{',[[4,3],[5,3],[6,3],[7,3],[8,3],[9,3],[10,3]]);put('c',[[7,9]]);
  put('p',[[3,3],[2,4]]);put('#',[[1,6],[2,6],[11,7]]);put('1',[[1,5],[2,5]]);put('2',[[11,6]]);
  rect(5,5,9,8);put('I',[[5,6]]);put('J',[[6,6]]);put('E',[[7,6]]);
  put('C',[[3,8],[11,8]]);row(9,1,3);row(9,10,13);put('1',[[2,8]]);put('2',[[13,8]]);
  put('R',[[1,9]]);put('h',[[1,1],[6,2],[14,1],[1,8],[4,6],[12,5],[10,8],[14,9]]);break;
 case 44: // The fifth weight becomes a support bridge, not an independent extra delivery.
  rect(5,2,10,4);rect(6,6,9,8);put('p',[[2,2],[6,3]]);put('h',[[7,3]]);
  put('m',[[9,3]]);put('r',[[8,3]]); // mowers cannot cross A: a harmless garden helper
  rect(11,6,14,9);put('I',[[11,8]]);put('J',[[12,8]]);put('K',[[13,8]]);put('E',[[14,8]]);
  put('C',[[3,4]]);row(5,2,3);put('1',[[4,6]]);put('#',[[4,7]]);
  put('C',[[12,2]]);row(3,12,13);put('1',[[14,4]]);put('#',[[14,5]]);
  put('C',[[3,8]]);row(9,2,4);put('2',[[4,8]]);
  put('O',[[8,5]]);put('3',[[10,6]]);put('#',[[10,7]]);
  put('C',[[10,4]]);put('1',[[11,5]]); // III's crate supports the sphere crossing above it
  put('f',[[2,6],[12,5]]);put('R',[[1,7]]);put('h',[[1,1],[4,1],[1,8],[5,9],[11,1],[14,2],[10,9]]);break;
 case 45: // Reverse the usual height: push a low load into A to supply an upper receiver.
  row(5,1,14);put('I',[[3,5]]);put('J',[[12,5]]);
  rect(8,6,11,9);put('I',[[8,8]]);put('J',[[9,8]]);put('K',[[10,8]]);put('E',[[10,9]]);
  put('C',[[3,2]]);row(3,2,4);put('1',[[5,4]]);
  put('C',[[12,2]]);row(3,12,13);put('2',[[14,4]]);
  put('p',[[4,8],[10,1]]);put('#',[[10,4],[9,5]]);put('2',[[9,4]]);
  put('C',[[2,8]]);row(9,1,4);
  put('C',[[6,7]]);put('#',[[6,8]]);put('3',[[5,9]]);
  put('O',[[12,7]]);put('#',[[11,7],[12,8]]);put('3',[[13,9]]);
  // Both I deliveries lead downstairs; both III weights unlock the upper unloading side.
  source('C',6,1);put('F',[[6,2]]);put('#',[[6,4]]);put('1',[[7,4]]);col(11,1,4);put('K',[[11,1],[11,2],[11,3],[11,4]]);put('I',[[8,6]]);put('m',[[9,6],[10,6],[11,6]]);
  put('R',[[1,1]]);put('h',[[1,2],[5,2],[8,3],[14,2],[1,7],[5,6],[7,9],[14,9]]);break;
 case 46: // Rescue the sixth weight from the blast zone before parking the first I delivery.
  row(5,1,14);put('X',[[6,5]]);put('p',[[3,3],[6,4]]);source('D',3,1);put('F',[[3,2]]);put('#',[[3,4]]);
  rect(11,6,14,9);put('I',[[11,7]]);put('J',[[12,7]]);put('K',[[13,7]]);put('m',[[14,7],[13,8]]);put('E',[[14,8]]);
  put('C',[[10,1]]);row(2,9,11);put('1',[[12,3]]);put('#',[[13,3],[11,4],[13,4],[12,6]]);put('m',[[12,5]]);
  put('C',[[5,2]]);put('#',[[5,3]]);put('1',[[4,4]]); // soft support at 4,5 would open the divider, so retain its solid base
  source('C',2,6);put('F',[[2,7]]);put('>',[[2,8],[3,8]]);put('#',[[2,9],[3,9],[4,9]]);put('2',[[4,8]]);
  put('C',[[7,7]]);row(8,6,8);put('3',[[9,9]]);
  put('O',[[8,4]]);put('#',[[8,5]]);put('3',[[9,4]]);
  // A crate sits inside the future blast zone and on the first I delivery's route.
  put('C',[[5,4]]);put('2',[[3,4]]);
  put('R',[[1,1]]);put('h',[[2,1],[6,1],[14,2],[10,4],[1,6],[5,8],[7,9],[14,7]]);break;

 case 47: // Three narrow workshops: sequential access, retained fragile staging and two soft foundations.
  col(5);col(10);put('m',[[5,7],[5,8],[5,9]]);put('J',[[10,6],[10,8]]);put('m',[[10,7]]);
  rect(1,1,4,4);put('I',[[4,3]]);put('J',[[3,3]]);put('K',[[2,3]]);put('E',[[2,2]]);
  put('p',[[3,5],[8,2]]);put('C',[[4,7]]);row(8,2,4);put('1',[[2,7]]);
  source('C',7,1);put('F',[[7,2],[7,5]]);put('#',[[8,5]]);put('2',[[9,5]]);put('#',[[8,6]]);put('m',[[9,8],[5,3]]);
  put('C',[[8,8]]);row(9,6,8);put('2',[[6,8]]);
  put('C',[[12,2]]);row(3,11,12);put('3',[[13,5]]);put('#',[[12,5],[12,6]]);
  put('O',[[12,7]]);put('#',[[11,7],[12,8]]);put('3',[[13,9]]);
  // Supply I first: its crate also plugs the only exit from the mower's pen.
  // II later opens the pen door, but the crate keeps the soft foundations safe.
  put('r',[[1,5]]);put('J',[[1,6]]);put('#',[[2,5],[2,6],[1,8]]);
  put('m',[[5,2],[5,6]]);put('#',[[4,3],[3,3]]);put('I',[[4,2]]);put('J',[[3,2]]);put('K',[[2,2]]);put('E',[[2,3]]);
  put('C',[[6,3]]);put('1',[[5,3]]); // clear the overhead load before using its support as a pushing position
  put('R',[[1,9]]);put('h',[[4,5],[4,9],[6,1],[9,4],[6,7],[11,1],[14,3],[14,9]]);break;
 case 48: // Opposing freight through A: unload on I before releasing the upper return load.
  col(7);put('I',[[7,8]]);put('m',[[7,4]]); // independent inspection path, not through an occupied pad
  rect(12,1,14,5);put('I',[[12,2]]);put('m',[[13,2],[14,2],[14,3],[13,3],[12,3],[12,4],[12,5]]);
  source('C',3,1);source('C',11,1);put('F',[[3,2],[11,2]]);put('#',[[10,2]]);
  put('p',[[3,3],[11,3]]);put('#',[[3,4]]); // preserve moss under the right dock until its first load is unloaded
  put('1',[[10,5]]);put('#',[[10,6]]);put('2',[[4,6]]);put('#',[[4,7]]);
  rect(8,7,11,9);put('I',[[8,8]]);put('J',[[9,8]]);put('K',[[10,8]]);put('E',[[10,9]]);
  put('C',[[5,6],[8,2]]);put('#',[[8,3],[8,6]]);put('#',[[5,7]]);put('3',[[6,9],[9,6]]);
  put('O',[[12,7]]);put('#',[[11,7],[12,8]]);put('3',[[13,9]]);
  put('C',[[6,4]]);put('K',[[7,4]]);put('m',[[7,1],[7,2]]);put('2',[[8,5]]); // III must reopen the loaded cross passage before the return freight
  put('R',[[1,9]]);put('h',[[1,1],[5,1],[5,4],[1,8],[8,4],[9,1],[14,6],[14,9]]);break;
 case 49: // A's three deliveries clear B's work route; II then releases B's waiting sixth load.
  col(8);put('m',[[8,8]]);col(11);put('m',[[11,1]]);put('X',[[11,3]]);
  rect(9,7,12,9);put('I',[[9,8]]);put('J',[[10,8]]);put('K',[[11,8]]);put('E',[[11,9]]);
  source('C',2,1);source('C',4,1);source('D',6,1);put('F',[[2,2],[4,2],[6,2]]);
  put('>',[[2,3],[3,3],[4,3],[5,3],[6,3]]);row(4,2,6);put('p',[[7,3],[10,2]]);put('#',[[10,4]]);
  put('1',[[9,5],[12,5]]);put('#',[[9,6],[12,6]]);
  put('C',[[2,6]]);row(7,2,3);put('2',[[4,8]]);put('#',[[3,8],[5,8]]);
  put('C',[[5,7]]);row(8,5,6);put('2',[[7,9]]);
  put('C',[[13,2]]);put('#',[[13,3],[14,5]]);put('3',[[14,4]]);
  put('C',[[6,6]]);put('q',[[7,6],[13,6]]);put('J',[[13,7]]);put('3',[[13,8]]);put('#',[[13,9]]);
  put('R',[[1,9]]);put('h',[[1,2],[7,1],[1,5],[5,5],[7,7],[9,1],[14,1],[14,9]]);break;

 }
 return a.map(r=>r.join(''));
}
