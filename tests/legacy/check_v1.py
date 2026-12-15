"""Run from the project root. See README for test-only dependencies."""
import os,json,threading,http.server,tempfile,subprocess
from pathlib import Path as P
from playwright.sync_api import sync_playwright
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
local=P.cwd().as_uri()+'/'
http='http://127.0.0.1:%s/'%server.server_port
pages=sorted(x.stem for x in P('.').glob('*.html'))
shots=P('docs/screenshots')
results=[];errors=[]
def check(n,v):
 results.append(dict(test=n,passed=bool(v)))
 if not v:print('FAIL',n,flush=True)
 P('docs/results.json').write_text(json.dumps(results,indent=2))
def go(s):p.goto(base+s)
def click(a):p.locator('[data-act="'+a+'"]').first.click()
def shot(n):p.screenshot(path=shots/(n+'.jpg'),quality=86)
def new(width):
 global p,E,F
 p=b.new_page(viewport=dict(width=width,height=960));p.set_default_timeout(3500)
 p.on('pageerror',lambda x:errors.append(str(x)))
 p.on('console',lambda x:errors.append(x.text) if x.type=='error' else None)
 E=p.evaluate;F=p.fill
with sync_playwright() as w,tempfile.TemporaryDirectory() as tmp:
 b=w.chromium.launch(executable_path=os.getenv('CHROME'),args=['--disable-gpu'])
 print(b.version,flush=True);base=http;new(1440);go('index.html');E("save('cart',{'1':2,'31':1});save('compare',['41','42']);save('wish',['1'])")
 for name in pages:
  go(name+'.html');shot(name);P(tmp,name+'.html').write_text(p.content())
  check(name+' landmarks, heading sequence, alt, labels and loaded images',E("""['header','nav','main','footer','h1'].every(s=>document.querySelector(s))&&[...document.images].every(x=>x.naturalWidth&&x.hasAttribute('alt'))&&[...document.querySelectorAll('input,textarea,select')].every(x=>x.labels.length||x.ariaLabel)&&[...document.querySelectorAll('h1,h2,h3')].every((x,i,a)=>i?+x.tagName[1]<=+a[i-1].tagName[1]+1:x.tagName==='H1')"""))
  p.add_script_tag(path=os.environ['AXE'])
  for theme in ['dark','light']:
   if theme=='light':click('theme')
   p.wait_for_timeout(300)
   issues=E("async()=> (await axe.run()).violations.map(x=>[x.id,x.nodes[0].target])")
   check(name+' axe '+theme,not issues)
   if issues:print(issues,flush=True)
  click('theme')
  for width in [320,375,390,768,1024,1440,1920]:
   p.set_viewport_size(dict(width=width,height=960))
   check(name+' viewport '+str(width),E('document.documentElement.scrollWidth<=innerWidth'))
   if width==320 and name=='compare':shot('mobile')
  p.set_viewport_size(dict(width=1440,height=960))
  for target in pages:
   p.locator('footer nav a[href="'+target+'.html"]').click()
   p.wait_for_selector('#global')
   check(name+' → '+target,p.url.endswith('/'+target+'.html') and E('page')==target)
   go(name+'.html')
 print('links complete',flush=True)
 logs=[]
 for n,files in [('HTML source',list(P('.').glob('*.html'))),('HTML rendered',list(P(tmp).glob('*.html'))),('CSS',[P('css/style.css')])]:
  r=subprocess.run(['java','-jar',os.environ['VNU'],'--also-check-css',*map(str,files)],capture_output=True,text=True)
  check(n+' Nu checker',r.returncode==0);logs.append(n+' / '+str(len(files))+' files / exit '+str(r.returncode)+'\n'+(r.stderr+r.stdout or 'No diagnostics.'))
 P('docs/validation.txt').write_text('\n'.join(logs));print(str(logs)[:600],flush=True)
 for i in range(1,103):
  go('product.html?id='+str(i));check('Product '+str(i),E("document.querySelector('main h2').textContent===by(params.get('id')).name&&document.querySelector('main img').naturalWidth>0"))
 p.close()
 for base,width in [(local,1440),(http,320)]:
  new(width);prefix=str(width)+' '
  if base==local:p.context.set_offline(True)
  go('index.html');p.keyboard.press('Tab');p.keyboard.press('Enter');check(prefix+'keyboard skip',E("document.activeElement.id==='main'"))
  click('next');check(prefix+'spotlight',E('slide===1'))
  F('#global','Elden');check(prefix+'global search',p.locator('#hits a').count()==1)
  go('games.html');F('#query','Elden');p.select_option('#platform','PC');p.select_option('#kind','RPG');check(prefix+'filters',p.locator('article').count()==1)
  p.locator('article h3 a').click();click('wish');click('add')
  for i in [31,49]:go('product.html?id='+str(i));click('add')
  go('cart.html');check(prefix+'persistent mixed basket',E("items().length===3&&wish[0]==='1'"))
  for v in ['-1','999','2']:
   f=p.locator('[data-qty="1"]');f.fill(v);f.press('Tab');check(prefix+'quantity '+v,E("cart[1]")== (2 if v=='2' else 1))
  F('#code','bad');click('apply');check(prefix+'reject coupon',bool(p.inner_text('#codeError')))
  F('#code','ZONE10');click('apply');net=sum(E('items().map(p=>price(p)*cart[p.id])'));due=net-(net+5)//10
  check(prefix+'discount tax shipping',E('totals().total')==due+(due*15+50)//100+2000)
  p.locator('main a[href="checkout.html"]').click();p.click('form button');check(prefix+'empty focus',E("document.activeElement.id==='fullname'"))
  F('#email','bad');F('#phone','123');F('#postal','123');p.click('form button');check(prefix+'invalid fields',p.locator('[aria-invalid=true]').count()==7)
  if width==1440:shot('errors')
  for k,v in dict(fullname='Demo Student',email='demo@example.org',phone='0500000000',city='جدة',address='Demo Street 42',postal='22222').items():F('#'+k,v)
  p.select_option('#shipping','express');p.select_option('#payment','simulation');E("let formNode=document.querySelector('form');formNode.requestSubmit();formNode.requestSubmit()")
  p.reload();check(prefix+'one order, empty cart, no personal fields',E("orders.length===1&&items().length===0&&!JSON.stringify(localStorage).includes('example.org')"))
  go('cart.html#saved');check(prefix+'wishlist',p.locator('article').count()==1);p.once('dialog',lambda d:d.accept());click('emptyWish');check(prefix+'clear wishlist',E('!wish.length'))
  go('contact.html');F('#fullname','Demo Student');F('#email','demo@example.org');F('#subject','Test');F('#message','<script>alert(1)</script>');p.click('form button');check(prefix+'reject markup',E("document.activeElement.id==='message'"));F('#message','A valid demo message');p.click('form button');check(prefix+'local contact',bool(p.inner_text('#feedback')))
  go('product.html?id=oops');check(prefix+'bad product','unavailable' in p.inner_text('main'))
  for pair,key in [('1,2','Main story (h)'),('31,32,33','TFLOPS'),('41,42','Raster 1440p FPS'),('45,46','Socket'),('49,50','Refresh (Hz)'),('55,56','Battery (h)'),('61,62','Driver (mm)'),('67,68','Layout'),('73,74','DPI'),('79,80','Read (MB/s)'),('85,86','Latency'),('91,92','Material'),('97,98','Slots')]:
   go('compare.html?ids='+pair);check(prefix+'compare '+pair,key in p.inner_text('table') and E('cmp.length')==len(pair.split(',')))
  go('compare.html?ids=1,1,bad,2');check(prefix+'invalid and duplicate IDs',E('cmp.join()')=='1,2')
  check(prefix+'missing, percent, zero baseline','N/A' in p.inner_text('table') and E("delta(32,16)==='+16 (100%)'&&delta(3,0)==='+3'"))
  p.check('#diff');check(prefix+'differences','Open world' not in p.inner_text('table'))
  click('replace');F('#find','PS5 Pro');click('insert');check(prefix+'mixed general only',E("cmp.join()==='32,2'") and 'Playtime' not in p.inner_text('table'))
  click('remove');F('#find','Elden');click('insert');p.locator('[data-act=move]').last.click();click('share');u=p.input_value('#copy');p.goto(u);check(prefix+'shared order',E('cmp.join()')=='1,2')
  go('compare.html');check(prefix+'restore comparison',E('cmp.length===2'));p.select_option('#goal','Main story (h)');check(prefix+'recommendation','Elden' in p.inner_text('#pick'))
  go('games.html');F('#limit','0');check(prefix+'free game filter',p.locator('article').count()==1)
  F('#limit','');p.select_option('#sort','high');check(prefix+'price sort',E("Array.from(document.querySelectorAll('article h3 a'),x=>price(by(new URL(x.href).searchParams.get('id')))).every((x,i,a)=>!i||x<=a[i-1])"))
  go('deals.html');p.select_option('#sort','sale');check(prefix+'sale sort and countdown','30%' in p.locator('article').first.inner_text() and ':' in p.inner_text('#clock'))
  go('product.html?id=23');check(prefix+'sold out',not p.locator('.split [data-act=add]').count() and 'Sold out' in p.inner_text('.split'))
  go('compare.html');click('clear')
  go('product.html?id=1');p.locator('.split [data-act=compare]').click();p.wait_for_selector('#candidate');check(prefix+'card comparison',E("cmp.join()==='1'"))
  click('insert');check(prefix+'reject duplicate button',E('cmp.length===1'))
  p.select_option('#candidate','2');click('insert');p.select_option('#group','Playtime');check(prefix+'group filter','GameSpot /10' not in p.inner_text('table') and 'Completion (h)' in p.inner_text('table'))
  click('fold');check(prefix+'collapse','Completion (h)' not in p.inner_text('table'));click('fold');click('clear')
  go('product.html?id=31');click('add');go('cart.html');click('delete');check(prefix+'delete cart item',E('items().length===0'))
  if width==320:
   click('menu');check(prefix+'mobile menu',p.locator('#nav').is_visible())
  go('compare.html?ids=41,42');p.select_option('#goal','Raster 1440p FPS');check(prefix+'same suite GPU recommendation','9070 XT' in p.inner_text('#pick'))
  p.select_option('#goal','Battery (h)');check(prefix+'no unsupported winner','Insufficient' in p.inner_text('#pick'))
  go('compare.html?ids=1,2')
  go('compare.html?ids=41,42');p.select_option('#group','Ultra · raster')
  if width==1440:
   p.locator('.scroll').evaluate('(e)=>e.scrollTop=e.scrollHeight');p.locator('.scroll').screenshot(path=shots/'benchmarks.jpg')
  check(prefix+'zero missing result',E("delta(null,5)===''"))
  go('product.html?id=23');check(prefix+'related available alongside sold out',p.locator('article [data-act=add]').count()>0)
  go('compare.html?ids=1,2');p.select_option('#candidate','3');click('insert');p.select_option('#candidate','4');click('insert');check(prefix+'three item cap',E("cmp.join()==='1,2,3'"))
  go('cart.html');check(prefix+'empty cart message','empty' in p.inner_text('main'))
  go('checkout.html');check(prefix+'empty checkout blocked',not p.locator('form').count())
  go('games.html');F('#query','no-matching-title');check(prefix+'empty results',not p.locator('article').count())
  go('contact.html');p.focus('#fullname');p.keyboard.press('Tab');check(prefix+'keyboard field order',E("document.activeElement.id==='email'"))
  go('compare.html?ids=1,2')
  click('lang');click('theme');p.reload();check(prefix+'persist RTL and theme',E("ar&&light&&document.documentElement.dir==='rtl'&&document.documentElement.scrollWidth<=innerWidth"))
  click('clear');check(prefix+'clear comparison',E('!cmp.length'))
  E("localStorage.setItem('gz.cart','{');save('end',1)");go('deals.html');check(prefix+'corruption and expiry',E('!items().length&&!pool().length'))
  p.close()
 print('errors',errors[:5]);check('Browser console and page exceptions',not errors)
 print(len(results),sum(x['passed'] for x in results))
