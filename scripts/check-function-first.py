#!/usr/bin/env python3
"""Read-only, offline checks for localized search appearance in completed builds."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET
import json
ROOT=Path(__file__).resolve().parents[1]
PROJECTS=['company','timer','clock','stopwatch','calculator','metronome','breathe','relax','lava','barcode','sound','games']
class Page(HTMLParser):
 def __init__(self,html):
  super().__init__(convert_charrefs=True);self.head=False;self.title='';self.in_title=False;self.h1=[];self.in_h1=False;self.template=0;self.meta={};self.canonical='';self.lang='';self.feed(html)
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='template':self.template+=1
  if self.template:return
  if tag=='head':self.head=True
  if tag=='html':self.lang=a.get('lang')
  if tag=='title' and self.head:self.in_title=True
  if tag=='h1':self.h1.append('');self.in_h1=True
  if tag=='meta':self.meta[a.get('name') or a.get('property')]=a.get('content')
  if tag=='link' and a.get('rel')=='canonical':self.canonical=a.get('href')
 def handle_endtag(self,tag):
  if tag=='template':self.template-=1;return
  if self.template:return
  if tag=='head':self.head=False
  if tag=='title':self.in_title=False
  if tag=='h1':self.in_h1=False
 def handle_data(self,data):
  if self.template:return
  if self.in_title:self.title+=data
  if self.in_h1:self.h1[-1]+=data
count=0
for project in PROJECTS:
 dist=ROOT/project/'dist';manifest=json.loads((dist/'indexnow-manifest.json').read_text());pages=0
 urls=[entry['url'] for entry in manifest['entries']]
 sitemap=ET.fromstring((dist/'sitemap.xml').read_text());assert {entry.findtext('{*}loc') for entry in sitemap.findall('{*}url')}<=set(urls),(project,'sitemap targets absent from manifest')
 for url in urls:
  path=urlsplit(url).path;file=dist/path.lstrip('/')/'index.html';p=Page(file.read_text())
  assert p.title.endswith(' · JackTools.Net'),(file,'brand')
  assert p.meta.get('og:title')==p.title,(file,'document/social title mismatch')
  assert p.meta.get('description') and p.meta.get('og:description')==p.meta['description'],(file,'description')
  assert len(p.h1)==1 and p.h1[0].strip(),(file,'one H1')
  assert p.canonical==url,(file,'canonical')
  assert p.lang in ['de','en','es','fr'] and 'noindex' not in p.meta.get('robots',''),(file,'locale/indexability')
  pages+=1;count+=1
 print(f'{project}: {pages} indexable pages, localized metadata, one H1 and consistent title branding')
for lang in ['de','en','es','fr']:
 p=Page((ROOT/'calculator/dist'/lang/'index.html').read_text());assert all(word in p.meta['description'] for word in ['JSON','CSV','PDF']);assert p.meta['description']!='Klare Zahlen. Jeder Gedanke nachvollziehbar.'
 for slug in ['qrcode','ean13','epc']:
  p=Page((ROOT/'barcode/dist'/lang/slug/'index.html').read_text());assert all(word in p.meta['description'] for word in ['PNG','SVG'])
  if slug=='ean13':assert 'GTIN' in p.meta['description']
print(f'Validated {count} indexable URLs offline; no URLs submitted or visitor/SMTP requests.')
