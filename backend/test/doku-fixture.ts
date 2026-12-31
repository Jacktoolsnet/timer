import {dokuGivens,type Difficulty} from '../src/doku-puzzle.js';
export function dokuSolution(difficulty:Difficulty,seed:number){
 const board=dokuGivens(difficulty,seed);
 function solve():boolean{
  const i=board.indexOf(0);if(i<0)return true;
  for(let value=1;value<=9;value++){
   if(board.some((v,j)=>v===value&&(Math.floor(j/9)===Math.floor(i/9)||j%9===i%9||(Math.floor(j/27)===Math.floor(i/27)&&Math.floor(j%9/3)===Math.floor(i%9/3)))))continue;
   board[i]=value;if(solve())return true;board[i]=0;
  }return false;
 }
 if(!solve())throw Error('fixture has no solution');return board.join('');
}
