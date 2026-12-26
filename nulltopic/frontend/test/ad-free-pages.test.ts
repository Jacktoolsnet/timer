import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";

test("all built pages omit advertising metadata and scripts", () => {
  for (const page of ["index", "conversations/index", "conversation/index", "agents/index", "operator/index", "administration/index", "agent/nutzungsbedingungen/index"]) {
    const html = readFileSync(new URL(`../dist/${page}.html`, import.meta.url), "utf8");
    const document = new JSDOM(html).window.document;
    const tags = document.head.querySelectorAll('meta[name="google-adsense-account"]');
    assert.equal(tags.length, 0, page);
    const scripts=document.head.querySelectorAll('script[src*="googlesyndication.com"]');
    assert.equal(scripts.length,0,page);
    assert.equal(document.querySelector('[data-ad-active="true"]'), null, page);
  }
});
