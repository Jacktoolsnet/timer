/** Frozen sudoku-v1 puzzle bank/transform. Parity-tested against the browser engine.
 * Keep this version immutable once public results exist. */
export type Difficulty='easy'|'medium'|'hard';
export const PUZZLE_BANK:Record<Difficulty,readonly string[]>={
 "easy": [
  "790620104104003500200408900562080379800900620000006041309500410005000000410300200",
  "700006950060500200045020000800100090601005020059270106278601040300409070090702603",
  "800409010000730000371000009000006000000280096406173208904307082007520000082694370"
 ],
 "medium": [
  "700006900060500200005020000000000000601005020059070106278601040000409070000702603",
  "800400010000730000301000009000006000000280096006003208904307002007520000082694370",
  "009005030003890107000002040600000001057026009800007006070060800000070200326009010"
 ],
 "hard": [
  "003000006000170850000020000005002090090000014400307000000000900000000132001780000",
  "000006540000400870009080000987000000000000001300504900730000090008370100165940002",
  "000050107007006805000000304050901030040000010000003000900304008300580071820007003"
 ]
};
export function random(seed:number){let x=seed>>>0||1;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}
function shuffle<T>(items:readonly T[],rng:()=>number){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function transform(input:readonly number[],seed:number){
 const rng=random(seed),values=[0,...shuffle([1,2,3,4,5,6,7,8,9],rng)],order=()=>shuffle([0,1,2],rng).flatMap(b=>shuffle([0,1,2],rng).map(i=>b*3+i));
 const rows=order(),cols=order(),transpose=rng()<.5;
 return Array.from({length:81},(_,i)=>values[input[transpose?cols[i%9]*9+rows[Math.floor(i/9)]:rows[Math.floor(i/9)]*9+cols[i%9]]]);
}

export function dokuGivens(difficulty:Difficulty,seed:number){
 const base=PUZZLE_BANK[difficulty][(seed>>>0)%PUZZLE_BANK[difficulty].length];
 return transform([...base].map(Number),seed);
}
