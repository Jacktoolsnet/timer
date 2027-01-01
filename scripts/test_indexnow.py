"""Offline build manifest tests; no HTTP requests or publication."""
from pathlib import Path
from importlib.util import module_from_spec, spec_from_file_location
import json
import tempfile
import unittest
import zipfile

spec = spec_from_file_location('indexnow', Path(__file__).with_name('generate-indexnow.py'))
m = module_from_spec(spec); spec.loader.exec_module(m)
pack_spec = spec_from_file_location('pack', Path(__file__).with_name('package-dist.py'))
p = module_from_spec(pack_spec); pack_spec.loader.exec_module(p)

class IndexNowTests(unittest.TestCase):
    def fingerprint(self, value):
        c=m.Content();c.feed(value);return c.fingerprint()

    def test_hash_ignores_css_scripts_svg_hidden_and_whitespace_but_not_real_content(self):
        page='<html lang="de"><title>Timer</title><h1>Zeit</h1><p>Hallo Welt</p></html>'
        extra='<style>p{color:red}</style><script src="/assets/new.js"></script><svg><text>noise</text></svg><template>noise</template><div hidden>noise</div>'
        self.assertEqual(self.fingerprint(page),self.fingerprint(page+extra))
        self.assertEqual(self.fingerprint(page),self.fingerprint(page.replace('Hallo Welt','Hallo   Welt')))
        for changed in [page.replace('Zeit','Time'),page.replace('de','en'),page+'<meta name="description" content="different">',page+'<img alt="Important">',page+'<a href="/new/">Link</a>']:
            self.assertNotEqual(self.fingerprint(page),self.fingerprint(changed))

    def test_manifest_filters_canonical_noindex_redirects_robots_and_is_in_zip(self):
        old=m.ROOT
        with tempfile.TemporaryDirectory() as tmp:
            m.ROOT=Path(tmp);dist=m.ROOT/'test/dist';dist.mkdir(parents=True)
            key='a'*32;(dist/(key+'.txt')).write_text(key)
            def page(route,canonical,meta=''):
                path=dist/route;path.parent.mkdir(parents=True,exist_ok=True)
                path.write_text(f'<link rel="canonical" href="{canonical}">{meta}<h1>Hello</h1>')
            page('index.html','https://test.example/')
            page('de/index.html','https://test.example/de/')
            page('private/index.html','https://test.example/private/','<meta name="robots" content="noindex,follow">')
            page('blocked/index.html','https://test.example/blocked/')
            page('alias/index.html','https://test.example/de/')
            page('external/index.html','https://other.example/')
            page('redirect/index.html','https://test.example/redirect/','<meta http-equiv="refresh" content="0;url=/">')
            (dist/'robots.txt').write_text('User-agent: *\nDisallow: /blocked/\n')
            site={'project':'test','directory':'test','host':'test.example','key':key}
            try:
                m.generate(site);first=(dist/'indexnow-manifest.json').read_bytes();m.generate(site)
                self.assertEqual(first,(dist/'indexnow-manifest.json').read_bytes())
                entries=json.loads(first)['entries'];self.assertEqual({e['url'] for e in entries},{'https://test.example/','https://test.example/de/'})
                with zipfile.ZipFile(p.package_dist(dist,'test')) as z:
                    self.assertEqual(z.read('indexnow-manifest.json'),first)
                    self.assertEqual(z.read(key+'.txt').decode(),key)
                (dist/'index.html').write_text((dist/'index.html').read_text()+'<style>new CSS</style>');m.generate(site)
                second=json.loads((dist/'indexnow-manifest.json').read_text())['entries']
                self.assertEqual(entries[0]['hash'],second[0]['hash']);self.assertNotEqual(entries[0]['htmlHash'],second[0]['htmlHash'])
            finally:m.ROOT=old

    def test_every_registered_frontend_has_a_unique_stable_key_and_build_hook(self):
        sites=json.loads(m.REGISTRY.read_text());self.assertEqual(len(sites),13)
        self.assertEqual(len({s['key'] for s in sites}),len(sites))
        for site in sites:
            key=site['key'];self.assertRegex(key,r'^[a-f0-9]{32}$')
            directory=m.ROOT/site['directory'];self.assertEqual((directory/'public'/(key+'.txt')).read_text().strip(),key)
            self.assertIn('generate-indexnow.py '+site['project'],json.loads((directory/'package.json').read_text())['scripts']['build'])

if __name__=='__main__':unittest.main()
