"""Take screenshots of saved machine output shown directly in Chromium."""
from pathlib import Path as P
from playwright.sync_api import sync_playwright
import json,os,html
D=P('docs')
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROME'))
 p=b.new_page(viewport=dict(width=1280,height=830))
 for name,queries in [('axe',{'matrix':' axe'}),('console',{'matrix':'Console','results':'console','e2e-results':'console','flows':'Console'})]:
  data=[]
  for key,pattern in queries.items():
   data.extend(key+'.json   '+str(x) for x in json.loads((D/(key+'.json')).read_text()) if pattern in x['test'])
  p.set_content('<style>body{background:#101428;color:#e5e9ff;padding:22px}pre{font:15px/1.6 monospace;columns:'+('2' if name=='axe' else '1')+';white-space:pre-wrap}h1{font:600 24px Arial;color:#b5adff}</style><h1>GameZone &nbsp; / &nbsp; '+name+' &nbsp; • &nbsp; Saved test output</h1><pre>'+html.escape('\n'.join(data))+'</pre>')
  p.screenshot(path=str(D/('screenshots/accessibility/'+name+'.png')),full_page=True)
 b.close()
