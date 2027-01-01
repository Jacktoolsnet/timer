#!/usr/bin/env python3
"""Offline IndexNow manifest for completed static builds. Never submits URLs.

Content fingerprints ignore scripts, CSS, decorative SVG, hidden templates and
build timestamps. Only canonical, indexable HTML is included. Raw HTML hashes
let the backend verify that changed pages have actually finished deploying.
"""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, urljoin, unquote
from urllib.robotparser import RobotFileParser
import hashlib
import json
import sys

ROOT = Path(__file__).resolve().parents[1]
REGISTRY = ROOT / 'backend/src/indexnow-sites.json'
# NullTopic is a dynamic application. Never advertise account/moderation shells,
# conversations, agent profiles, recovery URLs or API data from its static build.
NULLTOPIC_PUBLIC = {'/', '/impressum', '/datenschutz', '/datenschutz/en',
                    '/nutzungsbedingungen', '/nutzungsbedingungen/en',
                    '/agent/datenschutz', '/agent/datenschutz/en',
                    '/agent/nutzungsbedingungen', '/agent/nutzungsbedingungen/en'}
VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'}

def sha(value):
    return hashlib.sha256(value).hexdigest()

class Content(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.tokens = []
        self.canonical = None
        self.noindex = False
        self.redirect = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        suppressed = any(skip for _, skip in self.stack)
        skip = suppressed or tag in {'script', 'style', 'svg', 'template', 'noscript'} or 'hidden' in a or a.get('aria-hidden') == 'true'
        if tag == 'meta':
            name = a.get('name', '').lower()
            if name in {'robots', 'googlebot', 'bingbot'} and any(v in a.get('content', '').lower().replace(',', ' ').split() for v in ['noindex', 'none']):
                self.noindex = True
            if a.get('http-equiv', '').lower() == 'refresh':
                self.redirect = True
            if name in {'description'} or a.get('property', '') in {'og:title', 'og:description'}:
                self.tokens.append([name or a.get('property'), a.get('content', '')])
        if tag == 'link' and 'canonical' in a.get('rel', '').lower().split():
            self.canonical = a.get('href')
        if not skip:
            if tag == 'img' and a.get('alt'):
                self.tokens.append(['alt', a['alt']])
            if tag == 'a' and a.get('href') and not a['href'].startswith('#'):
                self.tokens.append(['href', a['href']])
            if tag in {'h1','h2','h3','h4','title','html'}:
                self.tokens.append([tag, a.get('lang', '') if tag == 'html' else ''])
        if tag not in VOID:
            self.stack.append((tag, skip))

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        for i in range(len(self.stack)-1, -1, -1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                break

    def handle_data(self, value):
        if not any(skip for _, skip in self.stack):
            text = ' '.join(value.split())
            if text:
                self.tokens.append(['text', text])

    def fingerprint(self):
        return sha(json.dumps(self.tokens, ensure_ascii=False, separators=(',', ':')).encode())

def manifest_for(site, dist=None):
    dist = dist or ROOT / site['directory'] / 'dist'
    if not (dist / 'index.html').is_file():
        raise ValueError(f"{site['project']}: build first")
    key = site['key']
    if (dist / (key + '.txt')).read_text().strip() != key:
        raise ValueError('Missing or mismatched deployed IndexNow key')
    robots = RobotFileParser()
    if (dist / 'robots.txt').is_file():
        robots.parse((dist / 'robots.txt').read_text().splitlines())
    else:
        robots.parse([])
    origin = 'https://' + site['host']
    entries = {}
    for path in sorted(dist.rglob('*.html')):
        if path.is_symlink():
            raise ValueError('Symlink in build')
        raw = path.read_bytes()
        html = Content(); html.feed(raw.decode('utf-8')); html.close()
        if html.noindex or html.redirect:
            continue
        relative = path.relative_to(dist).as_posix()
        route = '/' + (relative[:-10] if relative.endswith('index.html') else relative[:-5])
        if site['project'] == 'nulltopic' and route.rstrip('/') not in {p.rstrip('/') for p in NULLTOPIC_PUBLIC}:
            continue
        url = html.canonical
        # NullTopic has intentionally separate static public documents but no canonical.
        if not url and site['project'] == 'nulltopic':
            url = origin + (route.rstrip('/') or '/')
        if not url:
            continue
        parsed = urlsplit(url)
        if parsed.scheme != 'https' or parsed.netloc != site['host'] or parsed.query or parsed.fragment:
            continue
        # Do not let an alias/cross-canonical overwrite the actual canonical page.
        target = dist / unquote(parsed.path).lstrip('/')
        candidates = [target / 'index.html', target, Path(str(target) + '.html')]
        if not any(p.is_file() and p.resolve() == path.resolve() for p in candidates):
            continue
        if not robots.can_fetch('*', url):
            continue
        if url in entries:
            raise ValueError('Duplicate canonical in manifest: ' + url)
        entries[url] = {'url': url, 'hash': html.fingerprint(), 'htmlHash': sha(raw)}
    if not entries or len(entries) > 10000:
        raise ValueError('Expected 1–10000 indexable static pages')
    manifest = {'version': 1, 'host': site['host'], 'entries': sorted(entries.values(), key=lambda row: row['url'])}
    return manifest

def encoded_manifest(site, dist=None):
    manifest = manifest_for(site, dist)
    # No current time: identical builds produce identical manifests.
    output = json.dumps(manifest, ensure_ascii=False, indent=2) + '\n'
    if len(output.encode()) > 4_000_000:
        raise ValueError('Manifest too large')
    return output

def validate_build(site, dist):
    expected = encoded_manifest(site, dist)
    if not (dist / 'indexnow-manifest.json').is_file() or (dist / 'indexnow-manifest.json').read_text() != expected:
        raise ValueError(f"{site['project']}: stale/missing IndexNow manifest; rebuild before packaging")
    return json.loads(expected)

def generate(site):
    dist = ROOT / site['directory'] / 'dist'
    output = encoded_manifest(site, dist)
    (dist / 'indexnow-manifest.json').write_text(output)
    print(f"{site['project']}: IndexNow manifest, {len(json.loads(output)['entries'])} URLs (offline; nothing submitted)")

if __name__ == '__main__':
    sites = json.loads(REGISTRY.read_text())
    requested = sys.argv[1:]
    if not requested or set(requested) - {s['project'] for s in sites}:
        raise SystemExit('Specify known projects: ' + ', '.join(s['project'] for s in sites))
    for site in sites:
        if site['project'] in requested:
            generate(site)
