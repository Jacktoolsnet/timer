#!/usr/bin/env python3
"""Check every completed static build and ZIP locally, without network requests."""
from pathlib import Path
import zipfile
ROOT=Path(__file__).resolve().parents[1]
PROJECTS='company timer clock metronome stopwatch breathe relax calculator scenescript lava games sound barcode nulltopic/frontend'.split()
FORBIDDEN=('adsbygoogle','googlesyndication','google-adsense-account','ca-pub-5182500947872057','fundingchoicesmessages','adsense')
def check(content, location):
 lower=content.lower()
 found=next((token for token in FORBIDDEN if token in lower),None)
 assert found is None,(location,found)

count=0
for project in PROJECTS:
 dist=ROOT/project/'dist'
 assert dist.is_dir(),f'Build {project} first'
 for name in ['ads.txt','adsense-diagnostic.html']:assert not (dist/name).exists(),(project,name)
 for path in dist.rglob('*'):
  if path.suffix not in ['.html','.js','.json','.txt','.css']:continue
  check(path.read_text(),path)
  count+=1
 archives=list(dist.glob('*-deploy.zip'))
 assert archives,f'Package {project} first'
 for archive in archives:
  with zipfile.ZipFile(archive) as z:
   assert not any(Path(name).name in ['ads.txt','adsense-diagnostic.html'] for name in z.namelist()),archive
   for name in z.namelist():
    if Path(name).suffix in ['.html','.js','.json','.txt','.css']:check(z.read(name).decode(),(archive,name))
 print(f'{project}: build and ZIP contain no advertising integration or retired assets')
print(f'Validated {count} static files; no external requests made.')
