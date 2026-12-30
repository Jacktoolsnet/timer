import type {Language} from './i18n';

export const DOKU_BACKGROUNDS=[
 {id:'zen-garden',effect:'mist',accent:'#c9dfcb',names:{de:'Zen-Garten',en:'Zen garden',es:'Jardín zen',fr:'Jardin zen'}},
 {id:'bamboo',effect:'motes',accent:'#e5eab2',names:{de:'Bambuswald',en:'Bamboo grove',es:'Bosque de bambú',fr:'Forêt de bambous'}},
 {id:'dunes',effect:'motes',accent:'#f7d8aa',names:{de:'Sanfte Dünen',en:'Quiet dunes',es:'Dunas serenas',fr:'Dunes paisibles'}},
 {id:'alpine-lake',effect:'mist',accent:'#d7edf0',names:{de:'Bergsee',en:'Alpine lake',es:'Lago alpino',fr:'Lac de montagne'}},
 {id:'moonlit-coast',effect:'shimmer',accent:'#d5e8ff',names:{de:'Mondküste',en:'Moonlit coast',es:'Costa a la luz de la luna',fr:'Côte au clair de lune'}},
 {id:'starlight',effect:'stars',accent:'#d9e3ff',names:{de:'Sternenruhe',en:'Starlight',es:'Luz de estrellas',fr:'Lumière des étoiles'}},
 {id:'clouds',effect:'mist',accent:'#f5e4d7',names:{de:'Wolkenmeer',en:'Sea of clouds',es:'Mar de nubes',fr:'Mer de nuages'}},
 {id:'cherry-blossoms',effect:'petals',accent:'#f3bfd0',names:{de:'Kirschblüten',en:'Cherry blossoms',es:'Flores de cerezo',fr:'Fleurs de cerisier'}},
 {id:'autumn-forest',effect:'petals',accent:'#efc288',names:{de:'Goldener Herbst',en:'Golden autumn',es:'Otoño dorado',fr:'Automne doré'}},
 {id:'rain-window',effect:'rain',accent:'#c7e0e6',names:{de:'Regen am Fenster',en:'Rainy window',es:'Lluvia en la ventana',fr:'Pluie à la fenêtre'}},
 {id:'floating-islands',effect:'mist',accent:'#c8f0e4',names:{de:'Schwebende Inseln',en:'Floating islands',es:'Islas flotantes',fr:'Îles flottantes'}},
 {id:'firefly-meadow',effect:'fireflies',accent:'#f0e49a',names:{de:'Glühwürmchenwiese',en:'Firefly meadow',es:'Prado de luciérnagas',fr:'Prairie aux lucioles'}},
] as const;
export type DokuBackgroundId='none'|typeof DOKU_BACKGROUNDS[number]['id'];
export interface DokuBackgroundPreferences {background:DokuBackgroundId;backgroundMotion:boolean}
export function dokuBackground(value:unknown){return DOKU_BACKGROUNDS.find(item=>item.id===value);}
export function backgroundPreferences(settings:unknown):DokuBackgroundPreferences{
 const value=settings&&typeof settings==='object'?settings as Record<string,unknown>:{};
 return {background:dokuBackground(value.background)?.id??'none',backgroundMotion:typeof value.backgroundMotion==='boolean'?value.backgroundMotion:true};
}
/** Paths only come from the fixed catalogue, never from browser storage or a URL. */
export function backgroundAsset(id:typeof DOKU_BACKGROUNDS[number]['id'],variant:'full'|'mobile'|'thumb'='full'){
 return '/images/jackdoku/backgrounds/'+id+(variant==='full'?'':'-'+variant)+'.webp';
}
export function backgroundName(id:DokuBackgroundId,lang:Language,none:string){return dokuBackground(id)?.names[lang]??none;}

/** Static artwork plus cheap CSS layers: no canvas, frame loop, or parallax input. */
export class JackDokuBackground {
 private selected:DokuBackgroundId='none';
 private animated=true;
 private version=0;
 private disposed=false;
 private timers=new Set<ReturnType<typeof setTimeout>>();
 private failed=false;
 private readonly visibility=()=>this.updateMotion();
 private readonly mediaChange=()=>{this.updateMotion();this.onMotionChange();};
 private readonly root:HTMLElement;
 private readonly media:MediaQueryList;
 private readonly onMotionChange:()=>void;
 constructor(root:HTMLElement,media:MediaQueryList,onMotionChange:()=>void=()=>{}){
  this.root=root;this.media=media;this.onMotionChange=onMotionChange;
  document.addEventListener('visibilitychange',this.visibility);media.addEventListener('change',this.mediaChange);
 }
 apply(preferences:DokuBackgroundPreferences){
  if(this.disposed)return;
  this.animated=preferences.backgroundMotion;
  const record=dokuBackground(preferences.background),id=record?.id??'none';
  if(id===this.selected){this.updateMotion();return;}
  this.selected=id;this.failed=false;const version=++this.version;
  this.root.dataset.error='false';
  const images=this.root.querySelector<HTMLElement>('.doku-background-images')!;
  if(!record){images.replaceChildren();this.root.hidden=true;this.root.dataset.effect='none';this.updateMotion();return;}
  this.root.hidden=false;this.root.dataset.effect=record.effect;this.root.style.setProperty('--background-accent',record.accent);
  const picture=document.createElement('picture'),source=document.createElement('source'),img=document.createElement('img');
  source.media='(max-width:850px)';source.srcset=backgroundAsset(record.id,'mobile');picture.append(source);
  img.alt='';img.decoding='async';img.draggable=false;
  img.onload=()=>{
   if(this.disposed||version!==this.version){picture.remove();return;}
   picture.classList.add('visible');
   const old=Array.from(images.children).filter(item=>item!==picture);
   for(const item of old)item.classList.remove('visible');
   const timer=setTimeout(()=>{old.forEach(item=>item.remove());this.timers.delete(timer);},450);this.timers.add(timer);
  };
  img.onerror=()=>{picture.remove();if(version===this.version){this.failed=true;this.root.dataset.error='true';this.updateMotion();}};
  picture.append(img);images.append(picture);img.src=backgroundAsset(record.id);
  this.updateMotion();
 }
 private updateMotion(){this.root.dataset.motion=String(!this.disposed&&!this.failed&&this.selected!=='none'&&this.animated&&!this.media.matches&&!document.hidden);}
 dispose(){
  this.disposed=true;this.version++;this.updateMotion();
  document.removeEventListener('visibilitychange',this.visibility);this.media.removeEventListener('change',this.mediaChange);
  this.timers.forEach(timer=>clearTimeout(timer));this.timers.clear();
 }
}
