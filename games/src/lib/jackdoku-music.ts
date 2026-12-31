import type {DokuBackgroundId} from './jackdoku-backgrounds.ts';

export const DOKU_MUSIC_URL='/audio/jackdoku-calm.mp3';
/** Fixed same-origin assets; neither storage nor query parameters supply URLs. */
export const DOKU_MUSIC_TRACKS=[
 {id:'zen-garden',url:DOKU_MUSIC_URL},
 {id:'bamboo',url:'/audio/jackdoku/bamboo.mp3'},
 {id:'dunes',url:'/audio/jackdoku/dunes.mp3'},
 {id:'alpine-lake',url:'/audio/jackdoku/alpine-lake.mp3'},
 {id:'moonlit-coast',url:'/audio/jackdoku/moonlit-coast.mp3'},
 {id:'starlight',url:'/audio/jackdoku/starlight.mp3'},
 {id:'clouds',url:'/audio/jackdoku/clouds.mp3'},
 {id:'cherry-blossoms',url:'/audio/jackdoku/cherry-blossoms.mp3'},
 {id:'autumn-forest',url:'/audio/jackdoku/autumn-forest.mp3'},
 {id:'rain-window',url:'/audio/jackdoku/rain-window.mp3'},
 {id:'floating-islands',url:'/audio/jackdoku/floating-islands.mp3'},
 {id:'firefly-meadow',url:'/audio/jackdoku/firefly-meadow.mp3'},
] as const;
export type DokuMusicTrack=typeof DOKU_MUSIC_TRACKS[number];
export function dokuMusicForBackground(background:DokuBackgroundId,random:()=>number=Math.random):DokuMusicTrack{
 const match=DOKU_MUSIC_TRACKS.find(track=>track.id===background);
 if(match)return match;
 const value=random(),index=Number.isFinite(value)?Math.min(DOKU_MUSIC_TRACKS.length-1,Math.max(0,Math.floor(value*DOKU_MUSIC_TRACKS.length))):0;
 return DOKU_MUSIC_TRACKS[index];
}
