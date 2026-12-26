import { sitemapResponse } from '../lib/sitemap';
import { languages } from '../lib/i18n';
import { getBlogPath } from '../lib/blog';
import {gamePath} from '../lib/games-copy';
import { toolGuides } from '../lib/tool-guides';
export function GET({ site }: { site: URL | undefined }) {
  if (!site) throw new Error('Configure astro.config.mjs site for the sitemap.');
  // Root negotiates browser language; legal originals remain noindex.
  const url=(lang:string)=>new URL('/'+lang+'/',site);
  const entries = languages.map(lang=>({url:url(lang),alternatives:[...languages.map(language=>({language,url:url(language)})),{language:'x-default',url:url('en')}]}));
  const guides=['timer',...toolGuides.map(guide=>guide.slug)];
  const guideEntries=guides.flatMap(slug=>languages.map(lang=>({
    url:new URL('/'+lang+'/tools/'+slug+'/',site),
    alternatives:[...languages.map(language=>({language,url:new URL('/'+language+'/tools/'+slug+'/',site)})),{language:'x-default',url:new URL('/en/tools/'+slug+'/',site)}],
  })));
  const blogEntries=languages.flatMap(lang=>(['index','barcode','robby','invaders','racer-update','racer','nulltopic','surface','clock','binary','stream'] as const).map(key=>({
    url:new URL(getBlogPath(lang,key),site),
    alternatives:[...languages.map(language=>({language,url:new URL(getBlogPath(language,key),site)})),{language:'x-default',url:new URL(getBlogPath('en',key),site)}],
  })));
  const gameEntries=(['jacktools-racer','jackinvaders','jacktools-robby-quest'] as const).flatMap(page=>languages.map(lang=>({
    url:new URL(gamePath(lang,page),site),
    alternatives:[...languages.map(language=>({language,url:new URL(gamePath(language,page),site)})),{language:'x-default',url:new URL(gamePath('en',page),site)}],
  })));
  return sitemapResponse([...entries,...guideEntries,...blogEntries,...gameEntries]);
}
