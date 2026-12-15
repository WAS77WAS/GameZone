"""Activate rendered links without leaving the source, then load each distinct local destination."""
import threading,http.server,os,json
from pathlib import Path as P
from playwright.sync_api import sync_playwright
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=s.serve_forever,daemon=True).start()
base='http://127.0.0.1:%d/'%s.server_port
res=[]
urls=set()
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ['CHROME'])
 p=b.new_page()
 p.goto(base)
 p.evaluate("GZ.save('cart',{'game-elden-ring':1});GZ.save('compare',['game-elden-ring','game-cyberpunk-2077'])")
 for f in sorted(P('.').glob('*.html')):
  p.goto(base+f.name+('?id=game-elden-ring' if f.stem=='product' else ''))
  data=p.evaluate("""()=>{let a=[...document.links].filter(x=>x.origin===location.origin),clicked=[];
    document.addEventListener('click',e=>{e.preventDefault();clicked.push(e.target.href)},true);
    a.forEach(x=>x.click());return {count:a.length,clicked,ok:clicked.length===a.length&&a.every((x,i)=>x.href===clicked[i])}}""")
  urls.update(data['clicked'])
  res.append(dict(test=f.name+' internal anchors',passed=data['ok'],count=data['count']))
 p.close()
 p=b.new_page()
 p.goto(base)
 p.evaluate("GZ.save('cart',{'game-elden-ring':1})")
 for u in sorted(urls):
  r=p.goto(u)
  good=(r is None or r.ok) and p.evaluate("""()=>document.querySelectorAll('main h1').length===1&&(!location.hash||location.hash==='#saved'||!!document.getElementById(location.hash.slice(1)))&&(GZ.page!=='product'||!!document.querySelector('.gallery'))""")
  res.append(dict(test=u[len(base):],passed=good))
  if not good:print('FAIL',u)
 b.close()
P('docs/links.json').write_text(json.dumps(res,indent=1))
print(len(res),sum(x['passed'] for x in res),sum(x.get('count',0) for x in res))
