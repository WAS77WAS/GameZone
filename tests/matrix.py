"""Bilingual layout, axe and internal links in the rendered site."""
import os, json, threading, http.server
from pathlib import Path as P
from playwright.sync_api import sync_playwright
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=srv.serve_forever,daemon=True).start()
base='http://127.0.0.1:%d/'%srv.server_port
out=P('docs/matrix.json')
checks=[]
def test(name,detail):
 checks.append(dict(test=name,passed=not detail,detail=detail))
 if detail: print(name,str(detail)[:300],flush=True)
 out.write_text(json.dumps(checks,ensure_ascii=False,indent=1))
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ['CHROME'])
 p=b.new_page(reduced_motion='reduce')
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
 p.goto(base)
 p.evaluate("GZ.save('cart',{'game-elden-ring':1});GZ.save('compare',['gpu-rx-9070-xt','gpu-rtx-5070-ti'])")
 for lang in ['en','ar']:
  for theme in ['dark','light']:
   p.evaluate("([l,t])=>{GZ.save('lang',l);GZ.save('theme',t)}",[lang,theme])
   for file in sorted(P('.').glob('*.html')):
    key=f'{lang} {theme} {file.stem}'
    p.goto(base+file.name+('?id=gpu-rx-9070-xt' if file.stem=='product' else ''))
    p.wait_for_selector('#global')
    for width in [320,375,390,768,1024,1920,1440]:
     p.set_viewport_size(dict(width=width,height=920))
     p.evaluate("()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))")
     p.evaluate('()=>document.fonts.ready')
     test(key+' '+str(width),p.evaluate("""lang=>{let r=document.documentElement;return r.scrollWidth>innerWidth||r.lang!==lang||r.dir!==(lang==='ar'?'rtl':'ltr')?[r.scrollWidth,r.lang,r.dir]:[]}""",lang))
    test(key+' DOM',p.evaluate("""()=>{const ids=[...document.querySelectorAll('[id]')].map(x=>x.id);return ids.filter((x,i)=>ids.indexOf(x)!==i).concat([...document.querySelectorAll('input,select,textarea')].filter(x=>!x.labels.length).map(x=>x.id),[...document.querySelectorAll('a[href]')].filter(a=>{let u=new URL(a.href);if(u.origin!==location.origin)return !['https:','http:'].includes(u.protocol);return !GZ.ALL_PAGES.includes(u.pathname.slice(1,-5))||(u.pathname.endsWith('product.html')&&!GZ.byId(u.searchParams.get('id')))||(u.searchParams.has('ids')&&u.searchParams.get('ids').split(',').some(id=>!GZ.byId(id))) }).map(a=>a.href))}"""))
    p.add_script_tag(path=os.environ['AXE'])
    test(key+' axe',p.evaluate("async()=> (await axe.run()).violations.map(v=>[v.id,v.nodes.map(n=>[n.target,n.failureSummary]).slice(0,4)])"))
 test('Console and exceptions',errors)
 print(len(checks),sum(x['passed'] for x in checks))
 b.close()
