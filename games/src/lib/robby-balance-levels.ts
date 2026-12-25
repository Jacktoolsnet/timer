/** Chapter five: keep foundations, prepare transfers and reuse work space.
 * Four real deliveries continue level 40; the last act needs five. No new rules. */
export function robbyBalanceRows(level:number):string[]{
 if(!Number.isInteger(level)||level<40||level>=50)throw new Error('Unknown balance level');
 const a:string[][]=Array.from({length:11},(_,y)=>Array.from({length:16},(_,x)=>!x||x===15||!y||y===10?'#':'m'));
 const put=(s:string,cells:number[][])=>{for(const [x,y] of cells)a[y][x]=s;};
 const row=(y:number,l:number,r:number)=>{for(let x=l;x<=r;x++)a[y][x]='#';};
 const col=(x:number,t=1,b=9)=>{for(let y=t;y<=b;y++)a[y][x]='#';};
 const rect=(l:number,t:number,r:number,b:number)=>{for(let y=t;y<=b;y++)row(y,l,r);};
 const source=(s:string,x:number,y:number)=>{put(s,[[x,y]]);put('#',[[x-1,y],[x+1,y],[x,y-1]]);};
 switch(level){
 case 40: // Four deliveries; the first receiver deliberately keeps a soft moss foundation.
  col(8);put('I',[[8,7]]);rect(12,6,14,9);put('I',[[12,7]]);put('J',[[13,7]]);put('K',[[14,7]]);put('E',[[14,8]]);
  put('C',[[3,2]]);row(3,2,4);put('1',[[5,5]]);put('#',[[4,5],[6,5],[4,6],[6,6],[5,8]]);
  source('C',6,1);put('F',[[6,2]]);put('p',[[6,3],[10,2]]);put('#',[[10,4],[9,6]]);put('1',[[9,5]]);
  put('C',[[2,8]]);row(9,1,4);put('2',[[4,8]]);
  put('O',[[13,2]]);put('#',[[12,2],[13,3],[14,5]]);put('3',[[14,4]]);
  put('R',[[2,7]]);put('h',[[1,1],[7,1],[1,7],[7,7],[9,1],[14,1],[11,8],[11,7]]);break;
 case 41: // Long cross hall: preserve a cracked staging ledge, then push into the lower shaft.
  row(5,1,14);put('I',[[3,5]]);put('m',[[10,5]]);
  rect(11,1,14,4);put('I',[[11,3]]);put('J',[[12,3]]);put('K',[[13,3]]);put('E',[[13,2]]);
  put('C',[[2,2]]);put('#',[[2,3]]);put('1',[[1,4]]);
  source('C',5,1);put('F',[[5,2],[5,5]]);row(5,6,7);put('m',[[8,5]]);put('1',[[8,7]]);put('#',[[8,8]]);
  put('C',[[12,7]]);row(8,10,13);put('2',[[10,7]]);
  put('O',[[2,7]]);put('#',[[1,7],[2,8]]);put('3',[[3,9]]);
  put('R',[[1,1]]);put('h',[[4,1],[7,2],[9,4],[14,3],[1,6],[6,8],[9,9],[14,9]]);break;
 case 42: // A central vault with two approaches; remote blast exposes a side workshop.
  rect(5,3,9,6);put('I',[[5,5]]);put('J',[[6,5]]);put('K',[[7,5]]);put('m',[[8,5]]);put('E',[[8,4]]);
  col(11);put('X',[[11,4]]);put('p',[[3,4],[10,4]]);source('D',3,1);put('F',[[3,2]]);put('#',[[3,5],[10,5]]);
  put('C',[[3,7]]);row(8,2,4);put('1',[[5,9]]);
  put('C',[[8,1]]);row(2,7,9);put('1',[[6,2]]);
  put('C',[[13,2]]);put('#',[[13,3]]);put('2',[[12,5]]);put('#',[[12,6]]);
  put('O',[[12,7]]);put('#',[[12,8],[12,9]]);put('3',[[13,9]]);
  put('R',[[1,9]]);put('h',[[1,1],[5,2],[1,6],[6,8],[10,1],[12,1],[14,6],[14,9]]);break;
 case 43: // A travelling crate lends I its weight; freight replaces it before it continues to II.
  col(6);put('I',[[6,5],[6,6],[6,8]]);col(10,1,7);put('m',[[10,5],[10,6]]);put('I',[[10,3]]);
  rect(11,1,14,4);put('J',[[11,3]]);put('K',[[12,3]]);put('m',[[13,3]]);put('E',[[13,2]]);
  row(7,2,9);put('C',[[3,6]]);put('1',[[5,6]]);put('2',[[9,6]]);
  source('C',2,1);put('F',[[2,2]]);put('p',[[2,4],[4,2]]);put('#',[[2,5],[4,3]]);
  put('C',[[11,6]]);row(7,10,12);put('m',[[10,7]]);put('3',[[13,8]]);put('#',[[13,9]]);
  put('O',[[3,8]]);put('#',[[2,8],[3,9]]);put('3',[[4,9]]);
  put('R',[[1,9]]);put('h',[[1,1],[5,1],[1,8],[5,8],[8,1],[9,9],[14,6],[14,9]]);break;
 case 44: // Quiet open courtyards, four familiar jobs on permanent shelves. No fragile release.
  rect(5,2,10,4);rect(6,6,9,8);put('p',[[2,2],[8,3]]);put('h',[[7,3]]); // a calm inspection annex
  rect(11,6,14,9);put('I',[[11,8]]);put('J',[[12,8]]);put('K',[[13,8]]);put('E',[[14,8]]);
  put('C',[[3,4]]);row(5,2,3);put('1',[[4,6]]);put('#',[[4,7]]);
  put('C',[[12,2]]);row(3,12,13);put('1',[[14,4]]);put('#',[[14,5]]);
  put('C',[[3,8]]);row(9,2,4);put('2',[[4,8]]);
  put('O',[[8,5]]);put('3',[[10,6]]);put('#',[[10,7]]);
  put('f',[[2,6],[12,5]]);put('R',[[1,7]]);put('h',[[1,1],[4,1],[1,8],[5,9],[11,1],[14,2],[10,9]]);break;
 case 45: // Twin freight over one address, plus three local receivers: five simultaneous weights.
  col(7);put('m',[[7,7],[7,8]]);rect(11,5,14,9);put('I',[[11,7]]);put('K',[[12,7]]);put('m',[[13,7],[14,7],[13,8]]);put('E',[[14,8]]);
  source('C',3,1);source('C',5,1);put('F',[[3,2],[5,2]]);put(']',[[3,3],[4,3],[5,3]]);row(4,4,5);put('b',[[6,6]]);
  put('p',[[2,3],[9,1]]);put('#',[[9,4]]);put('1',[[8,5],[10,4]]);put('#',[[8,6],[10,5]]);
  put('C',[[2,6]]);row(7,1,3);put('3',[[4,8]]);put('#',[[4,9]]);
  put('C',[[12,2]]);row(3,11,13);put('3',[[14,4]]);put('#',[[14,5]]);
  put('C',[[8,8]]);row(9,8,10);put('3',[[10,8]]);
  put('R',[[1,9]]);put('h',[[1,1],[6,1],[1,8],[5,6],[8,1],[11,1],[14,3],[13,8]]);break;
 case 46: // A protected moss foundation, a lower belt and a bomb-opened gallery; five loads.
  row(5,1,14);put('X',[[6,5]]);put('p',[[3,3],[6,4]]);source('D',3,1);put('F',[[3,2]]);put('#',[[3,4]]);
  rect(11,6,14,9);put('I',[[11,7]]);put('J',[[12,7]]);put('K',[[13,7]]);put('m',[[14,7],[13,8]]);put('E',[[14,8]]);
  put('C',[[10,1]]);row(2,9,11);put('1',[[12,3]]);put('#',[[13,3],[11,4],[13,4],[12,6]]);put('m',[[12,5]]);
  put('C',[[5,2]]);put('#',[[5,3]]);put('1',[[4,4]]); // soft support at 4,5 would open the divider, so retain its solid base
  source('C',2,6);put('F',[[2,7]]);put('>',[[2,8],[3,8]]);put('#',[[2,9],[3,9],[4,9]]);put('2',[[4,8]]);
  put('C',[[7,7]]);row(8,6,8);put('3',[[9,9]]);
  put('O',[[8,4]]);put('#',[[8,5]]);put('3',[[9,4]]);
  put('R',[[1,1]]);put('h',[[2,1],[6,1],[14,2],[10,4],[1,6],[5,8],[7,9],[14,7]]);break;

 case 47: // Three narrow workshops: sequential access, retained fragile staging and two soft foundations.
  col(5);col(10);put('I',[[5,6]]);put('J',[[10,6],[10,8]]);put('m',[[10,7]]);
  rect(1,1,4,4);put('I',[[4,3]]);put('J',[[3,3]]);put('K',[[2,3]]);put('E',[[2,2]]);
  put('p',[[3,5],[8,2]]);put('C',[[3,7]]);row(8,2,4);put('1',[[2,7]]);
  source('C',7,1);put('F',[[7,2],[7,5]]);put('#',[[8,5]]);put('2',[[9,5]]);put('#',[[8,6]]);put('m',[[9,8],[5,3]]);
  put('C',[[8,8]]);row(9,6,8);put('2',[[6,8]]);
  put('C',[[12,2]]);row(3,11,12);put('3',[[13,5]]);put('#',[[12,5],[12,6]]);
  put('O',[[12,7]]);put('#',[[11,7],[12,8]]);put('3',[[13,9]]);
  put('R',[[1,9]]);put('h',[[1,5],[4,9],[6,1],[9,4],[6,7],[11,1],[14,3],[14,9]]);break;
 case 48: // A long upper bridge lends its only I-weight, while three different lower landings supply III.
  col(7,1,4);put('I',[[7,3]]);put('m',[[7,2]]);row(4,2,12);
  rect(10,1,14,2);put('J',[[10,1]]);put('I',[[11,1]]);put('K',[[12,1]]);put('E',[[13,1]]);put('m',[[10,2]]);
  source('C',2,1);put('F',[[2,2]]);put('p',[[2,3],[5,1]]);put('#',[[5,2]]);
  put('C',[[4,3]]);put('1',[[6,3]]);put('2',[[12,3]]);
  put('C',[[3,6]]);row(7,2,4);put('3',[[5,8]]);put('#',[[5,9]]);
  put('C',[[8,6]]);row(7,7,9);put('3',[[10,8]]);put('#',[[9,8],[11,8]]);
  put('O',[[12,6]]);put('#',[[11,6],[12,7]]);put('3',[[13,9]]);
  put('R',[[2,9]]);put('h',[[4,1],[8,1],[14,3],[1,5],[6,5],[1,8],[7,9],[14,9]]);break;
 case 49: // Shared address in three acts: blast, first freight, second freight. Five final weights.
  col(8);put('m',[[8,8]]);col(11);put('m',[[11,1]]);put('X',[[11,3]]);
  rect(9,7,12,9);put('I',[[9,8]]);put('J',[[10,8]]);put('K',[[11,8]]);put('E',[[11,9]]);
  source('C',2,1);source('C',4,1);source('D',6,1);put('F',[[2,2],[4,2],[6,2]]);
  put('>',[[2,3],[3,3],[4,3],[5,3],[6,3]]);row(4,2,6);put('p',[[7,3],[10,2]]);put('#',[[10,4]]);
  put('1',[[9,5],[12,5]]);put('#',[[9,6],[12,6]]);
  put('C',[[2,6]]);row(7,2,3);put('2',[[4,8]]);put('#',[[3,8],[5,8]]);
  put('C',[[5,7]]);row(8,5,6);put('2',[[7,9]]);
  put('C',[[13,2]]);put('#',[[13,3],[14,5]]);put('3',[[14,4]]);
  put('R',[[1,9]]);put('h',[[1,2],[7,1],[1,5],[5,5],[7,7],[9,1],[14,1],[13,9]]);break;

 }
 return a.map(r=>r.join(''));
}
