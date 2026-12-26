/** Chapter seven: controlled autonomous work, prepared laser handovers and
 * eight to ten coupled weights. No new movement rules or shorter clocks. */
export function robbyRhythmRows(level:number):string[]{
 if(!Number.isInteger(level)||level<60||level>=70)throw new Error('Unknown rhythm level');
 const a:string[][]=Array.from({length:11},(_,y)=>Array.from({length:16},(_,x)=>!x||x===15||!y||y===10?'#':'m'));
 const put=(s:string,cells:number[][])=>{for(const [x,y] of cells)a[y][x]=s;};
 const row=(y:number,l:number,r:number)=>{for(let x=l;x<=r;x++)a[y][x]='#';};
 const col=(x:number,t=1,b=9)=>{for(let y=t;y<=b;y++)a[y][x]='#';};
 const rect=(l:number,t:number,r:number,b:number)=>{for(let y=t;y<=b;y++)row(y,l,r);};
 const source=(s:string,x:number,y:number)=>{put(s,[[x,y]]);put('#',[[x-1,y],[x+1,y],[x,y-1]]);};
 const mowerShaft=(x:number,gate:string,pad:string)=>{
  col(x-1,1,5);col(x+1,1,5);put('C',[[x,1]]);put('F',[[x,2]]);put(gate,[[x,3]]);put('u',[[x,5]]);put(pad,[[x,6]]);
 };
 switch(level){
 case 60: // Two side unloadings precede the I-powered helper and its central third arrival.
  mowerShaft(3,'I','p');put('p',[[11,2]]);put('q',[[1,7],[7,6]]);
  put('C',[[2,6],[11,3],[5,7],[8,7],[2,8],[8,2],[13,2]]);
  put('#',[[2,7],[5,8],[8,8],[2,9],[8,3]]);
  put('1',[[12,5],[6,9],[9,9]]);put('2',[[10,5],[1,9],[9,4]]);put('3',[[11,5],[14,4]]);
  put('#',[[10,6],[11,6],[12,6],[9,5],[14,5],[13,3]]);
  put('Z',[[10,3]]);put('Y',[[12,3]]);
  rect(11,7,14,9);put('I',[[11,8]]);put('J',[[12,8]]);put('K',[[13,8]]);put('E',[[13,9]]);
  put('R',[[4,9]]);put('h',[[1,1],[6,1],[7,4],[1,8],[7,9],[10,9],[13,1],[14,6]]);break;
 case 61: // I dispatches the helper; III then returns a final load onto the first receiver's roof.
  mowerShaft(13,'I','p');put('p',[[5,3]]);put('C',[[5,4],[12,6],[2,8],[5,8],[9,4],[10,8]]);
  put('#',[[12,7],[2,9],[5,9],[11,4],[10,9],[3,5],[9,5],[10,7]]);
  put('1',[[4,6],[3,9],[6,9]]);put('2',[[6,6],[10,6],[4,5]]);put('3',[[5,6],[11,9]]);
  put('#',[[4,7],[5,7],[6,7]]);put('Z',[[4,4]]);put('Y',[[6,4]]);
  source('C',9,1);put('K',[[9,2]]);put('q',[[9,3],[3,4]]);
  rect(1,1,3,3);put('I',[[3,2]]);put('J',[[2,2]]);put('K',[[1,2]]);put('E',[[1,3]]);put('#',[[1,4]]);
  put('R',[[7,9]]);put('h',[[4,1],[7,1],[1,5],[1,9],[7,8],[8,9],[11,2],[14,8]]);break;
 case 62: // III opens the launch buffer; two A/B transshipments build a two-floor receiver before I releases the helper.
  mowerShaft(13,'I','t');put('t',[[2,5]]);put('#',[[2,6],[3,6]]);put('2',[[3,5]]);
  source('C',3,1);source('C',5,1);put('F',[[3,2],[5,2]]);put('>',[[3,3],[4,3]]);put('K',[[5,3]]);row(4,3,6);
  put('p',[[6,3],[11,7]]);put('q',[[12,7],[8,2]]);put('#',[[11,8],[8,4]]);
  put('C',[[8,3],[2,8],[13,8],[6,5],[9,7]]);row(9,2,3);put('#',[[13,9],[6,6],[9,8]]);
  put('1',[[7,5],[9,5],[4,9]]);put('2',[[9,4],[12,9]]);put('3',[[5,6],[10,9]]);
  put('#',[[7,6],[9,6],[5,7]]);put('Z',[[7,3],[10,7]]);put('Y',[[9,3]]);
  rect(5,7,8,9);put('m',[[8,7]]);put('I',[[5,8]]);put('J',[[6,8]]);put('K',[[7,8]]);put('E',[[7,9]]);
  put('R',[[1,9]]);put('h',[[1,1],[7,1],[1,6],[4,7],[10,1],[11,6],[14,7],[14,9]]);break;
 // The bare tile immediately before each mobile helper's plate is intentional:
 // a belt there would return it in the same tick, making its blocking crate redundant.
 // Two feeder belts keep the helper away from the vertical drop: its blocker
 // arrives horizontally and waits safely instead of ever falling onto it.
 case 63: // A mobile fourth worker becomes a stable I input only after II delivers its conveyor backstop.
  put('r',[[8,4]]);put('>',[[6,4],[7,4]]);put('1',[[9,4]]);source('C',6,2);put('J',[[6,3]]);
  put('#',[[5,3],[7,3],[8,3],[9,3],[5,4],[10,4],[6,5],[7,5],[8,5],[9,5]]);
  source('C',12,1);put('I',[[12,2]]);put('p',[[12,3],[4,3]]);put('C',[[4,4]]);put('#',[[4,5]]);
  put('2',[[3,5],[14,6],[6,9]]);put('3',[[12,7],[10,8]]);put('1',[[3,8],[12,8]]);put('q',[[5,4],[11,6]]);
  put('C',[[13,4],[2,7],[11,7],[9,7],[5,8]]);
  put('#',[[3,6],[5,6],[13,5],[14,7],[2,8],[3,9],[11,8],[11,9],[12,9],[9,8],[10,9],[5,9]]);
  put('Z',[[3,4]]);put('Y',[[10,7],[14,4]]);
  rect(1,1,3,3);put('I',[[3,2]]);put('J',[[2,2]]);put('K',[[1,2]]);put('E',[[1,3]]);put('#',[[1,4]]);
  put('R',[[7,9]]);put('h',[[4,1],[10,1],[1,5],[4,7],[7,7],[8,9],[13,3],[14,9]]);break;
 case 64: // I releases the demolition helper; the opened vault dispatches two distinct loads through B.
  mowerShaft(2,'I','p');put('D',[[2,1]]);put('p',[[8,6]]);put('X',[[3,2]]);
  rect(4,1,7,3);put('m',[[4,2]]);put('C',[[5,1],[5,2]]);put('q',[[6,2],[10,2]]);
  put('C',[[10,3],[5,7],[8,7],[12,7],[3,7],[2,8]]);
  put('1',[[6,9],[9,9],[13,9]]);
  put('2',[[9,5],[11,5],[4,9]]);put('3',[[10,5],[1,9],[14,4]]);
  put('C',[[13,2]]);put('#',[[13,3],[14,5],[9,6],[10,6],[11,6],[5,8],[8,8],[12,8],[2,9]]);
  put('Z',[[9,3]]);put('Y',[[11,3],[4,7]]);
  rect(4,4,7,6);put('I',[[7,5]]);put('J',[[6,5]]);put('K',[[5,5]]);put('E',[[5,4]]);
  put('R',[[8,9]]);put('h',[[1,7],[4,8],[6,7],[7,9],[9,1],[11,1],[14,6],[14,9]]);break;
 case 65: // I clears the second receiver; two separately gated helpers finish both central landings.
  mowerShaft(2,'I','p');mowerShaft(14,'J','q');put('p',[[6,2]]);put('q',[[10,2]]);
  put('C',[[6,3],[10,3],[3,6],[13,6],[5,7],[5,8],[12,7]]);
  put('#',[[3,7],[5,9],[12,8]]);put('I',[[9,3]]);
  put('1',[[5,5],[6,9],[11,9]]);put('2',[[7,5],[9,5],[4,9]]);put('3',[[6,5],[10,5],[11,5]]);
  put('#',[[5,6],[6,6],[7,6],[9,6],[10,6],[11,6]]);put('Z',[[5,3],[4,8]]);put('Y',[[7,3],[11,3]]);
  rect(7,1,9,2);put('#',[[6,1],[10,1]]);put('I',[[9,2]]);put('J',[[9,1]]);put('K',[[8,1]]);put('E',[[7,1]]);
  put('R',[[3,8]]);put('h',[[4,1],[7,4],[11,1],[4,4],[8,4],[1,8],[10,7],[14,9]]);break;
 case 66: // III opens the helper while disabling the magnet: prepare both operations, then reverse that choice.
  mowerShaft(2,'K','p');put('p',[[12,2]]);put('C',[[12,3],[4,4],[7,7],[12,7],[9,7],[3,8],[13,4]]);
  put('c',[[6,9]]);put('O',[[6,2]]);put('U',[[10,2]]);row(3,6,8);put('#',[[5,2]]);
  put('q',[[9,3],[4,3]]);put('t',[[3,4],[11,7]]);
  put('1',[[11,5],[4,6],[8,9],[13,9]]);put('2',[[12,5],[5,6],[10,9],[4,9],[14,6]]);
  put('#',[[11,6],[12,6],[3,6],[4,7],[5,7],[6,8],[7,8],[12,8],[9,8],[3,9],[13,5],[14,7]]);
  put('Z',[[11,3],[10,7]]);put('Y',[[5,4],[14,4]]);
  rect(7,4,10,6);put('I',[[7,5]]);put('J',[[8,5]]);put('E',[[9,5]]);
  put('R',[[1,9]]);put('h',[[4,1],[8,1],[11,1],[1,7],[5,8],[8,8],[11,9],[14,9]]);break;
 case 67: // The first helper is locked onto II; only then does the second helper demolish the two-load return vault.
  put('r',[[5,3]]);put('>',[[3,3],[4,3]]);put('2',[[6,3]]);source('C',3,1);put('I',[[3,2]]);
  put('#',[[2,3],[4,2],[5,2],[6,2],[7,3],[3,4],[4,4],[5,4],[6,4]]);
  mowerShaft(13,'J','p');put('D',[[13,1]]);put('p',[[11,6]]);put('X',[[12,2]]);
  rect(9,1,11,3);put('m',[[11,2]]);put('C',[[10,1],[10,2]]);put('q',[[9,2],[3,6]]);
  put('C',[[3,7],[8,6],[11,7],[6,7],[6,5],[9,5]]);
  put('1',[[2,9],[9,9],[12,9]]);put('2',[[5,7],[7,9]]);put('3',[[4,9],[3,9],[8,7]]);
  put('#',[[8,8],[11,8],[6,8],[6,6],[9,6],[5,8]]);put('Z',[[2,7],[7,7]]);put('Y',[[4,7],[8,5]]);
  rect(13,7,14,9);put('#',[[14,6]]);put('I',[[13,7]]);put('J',[[14,7]]);put('K',[[14,8]]);put('E',[[14,9]]);
  put('R',[[1,9]]);put('h',[[1,1],[7,1],[1,5],[4,5],[7,5],[8,9],[10,7],[12,6]]);break;
 case 68: // First delivery clears A, II dispatches the helper, then B returns the last load through A onto its new support.
  mowerShaft(2,'J','p');put('m',[[2,6]]);put('p',[[2,7],[5,1]]);put('#',[[1,6]]);
  put('q',[[3,6],[12,6]]);put('t',[[12,3],[11,9]]);put('C',[[5,2],[3,7],[13,6],[6,7],[11,7],[9,7],[13,2]]);
  put('l',[[9,4]]);put('<',[[10,4],[11,4]]);put('2',[[8,4]]);source('C',11,1);put('I',[[11,2],[11,3]]);
  put('#',[[7,4],[8,3],[9,3],[10,3],[12,4],[8,5],[9,5],[10,5],[11,5]]);
  put('1',[[4,5],[7,9],[12,9]]);put('2',[[6,5],[10,9]]);put('3',[[5,5],[5,4],[14,4]]);
  put('#',[[4,6],[5,6],[6,6],[3,8],[6,8],[11,8],[9,8],[13,7],[13,3],[14,5]]);
  put('Z',[[4,2],[10,7]]);put('Y',[[6,2],[14,2]]);
  rect(1,8,3,9);put('#',[[4,9]]);put('I',[[1,8]]);put('J',[[1,9]]);put('K',[[2,9]]);put('E',[[3,9]]);
  put('R',[[4,8]]);put('h',[[4,1],[7,1],[13,1],[1,7],[7,6],[8,9],[10,6],[14,9]]);break;
 case 69: // Ten inputs: a mobile launch supply, three A/B freights, a three-storey tower and the final locked-in helper.
  mowerShaft(13,'I','t');put('t',[[2,5]]);put('#',[[2,6],[3,6]]);put('2',[[3,5]]);
  source('C',3,1);source('C',5,1);put('C',[[4,1]]);put('F',[[3,2],[4,2],[5,2]]);
  put('>',[[3,3],[4,3]]);put('K',[[5,3]]);row(4,3,6);
  put('p',[[6,3],[11,7]]);put('q',[[12,7],[8,2]]);put('#',[[11,8],[8,4]]);
  put('C',[[8,3],[2,8],[13,8],[6,5],[10,2],[7,7]]);row(9,2,3);put('#',[[13,9],[6,6],[10,3],[11,5]]);
  put('1',[[7,5],[9,5],[4,9]]);put('2',[[9,3],[9,4],[12,9],[11,4]]);put('3',[[5,6],[10,9]]);
  put('r',[[9,9]]);put('>',[[7,9],[8,9]]);put('I',[[7,8]]);put('#',[[6,9],[8,8],[9,8],[10,8],[11,9]]);
  put('#',[[7,6],[9,6],[5,7]]);put('Z',[[7,3],[10,7]]);put('Y',[[12,8],[11,2],[4,4]]);
  rect(1,1,2,4);put('I',[[2,1]]);put('J',[[1,1]]);put('K',[[1,2]]);put('E',[[1,3]]);
  put('R',[[6,7]]);put('h',[[7,1],[9,1],[4,5],[4,7],[10,1],[11,6],[14,7],[14,9]]);break;
 default:throw new Error('Rhythm workshop not authored');
 }
 return a.map(r=>r.join(''));
}
