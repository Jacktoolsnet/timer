import {test,expect} from '@playwright/test';

const labels={
 de:{about:'Über JackTools',games:'Games entdecken',intro:'Sammlung selbst entwickelter Browser-Tools und Spiele',feedback:'Feedback senden'},
 en:{about:'About JackTools',games:'Discover games',intro:'collection of browser tools and games we develop ourselves',feedback:'Send feedback'},
 es:{about:'Sobre JackTools',games:'Descubrir juegos',intro:'herramientas y juegos de navegador de desarrollo propio',feedback:'Enviar comentarios'},
 fr:{about:'À propos de JackTools',games:'Découvrir les jeux',intro:'des outils et des jeux par navigateur que nous développons nous-mêmes',feedback:'Envoyer un retour'},
};

test.beforeEach(async({page})=>{
 await page.route('**/*',route=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());
 await page.emulateMedia({reducedMotion:'reduce'});
});

for(const [lang,text] of Object.entries(labels)){
 test(lang+': project introduction, named contact and localized entry points',async({page},info)=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/'+lang+'/');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('#company-spotlight .hero-note')).toHaveCount(0);
  await expect(page.locator('#company-spotlight .hero-intro')).toContainText(text.intro);
  await expect(page.locator('#company-spotlight').getByRole('link',{name:text.games,exact:true})).toHaveCount(0);
  await expect(page.locator('.header-nav a')).toHaveCount(3);
  const about=page.locator('#ueber-jacktools');
  await expect(about).toHaveAttribute('aria-labelledby','about-title');
  await expect(about.locator('#about-title')).toHaveText(({de:'Was uns antreibt',en:'What drives us',es:'Lo que nos motiva',fr:'Ce qui nous motive'} as Record<string,string>)[lang]);
  await expect(about.locator('.about-motivation')).toContainText(({de:'Wir möchten',en:'We want',es:'Queremos',fr:'Nous souhaitons'} as Record<string,string>)[lang]);
  await expect(about.locator('.about-intro header .about-motivation')).toHaveCount(1);
  await expect(about.locator('.about-details > div')).toHaveCount(1);
  await expect(about.locator('.about-motivation')).toContainText(({de:'Datenschutz und Qualität',en:'privacy and quality',es:'privacidad y calidad',fr:'protection des données et de qualité'} as Record<string,string>)[lang]);
  await expect(about.locator('#about-contact-name')).toHaveText('Christian Wagner');
  await expect(about).toContainText('Dipl.-Inform. (FH)');
  await expect(about).toContainText('JackTools.Net UG (haftungsbeschränkt)');
  const feedback=about.locator('.about-feedback').getByRole('link',{name:text.feedback,exact:true});
  await expect(feedback).toHaveAttribute('href','mailto:jacktoolsnet@gmail.com');
  await expect(feedback).toHaveAttribute('target','_blank');
  await expect(feedback).toHaveAttribute('rel','noopener noreferrer');
  await expect(feedback).toHaveClass('about-feedback-button');
  await expect(about.locator('.about-blog,.about-blog-button')).toHaveCount(0);
  const feedbackWidth=await about.locator('.about-feedback').evaluate(el=>el.getBoundingClientRect().width);
  const availableWidth=await about.locator('.about-details').evaluate(el=>el.getBoundingClientRect().width);
  expect(Math.abs(feedbackWidth-availableWidth)).toBeLessThan(1);
  await expect(about.locator('a[href="/impressum/"]')).toHaveCount(1);
  await expect(page.locator(`.blog-home a[href="/${lang}/blog/"]`)).toHaveCount(1);
  await expect(page.locator('.blog-home')).toHaveCount(1);
  await expect(page.locator('.blog-home .blog-post-card:visible')).toHaveCount(1);
  await expect(page.locator('#blog-home-title')).toHaveJSProperty('tagName','H2');
  await expect(page.locator('.blog-home .post-copy h3:visible')).toHaveCount(1);
  await expect(about.locator('.about-actions')).toHaveCount(0);
  expect(await page.evaluate(()=>{
   const about=document.getElementById('ueber-jacktools')!;
   const tools=document.getElementById('tools')!;
   const blog=document.querySelector('.blog-home')!;
   const footer=document.querySelector('.site-footer')!;
   return Boolean(tools.compareDocumentPosition(blog)&Node.DOCUMENT_POSITION_FOLLOWING)
    && Boolean(blog.compareDocumentPosition(about)&Node.DOCUMENT_POSITION_FOLLOWING)
    && Boolean(about.compareDocumentPosition(footer)&Node.DOCUMENT_POSITION_FOLLOWING)
    && document.querySelector('main')!.lastElementChild===about;
  })).toBe(true);
  await page.evaluate(()=>{document.documentElement.style.scrollBehavior='auto';});
  await page.locator('.site-footer').getByRole('link',{name:text.about,exact:true}).click();
  await expect(page).toHaveURL(new RegExp('/'+lang+'/#ueber-jacktools$'));
  await expect(about.locator('h2')).toBeInViewport();
  await expect(page.locator('.header-nav a[href$="#tools"]')).toHaveAttribute('aria-current','location');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await about.screenshot({path:info.outputPath('about-'+lang+'.png')});
  expect(errors).toEqual([]);
 });
}

test('every random spotlight keeps the introduction and Tools link without removed shortcuts',async({page})=>{
 await page.goto('/de/');
 for(const id of ['timer','clock','stopwatch','breathe','relax','message','calculator','metronome']){
  await page.evaluate(id=>{
   const template=document.querySelector<HTMLTemplateElement>(`template[data-spotlight="${id}"]`)!;
   document.getElementById('company-spotlight')!.replaceChildren(template.content.cloneNode(true));
  },id);
  await expect(page.locator('#company-spotlight .hero-intro')).toContainText(labels.de.intro);
  await expect(page.locator('#company-spotlight a[href="#tools"]')).toHaveCount(1);
  await expect(page.locator('#company-spotlight a[href="#ueber-jacktools"]')).toHaveCount(0);
  await expect(page.locator('#company-spotlight .hero-games-link')).toHaveCount(0);
  await expect(page.locator('h1')).toHaveCount(1);
 }
});

test('blog byline and footer lead to the same localized home introduction',async({page})=>{
 for(const lang of Object.keys(labels)){
  await page.goto('/'+lang+'/blog/');
  await page.locator('.blog-posts .blog-post-card h3').first().click();
  await expect(page.locator('.article-author')).toHaveAttribute('href',`/${lang}/#ueber-jacktools`);
  await page.locator('.article-author').click();
  await expect(page).toHaveURL(new RegExp('/'+lang+'/#ueber-jacktools$'));
  await expect(page.locator('#about-title')).toBeInViewport();
 }
});

test('legacy idea bookmark still reaches the about section',async({page})=>{
 await page.goto('/de/#idee');
 await expect(page.locator('#about-title')).toBeInViewport();
 await expect(page.locator('.header-nav a[href$="#idee"]')).toHaveCount(0);
});

test('about section fits 320px with enlarged text in every language',async({page})=>{
 await page.setViewportSize({width:320,height:900});
 for(const lang of Object.keys(labels)){
  await page.goto('/'+lang+'/#ueber-jacktools');
  await page.evaluate(()=>{document.documentElement.dataset.fontSize='3';});
  await expect(page.locator('#about-title')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.evaluate(()=>{document.documentElement.dataset.theme='dark';});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
});

test('project and contact information is present without JavaScript',async({browser,baseURL})=>{
 const context=await browser.newContext({javaScriptEnabled:false});
 const page=await context.newPage();
 await page.route('**/*',route=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());
 await page.goto(baseURL+'/de/#ueber-jacktools');
 await expect(page.locator('#about-contact-name')).toHaveText('Christian Wagner');
 await expect(page.locator('.hero-intro')).toContainText(labels.de.intro);
 await expect(page.locator('.hero-games-link')).toHaveCount(0);
 await context.close();
});

for(const lang of Object.keys(labels)){
 test(lang+': compact tool cards retain previews and both localized destinations',async({page},info)=>{
  await page.goto('/'+lang+'/');
  const cards=page.locator('#tools .product-card');
  await expect(cards).toHaveCount(8);
  for(const [index,slug] of ['timer','clock','stopwatch','calculator','breathe','relax','metronome','messagedrop'].entries()){
   const card=cards.nth(index);
   await expect(card.locator('h3')).toHaveCount(1);
   await expect(card.locator('.timer-preview')).toBeVisible();
   await expect(card.locator('a')).toHaveCount(2);
   await expect(card.locator('.timer-guide-link')).toHaveAttribute('href',`/${lang}/tools/${slug}/`);
   await expect(card.locator('.tool-open')).toHaveAttribute('href',slug==='messagedrop'?'https://app.messagedrop.de':`https://${slug}.jacktools.net/${lang}/`);
   await expect(card.locator('.feature-list,.product-tag,.product-copy p')).toHaveCount(0);
  }
  await page.setViewportSize({width:320,height:900});
  await page.evaluate(()=>{document.documentElement.dataset.fontSize='3';});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(lang==='de'){
   await page.evaluate(()=>{document.documentElement.dataset.fontSize='0';});
   await page.locator('#tools').screenshot({path:info.outputPath('compact-tools-mobile.png')});
   await page.setViewportSize({width:1440,height:1000});
   await page.locator('#tools').screenshot({path:info.outputPath('compact-tools-desktop.png')});
  }
 });
}
