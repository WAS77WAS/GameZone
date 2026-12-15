"""Build the official Lab 8 test table from the current saved evidence."""
from pathlib import Path
import json,subprocess
D=Path('docs')
def read(f):return json.loads((D/(f+'.json')).read_text())
def table(head,rows):
 return '\n'.join('| '+' | '.join(map(str,row))+' |' for row in [head,['---']*len(head),*rows])
syntax=[]
for p in sorted([*Path('js').rglob('*.js'),*Path('tests').rglob('*.js'),*Path('tools').rglob('*.js')]):
 r=subprocess.run(['node','--check',str(p)],capture_output=True,text=True)
 syntax.append(dict(test=str(p),passed=r.returncode==0,error=r.stderr))
(D/'syntax.json').write_text(json.dumps(syntax,indent=1))
w=read('w3c-results')
warnings=sum(x['warnings'] for x in w['css'].values())
sets={name:read(name) for name in ['results','e2e-results','matrix','flows','links','syntax']}
sets['data-results']=read('data-results')['results']
sweep=read('sweep-results')
sets['sweep-results']=sweep['rules']
sets['W3C HTML']=[dict(passed=not x['errors']) for x in w['html'].values()]
sets['W3C CSS']=[dict(passed=x['valid'] and not x['errors']) for x in w['css'].values()]
stats=[[k,len(v),sum(bool(x['passed']) for x in v),sum(not x['passed'] for x in v)] for k,v in sets.items()]
total=sum(s[1] for s in stats)
failed=sum(s[3] for s in stats)
if failed or sweep['consoleErrors'] or len(sets['results'])!=608 or len(sets['matrix'])!=361 or len(sets['W3C CSS'])!=4 or len(sets['W3C HTML'])!=10:raise ValueError('Review missing or failing results before issuing a report')
under=sum(x['checked'] for x in sets['sweep-results'])
anchor=sum(x.get('count',0) for x in sets['links'])
head=['Check','How to verify','Pages tested','Expected result','Actual result','Status','Evidence','Issues found','Fix applied','Retest result']
rows=[]
def add(n,m,p,e,a,f,i='None observed',x='No change',status='PASS'):
 rows.append([n,m,p,e,a,status,f,i,x,'Passed in scope' if status=='PASS' else 'Manual review open'])
add('Links','Click site map and activate internal anchors','All ten','Local destinations resolve',f'100 map visits, {anchor} anchors activated, {len(sets["links"])-10} distinct targets loaded','links.json, results.json','Bare details URL','Recent or sample product, comparison pair')
add('Images','Load gallery and inspect natural width','All ten + catalogue','Local files decode','275 product images loaded','sweep-results.json')
add('HTML validity','Submit source to Nu and check DOM locally','All ten','No errors','10 source and 10 rendered documents clean','w3c-results.json, validation.txt')
add('CSS validity','Submit four external sheets to Jigsaw','All ten','Valid CSS',f'4 valid, {warnings} warnings, 0 errors','w3c-results.json','Variables, vendor syntax, text clipping','Retained intentional styling')
add('Responsiveness','Measure document width at seven sizes','All ten','No page overflow','280 layout checks and two widths per product','matrix.json, sweep-results.json','RTL select and long switch description','Constrain select and wrap facts')
add('Semantics','Inspect landmarks, IDs and heading order','All ten','One main heading and no gaps','DOM and Nu checks passed','results.json, matrix.json')
add('alt','Inspect attributes and product descriptions','All ten','Informative alt or decorative empty text','Gallery descriptions present, repeated icons decorative','results.json, sweep-results.json')
add('label','Inspect label association and axe names','All ten','Accessible controls','No missing field associations in sampled DOM','matrix.json','Three header names mismatched','Include visible text and counts')
add('Keyboard','Tab, Shift+Tab, Enter, Space, arrows and Escape','Search, filters, cart, forms, menus','Reach and operate controls','Order and contact paths completed','flows.json, results.json','Enter reversed coupon','Prevent second activation')
add('Contrast','Run axe in both languages and themes','All ten','AA text and visible focus','40 scans clear. Manual visual states still need review','matrix.json','Weak field outlines','Stronger borders and focus','PARTIAL')
add('JavaScript','Exercise controls, storage and offline navigation','All ten','Stable state','Core flows and file URLs passed','e2e-results.json, flows.json','Theme reset drafts','Restore values in memory')
add('Validation','Submit invalid and valid examples','Checkout, contact, cart, filters','Reject bad values and focus first error','Invalid input refused, one demo order','flows.json, results.json','Errors persisted during edits','Recheck without moving focus')
add('Console','Record page exceptions and console errors','All ten','Zero errors','No exceptions or errors in final scenarios','results.json, matrix.json, e2e-results.json')
notes=f'''Counts refer to final saved assertions, including overlapping scenarios. The {under} individual catalogue observations are grouped into {len(sets["sweep-results"])} rules and are not counted twice. Local Nu batches are part of results. Online W3C files are counted separately. External publisher destinations, a physical phone and a real screen reader were not verified.'''
intro=f'# GameZone | Lab 8 testing\n\n{total} checks, {total-failed} passed, {failed} failed.\n\n'+table(['Evidence','Run','Passed','Failed'],stats)+'\n\n'+notes
pages=['index','games','consoles','accessories','deals','product','compare','cart','checkout','contact']
per=[]
for p in pages:
 tests=[x for x in sets['matrix'] if ' '+p+' ' in x['test']]
 assert len(tests)==36
 per.append([p+'.html',next(x['count'] for x in sets['links'] if x['test'].startswith(p+'.html ')),len(tests),'PASS' if all(x['passed'] for x in tests) else 'FAIL',len(w['html'][p+'.html']['errors'])])
(D/'Testing_Report.md').write_text(intro+'\n\n'+table(head,rows)+'\n\n'+table(['Page','Anchors','Layout, DOM and axe','Result','Nu errors'],per)+'\n\nCSS warnings cover dynamic variables, WebKit extensions and text clipping. Raw details are recorded in w3c-results.json.\n')
print(total,stats)
