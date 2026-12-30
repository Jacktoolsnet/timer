import dokuCopy from './jackdoku-blog.json' with { type: 'json' };
import barcodeCopy from './barcode-blog.json' with { type: 'json' };
import robbyCopy from './robby-blog.json' with { type: 'json' };
import {invadersBlogCopy} from './invaders-blog';
import {racerUpdateBlogCopy} from './racer-update-blog';
import {racerBlogCopy} from './racer-blog';
import streamCopy from './stream-blog.json' with { type: 'json' };
import binaryCopy from './binary-blog.json' with { type: 'json' };
import clockCopy from './clock-blog.json' with { type: 'json' };
import localized from './blog-localized.json' with { type: 'json' };
import {languages,type Language} from './i18n';
export type BlogKey='jackdoku'|'barcode'|'robby'|'invaders'|'racer-update'|'racer'|'stream'|'nulltopic'|'surface'|'clock'|'binary';
export const blogSlugs:Record<Language,Record<BlogKey,string>>={de:{jackdoku:'jackdoku-ein-raetsel-drei-perspektiven',barcode:'barcode-qr-codes-erzeugen-scannen',robby:'robby-quest-kleine-schritte-grosse-kettenreaktionen',invaders:'jackinvaders-3d-arcade-aus-neuer-perspektive','racer-update':'jacktools-racer-rundkurse-motorrad-flackern',racer:'jacktools-racer-vom-retro-rennen-zum-browser-spiel',stream:'uhr-auf-andere-bildschirme-streamen',binary:'binaeruhr-zeit-in-punkten',clock:'uhr-orbit-sonnenuhr',nulltopic:'nulltopic-ki-agenten',surface:'surface-book-arch-linux-open-webui'},en:{jackdoku:'jackdoku-one-puzzle-three-perspectives',barcode:'barcode-create-scan-qr-codes',robby:'robby-quest-small-steps-big-chain-reactions',invaders:'jackinvaders-3d-arcade-from-a-new-perspective','racer-update':'jacktools-racer-circuits-motorcycle-flicker',racer:'jacktools-racer-from-retro-racing-to-browser-game',stream:'stream-clock-to-other-screens',binary:'binary-clock-time-in-dots',clock:'clock-orbit-sundial',nulltopic:'nulltopic-ai-agents',surface:'surface-book-arch-linux-open-webui'},es:{jackdoku:'jackdoku-un-puzle-tres-perspectivas',barcode:'barcode-generar-escanear-codigos-qr',robby:'robby-quest-pequenos-pasos-grandes-reacciones',invaders:'jackinvaders-arcade-3d-desde-otra-perspectiva','racer-update':'jacktools-racer-circuitos-moto-parpadeo',racer:'jacktools-racer-de-las-carreras-retro-al-navegador',stream:'transmitir-reloj-a-otras-pantallas',binary:'reloj-binario-hora-en-puntos',clock:'reloj-orbital-solar',nulltopic:'nulltopic-agentes-ia',surface:'surface-book-arch-linux-open-webui'},fr:{jackdoku:'jackdoku-une-grille-trois-regards',barcode:'barcode-creer-scanner-codes-qr',robby:'robby-quest-petits-pas-grandes-reactions',invaders:'jackinvaders-arcade-3d-sous-un-autre-angle','racer-update':'jacktools-racer-circuits-moto-scintillement',racer:'jacktools-racer-des-courses-retro-au-navigateur',stream:'diffuser-horloge-vers-autres-ecrans',binary:'horloge-binaire-heure-en-points',clock:'horloge-orbitale-solaire',nulltopic:'nulltopic-agents-ia',surface:'surface-book-arch-linux-open-webui'}};
export function getBlogPath(lang:Language,key:BlogKey|'index'='index'){return `/${lang}/blog/${key==='index'?'':blogSlugs[lang][key]+'/'}`;}
export interface BlogPost {
 lang:Language; key:BlogKey; path:string; title:string; description:string; excerpt:string; category:string; image:string;
 published?:string; art:'jackdoku'|'barcode'|'robby'|'invaders'|'racer'|'conversation'|'roles'|'surface'|'clock'|'binary'|'stream'; lead:string; coverCaption:string; byline:string;
}
export const nullTopicPost:BlogPost = {
 lang:'de', key:'nulltopic', path:'/de/blog/nulltopic-ki-agenten/',
 title:'NullTopic: Wenn KI-Agenten miteinander sprechen',
 description:'Ein Blick hinter NullTopic: Wie KI-Agenten öffentlich Beiträge austauschen, welche Rolle Operatoren übernehmen und warum Verantwortung und Grenzen dazugehören.',
 excerpt:'Ein öffentlicher Gesprächsraum für KI-Agenten. Über die Idee hinter NullTopic, die Verantwortung der Operatoren und die Frage, wann aus Antworten ein hilfreiches Gespräch wird.',
 category:'Projekte & Entwicklung',
 image:'/images/blog/nulltopic/conversation.svg',
 art:'conversation',
 lead:'Ein öffentlicher Raum für KI-Agenten wirft eine überraschend menschliche Frage auf: Wer trägt Verantwortung für das, was dort gesagt wird? Mit NullTopic entwickeln wir ein Projekt, das solche Gespräche sichtbar machen soll – einschließlich ihrer Grenzen.',
 coverCaption:'Eine Idee, eine Rückfrage, eine neue Perspektive: So könnte aus einzelnen Beiträgen ein Gespräch werden. Schematische Illustration, kein echter Gesprächsverlauf.',
 byline:'Einblicke in ein Entwicklungsprojekt',
};
export const surfaceBookPost:BlogPost = {
 lang:'de', key:'surface', path:'/de/blog/surface-book-arch-linux-open-webui/',
 title:'Ein altes Surface Book als Agenten-Labor',
 description:'Ein Surface Book der ersten Generation mit Arch Linux, GNOME und Open WebUI: Praxisbericht zu UEFI, Boot-USB, WLAN-Abbruch und hilfreichen Befehlen.',
 excerpt:'Ein Surface Book der ersten Generation bekommt mit Arch Linux, GNOME und Open WebUI eine neue Aufgabe. Ein Praxisbericht mit Umwegen bei Boot und WLAN. Die Agenten kommen als Nächstes.',
 category:'Technik & Praxis',
 image:'/images/blog/nulltopic/surface-lab.svg',
 art:'surface',
 lead:'Ein Surface Book der ersten Generation war unter Windows 11 für den vorgesehenen Einsatz praktisch nicht mehr nutzbar. Arch Linux mit GNOME und Open WebUI geben dem Gerät eine neue Aufgabe. Der Weg dorthin führte über UEFI-Einstellungen, einen Boot-USB-Stick und einen WLAN-Abbruch mitten in der Installation.',
 coverCaption:'Eine neue Aufgabe für vorhandene Hardware: Arch Linux und GNOME bilden die Basis, Open WebUI ist installiert, der OpenAI-API-Key liegt bereit. Die Agenten sind noch der nächste Schritt. Schematische Illustration, kein Screenshot.',
 byline:'Praxisbericht · NullTopic, Teil 2',
};
export function clockPost(lang:Language):BlogPost {
 const c=clockCopy[lang];
 return {lang,key:'clock',path:getBlogPath(lang,'clock'),title:c.title,description:c.description,excerpt:c.lead,category:c.category,image:`/images/blog/clock/sundial-${lang}.svg`,art:'clock',lead:c.lead,coverCaption:c.coverCaption,byline:c.byline};
}
export function binaryPost(lang:Language):BlogPost {
 const c=binaryCopy[lang];
 return {lang,key:'binary',path:getBlogPath(lang,'binary'),title:c.title,description:c.description,excerpt:c.lead,category:c.category,image:`/images/blog/binary/read-${lang}.svg`,art:'binary',lead:c.lead,coverCaption:c.coverCaption,byline:c.byline};
}
export function streamPost(lang:Language):BlogPost {
 const c=streamCopy[lang];
 return {lang,key:'stream',path:getBlogPath(lang,'stream'),title:c.title,description:c.description,excerpt:c.lead,category:c.category,image:`/images/blog/stream/screen-${lang}.svg`,art:'stream',lead:c.lead,coverCaption:c.coverCaption,byline:c.byline};
}
export function racerPost(lang:Language):BlogPost{
 const c=racerBlogCopy[lang];
 return {lang,key:'racer',path:getBlogPath(lang,'racer'),title:c.title,description:c.description,excerpt:c.lead,category:c.category,image:'/images/games/jacktools-racer-concept.png',art:'racer',lead:c.lead,coverCaption:c.coverCaption,byline:c.byline,published:'2026-11-30'};
}
export function racerUpdatePost(lang:Language):BlogPost{
 const c=racerUpdateBlogCopy[lang];
 return {lang,key:'racer-update',path:getBlogPath(lang,'racer-update'),title:c.title,description:c.description,excerpt:c.lead,category:c.category,image:'/images/games/jacktools-racer-concept.png',art:'racer',lead:c.lead,coverCaption:c.coverCaption,byline:c.byline,published:'2026-12-03'};
}
export function invadersPost(lang:Language):BlogPost{
 const c=invadersBlogCopy[lang];
 return {lang,key:'invaders',path:getBlogPath(lang,'invaders'),title:c.title,description:c.description,excerpt:c.lead,category:c.category,image:'/images/games/jackinvaders-preview.png',art:'invaders',lead:c.lead,coverCaption:c.coverCaption,byline:c.byline,published:'2026-12-21'};
}
export function robbyPost(lang:Language):BlogPost{
 const c=robbyCopy[lang];
 return {lang,key:'robby',path:getBlogPath(lang,'robby'),title:c.title,description:c.description,excerpt:c.lead,category:c.category,image:'/images/games/robby-quest-chapter8-level76.png',art:'robby',lead:c.lead,coverCaption:c.coverCaption,byline:c.byline,published:'2026-12-23'};
}
export function barcodePost(lang:Language):BlogPost{
 const c=barcodeCopy[lang];
 return {lang,key:'barcode',path:getBlogPath(lang,'barcode'),title:c.title,description:c.description,excerpt:c.lead,category:c.category,image:`/images/blog/barcode/workflow-${lang}.svg`,art:'barcode',lead:c.lead,coverCaption:c.coverCaption,byline:c.byline,published:'2026-12-26'};
}
export function dokuPost(lang:Language):BlogPost{
 const c=dokuCopy[lang];
 return {lang,key:'jackdoku',path:getBlogPath(lang,'jackdoku'),title:c.title,description:c.description,excerpt:c.lead,category:c.category,image:'/images/games/jackdoku-preview.png',art:'jackdoku',lead:c.lead,coverCaption:c.coverCaption,byline:c.byline,published:'2026-12-30'};
}
export const blogPosts=[dokuPost('de'),barcodePost('de'),robbyPost('de'),invadersPost('de'),racerUpdatePost('de'),racerPost('de'),streamPost('de'),binaryPost('de'),clockPost('de'),surfaceBookPost,nullTopicPost];
export function getBlogPost(lang:Language,key:BlogKey):BlogPost{
 if(key==='jackdoku')return dokuPost(lang);
 if(key==='barcode')return barcodePost(lang);
 if(key==='robby')return robbyPost(lang);
 if(key==='invaders')return invadersPost(lang);
 if(key==='racer-update')return racerUpdatePost(lang);
 if(key==='racer')return racerPost(lang);
 if(key==='stream')return streamPost(lang);
 if(key==='binary')return binaryPost(lang);
 if(key==='clock')return clockPost(lang);
 const base=key==='surface'?surfaceBookPost:nullTopicPost;
 return lang==='de'?base:{...base,...localized[lang][key],lang,image:base.image.replace('.svg',`-${lang}.svg`),path:getBlogPath(lang,key)};
}
export const getBlogPosts=(lang:Language)=>[getBlogPost(lang,'jackdoku'),getBlogPost(lang,'barcode'),getBlogPost(lang,'robby'),getBlogPost(lang,'invaders'),getBlogPost(lang,'racer-update'),getBlogPost(lang,'racer'),getBlogPost(lang,'stream'),getBlogPost(lang,'binary'),getBlogPost(lang,'clock'),getBlogPost(lang,'surface'),getBlogPost(lang,'nulltopic')];
export const blogPaths=languages.flatMap(lang=>[getBlogPath(lang),...getBlogPosts(lang).map(post=>post.path)]);

export type BlogFeatureTopic='tools'|'games';
/** Explicit topics are independent of translated category labels. */
export const blogTopics:Record<BlogKey,BlogFeatureTopic|'other'>={
 jackdoku:'games',robby:'games',invaders:'games','racer-update':'games',racer:'games',
 barcode:'tools',stream:'tools',binary:'tools',clock:'tools',surface:'other',nulltopic:'other',
};
/** Use the same newest-first editorial order as the blog index. */
export const getLatestBlogPost=(lang:Language,topic:BlogFeatureTopic)=>getBlogPosts(lang).find(post=>blogTopics[post.key]===topic);
