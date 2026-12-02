/** Build-time public notices. No .env, database access or runtime dependency scan. */
import {mkdir,writeFile,rename} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {licenseInventory} from '../../shared/license-inventory.ts';
import {licenseLanguages,licenseText} from '../../shared/license-text.ts';
import {statusPage} from '../src/status-page.ts';
const publicRoot=fileURLToPath(new URL('../public/',import.meta.url));
const inventory=await licenseInventory('backend');
const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const baseStyle=statusPage(true).html.match(/<style nonce="[^"]+">([\s\S]*?)<\/style>/)?.[1];
if(!baseStyle)throw new Error('Backend status page styles missing');
const css=baseStyle+`
body{display:block}main{margin:0 auto}.panel{padding:clamp(18px,4vw,36px)}
.languages{display:flex;flex-wrap:wrap;gap:12px 20px;margin-bottom:24px}.languages [aria-current=page]{font-weight:800}
h2{font-size:1.3rem;margin-top:30px}h3{font-size:.85rem}
details{margin:10px 0;border:1px solid var(--line);border-radius:12px;background:var(--surface);overflow:hidden}
summary{padding:14px 16px;cursor:pointer;overflow-wrap:anywhere}summary::marker{color:var(--accent)}
.version,.license{font-size:.8rem;margin-left:10px}.license{color:var(--accent)}
.notice{padding:0 16px 14px}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:12px/1.6 ui-monospace,monospace;padding:14px;border:1px solid var(--line);border-radius:8px;background:var(--bg)}
summary:focus-visible{outline:2px solid var(--accent);outline-offset:-3px}
@media(max-width:500px){.license{display:block;margin-left:20px}}
`;
async function output(path,text){await mkdir(join(path,'..'),{recursive:true});await writeFile(path+'.tmp',text);await rename(path+'.tmp',path);}
await output(join(publicRoot,'licenses/style.css'),css);
for(const lang of licenseLanguages){
 const t=licenseText[lang];
 const entries=inventory.packages.map(pkg=>`<details><summary><strong>${escape(pkg.name)}</strong><span class="version">${escape(pkg.version)}</span><span class="license">${escape(pkg.license)}</span></summary><div class="notice"><p><a href="${escape(pkg.url)}" rel="noreferrer">${escape(t.source)} ↗</a> · ${escape(pkg.development?t.development:t.dependency)}</p>${pkg.texts.length?pkg.texts.map(file=>`<section><h3>${escape(file.file)}</h3>${file.source?`<p><a href="${escape(file.source)}" rel="noreferrer">${escape(t.upstream)} ↗</a></p>`:''}<pre translate="no">${escape(file.text)}</pre></section>`).join(''):`<p>${escape(t.missing)}</p>`}</div></details>`).join('\n');
 const html=`<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><meta name="color-scheme" content="light dark"><title>${escape(t.title)} · JackTools Backend</title><link rel="stylesheet" href="/licenses/style.css"></head><body><main><div class="brand">JACKTOOLS.NET / BACKEND</div><article class="panel"><h1>${escape(t.title)}</h1><nav class="languages" aria-label="${escape(t.language)}">${licenseLanguages.map(l=>`<a href="/${l}/licenses/" lang="${l}"${l===lang?' aria-current="page"':''}>${{de:'Deutsch',en:'English',fr:'Français',es:'Español'}[l]}</a>`).join('')}</nav><p>${escape(t.intro)}</p><p class="note">${escape(t.scope)}</p><h2>${escape(t.software)} · ${inventory.packages.length}</h2>${entries}</article><footer><a href="/">← ${escape(t.back)}</a><a href="https://jacktools.net/${lang}/licenses/#licenses-backend" rel="noreferrer">JackTools.net ↗</a></footer></main></body></html>`;
 await output(join(publicRoot,lang,'licenses/index.html'),html);
}
// Static hosting can serve the neutral entry as well as Express.
await output(join(publicRoot,'licenses/index.html'),'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=/en/licenses/"><title>Open source &amp; licenses</title></head><body><a href="/en/licenses/">Open source &amp; licenses</a></body></html>');
console.log(`Backend license pages generated: ${inventory.packages.length} packages, ${licenseLanguages.length} languages.`);
