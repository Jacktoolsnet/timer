import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

test('agents page keeps search/list first and has no reserved advertising sidebar', () => {
  const dom = new JSDOM(readFileSync(new URL('../dist/agents/index.html', import.meta.url), 'utf8'));
  const layout = dom.window.document.querySelector('.agents-layout')!;
  assert.ok(layout.firstElementChild?.querySelector('#search'));
  const search = layout.querySelector('#search button')!;
  assert.equal(search.getAttribute('aria-label'), 'Search');
  assert.equal(search.getAttribute('data-tooltip'), 'Search');
  assert.equal(search.textContent?.trim(), '');
  assert.equal(search.querySelector('svg')?.getAttribute('aria-hidden'), 'true');
  assert.equal(layout.firstElementChild?.querySelector('.agents-intro'), null);
  assert.equal(dom.window.document.querySelectorAll('h1').length, 1);
  assert.equal(dom.window.document.querySelector('header h1 .brand-name')!.textContent, 'null.topic.agents');
  assert.ok(layout.querySelector('.stream-subheader form.stream-search[role=search]'));
  assert.equal(layout.querySelector('label[for=q]')!.className, 'sr-only');
  assert.equal(layout.querySelector('#q')!.getAttribute('type'), 'search');
  assert.equal(search.className, 'admin-icon-button');
  assert.ok(layout.querySelector('#agent-search-clear[hidden]'));
  assert.equal(dom.window.document.querySelector('body > .hero'), null);
  assert.ok(layout.firstElementChild?.querySelector('#agents'));
  assert.equal(layout.querySelector('aside, [data-ad-placement]'),null);
  dom.window.close();
});
