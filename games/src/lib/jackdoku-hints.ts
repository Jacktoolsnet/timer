import {ALL,applyLogic,candidates,digits,UNITS,type LogicStep} from './jackdoku-engine.ts';

/** Evidence from the visible grid and the stated deductions, never the solution.
 * Replay exclusions so a derived single is not presented as an immediate single. */
export function hintEvidence(input:readonly number[],steps:readonly LogicStep[]){
 const board=[...input],masks=board.map((_,i)=>candidates(board,i));
 return steps.map(step=>{
  const cell=step.cell,row=cell===undefined?0:Math.floor(cell/9),col=cell===undefined?0:cell%9;
  const unitIds=step.kind==='single'?[row,9+col,18+Math.floor(row/3)*3+Math.floor(col/3)]:step.unit===undefined?[]:[step.unit];
  const evidence={
   step,
   initial:cell===undefined?[]:digits(candidates(board,cell)),
   remaining:cell===undefined?[]:digits(masks[cell]),
   units:unitIds.map(unit=>{
    const values=[...new Set(UNITS[unit].map(i=>board[i]).filter(Boolean))].sort((a,b)=>a-b);
    return {unit,values,missing:digits(values.reduce((mask,value)=>mask&~(1<<(value-1)),ALL))};
   }),
   // A value can be a candidate elsewhere in the block and still be forced
   // here because this particular cell has no alternative. Explain both facts.
   blockAlternatives:step.kind!=='single'||cell===undefined||!step.value?[]:UNITS[18+Math.floor(row/3)*3+Math.floor(col/3)].filter(i=>i!==cell&&!board[i]&&(masks[i]&(1<<(step.value!-1)))),
   positions:step.unit===undefined||!step.value?[]:UNITS[step.unit].filter(i=>!board[i]&&(masks[i]&(1<<(step.value!-1)))),
  };
  applyLogic(board,masks,step);return evidence;
 });
}
