#!/usr/bin/env python3
"""Verify built notices for all sites without network requests."""
from pathlib import Path
from html.parser import HTMLParser
ROOT=Path(__file__).resolve().parents[1]
PROJECTS=['company','timer','clock','metronome','stopwatch','breathe','relax','calculator','scenescript','lava','games','sound','nulltopic/frontend']
class Page(HTMLParser):
 def __init__(self,text):
  super().__init__();self.links=[];self.notices=0;self.articles=[];self.feed(text)
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='a':self.links.append(a.get('href',''))
  if tag=='pre' and a.get('translate')=='no':self.notices+=1
  if tag=='article' and 'data-oss-page' in a:self.articles.append(a)
for project in PROJECTS:
 dist=ROOT/project/'dist'
 for lang in ['de','en','fr','es']:
  path=dist/lang/'licenses/index.html'
  page=Page(path.read_text())
  assert page.notices>50,(project,lang,'missing original license texts')
  assert len(page.articles)==1 and page.articles[0].get('lang')==lang
  assert all(f'/{l}/licenses/' in page.links for l in ['de','en','fr','es'])
  assert any(link.startswith('https://github.com/') for link in page.links)
  if project=='clock':assert '/licenses/stars.txt' in page.links
  if project=='scenescript':assert '/fonts/Allura-OFL.txt' in page.links
  if project=='company':assert 'licenses-backend' in path.read_text()
 # Ensure a real home-page footer link, not only links on the notices page.
 home=dist/('index.html' if project=='nulltopic/frontend' else 'en/index.html')
 assert '/en/licenses/' in Page(home.read_text()).links,project
 print('OK',project,'4 languages, original notices, footer and source links')
