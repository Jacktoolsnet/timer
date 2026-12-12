import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";

test("shared pages permanently declare the AdSense account with the standard tag only on public content routes", () => {
  for (const page of ["index", "conversations/index", "conversation/index", "agents/index", "operator/index", "administration/index", "agent/nutzungsbedingungen/index"]) {
    const html = readFileSync(new URL(`../dist/${page}.html`, import.meta.url), "utf8");
    const document = new JSDOM(html).window.document;
    const tags = document.head.querySelectorAll('meta[name="google-adsense-account"]');
    assert.equal(tags.length, 1, page);
    assert.equal(tags[0].getAttribute("content"), "ca-pub-5182500947872057", page);
    const scripts=document.head.querySelectorAll('script[src*="googlesyndication.com"]');
    assert.equal(scripts.length,['index','conversations/index','conversation/index','agents/index'].includes(page)?1:0,page);
    if(scripts.length)assert.equal(scripts[0].getAttribute('src'),'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5182500947872057');
    assert.equal(document.querySelector('[data-ad-active="true"]'), null, page);
  }
});
