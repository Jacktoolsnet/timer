import {test,expect} from './fixtures';
import {classicCopy} from '../src/lib/classic-invaders-copy';
import {invadersRolesCopy} from '../src/lib/invaders-roles-copy';
import {invadersPowerCopy} from '../src/lib/invaders-power-copy';
import {POWER_KINDS} from '../src/lib/invaders-powerups';

// Pause and start share the same server-rendered menu. Documentation must also
// remain available without JavaScript or a working WebGL renderer.
test.use({javaScriptEnabled:false});
for(const lang of ['de','en','es','fr'] as const)test(`${lang}: compact pause menu keeps documentation in the information overlay and standalone guide`,async({page})=>{
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await page.goto(`/${lang}/jackinvaders/`);
 const menu=page.locator('#classic-overlay'),review=menu.locator('#classic-review');
 await expect(menu.locator('.classic-help,.classic-docs,.invaders-role-guide,.invaders-power-guide')).toHaveCount(0);
 await expect(review).toHaveAttribute('aria-controls','invaders-entry');
 await expect(review).toHaveAttribute('aria-haspopup','dialog');
 const documents=page.locator('#invaders-entry nav');
 await expect(documents.locator('a')).toHaveCount(3);
 for(const kind of ['privacy','terms','usage']){
  const href=`/${lang}/jackinvaders-${kind}/`;
  await expect(menu.locator(`a[href="${href}"]`)).toHaveCount(0);
  const link=documents.locator(`a[href="${href}"]`);
  await expect(link).toHaveCount(1);await expect(link).toHaveAttribute('target','_blank');await expect(link).toHaveAttribute('rel','noopener');
 }
 await page.goto(`/${lang}/jackinvaders-usage/`);
 await expect(page.locator('.legal-page')).toContainText(classicCopy[lang].guide);
 const roles=page.locator('.invaders-role-guide'),powers=page.locator('.invaders-power-guide');
 await expect(roles.getByRole('heading',{name:invadersRolesCopy[lang].title,exact:true})).toBeVisible();
 await expect(roles.locator('[data-enemy-role]')).toHaveCount(3);
 await expect(roles.locator('[data-enemy-role=gunner]')).toContainText(invadersRolesCopy[lang].gunnerBody);
 await expect(powers.getByRole('heading',{name:invadersPowerCopy[lang].title,exact:true})).toBeVisible();
 await expect(powers.locator('[data-power-guide]')).toHaveCount(POWER_KINDS.length);
 for(const kind of POWER_KINDS)await expect(powers.locator(`[data-power-guide=${kind}]`)).toContainText(invadersPowerCopy[lang][kind]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
