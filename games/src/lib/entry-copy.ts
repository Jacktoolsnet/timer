import {gameInformationCopy} from './game-information-copy';
export const entryCopy=Object.fromEntries(Object.entries(gameInformationCopy).map(([lang,t])=>[lang,{manage:t.manage,privacyLink:t.privacy,terms:t.terms,usage:t.usage}])) as {[L in keyof typeof gameInformationCopy]:{manage:string;privacyLink:string;terms:string;usage:string}};
