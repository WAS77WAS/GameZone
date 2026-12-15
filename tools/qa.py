from pathlib import Path as P
from test_report import rows,table,total
D=P('docs')
def out(name,body): (D/(name+'.md')).write_text(body+'\n')
def checklist(n,m,l,t,e,s='PASS',note=''):
 return [n,m,l,t,e,s,note]
a='REQUIRES STUDENT ACTION'
items=[
checklist('Ten-page site on a chosen subject',2,'index.html and nine siblings','Visit and count pages','links.json'),
checklist('Register team and topic, leader as sole uploader','All','Proposal.pdf','Check Blackboard receipt','Leader confirmation needed',a,'Approval for three reported by leader. Registration and submission receipts unavailable.'),
checklist('4–5 students, exception with approval',1,'Proposal.pdf','Ask leader','Three-person exception reported','PASS','Per leader. No independent record.'),
checklist('One page PDF, brand as in header',1,'Proposal.pdf, js/ui.js','Count pages and compare brand','Proposal.pdf'),
checklist('Audience and purpose in two sentences',1,'Proposal.pdf','Read paragraph','Proposal.pdf'),
checklist('Map from Home to nine destinations',1,'Site_Map.pdf','Compare with navigation','links.json'),
checklist('Full names and leader for communication',1,'Private Proposal.pdf','Compare roster','Private course edition','PASS','Identities intentionally excluded from public version'),
checklist('Home complete and nine linked page shells',2,'HTML, js/pages','Click 100 footer paths','results.json'),
checklist('Tables with internal links',2,'shop.js, compare.js','Visit cart and comparison','validation.txt'),
checklist('External CSS, no inline styles',2,'css and generated DOM','Inspect source and DOM','e2e-results.json'),
checklist('Landmarks and h1 to h3 sequence',2,'Shell and shared renderers','Run Nu and heading tests','results.json'),
checklist('Forms, panels, filters and dynamic updates',3,'js/app.js, js/pages/catalog.js','Exercise controls','e2e-results.json'),
checklist('Empty or invalid fields refused with inline reason and first error focus',3,'GZ.validateForm','Submit bad values','flows.json'),
checklist('External event listeners instead of inline handlers',3,'js/app.js','Inspect rendered attributes','e2e-results.json'),
checklist('Labels, alternatives and keyboard completion',3,'js/ui.js, js/pages/shop.js','Tab through checkout and contact','flows.json, matrix.json'),
checklist('Record outcomes, reasons and retests',4,'Testing_Report.md','Read all 13 checks','Testing_Report.pdf'),
checklist('Final map and one paragraph per page',4,'Final_Report.pdf sections 2–3','Compare with delivered pages','Site_Map.pdf'),
checklist('Technology inventory with locations',4,'Final_Report.pdf section 4','Compare code index','SOURCE_CODE_INDEX.md'),
checklist('Accessibility work and limitations',4,'Final_Report.pdf section 5','Review keyboard and axe evidence','ACCESSIBILITY.md'),
checklist('Input checks and rejections',4,'Final_Report.pdf section 6','Review validation examples','flows.json'),
checklist('Screenshots of pages and validators',4,'screenshots','Check ten desktop and mobile pairs','Final_Report.pdf section 8'),
checklist('Two or more pages per member plus shared CSS and JS',4,'Final_Report.pdf section 9','Confirm actual contributions','Proposed division only',a,'Confirm facts before submitting'),
checklist('Keep original copies and code','All','Original supplied archives','Retain private copies','Source ZIP, private originals'),
checklist('Present own pages, interaction, accessibility and safety for ten minutes each',5,'PRESENTATION_GUIDE_AR.pdf','Individual live demonstration','Guide only',a),
]
for r in rows:items.append(checklist(r[0],4,r[2],r[1],r[6],r[5],r[4]))
for m,date,deliver in [(1,'11 Nov','One page proposal PDF on Blackboard'),(2,'2 Dec','Site archive or link'),(3,'16 Dec','Updated interactive site'),(4,'24 Dec','Final site with tests and report'),(5,'Exam period','Oral defence')]:
 items.append(checklist(deliver,m,date+' 2026' if m!=5 else date,'Check course record','No submission receipt',a,'Leader uploads. The individual defence is live.'))
out('REQUIREMENTS_CHECKLIST','# CS3810 • Lab 8\n\n'+table(['Requirement','Milestone','Implementation location','Test method','Evidence','Status','Notes'],items)+'\n\nCourse checkpoints in 2026: register 4 Nov, begin Home and agree assignments 18 Nov, start interaction by 9 Dec, complete tests and writing 23 Dec. The autumn break is 20–28 Nov. Late submissions require an accepted excuse. Milestone weights are 10, 20, 20, 40 and 10 points. The project contributes 20% of the course grade.')
out('KNOWN_LIMITATIONS','''# Scope and remaining work

- Frontend demonstration only. Form checks are local, payment is simulated and no email or delivery is sent.
- Local storage can be blocked or isolated by file URL. Use one local HTTP origin for the demonstration. Order history stores reference, date, count and total only.
- Chromium automation covers selected states. A physical phone, real screen reader, multiple browser engines and every manual contrast state remain untested. Wide comparison tables intentionally scroll inside their containers.
- The original catalogue is unchanged. 48 candidates remain outside the catalogue. Missing fields are not zero. Image provenance is preserved as supplied. Publication rights and third-party destination uptime are not independently verified.
- Assignments are a proposed division. Confirm actual contributions before submitting. No earlier submission receipts or individual presentation marks are assumed.''')
out('ACCESSIBILITY','''# Accessibility review

The four combinations of English and Arabic with dark and light themes were scanned on all ten pages using axe-core 4.14.1 in Chromium. The 40 final scans reported no violations. See matrix.json and screenshots/accessibility. This does not certify conformance.

Initial label-content-name-mismatch reports concerned the language switch and the cart and wishlist counts. The visible labels now form part of the accessible names. Focus rings and field borders were strengthened. Cart readings during viewport changes were repeated after two frames to measure settled layout. The Arabic comparison selector and a long keyboard specification now wrap.

Tested flows include the skip link, drawer and mega menu dismissal, live search arrows, Tab and Shift+Tab, Space on a checkbox, Enter on a coupon, order completion and contact validation. See flows.json and results.json. Decorative repeats have empty alternatives. Form fields use labels, descriptions and inline errors. Reduced motion is handled by base.css.

Check manually with a real reader, physical device and text zoom. AA targets are 4.5 to 1 for ordinary text, 3 to 1 for large text and 3 to 1 for relevant control boundaries. Automated text checks do not cover every gradient, pointer or focus state.''')
out('GRADING_REVIEW','# Estimated technical review\n\n'+table(['Criterion','Weight','Estimate','Implementation and evidence','Remaining risk'],[
['Ten pages complete and interlinked',15,15,'100 footer transitions, links.json','External sources out of scope'],
['HTML and CSS validity',15,15,'Nu and Jigsaw, w3c-results.json','CSS warnings are advisory'],
['Design and external styling',10,9,'Four sheets and matrix.json','Real device review pending'],
['JavaScript and interaction',15,14,'Search, comparison, cart. e2e-results.json','Cross-engine behaviour untested'],
['Input validation and safety',10,10,'Invalid values and focus. flows.json','Local demo scope'],
['Accessibility',15,13,'40 axe scans, keyboard paths','Screen reader and visual audit pending'],
['Quality of documentation and test table',10,9,'Final and testing reports','Actual authorship pending'],
['Individual presentation',10,'Pending','Arabic guide','Live presentation required'],
['Total',100,'85 / 90 assessed','85–95 if other estimates hold','Instructor determines final grade']])+'\n\nEstimates exclude possible penalties for missing prior submissions. They are not a guaranteed mark.')
out('QA_HANDOFF','''# Leader checklist

- [ ] Confirm actual pages and shared contributions with all three members. Keep the instructor approval record.
- [ ] Check the private proposal and report names. Leave unconfirmed IDs out. Keep private documents outside the public repository.
- [ ] Check previous receipts. Deliver the interactive site on 16 December and finish testing and writing by 23 December.
- [ ] Extract the final archive. Use the local HTTP instructions and try the comparison and checkout on the presentation machine.
- [ ] Review external image permissions, device zoom, keyboard focus and a screen reader if available.
- [ ] Upload the final site and report through the leader by 24 December 2026 and keep the receipt.
- [ ] Rehearse ten minutes per person with the pages each actually contributed to.''')
