"""Capture W3C response pages using HTTP POST and an offline Chromium renderer.
Only static public site files are submitted. No form values or team documents."""
import os, urllib.request, urllib.parse, time
from pathlib import Path as P
from playwright.sync_api import sync_playwright
out=P('docs/screenshots/w3c')
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROME'))
 p=b.new_page(java_script_enabled=False,offline=True,viewport=dict(width=1380,height=1000))
 for f in [P('index.html'),P('product.html'),P('compare.html'),*sorted(P('css').glob('*.css'))]:
  css=f.suffix=='.css'
  url='https://jigsaw.w3.org/css-validator/validator' if css else 'https://validator.w3.org/nu/'
  data=urllib.parse.urlencode(dict(text=f.read_text(),profile='css3svg',output='html')).encode() if css else f.read_bytes()
  if (out/(f.name+'.png')).exists():continue
  if css:
   fields={'text':f.read_text(),'profile':'css3svg','output':'html'}
   data=(''.join('--gzboundary\r\nContent-Disposition: form-data; name="'+k+'"\r\n\r\n'+v+'\r\n' for k,v in fields.items())+'--gzboundary--\r\n').encode()
  req=urllib.request.Request(url,data=data,headers={'Content-Type':'multipart/form-data; boundary=gzboundary' if css else 'text/html; charset=utf-8','User-Agent':'GameZone-course-project-validator/1.0'})
  try:
   body=urllib.request.urlopen(req,timeout=60).read().decode()
   p.set_content(body)
   msg=p.inner_text('body')
   print(f,msg[:350],flush=True)
   if 'validator' in msg.lower() or 'checker' in msg.lower():
    p.screenshot(path=str(out/(f.name+'.png')))
  except Exception as e:print(f,e,flush=True)
  time.sleep(2)
 b.close()
