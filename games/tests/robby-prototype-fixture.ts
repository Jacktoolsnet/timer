import {readFileSync} from 'node:fs';
/** Former feature-test workshops, deliberately NOT the current campaign.
 * Retain their full physics/dead-end regression coverage after redesigning the first three chapters.
 */
const rows:string[][]=JSON.parse(readFileSync(new URL('./fixtures/robby-prototype-workshops.json',import.meta.url),'utf8'));
export const robbyPrototypeRows=(level:number)=>{
 if(!Number.isInteger(level)||level<0||level>=rows.length)throw new Error('Unknown prototype fixture');
 return [...rows[level]];
};
