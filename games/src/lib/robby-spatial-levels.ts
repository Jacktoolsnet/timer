/** Chapter six: six final weights from the outset; coupled freight, retained
 * supports and service routes continue the control-room finale of level 50.
 * No new physics, compulsory timers or random-dependent solutions. */
export function robbySpatialRows(level:number):string[]{
 if(!Number.isInteger(level)||level<50||level>=60)throw new Error('Unknown spatial level');
 const a:string[][]=Array.from({length:11},(_,y)=>Array.from({length:16},(_,x)=>!x||x===15||!y||y===10?'#':'m'));
 const put=(s:string,cells:number[][])=>{for(const [x,y] of cells)a[y][x]=s;};
 const row=(y:number,l:number,r:number)=>{for(let x=l;x<=r;x++)a[y][x]='#';};
 const col=(x:number,t=1,b=9)=>{for(let y=t;y<=b;y++)a[y][x]='#';};
 const rect=(l:number,t:number,r:number,b:number)=>{for(let y=t;y<=b;y++)row(y,l,r);};
 const source=(s:string,x:number,y:number)=>{put(s,[[x,y]]);put('#',[[x-1,y],[x+1,y],[x,y-1]]);};
 switch(level){
 case 50: // Resident -> II; first freight -> I; II automatically dispatches B's bomb.
  col(8);put('J',[[8,3]]);put('m',[[8,5]]);put('I',[[8,6],[8,7]]);
  row(6,1,7);put('X',[[4,6],[3,7]]);put('#',[[4,8]]);
  rect(5,6,8,9);put('I',[[5,7]]);put('J',[[6,7]]);put('K',[[7,7]]);put('E',[[7,8]]);
  put('C',[[3,2]]);row(3,2,4);put('1',[[5,4]]);put('#',[[6,5],[4,6],[6,6],[5,8]]);
  source('C',6,1);put('F',[[6,2]]);put('p',[[6,3],[10,2]]);put('#',[[10,4],[9,6]]);put('1',[[9,5]]);
  put('C',[[10,3]]);put('2',[[11,5]]);put('#',[[11,6]]);
  source('D',10,6);put('J',[[10,7]]);put('q',[[10,8],[4,7]]);
  put('C',[[2,8],[12,2]]);row(9,1,4);row(3,12,13);put('3',[[3,8]]);put('2',[[14,4]]);put('#',[[14,5]]);
  put('O',[[12,7]]);put('#',[[12,8],[11,7]]);put('3',[[13,9]]); // lower right must remain outside the exit vault
  put('R',[[2,1]]);put('h',[[1,1],[7,1],[1,7],[9,7],[9,1],[14,1],[11,8],[11,9]]);break;
 case 51: // Two left loads open the service room; clear its resident before reversing.
  row(4,4,10);source('C',5,1);source('C',7,1);source('C',9,1);put('F',[[5,2],[7,2],[9,2]]);
  put('{',[[4,3],[5,3],[6,3],[7,3],[8,3],[9,3],[10,3]]);put('c',[[7,9]]);
  put('p',[[3,3],[2,4]]);put('#',[[1,6],[2,6]]);put('1',[[1,5],[2,5]]);
  rect(5,5,9,8);put('I',[[5,6]]);put('J',[[6,6]]);put('E',[[7,6]]);
  put('C',[[3,8]]);row(9,1,3);put('1',[[2,8]]);
  row(5,10,14);put('I',[[10,5],[11,5]]);col(10,7,9);row(7,11,14);put('m',[[14,7]]);
  put('C',[[11,6]]);put('2',[[11,8],[13,6],[14,4]]); // arrival falls to 11,8 after resident moves
  put('#',[[11,9]]);put('m',[[11,7]]);
  put('C',[[12,2]]);row(3,12,13);
  put('R',[[1,9]]);put('h',[[1,1],[6,2],[14,1],[1,8],[4,6],[12,5],[12,8],[14,9]]);break;
 case 52: // A stacked supply must be separated before the lower crate takes A upwards.
  col(5);put('m',[[5,2]]);put('I',[[5,8]]);col(10);put('m',[[10,1]]);put('I',[[10,6]]);
  rect(6,7,9,9);put('I',[[6,8]]);put('J',[[7,8]]);put('K',[[8,8]]);put('E',[[8,9]]);
  put('C',[[7,4]]);put('3',[[7,6]]);put('#',[[7,7],[5,6],[6,6],[8,6]]);
  put('O',[[5,5]]);put('1',[[8,5]]);
  put('C',[[2,7],[2,8]]);row(9,2,4);put('3',[[1,9]]);
  put('p',[[4,8],[12,2]]);put('C',[[12,3]]);put('#',[[12,4],[11,6],[13,6]]);put('1',[[11,5]]);put('2',[[13,5]]);
  row(6,11,14);put('I',[[14,6]]);put('C',[[12,7]]);put('#',[[12,8]]);put('2',[[11,9]]);
  put('R',[[1,1]]);put('h',[[3,1],[4,4],[1,6],[4,9],[7,1],[9,6],[11,1],[14,9]]);break;
 default:throw new Error('Spatial draft not authored');
 }
 return a.map(r=>r.join(''));
}
