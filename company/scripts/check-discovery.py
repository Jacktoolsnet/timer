#!/usr/bin/env python3
"""Validate built Company discovery content and ZIP without making network requests."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit
import json
import xml.etree.ElementTree as ET
import zipfile

ROOT=Path(__file__).resolve().parents[1]
DIST=ROOT/'dist'
LANGUAGES={'de','en','es','fr'}
ORGANIZATION={'@type':'Organization','@id':'https://jacktools.net/#organization',
 'name':'JackTools.Net','legalName':'JackTools.Net UG (haftungsbeschränkt)','url':'https://jacktools.net/'}

class Page(HTMLParser):
 def __init__(self,html):
  super().__init__(convert_charrefs=True)
  self.lang='';self.canonical='';self.alternates={};self.robots='';self.h1=[]
  self.in_h1=False;self.template=0;self.script=None;self.json='';self.schema=[];self.visible=[]
  self.ids=[];self.feed(html)
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='template':self.template+=1
  if self.template:return
  if a.get('id'):self.ids.append(a['id'])
  if tag=='html':self.lang=a.get('lang')
  if tag=='link' and a.get('rel')=='canonical':self.canonical=a.get('href')
  if tag=='link' and a.get('hreflang'):self.alternates[a['hreflang']]=a.get('href')
  if tag=='meta' and a.get('name')=='robots':self.robots=a.get('content','')
  if tag=='h1':self.in_h1=True;self.h1.append('')
  if tag in ['script','style']:
   self.script=a.get('type') or tag;self.json=''
 def handle_endtag(self,tag):
  if tag=='template':self.template-=1;return
  if self.template:return
  if tag=='h1':self.in_h1=False
  if tag in ['script','style']:
   if self.script=='application/ld+json':
    value=json.loads(self.json);self.schema.extend(value.get('@graph',[value]))
   self.script=None
 def handle_data(self,data):
  if self.template:return
  if self.in_h1:self.h1[-1]+=data
  if self.script=='application/ld+json':self.json+=data
  if not self.script:self.visible.append(data)

sitemap=ET.fromstring((DIST/'sitemap.xml').read_text())
urls=[entry.findtext('{*}loc') for entry in sitemap.findall('{*}url')]
assert urls and len(urls)==len(set(urls)),'Missing or duplicate sitemap URLs'
for url in urls:
 path=urlsplit(url).path;file=DIST/path.lstrip('/')/'index.html'
 p=Page(file.read_text())
 assert p.canonical==url,(url,'canonical')
 assert p.lang==path.split('/')[1],(url,'language')
 assert set(p.alternates)==LANGUAGES|{'x-default'},(url,'alternates')
 for target in p.alternates.values():
  assert (DIST/urlsplit(target).path.lstrip('/')/'index.html').is_file(),(url,target,'missing alternate')
 assert p.alternates[p.lang]==url,(url,'self alternate')
 assert len(p.h1)==1 and p.h1[0].strip(),(url,'heading')
 assert 'noindex' not in p.robots,(url,'noindex')
 def inspect(value):
  if isinstance(value,dict):
   if value.get('@type')=='Organization':assert value==ORGANIZATION,(url,'publisher identity',value)
   for child in value.values():inspect(child)
  elif isinstance(value,list):
   for child in value:inspect(child)
 inspect(p.schema)

copy=json.loads((ROOT/'src/lib/guide-copy.json').read_text())
guides=json.loads((ROOT/'src/lib/tool-guides.json').read_text())
archive=DIST/'company-deploy.zip'
assert archive.is_file(),'Package Company after building'
with zipfile.ZipFile(archive) as z:
 for lang in sorted(LANGUAGES):
  home=f'{lang}/index.html';html=(DIST/home).read_text();p=Page(html)
  assert z.read(home).decode()==html,(home,'ZIP differs from build')
  text=' '.join(p.visible)
  assert all(name in text for name in ['Breathe','Relax','MessageDrop','GiroCode']),(lang,'missing categories')
  assert '100.00' in html if lang=='en' else '100,00' in html,(lang,'example numbers')
  if lang=='en':assert '100,00' not in html,(lang,'German number example')
  for guide in guides:
   if not guide.get('facts'):continue
   file=f"{lang}/tools/{guide['slug']}/index.html";html=(DIST/file).read_text();p=Page(html)
   assert p.ids.count('kurzprofil')==1,(file,'facts anchor')
   assert z.read(file).decode()==html,(file,'ZIP differs from build')
   tr=lambda source:source if lang=='de' else copy[source][lang]
   text=' '.join(p.visible)
   assert p.h1==[tr(guide['title'])],(file,'title')
   for fact in guide['facts']:
    for value in fact.values():assert tr(value) in text,(file,'missing fact',value)
   assert not any(node.get('@type')=='FAQPage' or node.get('review') or node.get('aggregateRating') for node in p.schema),(file,'unrequested schema')
print(f'Validated {len(urls)} indexable Company pages and all 12 localized guide profiles, including deployment ZIP; no external requests.')
