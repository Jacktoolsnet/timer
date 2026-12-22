/** Integer-grid simulation. Rendering never decides collisions or puzzle rules. */
export type Direction='up'|'down'|'left'|'right';
export type Tile='wall'|'moss'|'empty'|'heart'|'exit';
export type RobbyObject={id:number;kind:'rock'|'balloon';x:number;y:number;moving:boolean};
export type RobbySnapshot={width:number;height:number;tiles:Tile[];player:{x:number;y:number};objects:RobbyObject[];phase:'playing'|'lost'|'won';hearts:number;total:number;moves:number;tick:number};
export type RobbyGame=RobbySnapshot&{history:RobbySnapshot[];events:{kind:'dig'|'heart'|'push'|'fall'|'lose'|'win';x:number;y:number}[]};
export const ROBBY_TICK=.18;
export const ROBBY_DELTAS:Record<Direction,readonly[number,number]>={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
export const ROBBY_LEVEL_NAME='01 / REBOOT';
/** All dynamic objects begin supported. Eight cores and no timer: learn by exploring. */
export function robbyLevelRows(){
 const a:string[][]=Array.from({length:11},(_,y)=>Array.from({length:16},(_,x)=>x===0||x===15||y===0||y===10?'#':'m'));
 for(const [x,y] of [[1,8],[2,8],[3,8],[1,9],[2,9],[3,9],[4,9],[5,9],[6,9],[7,9],[8,9],[9,9],[10,9],[11,9],[12,9],[14,2],[14,3],[14,4],[14,5]])a[y][x]='.';
 for(const [x,y] of [[2,4],[3,4],[4,4],[5,4],[9,4],[10,4],[11,4],[12,4],[6,4],[6,5],[6,6],[7,8],[8,8],[9,8],[10,8],[12,5]])a[y][x]='#';
 for(const [x,y] of [[2,2],[5,2],[9,2],[13,3],[3,6],[8,6],[12,7],[13,9]])a[y][x]='h';
 for(const [x,y] of [[4,2],[10,3],[11,6],[5,7]])a[y][x]='O';
 a[7][8]='B';a[8][2]='R';a[1][14]='E';
 return a.map(row=>row.join(''));
}
export function newRobby(rows=robbyLevelRows()):RobbyGame{
 if(rows.length<3||rows[0].length<3||rows.some(row=>row.length!==rows[0].length))throw new Error('Invalid rectangular level');
 const game:RobbyGame={width:rows[0].length,height:rows.length,tiles:[],player:{x:0,y:0},objects:[],phase:'playing',hearts:0,total:0,moves:0,tick:0,history:[],events:[]};let players=0,exits=0;
 rows.forEach((row,y)=>[...row].forEach((ch,x)=>{
  const tile:Tile=ch==='#'?'wall':ch==='m'?'moss':ch==='h'?'heart':ch==='E'?'exit':'empty';
  if(!'#mhE.ROB'.includes(ch))throw new Error('Unknown level symbol');
  game.tiles.push(tile);if(tile==='heart')game.total++;if(tile==='exit')exits++;
  if(ch==='R'){game.player={x,y};players++;}
  if(ch==='O'||ch==='B')game.objects.push({id:game.objects.length,kind:ch==='O'?'rock':'balloon',x,y,moving:false});
 }));
 if(players!==1||exits!==1)throw new Error('One robot and one exit required');return game;
}
export function robbyTile(game:RobbySnapshot,x:number,y:number):Tile{return x<0||y<0||x>=game.width||y>=game.height?'wall':game.tiles[y*game.width+x];}
export function robbySnapshot(game:RobbySnapshot):RobbySnapshot{
 return {width:game.width,height:game.height,tiles:[...game.tiles],player:{...game.player},objects:game.objects.map(o=>({...o})),phase:game.phase,hearts:game.hearts,total:game.total,moves:game.moves,tick:game.tick};
}
export function undoRobby(game:RobbyGame){const previous=game.history.pop();if(!previous)return false;Object.assign(game,previous);game.events=[];return true;}
export function stepRobby(game:RobbyGame,direction?:Direction){
 game.events=[];if(game.phase!=='playing')return;game.tick++;
 const objectAt=(x:number,y:number)=>game.objects.find(o=>o.x===x&&o.y===y);
 const robotAt=(x:number,y:number)=>game.player.x===x&&game.player.y===y;
 const free=(x:number,y:number)=>robbyTile(game,x,y)==='empty'&&!objectAt(x,y)&&!robotAt(x,y);
 if(direction){
  const [dx,dy]=ROBBY_DELTAS[direction],x=game.player.x+dx,y=game.player.y+dy,tile=robbyTile(game,x,y),obstacle=objectAt(x,y);
  const push=!!obstacle&&obstacle.kind==='rock'&&dy===0&&!obstacle.moving&&free(x+dx,y);
  if(tile!=='wall'&&(tile!=='exit'||game.hearts===game.total)&&(!obstacle||push)){
   const snapshot=robbySnapshot(game);game.history.push(snapshot);if(game.history.length>250)game.history.shift();
   if(push){obstacle!.x+=dx;game.events.push({kind:'push',x,y});}
   game.player={x,y};game.moves++;
   if(tile==='heart'){game.hearts++;game.events.push({kind:'heart',x,y});}
   else if(tile==='moss')game.events.push({kind:'dig',x,y});
   if(tile!=='exit')game.tiles[y*game.width+x]='empty';
   if(tile==='exit'){game.phase='won';game.events.push({kind:'win',x,y});return;}
  }
 }
 // Direction-specific order means a falling stack follows correctly, but each
 // object is processed exactly once. Stable objects give one tick to escape.
 const ordered=[...game.objects].sort((a,b)=>a.kind===b.kind?(a.kind==='rock'?b.y-a.y:a.y-b.y):a.kind==='rock'?-1:1);
 for(const object of ordered){
  const dy=object.kind==='rock'?1:-1,x=object.x,y=object.y+dy;
  if(robotAt(x,y)&&robbyTile(game,x,y)==='empty'){
   if(object.kind==='rock'&&object.moving){game.phase='lost';game.events.push({kind:'lose',x,y});break;}
   object.moving=object.kind==='rock';continue;
  }
  if(free(x,y)){object.y=y;object.moving=true;game.events.push({kind:'fall',x,y});continue;}
  // Spheres roll off hard supports, never through unremoved moss or hearts.
  const support=objectAt(x,y);
  if(object.kind==='rock'&&(robbyTile(game,x,y)==='wall'||support?.kind==='rock')){
   const side=[-1,1].find(dx=>free(x+dx,object.y)&&free(x+dx,y));
   if(side!==undefined){object.x+=side;object.y=y;object.moving=true;game.events.push({kind:'fall',x:object.x,y});continue;}
  }
  object.moving=false;
 }
}
