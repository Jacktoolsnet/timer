import {robbyBoardFrame,robbyInterior} from './robby-board-view.ts';
import {ROBBY_DELTAS,robbyTile,robbyBarrierOpen,type RobbySnapshot,type Direction} from './robby-engine.ts';
type Cell={x:number;y:number};
type Board={width:number;height:number};
export type RobbyWalk={direction:Direction;target:Cell};
/** Same orthographic registration as the renderer, in CSS pixels (not DPR pixels). */
export function robbyTapCell(width:number,height:number,board:Board,x:number,y:number):Cell|undefined{
 if(width<=0||height<=0||x<0||y<0||x>=width||y>=height)return;
 const f=robbyBoardFrame(width,height,board);
 const cell={x:Math.floor(f.left+x/width*(f.right-f.left)+board.width/2),y:Math.floor(board.height/2-f.top+y/height*(f.top-f.bottom))};
 return robbyInterior(board,cell.x,cell.y)?cell:undefined;
}
export function robbyCellBox(width:number,height:number,board:Board,cell:Cell){
 const f=robbyBoardFrame(width,height,board),size=width/(f.right-f.left);
 return {left:(cell.x-board.width/2-f.left)*size,top:(f.top-board.height/2+cell.y)*size,width:size,height:size};
}
/** Aligned taps walk straight to the cell. Diagonal taps mean ONE cardinal
 * neighbour on the dominant axis; exact diagonals use the horizontal axis.
 * Never invent a bend, a path around danger, or diagonal movement. */
export function robbyTapWalk(player:Cell,target:Cell):RobbyWalk|undefined{
 const dx=target.x-player.x,dy=target.y-player.y;if(!dx&&!dy)return;
 const horizontal=Math.abs(dx)>=Math.abs(dy),direction:Direction=horizontal?(dx<0?'left':'right'):(dy<0?'up':'down');
 const [sx,sy]=ROBBY_DELTAS[direction];
 return {direction,target:dx&&dy?{x:player.x+sx,y:player.y+sy}:{...target}};
}
/** Stop after one push, on arrival, a blocked step or unexpected movement (e.g. a portal).
 * With board state, only a temporarily closed timed barrier can retain the
 * command. Simulation decides whether a step/push is legal; no pathfinding. */
export function robbyContinueWalk(walk:RobbyWalk|undefined,before:Cell,after:Cell,board?:RobbySnapshot&{events?:readonly{kind:string}[]}):RobbyWalk|undefined{
 if(!walk||board?.events?.some(event=>event.kind==='push'))return;const [dx,dy]=ROBBY_DELTAS[walk.direction];
 // A predictable, non-lethal timed barrier is the sole waiting exception.
 // Ordinary walls/cargo still stop the command; keyboard/new taps can cancel.
 if(board&&after.x===before.x&&after.y===before.y&&robbyTile(board,before.x+dx,before.y+dy)==='barrier'&&!robbyBarrierOpen(board,before.x+dx,before.y+dy))return walk;
 if(after.x!==before.x+dx||after.y!==before.y+dy||after.x===walk.target.x&&after.y===walk.target.y)return;
 return walk;
}
