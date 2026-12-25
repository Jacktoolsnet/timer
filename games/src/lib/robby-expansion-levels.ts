/** Authored workshop puzzles, not random variations. Existing levels 01–24 stay frozen. */
export const ROBBY_LEVEL_COUNT=100;
export const ROBBY_CAMPAIGN_TARGET=100;
export const ROBBY_CHAPTER_SIZE=10;
export function robbyExpansionRows(level:number):string[]{
 if(!Number.isInteger(level)||level<24||level>=ROBBY_LEVEL_COUNT)throw new Error('Unknown level');
 const a:string[][]=Array.from({length:11},(_,y)=>Array.from({length:16},(_,x)=>x===0||x===15||y===0||y===10?'#':'m'));
 const put=(symbol:string,cells:number[][])=>{for(const [x,y] of cells)a[y][x]=symbol;};
 const divide=(x:number)=>{for(let y=1;y<10;y++)a[y][x]='#';};
 const hearts=(cells:number[][])=>put('h',cells);
 a[9][1]='R';a[1][14]='E';
 switch(level){
 case 24: // Remove the receiving shaft BEFORE releasing the sphere.
  divide(8);put('I',[[8,5]]);put('O',[[5,3]]);put('1',[[5,6]]);put('#',[[4,3],[6,3],[5,7],[4,6],[6,6]]);
  hearts([[2,2],[6,2],[2,6],[6,8],[10,2],[13,3],[10,7],[13,8]]);put('f',[[3,5],[12,7]]);break;
 case 25: // Two deliveries with different drop depths; each opens the next room.
  divide(5);divide(10);put('I',[[5,6]]);put('J',[[10,4]]);
  put('C',[[3,3],[8,2]]);put('1',[[3,6]]);put('2',[[8,5]]);put('#',[[3,7],[8,6]]);
  hearts([[1,2],[4,2],[1,8],[6,2],[9,8],[12,2],[13,6],[12,8]]);break;
 case 26: // A blast opens the switch chamber; the switch opens the final chamber.
  divide(6);divide(11);put('X',[[6,4]]);put('D',[[5,3]]);put('#',[[5,5]]);
  put('a',[[9,7]]);put('I',[[11,5]]);
  hearts([[2,2],[4,7],[2,8],[8,2],[9,3],[8,8],[13,2],[13,8]]);put('G',[[12,7]]);break;
 case 27: // A remote switch unlocks a permanent return route.
  divide(8);put('p',[[4,4],[11,7]]);put('a',[[12,3]]);put('I',[[8,5]]);
  put('#',[[10,4],[11,4],[12,4]]);
  hearts([[2,2],[6,2],[2,6],[6,8],[10,2],[13,3],[10,6],[13,8]]);put('i',[[3,6],[12,6]]);break;
 case 28: // Cracked support gives time to leave; do not dig below the loaded plate.
  divide(8);put('I',[[8,6]]);put('C',[[5,3]]);put('F',[[5,4]]);put('1',[[5,6]]);
  put('#',[[5,7],[4,3],[6,3]]);
  hearts([[2,2],[6,2],[2,6],[6,8],[10,2],[13,3],[10,7],[13,8]]);put('f',[[3,8],[12,6]]);break;
 case 29: // Chapter finale: a sphere, a timed crossing and a second switch circuit.
  divide(7);divide(12);put('I',[[7,6]]);put('J',[[12,5]]);
  put('O',[[4,3]]);put('1',[[4,6]]);put('#',[[3,3],[5,3],[4,7],[3,6],[5,6]]);
  divide(9);put('Z',[[9,6]]);put('b',[[10,3]]);
  hearts([[2,2],[5,8],[8,2],[8,8],[11,8],[13,2],[14,6],[13,8]]);put('e',[[2,4],[8,4],[13,7]]);break;
 case 30: // Switchable production line: deliver left, reverse, then deliver right.
  divide(11);put('I',[[11,6]]);put('1',[[3,6],[9,6]]);put('C',[[5,2],[7,2]]);
  put('(',[[4,4],[5,4],[6,4],[7,4],[8,4]]);put('a',[[6,8]]);
  put('#',[[3,7],[9,7]]);
  hearts([[1,2],[4,2],[2,8],[8,8],[10,2],[13,2],[12,7],[14,8]]);break;
 case 31: // Freight portal and separate service return; the last room has no shortcut.
  divide(7);divide(12);put('p',[[3,4],[10,3]]);put('q',[[4,8],[9,8]]);
  put('C',[[3,2]]);put('>',[[2,4]]);put('#',[[1,4],[10,7]]);
  put('1',[[10,6]]);put('I',[[12,5]]);
  hearts([[1,2],[5,2],[2,8],[6,8],[8,2],[11,2],[13,6],[13,8]]);put('s',[[5,6],[11,8]]);break;
 case 32: // Expose the magnetic corridor only after preparing the receiving shaft.
  divide(11);put('J',[[11,6]]);put('N',[[10,3]]);put('O',[[6,3]]);
  put('2',[[9,5]]);put('#',[[9,6],[5,3],[8,5],[10,5],[6,4],[7,4],[8,4]]);put('b',[[3,7]]);
  hearts([[2,2],[5,2],[2,6],[6,8],[10,2],[10,8],[13,3],[13,8]]);put('G',[[4,8]]);break;
 case 33: // Combined finale: blast, belt, falling delivery, final energy gate.
  divide(5);divide(11);put('X',[[5,4]]);put('D',[[4,3]]);put('#',[[4,5],[9,8]]);
  put('C',[[8,3]]);put('>',[[8,5]]);put('1',[[9,7]]);put('I',[[11,6]]);
  hearts([[1,2],[3,7],[2,9],[7,2],[10,2],[7,8],[13,2],[13,8]]);
  put('e',[[2,3],[6,7],[12,6]]);put('G',[[14,7]]);break;

 case 34: // Park on the shelf first; the freed passage leads to the receiving shaft.
  divide(7);put('I',[[7,5]]);a[9][1]='m';a[3][1]='R';
  for(let y=1;y<=2;y++)for(let x=1;x<=6;x++)a[y][x]='#';
  put('#',[[1,4],[2,4],[3,4],[5,4],[6,7]]);
  put('C',[[4,3]]);put('.',[[5,3]]);put('1',[[6,6]]);
  hearts([[2,3],[2,6],[3,8],[5,8],[10,2],[13,3],[10,7],[13,8]]);
  put('f',[[3,6],[12,6]]);break;
 case 35: // Circuit I reverses the belt; circuit II requires a real freight delivery.
  divide(12);put('J',[[12,5]]);put('C',[[6,2]]);put('2',[[9,6]]);
  put('(',[[4,4],[5,4],[6,4],[7,4],[8,4]]);put('a',[[3,7]]);
  put('#',[[4,5],[5,5],[6,5],[7,5],[8,5],[9,7]]);
  hearts([[2,2],[9,2],[2,8],[10,8],[13,2],[14,4],[13,7],[14,9]]);
  put('i',[[2,6],[11,7]]);break;
 case 36: // Explore via the service portal before freight closes the central passage.
  divide(6);divide(11);put('I',[[6,7]]);put('J',[[11,7]]);
  put('p',[[3,3],[8,3]]);put('q',[[4,8],[9,8]]);put('C',[[3,1]]);
  put('a',[[9,2]]);put('2',[[8,5]]);
  put('#',[[7,4],[9,4],[10,4],[7,5],[10,5],[8,6]]);
  hearts([[1,2],[4,2],[2,8],[5,8],[8,2],[10,2],[13,2],[13,8]]);
  put('s',[[2,6],[13,6]]);break;
 case 37: // Deliberate respite: one supported lateral delivery, two optional flower groups.
  divide(8);put('I',[[8,5]]);put('C',[[4,6]]);put('1',[[6,6]]);
  put('#',[[3,7],[4,7],[5,7],[6,7],[10,4],[11,4],[12,4],[12,6]]);
  hearts([[2,2],[6,2],[2,8],[5,8],[10,2],[13,3],[10,7],[13,8]]);
  put('e',[[3,3],[5,2],[6,8]]);put('j',[[10,3],[12,5],[13,7]]);break;
 case 38: // The crate opens the service room; the sphere then travels to a second circuit.
  divide(7);divide(11);divide(13);put('I',[[7,8],[13,5]]);put('J',[[11,5]]);
  put('C',[[2,2]]);put('>',[[2,4]]);put('1',[[3,6]]);
  put('O',[[5,2]]);put('p',[[5,4],[9,3]]);put('2',[[9,6]]);
  put('#',[[3,7],[4,2],[6,2],[9,7],[8,6],[10,6]]);
  hearts([[1,2],[2,8],[4,8],[6,8],[8,2],[10,8],[12,2],[14,8]]);
  put('G',[[6,5]]);put('i',[[8,8]]);break;
 case 39: // Chapter finale: blast, belt switch and two independently loaded plates.
  divide(6);divide(12);put('X',[[6,4]]);put('D',[[5,3]]);put('#',[[5,5]]);
  put('I',[[12,5]]);put('1',[[8,6],[11,6]]);
  put('O',[[8,2]]);put('C',[[10,2]]);put('[',[[10,4]]);put('b',[[9,8]]);
  put('#',[[7,2],[9,2],[8,7],[11,7],[7,6],[9,6]]);
  hearts([[1,2],[3,7],[4,8],[7,8],[10,1],[10,8],[13,3],[13,8]]);
  put('G',[[14,7]]);put('f',[[3,6]]);put('i',[[7,5]]);break;

 case 40: // Sacrifice the cracked release tile, but keep the moss under the receiving plate.
  divide(8);put('I',[[8,5]]);put('C',[[5,2]]);put('F',[[5,3]]);put('1',[[5,6]]);
  put('#',[[4,6],[6,6],[4,7],[6,7],[4,8],[6,8],[5,9]]);
  hearts([[2,2],[6,2],[2,8],[7,8],[10,2],[13,3],[10,7],[13,8]]);
  put('f',[[3,5],[12,6]]);break;
 case 41: // The lower cracked ledge is a staging support, not another tile to break.
  divide(9);put('I',[[9,6]]);put('C',[[4,2]]);put('F',[[4,3],[4,5]]);put('1',[[7,7]]);
  put('#',[[5,5],[6,5],[7,8]]);
  hearts([[2,2],[6,2],[2,8],[8,8],[11,2],[13,3],[11,7],[13,8]]);
  put('f',[[3,7]]);put('s',[[12,6]]);break;
 case 42: // Land on a fixed shelf, push across, then deliberately break the second support.
  divide(8);put('I',[[8,5]]);put('C',[[3,2]]);put('F',[[6,5]]);put('1',[[6,7]]);
  put('#',[[3,5],[4,5],[5,5],[6,8]]);
  hearts([[2,2],[5,2],[2,8],[7,8],[10,2],[13,3],[10,7],[13,8]]);
  put('i',[[4,7],[12,6]]);break;
 case 43: // Two circuits: retain the first plate's moss foundation while clearing the next shaft.
  divide(6);divide(11);put('I',[[6,4]]);put('J',[[11,5]]);
  put('C',[[4,2],[8,2]]);put('F',[[4,3],[8,3]]);put('1',[[4,5]]);put('2',[[8,6]]);
  put('#',[[3,5],[5,5],[3,6],[5,6],[3,7],[5,7],[4,8],[8,7]]);
  hearts([[1,2],[5,2],[2,8],[7,2],[10,8],[13,2],[12,7],[14,8]]);
  put('G',[[9,7]]);break;
 case 44: // Respite: expose a single safe rolling edge rather than a vertical release.
  divide(8);put('I',[[8,4]]);put('O',[[5,3]]);put('1',[[6,5]]);
  put('#',[[4,3],[5,4],[5,5],[7,5],[6,6]]);
  hearts([[2,2],[6,2],[2,8],[6,8],[10,2],[13,3],[10,7],[13,8]]);
  put('f',[[3,6]]);put('G',[[12,6]]);break;
 case 45: // One rolling sphere and one straight-falling crate must power the same circuit.
  divide(12);put('I',[[12,5]]);put('O',[[4,3]]);put('C',[[9,2]]);put('F',[[9,3]]);
  put('1',[[5,7],[9,6]]);
  put('#',[[3,3],[4,4],[4,7],[6,7],[5,8],[9,7]]);
  hearts([[2,2],[7,2],[2,8],[7,8],[10,2],[10,8],[13,3],[13,8]]);
  put('e',[[2,5],[7,5],[13,6]]);break;
 case 46: // Disable the field while preparing the cracked receiving shaft; switch I is not the gate circuit.
  divide(11);put('J',[[11,4]]);put('M',[[10,3]]);put('O',[[6,3]]);put('a',[[3,7]]);
  put('F',[[9,4]]);put('2',[[9,5]]);
  put('#',[[5,3],[6,4],[7,4],[8,4],[8,5],[10,5],[8,6],[10,6],[8,7],[10,7],[9,8]]);
  hearts([[2,2],[5,2],[2,6],[6,8],[10,2],[10,8],[13,3],[13,8]]);
  put('G',[[4,8]]);put('i',[[13,6]]);break;
 case 47: // Optional protected mushroom chamber has two exits, even after its sphere drops.
  divide(8);put('I',[[8,5]]);put('a',[[2,7]]);
  for(let y=1;y<=6;y++){a[y][2]='#';a[y][6]='#';}
  for(let x=2;x<=6;x++){a[1][x]='#';a[6][x]='#';}
  put('m',[[4,6],[5,6]]);put('#',[[3,3],[5,3]]);put('O',[[4,3]]);put('F',[[4,4]]);
  hearts([[1,2],[7,2],[2,8],[6,8],[10,2],[13,3],[10,7],[13,8]]);
  put('i',[[3,2],[5,2],[3,4]]);put('G',[[5,4]]);break;
 case 48: // Robby temporarily opens the freight gate, then pushes its stopped crate onto his own plate.
  divide(10);put('I',[[5,6],[10,5]]);put('1',[[4,6]]);
  put('C',[[6,2]]);put('F',[[6,3]]);put('<',[[6,6]]);put('#',[[4,7],[5,7],[6,7]]);
  hearts([[2,2],[8,2],[2,8],[8,8],[12,2],[13,3],[12,7],[13,8]]);
  put('e',[[2,4],[8,3],[13,6]]);break;
 case 49: // Chapter finale: a staged belt delivery, a soft foundation and a separate cracked sphere release.
  divide(12);put('I',[[12,5]]);put('1',[[8,6],[10,7]]);
  put('C',[[3,2]]);put('F',[[3,3],[10,3]]);put('O',[[10,2]]);
  put('b',[[2,8]]);
  put('#',[[3,5],[4,5],[5,5],[6,5],[7,5],[7,6],[9,6],[7,7],[9,7],[7,8],[9,8],[8,9],[9,2],[11,2],[11,7],[10,8]]);
  put('[',[[5,5],[6,5],[7,5]]);
  hearts([[1,2],[6,2],[3,8],[6,8],[10,1],[11,6],[13,3],[13,8]]);
  put('G',[[13,6]]);put('i',[[4,7]]);put('e',[[2,6],[6,3],[11,4]]);break;

 case 50: // Two addresses and two return switches: learn the network without a falling load.
  divide(6);divide(11);put('I',[[6,7]]);put('J',[[11,7]]);
  put('p',[[3,3],[8,3]]);put('q',[[9,8],[13,7]]);put('a',[[8,2]]);put('b',[[13,2]]);
  hearts([[2,2],[4,2],[2,8],[5,8],[8,1],[9,6],[12,3],[14,8]]);
  put('f',[[4,6],[12,6]]);break;
 case 51: // Park the receiving crate sideways before excavating the freight shaft.
  divide(7);divide(12);put('I',[[12,5]]);
  put('p',[[3,4],[9,3]]);put('q',[[4,8],[10,8]]);put('C',[[3,2],[9,4]]);put('1',[[9,7]]);
  put('#',[[9,8],[8,7],[10,7]]);
  hearts([[1,2],[5,2],[2,8],[6,8],[8,2],[11,2],[13,3],[14,8]]);
  put('i',[[5,6],[13,6]]);break;
 case 52: // The service route opens a return; only the separate freight route opens the last gate.
  divide(6);divide(12);put('I',[[6,7]]);put('J',[[12,5]]);
  put('p',[[3,5],[9,2]]);put('q',[[4,8],[8,8]]);put('C',[[3,3]]);put('a',[[10,8]]);put('2',[[9,5]]);
  put('#',[[9,6],[8,5],[10,5]]);
  hearts([[1,2],[4,2],[2,7],[5,8],[9,1],[11,7],[13,3],[14,8]]);
  put('s',[[2,6],[13,6]]);break;
 case 53: // A rising capsule can occupy the freight return. Keep the second portal available.
  divide(7);divide(12);put('I',[[7,6],[12,5]]);
  put('p',[[3,3],[10,3]]);put('q',[[4,8],[9,8]]);put('B',[[10,5]]);put('a',[[11,7]]);
  put('#',[[10,1],[9,4],[11,4]]);
  hearts([[2,2],[5,2],[2,8],[6,8],[9,2],[11,2],[13,3],[14,8]]);
  put('i',[[5,6],[13,6]]);break;
 case 54: // Respite: explore three rooms, with a small optional golden garden off the main route.
  divide(6);divide(11);put('I',[[6,7]]);put('J',[[11,7]]);
  put('p',[[3,3],[8,2]]);put('q',[[9,8],[13,7]]);put('a',[[8,6]]);put('b',[[13,2]]);
  put('#',[[8,4],[10,4],[10,5]]);
  hearts([[2,2],[4,7],[2,8],[5,3],[7,2],[10,8],[12,3],[14,8]]);
  put('G',[[9,4]]);put('f',[[3,6]]);break;
 case 55: // The reversing switch is across the wall, but the final lock cannot be bypassed by its portal.
  divide(10);divide(13);put('I',[[13,5]]);put('q',[[4,8],[12,8]]);put('b',[[12,7]]);
  put('C',[[3,2]]);put('[',[[3,4],[4,4],[5,4],[6,4],[7,4]]);put('1',[[8,6]]);
  put('#',[[3,5],[4,5],[5,5],[6,5],[7,5],[8,7]]);
  hearts([[1,2],[6,2],[2,7],[9,8],[11,2],[12,3],[14,3],[14,8]]);
  put('i',[[2,6],[11,6]]);break;
 case 56: // Choose a receiver before dispatch: the left pad is a recoverable parking bay.
  divide(12);put('I',[[12,5]]);put('p',[[4,4],[3,7]]);put('q',[[8,4],[10,3]]);
  put('C',[[6,2]]);put('[',[[5,4],[6,4],[7,4]]);put('b',[[2,8]]);put('1',[[10,6]]);
  put('#',[[5,5],[6,5],[7,5],[3,8],[10,7],[9,6],[11,6]]);
  hearts([[1,2],[4,2],[8,2],[2,7],[6,8],[11,8],[13,3],[14,8]]);
  put('G',[[4,6]]);put('i',[[13,6]]);break;
 case 57: // The bomb is delivered remotely; the service bay provides a safe place to prepare the blast.
  divide(9);divide(12);put('X',[[9,4]]);put('I',[[12,5]]);
  put('p',[[3,4],[8,4]]);put('q',[[4,8],[7,8]]);put('D',[[3,2]]);put('a',[[10,7]]);put('#',[[8,5]]);
  hearts([[1,2],[5,2],[2,7],[6,8],[10,2],[11,8],[13,3],[14,8]]);
  put('i',[[5,6],[13,6]]);break;
 case 58: // Three paired addresses connect the rooms; a local delivery still guards the final exit.
  divide(5);divide(10);divide(13);put('I',[[5,6]]);put('J',[[10,6]]);put('K',[[13,5]]);
  put('p',[[3,3],[7,2]]);put('q',[[8,8],[12,7]]);put('t',[[3,8],[12,2]]);
  put('a',[[7,7]]);put('b',[[12,3]]);put('C',[[11,2]]);put('F',[[11,3]]);put('3',[[11,5]]);put('#',[[11,6]]);
  hearts([[1,2],[4,2],[2,7],[6,2],[9,8],[12,8],[14,3],[14,8]]);
  put('e',[[2,5],[8,5],[14,6]]);break;
 case 59: // Finale: prepare a portal-to-belt delivery, a cracked shaft and the separate service return.
  divide(6);divide(13);put('J',[[6,7]]);put('I',[[13,5]]);
  put('p',[[3,4],[8,3]]);put('q',[[4,8],[10,8]]);put('b',[[10,7]]);
  put('C',[[3,2],[11,2]]);put('F',[[11,3]]);put('>',[[8,5]]);put('1',[[9,6],[11,6]]);
  put('#',[[8,6],[10,6],[12,6],[9,7],[11,7]]);
  hearts([[1,2],[5,2],[2,8],[5,8],[8,2],[12,8],[14,3],[14,8]]);
  put('G',[[12,5]]);put('i',[[2,6]]);put('e',[[2,2],[5,6],[12,2]]);break;

 case 60: // A generous timed crossing and a permanent return switch beyond the waiting bay.
  divide(6);divide(11);put('Z',[[6,6]]);put('I',[[11,4]]);put('a',[[9,2]]);
  put('#',[[7,4],[8,4],[8,8]]);
  hearts([[2,2],[4,2],[2,8],[5,8],[8,2],[9,7],[13,3],[14,8]]);
  put('f',[[4,6],[12,6]]);break;
 case 61: // Clear the receiver first; the supported crate then waits above the timed field safely.
  divide(9);put('I',[[9,5]]);put('C',[[4,2]]);put('Z',[[4,4]]);put('1',[[4,6]]);
  put('#',[[3,6],[5,6],[4,7]]);
  hearts([[2,2],[6,2],[2,8],[7,8],[11,2],[13,3],[11,7],[14,8]]);
  put('i',[[2,6],[12,6]]);break;
 case 62: // Staggered fields with a full-width safe room between them, never a two-door trap.
  divide(5);divide(10);divide(13);put('Z',[[5,7]]);put('Y',[[10,3]]);put('J',[[13,5]]);put('b',[[12,7]]);
  put('#',[[7,4],[8,4],[7,6]]);
  hearts([[2,2],[3,8],[6,2],[9,8],[11,2],[12,8],[14,3],[14,8]]);
  put('s',[[3,5],[11,6]]);break;
 case 63: // A crate passes the timed inlet into a safe buffer; a deliberate push over the lip drops it onto the lower outgoing belt.
  divide(10);put('I',[[10,5]]);put('C',[[3,2]]);put('F',[[3,3]]);
  put('>',[[3,5],[4,5]]);put('Z',[[3,4]]);put('.',[[5,5]]);put('1',[[7,6]]);
  put('#',[[3,6],[4,6],[5,6],[6,6],[7,7]]);
  put('>',[[6,6]]);
  hearts([[1,2],[6,2],[2,8],[8,8],[12,2],[13,3],[12,7],[14,8]]);
  put('i',[[2,6],[13,6]]);break;
 case 64: // Respite: one safe timed passage, a short switch walk and an optional golden garden.
  divide(7);divide(12);put('Y',[[7,5]]);put('I',[[12,5]]);put('a',[[10,3]]);
  put('#',[[9,6],[10,6],[10,8]]);
  hearts([[2,2],[5,2],[2,8],[6,8],[8,2],[11,8],[13,3],[14,8]]);
  put('G',[[9,7]]);put('f',[[3,6]]);break;
 case 65: // Crack release and timed reception are independent of Robby's generous escape route.
  divide(8);divide(12);put('Y',[[8,7]]);put('I',[[12,5]]);
  put('C',[[5,2]]);put('F',[[5,3]]);put('Z',[[5,4]]);put('1',[[5,6]]);
  put('#',[[4,6],[6,6],[5,7]]);
  hearts([[2,2],[6,2],[2,8],[7,8],[10,2],[11,8],[13,3],[14,8]]);
  put('s',[[3,6],[13,6]]);break;
 case 66: // Park the receiving crate on its own plate before sending freight through the timed shaft.
  divide(7);divide(12);put('I',[[12,5]]);
  put('p',[[3,4],[9,3]]);put('q',[[4,8],[10,8]]);put('C',[[3,2],[9,5]]);
  put('Y',[[9,4]]);put('F',[[9,6]]);put('1',[[9,7],[10,5]]);put('#',[[9,8],[10,6]]);
  hearts([[1,2],[5,2],[2,8],[6,8],[8,2],[11,2],[13,3],[14,8]]);
  put('G',[[5,6]]);put('i',[[13,6]]);break;
 case 67: // Optional two-group garden: safe waiting rooms, no compulsory flower deadlines.
  divide(5);divide(10);put('Z',[[5,5]]);put('Y',[[10,5]]);
  put('#',[[2,4],[3,4],[7,5],[8,5],[12,5]]);
  hearts([[1,2],[4,2],[2,8],[6,2],[9,8],[11,2],[14,3],[14,8]]);
  put('e',[[2,2],[4,7],[7,3]]);put('j',[[8,7],[12,3],[13,8]]);put('G',[[13,5]]);break;
 case 68: // Two independently prepared freight windows open successive workrooms.
  divide(6);divide(11);put('I',[[6,5]]);put('J',[[11,5]]);
  put('C',[[3,2],[8,2]]);put('Z',[[3,4]]);put('Y',[[8,4]]);put('1',[[3,6]]);put('2',[[8,6]]);
  put('#',[[2,6],[4,6],[3,7],[7,6],[9,6],[8,7]]);
  hearts([[1,2],[4,2],[2,8],[5,8],[7,2],[10,8],[13,3],[14,8]]);
  put('f',[[4,8]]);put('i',[[13,6]]);break;
 case 69: // Finale: parked belt load, portal receiver, two staggered clocks and a second cracked delivery.
  divide(6);divide(12);put('Z',[[6,7],[3,4]]);put('.',[[5,5]]);put('I',[[12,5]]);
  put('p',[[6,5],[9,3]]);put('Y',[[9,4]]);put('C',[[3,2],[10,2]]);put('F',[[3,3],[10,3]]);
  put('>',[[3,5],[4,5]]);put('1',[[9,6],[10,6]]);
  put('#',[[3,6],[4,6],[5,6],[6,6],[8,6],[11,6],[9,7],[10,7]]);
  hearts([[1,2],[5,2],[2,8],[5,7],[8,2],[11,8],[13,3],[14,8]]);
  put('G',[[13,6]]);put('i',[[7,8]]);put('e',[[2,2],[5,8],[10,8]]);break;

 case 70: // A portal-only garden keeps its helper out of the outside routes; Robby can also reach the switch.
  divide(12);put('I',[[12,8]]);
  for(let y=1;y<=6;y++){a[y][6]='#';a[y][11]='#';}
  for(let x=6;x<=11;x++){a[1][x]='#';a[6][x]='#';}
  put('p',[[4,8],[7,5]]);put('r',[[8,3]]);put('1',[[10,3]]);put('a',[[10,8]]);
  hearts([[2,2],[4,2],[2,8],[5,8],[8,2],[10,5],[13,3],[14,8]]);
  put('f',[[3,6],[13,6]]);break;
 case 71: // The helper clears a contained shaft; a remote release safely stops it and delivers its sphere.
  divide(11);put('I',[[11,5]]);put('O',[[4,1]]);put('J',[[4,2]]);put('u',[[4,4]]);put('b',[[8,8]]);
  put('p',[[4,5],[8,3]]);put('1',[[8,6]]);
  put('#',[[3,2],[5,2],[3,3],[5,3],[3,4],[5,4],[8,7],[7,6],[9,6]]);
  hearts([[1,2],[6,2],[2,8],[6,8],[9,2],[10,8],[13,3],[14,8]]);
  put('i',[[2,6],[13,6]]);break;
 case 72: // A belt-guided helper presses the plate; its following crate locks in that safe working position.
  divide(12);put('I',[[12,5]]);put('C',[[7,2]]);put('J',[[7,3]]);put('b',[[3,7]]);
  put('>',[[7,4],[8,4]]);put('r',[[6,4]]);put('1',[[9,4]]);
  // Put the helper on an ordinary starting cell; the remaining belts guide it to the plate.
  put('#',[[5,3],[6,3],[8,3],[9,3],[5,4],[10,4],[6,5],[7,5],[8,5],[9,5]]);
  hearts([[1,2],[4,2],[2,8],[5,8],[10,2],[11,8],[13,3],[14,8]]);
  put('s',[[2,6],[13,6]]);break;
 case 73: // Optional seed garden is isolated from the mandatory cracked-support delivery.
  divide(12);put('I',[[12,8]]);put('C',[[3,2]]);put('F',[[3,3]]);put('1',[[3,6]]);put('#',[[3,7]]);
  for(let y=1;y<=7;y++){a[y][6]='#';a[y][11]='#';}
  for(let x=6;x<=11;x++){a[1][x]='#';a[7][x]='#';}
  put('p',[[4,8],[7,6]]);put('r',[[7,3]]);put('s',[[8,3],[9,5]]);
  hearts([[1,2],[4,2],[2,8],[5,8],[7,8],[10,8],[13,3],[14,8]]);break;
 case 74: // Quiet interlude: a supported lateral push and optional mixed discoveries, no moving helper.
  divide(8);put('I',[[8,5]]);put('C',[[4,6]]);put('1',[[6,6]]);
  put('#',[[3,7],[4,7],[5,7],[6,7],[11,4],[12,4]]);
  hearts([[2,2],[6,2],[2,8],[5,8],[10,2],[13,3],[10,7],[13,8]]);
  put('f',[[3,6]]);put('G',[[12,6]]);put('i',[[10,3]]);put('s',[[3,3]]);break;
 case 75: // Fixed walls and a robot-only portal separate live mowing from the fragile freight path.
  divide(12);put('I',[[12,8]]);put('C',[[3,2]]);put('F',[[3,3]]);put('>',[[3,5],[4,5]]);put('1',[[5,6]]);
  put('#',[[3,6],[4,6],[5,7]]);
  for(let y=1;y<=7;y++){a[y][8]='#';a[y][11]='#';}
  for(let x=8;x<=11;x++){a[1][x]='#';a[7][x]='#';}
  put('q',[[4,8],[10,6]]);put('r',[[9,3]]);put('s',[[10,3]]);put('i',[[9,5]]);
  hearts([[1,2],[6,2],[2,8],[6,8],[7,2],[7,8],[13,3],[14,8]]);break;
 case 76: // The belt returns the helper to a visible interception point; a released sphere takes the freight portal.
  divide(12);put('I',[[12,5]]);put('O',[[5,1]]);put('J',[[5,2]]);put('b',[[2,8]]);
  put('r',[[3,3]]);put('>',[[4,3]]);put('p',[[5,4],[9,3]]);put('1',[[9,6]]);
  put('#',[[3,2],[4,2],[6,2],[2,3],[6,3],[3,4],[4,4],[9,7],[8,6],[10,6]]);
  hearts([[1,2],[7,2],[3,8],[6,8],[10,2],[11,8],[13,3],[14,8]]);
  put('G',[[7,6]]);put('i',[[13,6]]);break;
 case 77: // Optional scoring workshop: flowers, seed and mushroom stay safe from autonomous trimming.
  divide(11);put('I',[[11,5]]);put('a',[[9,5]]);
  put('#',[[3,4],[5,4],[7,4],[7,5],[7,6]]);
  hearts([[1,2],[6,2],[2,8],[6,8],[9,2],[10,8],[13,3],[14,8]]);
  put('e',[[2,2],[5,2],[4,5]]);put('G',[[5,6]]);put('i',[[2,4]]);put('s',[[3,3]]);break;
 case 78: // Two separated belt helpers are locked onto two plates by their following crates.
  divide(6);divide(12);put('I',[[6,7]]);put('J',[[12,5]]);put('c',[[2,8]]);
  put('C',[[3,2],[8,2]]);put('K',[[3,3],[8,3]]);put('>',[[3,4],[8,4]]);
  put('r',[[4,4],[9,4]]);put('1',[[5,4]]);put('2',[[10,4]]);
  put('#',[[2,3],[4,3],[5,3],[7,3],[9,3],[10,3],[2,4],[6,4],[7,4],[11,4],[3,5],[4,5],[5,5],[8,5],[9,5],[10,5]]);
  hearts([[1,2],[5,2],[2,7],[5,8],[7,8],[11,8],[13,3],[14,8]]);
  put('f',[[2,6]]);put('s',[[13,6]]);put('i',[[11,6]]);break;
 case 79: // Finale: contain and stop the shaft helper, deliver its sphere remotely, then load the second plate.
  divide(12);put('I',[[12,5]]);put('O',[[4,1]]);put('K',[[4,2]]);put('u',[[4,4]]);put('c',[[2,8]]);
  put('p',[[4,5],[8,3]]);put('C',[[10,2]]);put('F',[[10,3]]);put('1',[[8,6],[10,6]]);
  put('#',[[3,2],[5,2],[3,3],[5,3],[3,4],[5,4],[7,6],[9,6],[11,6],[8,7],[10,7]]);
  hearts([[1,2],[6,2],[3,8],[5,8],[9,2],[11,8],[13,3],[14,8]]);
  put('e',[[2,2],[6,8],[13,6]]);put('G',[[14,6]]);put('i',[[7,3]]);break;

 case 80: // Prepare the remote receiver before the first plate automatically dispatches the next crate.
  divide(6);divide(12);put('I',[[6,7],[9,3]]);put('J',[[12,5]]);
  put('O',[[3,2]]);put('F',[[3,3]]);put('1',[[3,6]]);put('C',[[9,2]]);put('2',[[10,6]]);
  put('p',[[9,5],[10,3]]);put('q',[[4,8],[8,8]]);
  put('#',[[2,2],[4,2],[2,6],[4,6],[3,7],[10,7],[9,6],[11,6],[8,2],[10,2]]);
  hearts([[1,2],[5,2],[2,8],[5,8],[10,1],[11,8],[13,3],[14,8]]);
  put('f',[[2,5]]);put('i',[[13,6]]);break;
 case 81: // A remote explosion clears the belt outlet; the crate stays on its cracked support until dispatch.
  divide(12);put('I',[[12,5]]);put('D',[[4,2]]);put('p',[[4,4],[9,4]]);
  put('C',[[8,2]]);put('F',[[8,3]]);put('>',[[8,5],[9,5]]);put('X',[[10,5]]);put('1',[[10,7]]);
  put('#',[[8,6],[9,6],[10,8]]);
  hearts([[1,2],[6,2],[2,8],[6,8],[10,2],[11,8],[13,3],[14,8]]);
  put('G',[[7,7]]);put('i',[[13,6]]);break;
 case 82: // Isolate magnet circuit I from the final plate circuit III; the sphere releases a second load.
  divide(12);put('K',[[12,5]]);put('M',[[10,3]]);put('a',[[2,8]]);
  put('O',[[6,3]]);put('F',[[9,4]]);put('2',[[9,6]]);put('C',[[3,2]]);put('J',[[3,3]]);put('3',[[3,6]]);
  put('#',[[5,3],[6,4],[7,4],[8,4],[8,6],[10,6],[9,7],[3,7],[2,2],[4,2]]);
  hearts([[1,2],[5,2],[2,7],[6,8],[9,2],[11,8],[13,3],[14,8]]);
  put('f',[[4,7],[13,6]]);break;
 case 83: // Reuse a single crate: Robby briefly takes over its first plate while the crate occupies the small gate.
  divide(12);put('J',[[12,5]]);put('I',[[7,6]]);put('C',[[3,6]]);put('1',[[5,6]]);put('2',[[9,6]]);
  put('#',[[3,7],[4,7],[5,7],[6,7],[7,7],[8,7],[9,7],[7,5]]);
  hearts([[1,2],[5,2],[2,8],[6,8],[10,2],[11,8],[13,3],[14,8]]);
  put('e',[[2,4],[10,4],[13,6]]);break;
 case 84: // Respite: land on a solid shelf, then make one clear drop onto the lower outgoing belt.
  divide(10);put('I',[[10,5]]);put('C',[[4,2]]);put('F',[[4,3]]);
  put('#',[[4,6],[5,6],[6,6],[7,6]]);
  put('>',[[5,6],[6,6]]);put('1',[[7,6]]);put('#',[[7,7]]);
  hearts([[2,2],[6,2],[2,8],[8,8],[12,2],[13,3],[12,7],[14,8]]);
  put('f',[[3,6]]);put('G',[[13,6]]);break;
 case 85: // One shared reversible belt has a portal receiver on the left and a direct shaft on the right.
  divide(12);put('I',[[12,5]]);put('C',[[5,2],[7,2]]);put('{',[[4,4],[5,4],[6,4],[7,4]]);put('c',[[2,8]]);
  put('p',[[3,4],[9,3]]);put('1',[[9,6],[8,6]]);
  put('#',[[4,5],[5,5],[6,5],[7,5],[9,7],[8,7],[7,6],[10,6]]);
  hearts([[1,2],[3,2],[2,7],[6,8],[9,2],[11,8],[13,3],[14,8]]);
  put('i',[[2,6],[13,6]]);break;
 case 86: // The last switch dispatches into a stable buffer; Robby then hands the load to the freight portal.
  divide(12);put('I',[[12,5]]);put('C',[[4,2]]);put('K',[[4,3]]);put('c',[[2,8]]);
  put('>',[[4,5],[5,5]]);put('Y',[[4,4]]);put('.',[[6,5]]);put('p',[[7,5],[9,3]]);put('1',[[9,6]]);
  put('#',[[4,6],[5,6],[6,6],[7,6],[8,6],[10,6],[9,7],[3,2],[5,2]]);
  hearts([[1,2],[7,2],[2,7],[6,8],[10,2],[11,8],[13,3],[14,8]]);
  put('G',[[8,8]]);put('s',[[13,6]]);break;
 case 87: // Optional complete constellation of two flower groups, seeds, mushrooms and a golden bloom.
  divide(8);put('I',[[8,5]]);put('a',[[2,7]]);
  put('#',[[3,5],[5,5],[6,6],[11,4]]);
  hearts([[2,2],[6,2],[2,8],[6,8],[10,2],[13,3],[10,8],[14,8]]);
  put('e',[[3,3],[5,6],[7,2]]);put('j',[[10,3],[12,5],[13,7]]);
  put('s',[[4,4],[10,7]]);put('i',[[6,4],[12,2]]);put('G',[[13,5]]);break;
 case 88: // Three prepared receptions: sphere releases belt crate, which releases the last straight-falling crate.
  divide(12);put('K',[[12,5]]);put('O',[[3,2]]);put('F',[[3,3]]);put('1',[[3,6]]);
  put('C',[[7,2],[10,2]]);put('I',[[7,3]]);put('J',[[10,3]]);put('>',[[7,5],[8,5]]);
  put('2',[[9,6]]);put('3',[[10,6]]);
  put('#',[[2,2],[4,2],[2,6],[4,6],[3,7],[6,2],[8,2],[9,2],[11,2],[7,6],[8,6],[11,6],[9,7],[10,7]]);
  hearts([[1,2],[5,2],[2,8],[6,8],[8,1],[11,8],[13,3],[14,8]]);
  put('f',[[4,7]]);put('G',[[13,6]]);put('i',[[11,5]]);break;
 case 89: // Finale: blast the belt outlet first, then a portal sphere starts the crate chain.
  divide(12);put('J',[[12,5]]);put('D',[[6,2]]);put('C',[[4,2]]);put('I',[[4,4]]);put('F',[[4,3]]);
  put('>',[[4,5],[5,5],[6,5]]);put('X',[[7,5]]);put('2',[[7,7]]);
  put('O',[[9,2]]);put('F',[[9,3]]);put('p',[[9,5],[3,5]]);put('1',[[3,7]]);
  put('#',[[3,2],[5,2],[8,2],[10,2],[4,6],[5,6],[6,6],[3,8],[7,8]]);
  hearts([[1,2],[7,2],[2,8],[6,8],[10,1],[11,8],[13,3],[14,8]]);
  put('G',[[13,6]]);put('i',[[2,6]]);put('e',[[1,5],[8,8],[11,3]]);break;

 case 90: // Return freight from the far workshop to a prepared receiver beside the familiar first sphere.
  divide(7);divide(12);put('I',[[7,7],[12,5]]);put('O',[[3,2]]);put('F',[[3,3],[8,3]]);put('C',[[8,2]]);
  put('1',[[3,6],[6,6]]);put('p',[[10,5],[6,3]]);put('q',[[4,8],[11,8]]);put('>',[[8,5],[9,5]]);
  put('#',[[2,2],[4,2],[2,6],[4,6],[3,7],[5,6],[7,6],[6,7],[8,6],[9,6]]);
  hearts([[1,2],[5,2],[2,8],[5,8],[9,2],[10,8],[13,3],[14,8]]);
  put('s',[[2,5]]);put('i',[[13,6]]);break;
 case 91: // Maintain the moss foundation under the first plate while its gate launches remote portal freight.
  divide(7);divide(12);divide(13);put('I',[[7,7],[9,3],[12,5]]);put('J',[[13,5]]);
  put('C',[[3,2],[9,2]]);put('F',[[3,3]]);put('>',[[3,5],[4,5]]);put('1',[[5,6]]);put('2',[[10,6]]);
  put('p',[[9,5],[10,3]]);put('q',[[4,9],[8,8]]);
  put('#',[[3,6],[4,6],[6,6],[4,7],[6,7],[4,8],[6,8],[5,9],[8,2],[10,2],[9,6],[11,6],[10,7]]);
  hearts([[1,2],[6,2],[2,8],[6,4],[8,1],[11,8],[14,3],[14,8]]);
  put('G',[[11,7]]);put('i',[[2,5]]);break;
 case 92: // Switchable magnet II delivers a sphere through a portal; its stable plate releases the last crate.
  divide(12);divide(13);put('I',[[12,5]]);put('K',[[11,3],[13,5]]);put('N',[[10,3]]);put('b',[[2,8]]);
  put('O',[[6,3]]);put('p',[[9,4],[3,3]]);put('3',[[3,6]]);put('C',[[11,2]]);put('1',[[11,6]]);
  put('#',[[5,3],[6,4],[7,4],[8,4],[2,6],[4,6],[3,7],[10,2],[10,6],[11,7]]);
  hearts([[1,2],[5,2],[2,7],[6,8],[8,2],[10,8],[14,3],[14,8]]);
  put('i',[[2,5]]);put('f',[[14,6]]);break;
 case 93: // Two crates first park on separate solid shelves; one switch reverses their shared belt network.
  divide(12);put('I',[[12,5]]);put('C',[[4,2],[7,2]]);put('F',[[4,3],[7,3]]);put('c',[[2,8]]);
  put('1',[[2,6],[10,6]]);
  put('#',[[4,5],[7,5],[3,5],[5,5],[6,5],[8,5],[9,5],[2,7],[10,7],[6,2],[8,2]]);
  put('{',[[3,5],[5,5],[6,5],[8,5],[9,5]]);
  hearts([[1,2],[5,2],[1,8],[6,8],[10,2],[11,8],[13,3],[14,8]]);
  put('G',[[11,7]]);put('s',[[13,6]]);break;
 case 94: // Bright interlude: a safe switch route and a completely optional full scoring garden.
  divide(8);put('I',[[8,5]]);put('a',[[3,7]]);
  put('#',[[3,3],[4,3],[4,4],[6,5],[10,4],[11,4],[12,7]]);
  hearts([[2,2],[6,2],[2,8],[6,8],[9,2],[13,3],[10,8],[14,8]]);
  put('e',[[2,4],[5,2],[7,7]]);put('j',[[10,3],[12,5],[13,8]]);
  put('s',[[5,6],[11,6]]);put('i',[[3,5],[13,2]]);put('G',[[14,6]]);break;
 case 95: // A held bomb opens the sealed room; its separate crate remains safely outside the blast radius.
  divide(9);divide(12);put('X',[[9,4]]);put('J',[[12,5]]);put('D',[[4,2]]);put('F',[[4,3],[10,3]]);
  put('p',[[4,5],[8,4]]);put('C',[[10,2]]);put('2',[[10,6]]);put('#',[[8,5],[10,7]]);
  hearts([[1,2],[6,2],[2,8],[6,8],[10,1],[11,8],[13,3],[14,8]]);
  put('G',[[7,7]]);put('i',[[13,6]]);break;
 case 96: // Three visibly separated circuits open successive workshops; each has its own prepared delivery.
  divide(6);divide(10);divide(13);put('I',[[6,7]]);put('J',[[10,5]]);put('K',[[13,5]]);
  put('C',[[3,2],[8,2]]);put('O',[[12,2]]);put('F',[[3,3],[8,3],[12,3]]);put('>',[[8,4]]);
  put('1',[[3,6]]);put('2',[[9,6]]);put('3',[[12,6]]);
  put('#',[[2,2],[4,2],[2,6],[4,6],[3,7],[8,5],[9,7],[11,2],[11,6],[12,7]]);
  hearts([[1,2],[5,2],[2,8],[5,8],[7,2],[8,8],[11,3],[14,8]]);
  put('G',[[11,4]]);put('f',[[4,7]]);put('i',[[14,6]]);break;
 case 97: // Service and inspection portals prepare a remote chain without bypassing its final cargo lock.
  divide(6);divide(12);put('I',[[6,7],[10,3]]);put('K',[[12,5]]);
  put('p',[[3,4],[8,2]]);put('q',[[4,8],[10,8]]);put('t',[[5,2],[11,3]]);
  put('C',[[3,2],[10,2]]);put('F',[[3,3]]);put('Y',[[10,4]]);put('1',[[8,6]]);put('3',[[10,6]]);
  put('#',[[7,6],[9,6],[8,7],[11,6],[10,7],[9,2],[11,2]]);
  hearts([[1,2],[4,2],[2,7],[5,8],[8,1],[11,8],[13,3],[14,8]]);
  put('s',[[2,5],[13,6]]);put('i',[[9,8]]);break;
 case 98: // General rehearsal: prepare a timed portal chain and an independently supported second weight.
  divide(12);put('J',[[12,5]]);put('O',[[3,2]]);put('C',[[5,2],[7,2]]);put('F',[[3,3],[5,3]]);
  put('I',[[7,3]]);put('>',[[7,5],[8,5]]);put('p',[[9,5],[10,3]]);put('Y',[[10,4]]);
  put('1',[[3,6]]);put('2',[[5,6],[10,6]]);
  put('#',[[2,2],[4,2],[6,2],[8,2],[2,6],[4,6],[6,6],[3,7],[5,7],[7,6],[8,6],[9,6],[11,6],[10,7]]);
  hearts([[1,2],[5,1],[2,8],[6,8],[9,2],[11,8],[13,3],[14,8]]);
  put('G',[[11,4]]);put('i',[[2,5]]);put('e',[[1,5],[8,8],[13,6]]);break;
 case 99: // Finale in three deliberate acts: open the outlet, feed the portal magnet, then deliver the released crate.
  divide(12);put('K',[[12,5]]);put('D',[[2,2]]);put('F',[[2,3]]);put('q',[[2,4],[7,5]]);
  put('O',[[6,3]]);put('M',[[10,3]]);put('a',[[2,8]]);put('p',[[9,4],[3,3]]);put('2',[[3,6]]);
  put('C',[[11,2]]);put('J',[[11,3]]);put('<',[[11,5],[10,5],[9,5]]);put('X',[[8,5]]);put('3',[[8,7]]);
  put('#',[[1,2],[3,2],[5,3],[6,4],[7,4],[8,4],[7,6],[3,7],[2,6],[4,6],[10,2],[8,8]]);
  hearts([[1,1],[4,2],[2,7],[6,8],[8,2],[11,8],[13,3],[14,8]]);
  put('e',[[4,7],[9,8],[13,6]]);put('G',[[14,6]]);put('i',[[10,8]]);put('s',[[1,6]]);break;
 default:throw new Error('Unpublished level');

 }
 return a.map(row=>row.join(''));
}
