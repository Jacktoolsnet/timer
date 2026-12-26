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
  put('O',[[12,7]]);put('#',[[12,8]]);put('3',[[13,9]]); // lower right must remain outside the exit vault
  put('R',[[2,1]]);put('h',[[1,1],[7,1],[1,7],[9,7],[9,1],[14,1],[11,8],[11,9]]);break;
 case 51: // Two left loads open the service room; clear its resident before reversing.
  row(4,4,10);source('C',5,1);source('C',7,1);source('C',9,1);put('F',[[5,2],[7,2],[9,2]]);
  put('{',[[4,3],[5,3],[6,3],[7,3],[8,3],[9,3],[10,3]]);put('c',[[7,9]]);
  put('p',[[3,3],[2,4]]);put('#',[[1,6],[2,6]]);put('1',[[1,5],[2,5]]);
  rect(5,5,9,8);put('I',[[5,6]]);put('J',[[6,6]]);put('E',[[7,6]]);
  put('C',[[3,8]]);row(9,1,3);put('1',[[2,8]]);
  row(5,10,14);put('I',[[10,5],[11,5],[12,5]]);col(10,7,9);row(7,11,14);put('m',[[14,7]]);
  put('C',[[11,6]]);put('2',[[11,8],[13,6],[14,4]]); // arrival falls to 11,8 after resident moves
  put('#',[[11,9]]);put('m',[[11,7],[12,7]]);
  put('C',[[12,2]]);row(3,12,13);
  put('R',[[1,9]]);put('h',[[1,1],[6,2],[14,1],[1,8],[4,6],[13,4],[12,8],[14,9]]);break;
 case 52: // A stacked supply must be separated before the lower crate takes A upwards.
  col(5);put('m',[[5,2]]);put('I',[[5,8]]);col(10);put('m',[[10,1]]);
  rect(6,7,9,9);put('I',[[6,8]]);put('J',[[7,8]]);put('K',[[8,8]]);put('E',[[8,9]]);
  put('C',[[7,4]]);put('3',[[7,6]]);put('#',[[7,7],[5,6],[6,6],[8,6]]);
  put('O',[[5,5]]);put('1',[[8,5]]);
  put('C',[[2,7],[2,8]]);row(9,2,4);put('3',[[1,9]]);
  put('p',[[4,8],[12,2]]);put('C',[[12,3]]);put('#',[[12,4],[11,6],[13,6]]);put('1',[[11,5]]);put('2',[[13,5]]);
  row(6,11,14);put('I',[[14,6]]);put('C',[[12,7]]);put('#',[[12,8]]);put('2',[[11,9]]);
  put('#',[[9,6]]);put('R',[[1,1]]);put('h',[[3,1],[4,4],[1,6],[4,9],[7,1],[9,4],[11,1],[14,9]]);break;
 case 53: // A -> low relay -> B -> high receiver; the first final weight supports the next.
  rect(6,7,9,9);put('m',[[9,7]]);put('I',[[6,8]]);put('J',[[7,8]]);put('E',[[8,8]]);
  source('C',3,1);source('C',5,1);put('F',[[3,2],[5,2]]);put('>',[[3,3],[4,3],[5,3],[6,3]]);row(4,3,6);
  put('p',[[6,3],[11,7]]);put('#',[[11,8]]);put('q',[[12,7],[8,2]]);put('#',[[8,4]]);
  put('C',[[8,3]]);put('1',[[7,5],[9,5],[4,9]]);put('#',[[7,6],[9,6]]);put('2',[[9,4],[11,4],[12,9]]);put('#',[[11,5]]);
  put('C',[[2,7]]);row(8,2,3);put('C',[[12,2],[13,8]]);put('#',[[12,3]]);
  put('t',[[2,5],[14,3]]);put('R',[[1,9]]);put('h',[[1,1],[7,1],[1,6],[5,8],[10,1],[14,1],[11,6],[14,9]]);break;
 case 54: // II releases the contained mower; its excavation dispatches the prepared A freight.
  rect(5,1,8,4);put('I',[[8,2]]);put('J',[[7,2]]);put('K',[[6,2]]);put('E',[[6,3]]);
  source('C',3,1);put('F',[[3,2]]);col(2,2,5);col(4,2,5);put('J',[[3,3]]);put('u',[[3,5]]);put('p',[[3,6],[12,2]]);
  put('C',[[12,3]]);put('#',[[12,4],[11,6],[13,6]]);put('1',[[11,5],[13,5]]);
  put('C',[[2,8]]);row(9,2,3);put('2',[[4,9]]);
  put('C',[[8,8]]);row(9,7,8);put('2',[[9,9]]);
  put('C',[[7,5]]);put('#',[[7,6],[6,8]]);put('3',[[6,7]]);
  col(10);put('m',[[10,1]]);put('I',[[10,7]]);row(6,11,14);put('I',[[14,6]]);
  put('C',[[12,7]]);put('#',[[12,8]]);put('3',[[13,9]]);
  put('q',[[5,5],[14,2]]);put('f',[[1,4],[9,2]]);put('R',[[1,9]]);put('h',[[1,1],[5,9],[8,5],[9,1],[11,1],[14,1],[11,8],[14,9]]);break;
 case 55: // The lower receiver must unload before B, while C waits on the completed II circuit.
  row(5,1,14);put('X',[[8,5]]);put('m',[[6,5]]);source('D',3,1);put('F',[[3,2]]);put('p',[[3,3],[7,5]]);put('#',[[3,4],[7,6]]);
  rect(12,1,14,5);put('I',[[12,3]]);put('J',[[13,3]]);put('K',[[14,3]]);put('E',[[14,4]]);
  source('C',6,1);put('F',[[6,2]]);put('q',[[6,3],[12,7]]);put('C',[[12,8]]);put('#',[[12,9]]);put('2',[[11,9]]);put('1',[[13,9]]);
  put('C',[[5,7]]);row(8,5,6);put('2',[[7,9]]);
  put('C',[[2,7]]);put('#',[[2,8]]);put('3',[[3,9]]);
  put('C',[[10,2]]);put('#',[[10,3]]);put('3',[[8,7]]);put('#',[[8,8]]);
  put('C',[[9,7]]);put('t',[[10,7],[5,2]]);put('J',[[5,3]]);put('#',[[5,4],[4,4]]);put('1',[[4,3]]);
  put('R',[[1,1]]);put('h',[[1,2],[7,1],[9,1],[11,2],[1,6],[4,7],[8,9],[14,9]]);break;
 case 56: // I's arriving weight becomes B's support; the opposing A return has another job.
  col(6);put('m',[[6,1],[6,4]]);put('I',[[6,8]]);put('m',[[6,7]]);col(11);put('m',[[11,1],[11,2],[11,4],[11,7],[11,8],[11,9]]);
  rect(12,6,14,9);put('I',[[12,7]]);put('J',[[13,7]]);put('K',[[14,7]]);put('E',[[14,8]]);
  source('C',2,1);source('C',9,1);put('F',[[2,2],[9,2]]);put('>',[[2,3],[3,3]]);put('#',[[2,4],[4,5]]);put('p',[[4,3],[9,3]]);
  put('C',[[9,4]]);put('#',[[7,6],[10,7]]);put('2',[[7,5]]);put('1',[[10,6]]);
  put('3',[[3,5],[11,5]]);put('#',[[3,6],[11,6]]);
  put('C',[[4,7]]);put('q',[[5,7],[10,2]]);put('I',[[10,3]]);
  put('C',[[2,8],[7,7],[12,2]]);row(9,2,3);put('1',[[4,9],[8,9]]);put('#',[[7,8]]);put('2',[[13,5]]);
  put('R',[[1,9]]);put('h',[[1,1],[5,1],[1,6],[5,9],[7,1],[14,2],[12,5],[14,5]]);put('#',[[14,9]]);break;
 case 57: // III only controls the magnetic dispatch, never the exit plates.
  rect(10,7,14,9);put('m',[[10,7]]);put('I',[[10,8]]);put('J',[[11,8]]);put('E',[[12,8]]);
  put('O',[[4,2]]);row(3,3,8);put('U',[[9,2]]);put('c',[[1,9]]);put('p',[[8,2],[12,3]]);
  put('C',[[12,4]]);put('#',[[12,5]]);put('2',[[11,6],[11,5],[4,9]]);put('#',[[10,5]]);put('#',[[11,7],[13,7]]);
  put('C',[[2,8]]);row(9,2,3);
  source('C',13,1);put('F',[[13,2]]);put('q',[[13,3],[3,4]]);put('#',[[3,6],[2,6]]);put('1',[[2,5]]);
  source('C',10,1);put('F',[[10,2]]);put('t',[[10,3],[6,4]]);put('J',[[6,5]]);put('#',[[6,6],[7,7]]);put('1',[[7,6]]);
  put('C',[[5,8],[9,7]]);put('#',[[5,9],[9,8]]);put('1',[[6,9],[8,9]]);
  put('R',[[1,1]]);put('h',[[2,1],[6,1],[1,5],[4,7],[7,9],[11,1],[14,4],[14,6]]);break;
 case 58: // III grants the rescue position; only then may the shared dock receive its bomb.
  col(12);put('m',[[12,1],[12,2],[12,3]]);put('K',[[12,4]]);put('X',[[12,5]]);put('#',[[13,4]]);
  rect(5,3,8,6);put('I',[[5,5]]);put('J',[[6,5]]);put('K',[[7,5]]);put('E',[[7,4]]);
  source('C',1,1);source('D',3,1);put('F',[[1,2],[3,2]]);put('>',[[1,3],[2,3]]);put('#',[[1,4],[3,4]]);put('p',[[3,3],[11,3]]);
  put('C',[[11,4]]);put('#',[[11,6],[9,7]]);put('2',[[9,6]]);
  put('C',[[3,4]]);put('#',[[3,5],[2,6]]);put('2',[[2,5]]);
  put('C',[[7,1]]);put('#',[[7,2]]);put('3',[[6,2]]);
  put('C',[[13,2]]);put('#',[[14,5]]);put('3',[[14,4]]);
  put('C',[[5,7],[7,7]]);put('#',[[5,8],[7,8],[13,8]]);put('1',[[4,9],[8,9],[13,7]]);
  put('q',[[2,8],[14,1]]);put('R',[[1,9]]);put('h',[[4,1],[8,1],[1,6],[6,9],[9,1],[13,1],[10,8],[14,9]]);break;
 case 59: // Final relay: III before the first dock, II before its upper supporting arrival.
  rect(6,7,9,9);put('m',[[9,7]]);put('I',[[9,8]]);put('J',[[8,8]]);put('K',[[7,8]]);put('E',[[7,9]]);
  source('C',3,1);source('C',5,1);put('F',[[3,2],[5,2]]);put('>',[[3,3],[4,3],[5,3],[6,3]]);row(4,3,6);
  put('p',[[6,3],[11,7]]);put('#',[[11,8]]);put('q',[[12,7],[8,2]]);put('#',[[8,4]]);put('K',[[10,7]]);
  put('C',[[8,3]]);put('1',[[7,5],[9,5],[4,9]]);put('#',[[7,6],[9,6]]);put('2',[[9,4],[11,4],[12,9]]);put('#',[[11,5]]);
  put('C',[[2,7]]);row(8,2,3);put('C',[[12,2],[13,8]]);put('#',[[12,3]]);
  put('C',[[6,5]]);put('3',[[5,7],[14,8]]);put('#',[[5,8],[6,6],[14,9]]);
  source('C',14,5);put('t',[[2,5],[14,3]]);put('R',[[1,9]]);put('h',[[1,1],[7,1],[1,6],[3,9],[10,1],[14,1],[11,6],[13,9]]);put('#',[[5,9]]);break;
 default:throw new Error('Spatial draft not authored');
 }
 return a.map(r=>r.join(''));
}
