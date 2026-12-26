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
  put('R',[[1,9]]);put('h',[[1,1],[6,1],[7,4],[1,8],[7,9],[10,9],[13,1],[14,6]]);break;
 case 61: // I dispatches the helper; III then returns a final load onto the first receiver's roof.
  mowerShaft(13,'I','p');put('p',[[5,3]]);put('C',[[5,4],[12,6],[2,8],[5,8],[11,3],[10,7]]);
  put('#',[[12,7],[2,9],[5,9],[11,4],[10,8],[3,5]]);
  put('1',[[4,6],[3,9],[6,9]]);put('2',[[6,6],[10,5],[4,5]]);put('3',[[5,6],[11,9]]);
  put('#',[[4,7],[5,7],[6,7],[10,6]]);put('Z',[[4,4]]);put('Y',[[6,4]]);
  source('C',9,1);put('K',[[9,2]]);put('q',[[9,3],[3,4]]);
  rect(1,1,3,3);put('I',[[3,2]]);put('J',[[2,2]]);put('K',[[1,2]]);put('E',[[1,3]]);
  put('R',[[7,9]]);put('h',[[4,1],[7,1],[1,5],[1,9],[7,8],[8,9],[11,2],[14,8]]);break;
 default:throw new Error('Rhythm workshop not authored');
 }
 return a.map(r=>r.join(''));
}
