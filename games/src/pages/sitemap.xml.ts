import {calcuFighterEnabled} from '../lib/game-release';
import { languages } from '../lib/i18n';
import { sitemapResponse } from '../lib/sitemap';
export function GET({ site }: { site: URL | undefined }) {
  if (!site) throw new Error('Configure astro.config.mjs site for the sitemap.');
  // Include only canonical, indexable pages, including usage guides, but not redirects or noindex legal/privacy pages.
  const modes = ['jackdoku','jackdoku-info','jackdoku-usage','jacktools-robby-quest','jacktools-robby-quest-info','jacktools-robby-quest-usage','jackinvaders','jackinvaders-info','jackinvaders-usage','', 'usage', 'jacktools-racer-usage', 'jacktools-racer', 'jacktools-racer-info', 'jacktools-racer-modes', 'jacktools-racer-circuits', 'jacktools-racer-circuit', 'jacktools-racer-speedway'];
  if(calcuFighterEnabled(import.meta.env))modes.push('jacktools-calcu-fighter','jacktools-calcu-fighter-info','jacktools-calcu-fighter-usage');
  const url = (language: string, mode: string) => new URL('/' + language + '/' + (mode ? mode + '/' : ''), site);
  return sitemapResponse(modes.flatMap(mode => languages.map(language => ({
    url: url(language, mode),
    alternatives: [
      ...languages.map(alternative => ({ language: alternative, url: url(alternative, mode) })),
      { language: 'x-default', url: url('en', mode) },
    ],
  }))));
}
