#!/usr/bin/env python3
"""Verify built IndexNow files and upload ZIPs offline. No HTTP or DB access."""
from pathlib import Path
from importlib.util import module_from_spec, spec_from_file_location
import json
import sys
import zipfile
spec=spec_from_file_location('indexnow',Path(__file__).with_name('generate-indexnow.py'))
m=module_from_spec(spec);spec.loader.exec_module(m)
sites=json.loads(m.REGISTRY.read_text())
requested=sys.argv[1:] or [s['project'] for s in sites]
assert set(requested)<={s['project'] for s in sites},'Unknown project'
for site in sites:
    if site['project'] not in requested:continue
    dist=m.ROOT/site['directory']/'dist'
    manifest=m.validate_build(site,dist)
    with zipfile.ZipFile(dist/(site['project']+'-deploy.zip')) as archive:
        assert archive.read('indexnow-manifest.json')==(dist/'indexnow-manifest.json').read_bytes()
        assert archive.read(site['key']+'.txt').decode().strip()==site['key']
        assert archive.testzip() is None
    assert not any('/admin/' in e['url'] or '/api/' in e['url'] for e in manifest['entries'])
    print(f"{site['project']}: {len(manifest['entries'])} indexable static URLs; current manifest/key and ZIP verified")
