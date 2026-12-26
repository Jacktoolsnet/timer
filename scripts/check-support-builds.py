#!/usr/bin/env python3
"""Validate built support links and deployment ZIPs without external requests."""
from pathlib import Path
from html.parser import HTMLParser
import zipfile
ROOT=Path(__file__).resolve().parents[1]
URL='https://buymeacoffee.com/jacktoolsnet'
class SupportParser(HTMLParser):
 def __init__(self):super().__init__();self.links=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='a' and a.get('href')==URL:self.links.append(a)
  for attr in ['src','srcset','data-src']:
   assert 'buymeacoffee' not in a.get(attr,'').lower(),(tag,attr)
  if tag=='link':assert 'buymeacoffee' not in a.get('href','').lower(),a

def check(html,location,minimum=1):
 parser=SupportParser();parser.feed(html)
 assert len(parser.links)>=minimum,(location,'missing support link')
 for a in parser.links:
  assert a.get('target')=='_blank',location
  assert set(a.get('rel','').split())>={'noopener','noreferrer'},location
  assert a.get('referrerpolicy')=='no-referrer',location
  assert a.get('data-astro-prefetch')=='false',location
  assert a.get('title'),location

for project in 'company timer clock metronome stopwatch breathe relax calculator scenescript lava games barcode sound nulltopic/frontend'.split():
 dist=ROOT/project/'dist'
 paths=['index.html'] if project=='nulltopic/frontend' else [f'{lang}/index.html' for lang in ['de','en','es','fr']]
 for path in paths:
  html=(dist/path).read_text()
  if project!='nulltopic/frontend':assert 'class="footer-brand"' not in html,(project,path,'obsolete footer identity')
  check(html,(project,path),2 if project=='company' else 1)
 archive=next(dist.glob('*-deploy.zip'))
 with zipfile.ZipFile(archive) as z:
  for path in paths:
   html=z.read(path).decode()
   if project!='nulltopic/frontend':assert 'class="footer-brand"' not in html,(archive,path,'obsolete footer identity')
   check(html,(archive,path),2 if project=='company' else 1)
 print(project+': localized support links and ZIP validated')
