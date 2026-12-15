# GameZone | Lab 8 testing

2165 checks, 2165 passed, 0 failed.

| Evidence | Run | Passed | Failed |
| --- | --- | --- | --- |
| results | 608 | 608 | 0 |
| e2e-results | 151 | 151 | 0 |
| matrix | 361 | 361 | 0 |
| flows | 27 | 27 | 0 |
| links | 213 | 213 | 0 |
| syntax | 21 | 21 | 0 |
| data-results | 337 | 337 | 0 |
| sweep-results | 433 | 433 | 0 |
| W3C HTML | 10 | 10 | 0 |
| W3C CSS | 4 | 4 | 0 |

Counts refer to final saved assertions, including overlapping scenarios. The 7072 individual catalogue observations are grouped into 433 rules and are not counted twice. Local Nu batches are part of results. Online W3C files are counted separately. External publisher destinations, a physical phone and a real screen reader were not verified.

| Check | How to verify | Pages tested | Expected result | Actual result | Status | Evidence | Issues found | Fix applied | Retest result |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Links | Click site map and activate internal anchors | All ten | Local destinations resolve | 100 map visits, 1932 anchors activated, 203 distinct targets loaded | PASS | links.json, results.json | Bare details URL | Recent or sample product, comparison pair | Passed in scope |
| Images | Load gallery and inspect natural width | All ten + catalogue | Local files decode | 275 product images loaded | PASS | sweep-results.json | None observed | No change | Passed in scope |
| HTML validity | Submit source to Nu and check DOM locally | All ten | No errors | 10 source and 10 rendered documents clean | PASS | w3c-results.json, validation.txt | None observed | No change | Passed in scope |
| CSS validity | Submit four external sheets to Jigsaw | All ten | Valid CSS | 4 valid, 197 warnings, 0 errors | PASS | w3c-results.json | Variables, vendor syntax, text clipping | Retained intentional styling | Passed in scope |
| Responsiveness | Measure document width at seven sizes | All ten | No page overflow | 280 layout checks and two widths per product | PASS | matrix.json, sweep-results.json | RTL select and long switch description | Constrain select and wrap facts | Passed in scope |
| Semantics | Inspect landmarks, IDs and heading order | All ten | One main heading and no gaps | DOM and Nu checks passed | PASS | results.json, matrix.json | None observed | No change | Passed in scope |
| alt | Inspect attributes and product descriptions | All ten | Informative alt or decorative empty text | Gallery descriptions present, repeated icons decorative | PASS | results.json, sweep-results.json | None observed | No change | Passed in scope |
| label | Inspect label association and axe names | All ten | Accessible controls | No missing field associations in sampled DOM | PASS | matrix.json | Three header names mismatched | Include visible text and counts | Passed in scope |
| Keyboard | Tab, Shift+Tab, Enter, Space, arrows and Escape | Search, filters, cart, forms, menus | Reach and operate controls | Order and contact paths completed | PASS | flows.json, results.json | Enter reversed coupon | Prevent second activation | Passed in scope |
| Contrast | Run axe in both languages and themes | All ten | AA text and visible focus | 40 scans clear. Manual visual states still need review | PARTIAL | matrix.json | Weak field outlines | Stronger borders and focus | Manual review open |
| JavaScript | Exercise controls, storage and offline navigation | All ten | Stable state | Core flows and file URLs passed | PASS | e2e-results.json, flows.json | Theme reset drafts | Restore values in memory | Passed in scope |
| Validation | Submit invalid and valid examples | Checkout, contact, cart, filters | Reject bad values and focus first error | Invalid input refused, one demo order | PASS | flows.json, results.json | Errors persisted during edits | Recheck without moving focus | Passed in scope |
| Console | Record page exceptions and console errors | All ten | Zero errors | No exceptions or errors in final scenarios | PASS | results.json, matrix.json, e2e-results.json | None observed | No change | Passed in scope |

| Page | Anchors | Layout, DOM and axe | Result | Nu errors |
| --- | --- | --- | --- | --- |
| index.html | 251 | 36 | PASS | 0 |
| games.html | 209 | 36 | PASS | 0 |
| consoles.html | 197 | 36 | PASS | 0 |
| accessories.html | 226 | 36 | PASS | 0 |
| deals.html | 224 | 36 | PASS | 0 |
| product.html | 173 | 36 | PASS | 0 |
| compare.html | 164 | 36 | PASS | 0 |
| cart.html | 165 | 36 | PASS | 0 |
| checkout.html | 162 | 36 | PASS | 0 |
| contact.html | 161 | 36 | PASS | 0 |

CSS warnings cover dynamic variables, WebKit extensions and text clipping. Raw details are recorded in w3c-results.json.
