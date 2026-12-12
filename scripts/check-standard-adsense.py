#!/usr/bin/env python3
"""Validate built AdSense markup without requesting Google or running JavaScript."""
from pathlib import Path
from html.parser import HTMLParser
import re
ROOT=Path(__file__).resolve().parents[1]
PROJECTS='company timer clock metronome stopwatch breathe relax calculator scenescript lava games sound nulltopic/frontend'.split()
SOURCE='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5182500947872057'
class Tags(HTMLParser):
 def __init__(self):super().__init__();self.in_head=False;self.google=[];self.manual=[]
 def handle_starttag(self,tag,attributes):
  attrs=dict(attributes)
  if tag=='head':self.in_head=True
  if tag=='script' and 'adsbygoogle.js' in attrs.get('src',''):self.google.append((self.in_head,attrs))
  if 'data-ad-placement' in attrs or 'data-ad-slot' in attrs or (tag=='ins' and 'adsbygoogle' in attrs.get('class','')):self.manual.append(tag)
 def handle_endtag(self,tag):
  if tag=='head':self.in_head=False
pages=tagged=0
for project in PROJECTS:
 dist=ROOT/project/'dist';assert dist.is_dir(),f'Build {project} first'
 project_tags=0
 for path in dist.rglob('*.html'):
  parser=Tags();parser.feed(path.read_text());pages+=1
  assert not parser.manual,path
  assert len(parser.google)<=1,path
  for in_head,attrs in parser.google:
   assert in_head and attrs.get('src')==SOURCE and 'async' in attrs and attrs.get('crossorigin')=='anonymous',(path,attrs)
   assert set(attrs)=={'src','async','crossorigin'},(path,attrs)
   project_tags+=1;tagged+=1
  relative=path.relative_to(dist).as_posix()
  if re.search(r'(?:^|/)(?:privacy|datenschutz|legal|licenses|impressum|admin|administration|operator|nutzungsbedingungen)(?:/|\.)',relative):assert not parser.google,path
 for path in (dist/'_astro').glob('*.js'):
  assert not re.search(r'adsbygoogle|data-ad-placement|__tcfapi|googlefc|data-ad-state',path.read_text()),path
 assert project_tags>0,project
 print(f'{project}: {project_tags} pages with only the official Google head tag; no manual units')
print(f'Validated {pages} HTML pages, {tagged} standard tags; no Google requests made.')
