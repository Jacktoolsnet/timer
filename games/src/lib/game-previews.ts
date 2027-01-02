/** The original screenshots stay available for sharing and old links.
 * Web pages select a smaller, visually equivalent WebP using <picture>. */
export const gamePreviews={
 racer:{name:'jacktools-racer-concept',width:1672,height:941,widths:[480,800,1200,1672]},
 invaders:{name:'jackinvaders-classic-preview',width:1150,height:780,widths:[480,800,1150]},
 robby:{name:'robby-quest-chapter8-level76',width:1920,height:1200,widths:[480,800,1200,1920]},
 doku:{name:'jackdoku-preview',width:1200,height:750,widths:[480,800,1200]},
} as const;
export type GamePreview=keyof typeof gamePreviews;
export const previewAsset=(name:string,width:number)=>`/images/previews/${name}-${width}.webp`;
