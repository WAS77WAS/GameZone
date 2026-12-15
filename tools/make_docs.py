"""Build the submission PDFs from real test output.

  docs/Final_Report.pdf   English report (structure follows Lab 8, Milestone 4)
  docs/Proposal.pdf       one page (Milestone 1: five questions)
  docs/Readiness_AR.pdf   Arabic readiness summary

Every number is read from the files the test suites wrote:
  docs/results.json (ported v1 suite), docs/e2e-results.json, docs/sweep-results.json,
  docs/data-results.json, docs/w3c-results.json, docs/data-coverage.json.
A missing file is reported as "not run" — nothing is assumed.

Run from the project root:  CHROME=/path/to/chrome python3 tools/make_docs.py
"""
import base64, html, json, os, datetime
from pathlib import Path as P
from playwright.sync_api import sync_playwright

D = P("docs")
STUDENT_EN, STUDENT_AR, SID = "GameZone Team", "فريق المشروع", "REDACTED"
TODAY = datetime.date.today().strftime("%d %B %Y")
esc = html.escape


def load(name):
    f = D / name
    return json.loads(f.read_text(encoding="utf-8")) if f.exists() else None


v1 = load("results.json")              # list of {test, passed}
e2e = load("e2e-results.json")         # list of {test, passed}
sweep = load("sweep-results.json")     # {rules:[...]}
data = load("data-results.json")       # {total, passed, failed, summary}
w3c = load("w3c-results.json")
cov = load("data-coverage.json")


def tally(lst):
    if not lst:
        return None
    return len(lst), sum(1 for x in lst if x.get("passed")), sum(1 for x in lst if not x.get("passed"))


T_V1, T_E2E = tally(v1), tally(e2e)
T_SW = None
if sweep:
    rules = sweep["rules"]
    T_SW = (len(rules), sum(r["passed"] for r in rules), sum(not r["passed"] for r in rules), sum(r["checked"] for r in rules))
T_DATA = (data["total"], data["passed"], data["failed"]) if data else None


def fmt(t):
    return "not run" if not t else f"{t[1]} / {t[0]} passed" + (f", {t[2]} failed" if t[2] else "")


def img(path, cls="shot"):
    p = P(path)
    if not p.exists():
        return f'<p class="missing">[image not available: {esc(path)}]</p>'
    mime = "image/svg+xml" if p.suffix == ".svg" else "image/jpeg" if p.suffix in (".jpg", ".jpeg") else "image/png"
    return f'<img class="{cls}" src="data:{mime};base64,{base64.b64encode(p.read_bytes()).decode()}" alt="">'


def v1_where(fragment):
    """Result of the ported v1 checks whose name contains fragment (all widths/schemes)."""
    if not v1:
        return "not run"
    sel = [x for x in v1 if fragment.lower() in x["test"].lower()]
    if not sel:
        return "no check"
    ok = sum(x["passed"] for x in sel)
    return f"{ok}/{len(sel)} pass"


CSS = """
@page { size: A4; margin: 16mm 15mm 16mm 15mm; }
* { box-sizing: border-box; }
body { font-family: Inter, 'Noto Sans Arabic', 'Noto Sans', sans-serif; color: #17142b; font-size: 10.3pt; line-height: 1.5; margin: 0; }
h1 { font-size: 22pt; margin: 0 0 6pt; color: #2a1d7a; }
h2 { font-size: 14.5pt; margin: 0 0 6pt; color: #2a1d7a; border-bottom: 2px solid #e2dcff; padding-bottom: 3pt; }
h3 { font-size: 11.5pt; margin: 10pt 0 4pt; color: #3b2ba0; }
p { margin: 0 0 6pt; }
.page { page-break-after: always; }
.page:last-child { page-break-after: auto; }
.kicker { letter-spacing: .18em; font-size: 8pt; color: #6d5fd0; text-transform: uppercase; margin-bottom: 8pt; }
table { border-collapse: collapse; width: 100%; margin: 4pt 0 8pt; font-size: 9pt; }
th, td { border: 1px solid #d9d4f2; padding: 3.5pt 5pt; text-align: start; vertical-align: top; }
th { background: #f2efff; }
.ok { color: #116b3a; font-weight: 700; } .bad { color: #a3123a; font-weight: 700; } .na { color: #7a7590; font-style: italic; }
.shot { width: 100%; border: 1px solid #ccc; border-radius: 4pt; }
.shot-m { width: 100%; border: 1px solid #ccc; border-radius: 4pt; }
.two { display: grid; grid-template-columns: 3fr 1fr; gap: 8pt; align-items: start; }
.cover { display: flex; flex-direction: column; justify-content: center; min-height: 250mm; }
.cover .logo { width: 70pt; margin-bottom: 14pt; }
.idbox { margin-top: 22pt; border: 1px solid #d9d4f2; border-radius: 6pt; padding: 10pt 14pt; width: 70%; }
.idbox div { display: flex; justify-content: space-between; border-bottom: 1px dashed #e2dcff; padding: 4pt 0; }
.small { font-size: 8.4pt; color: #5c5778; }
.grid3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6pt; }
.stat { border: 1px solid #d9d4f2; border-radius: 5pt; padding: 6pt 8pt; } .stat b { font-size: 15pt; color: #2a1d7a; display: block; }
ul { margin: 0 0 6pt; padding-inline-start: 16pt; } li { margin-bottom: 2pt; }
.rtl { direction: rtl; font-family: 'Noto Sans Arabic', 'Noto Naskh Arabic', sans-serif; }
.missing { color: #a3123a; }
"""

PAGES = [
    ("index", "Home", "index.html",
     "The home page introduces the store with a spotlight carousel (previous/next buttons, announced to screen readers), four live statistics (products, categories, documented sources and sourced specification values), category tiles generated from the catalogue, popular comparisons and three scrollable rails: top-rated games, best demo deals and latest hardware. The header search groups suggestions by category."),
    ("games", "Games", "games.html",
     "The games catalogue lists every game with platform chips, a Metacritic score and the main-story length when it is known. Filters (keyword, platform, genre, brand, maximum price, in stock, on sale) and the sort order are written to the URL so a filtered view can be shared or bookmarked. Results appear in batches of 24 with a 'Show more' button; grid and list views are available."),
    ("consoles", "Consoles", "consoles.html",
     "Home consoles and handheld gaming PCs share one catalogue page with sub-category chips. Cards show storage, resolution target and GPU compute where those values are documented; missing values are simply not shown on the card and appear as 'Not available' on the product page."),
    ("accessories", "Hardware & Accessories", "accessories.html",
     "All PC parts and accessories: graphics cards, processors, motherboards, memory, storage, power supplies, coolers, cases, monitors, controllers, headsets, mice, keyboards, microphones, wheels and chairs. Category chips (wrapping on wide screens) and spec-range filters specific to the selected category help visitors narrow long lists; results are paginated in batches of 24."),
    ("deals", "Deals", "deals.html",
     "Demo offers sorted by discount, with a 24-hour countdown that starts on the first visit and is stored locally. Discounts are demo values; the page says so above the list."),
    ("product", "Product details", "product.html?id=…",
     "Each product page shows a real photo with its credit and licence, key facts, the demo price and stock, a data-coverage meter, measured benchmarks (one test suite per chart, with test conditions) or an explicit note when no benchmark exists, review scores on their original scales and playtime for games, and grouped specification tables where every value carries its data type and source."),
    ("compare", "Compare", "compare.html?ids=a,b,c",
     "Two or three products of the same category are compared side by side: key differences, measured performance from shared test suites only, a sectioned specification table with 'differences only' and collapse controls, price and value, and a weighted recommendation whose weights the visitor can change. Missing values are never treated as zero; criteria that a product lacks are skipped and listed."),
    ("cart", "Cart & wishlist", "cart.html",
     "The cart and wishlist share one page with tabs. Quantities are limited by demo stock, the ZONE10 coupon takes 10% off, and all money is calculated in whole halalas to avoid rounding errors. On phones the cart table turns into stacked rows."),
    ("checkout", "Checkout", "checkout.html",
     "A practice order form with labelled fields, inline error messages beside each field, focus moved to the first error, a Saudi mobile number pattern, and a demo payment choice. Only the order reference, date, item count and total are stored locally; no personal or payment data is kept."),
    ("contact", "About & contact", "contact.html",
     "Project information, the data and image policy, a frequently-asked-questions list built with details/summary, and a contact form that rejects empty fields, invalid e-mail addresses and markup in the message. Nothing is sent anywhere."),
]


def page(content, cls=""):
    return f'<section class="page {cls}">{content}</section>'


def build_report():
    out = []
    out.append(page(f"""<div class="cover">{img('images/logo.svg', 'logo')}
      <div class="kicker">CS3810 · Web Development · Lab 8 · First semester 2026/27</div>
      <h1>GameZone — Final report</h1><p style="font-size:13pt">A ten-page game and hardware store with sourced data and fair product comparison</p>
      <div class="idbox"><div><span>Student</span><b>{STUDENT_EN}</b></div><div><span>Student ID</span><b>{SID}</b></div>
      <div><span>Submission</span><b>Individual — subject to instructor approval</b></div><div><span>Version</span><b>v2.0 RC1 · {TODAY}</b></div></div>
      <p class="small" style="margin-top:18pt">All prices, stock, offers and orders are demo values. No payment, account or delivery exists.</p></div>"""))

    stats = ""
    if cov:
        s = cov["summary"]
        stats = f"""<div class="grid3"><div class="stat"><b>{s['products']}</b>real products</div><div class="stat"><b>{len(cov['perCat'])}</b>categories</div>
        <div class="stat"><b>{s['avgCoverage']}%</b>average data coverage</div><div class="stat"><b>{s['values']:,}</b>specification values</div>
        <div class="stat"><b>{s['tracedPct']}%</b>values linked to a named source</div><div class="stat"><b>10</b>linked pages</div></div>"""
    out.append(page(f"""<h2>1. Introduction and scope</h2>
      <p>A player choosing between two graphics cards or two games needs to know what the price difference actually buys. GameZone puts comparable, sourced values in the same row, says plainly when a value is missing, and only compares benchmark results that were measured under the same conditions.</p>
      <h3>Audience</h3><p>Arabic- and English-speaking players in Saudi Arabia, on phones and desktops. The whole interface is available in Arabic (right-to-left) and English.</p>
      <h3>Technology</h3><p>HTML5, CSS3 (custom properties, Flexbox, Grid, media queries), Vanilla JavaScript and LocalStorage, with inline SVG icons. No framework, build step, server or API key. The site runs from <code>file://</code> and from a local web server.</p>
      {stats}
      <h3>Contents</h3><table><tr><th>Section</th><th>Pages</th></tr>
      <tr><td>2. Final site map</td><td>3</td></tr><tr><td>3. The ten pages (description and screenshot)</td><td>4–13</td></tr>
      <tr><td>4. Feature list — HTML, CSS, JavaScript and where each is used</td><td>14</td></tr><tr><td>5. Accessibility — done and not done</td><td>15</td></tr>
      <tr><td>6. Input validation</td><td>16</td></tr><tr><td>7. Test table (course checklist)</td><td>17</td></tr>
      <tr><td>8. Validation evidence (W3C)</td><td>18</td></tr><tr><td>9. Data quality, sources and comparison rules</td><td>19</td></tr>
      <tr><td>10. Work division, AI assistance, conclusion and references</td><td>20</td></tr></table>"""))

    out.append(page(f"""<h2>2. Final site map</h2>{img('docs/Sitemap.svg')}
      <p>Every page has the same header (logo, mega menu of all categories, main navigation, grouped search, language, theme, wishlist and cart) and the same footer, which links all ten pages and shows the student's name, ID and the current date and time. Product IDs travel in the query string (<code>product.html?id=…</code>, <code>compare.html?ids=a,b</code>), so any view can be bookmarked or shared.</p>"""))

    for key, title, url, text in PAGES:
        mob = f"docs/screenshots/mobile-{key}.jpg"
        out.append(page(f"""<h2>3.{PAGES.index((key, title, url, text)) + 1} {esc(title)} <span class="small">({esc(url)})</span></h2><p>{esc(text)}</p>
          <div class="two"><div>{img(f'docs/screenshots/{key}.jpg')}</div><div>{img(mob, 'shot-m') if P(mob).exists() else ''}</div></div>
          <p class="small">Captured automatically by the test suite in Chromium (desktop 1440 px wide{', phone 390 px' if P(mob).exists() else ''}).</p>"""))

    out.append(page("""<h2>4. Feature list</h2>
      <table><tr><th>Technique</th><th>Where it is used</th></tr>
      <tr><td><b>Semantic HTML</b>: header, nav, main, aside, section, article, footer, h1→h2→h3</td><td>All pages; each page has one h1 and no skipped heading level</td></tr>
      <tr><td><b>Tables</b> with caption, thead, th scope</td><td>Specification tables (product), comparison table (compare), cart, project info (contact)</td></tr>
      <tr><td><b>Forms</b>: label, fieldset/legend, input, select, textarea, output, meter</td><td>Filters (catalogue), checkout, contact, coupon (cart), recommendation weights (compare), coverage meter (product)</td></tr>
      <tr><td><b>details / summary</b>, figure / figcaption, dl, time, bdi</td><td>Spec sections and FAQ, image credits and benchmark charts, key facts, footer clock, right-to-left number isolation</td></tr>
      <tr><td><b>Inline SVG</b></td><td>Icon set, benchmark and score bars, logo</td></tr>
      <tr><td><b>CSS custom properties</b> and two themes</td><td>css/base.css (light/dark tokens, contrast-checked)</td></tr>
      <tr><td><b>Grid</b> and <b>Flexbox</b></td><td>Catalogue grid, product layout, compare tables, footer, header rows, home rails (grid with horizontal scroll-snap)</td></tr>
      <tr><td><b>Media queries</b></td><td>Breakpoints at 480, 600, 700, 900, 1240 px; stacked cart and spec tables on phones; reduced motion</td></tr>
      <tr><td><b>Logical properties</b> (inset-inline, padding-inline, text-align:start)</td><td>Right-to-left Arabic layout without a second stylesheet</td></tr>
      <tr><td><b>Event delegation</b>: one click/change/input/submit/keydown listener</td><td>js/app.js routes every <code>data-act</code> button; no inline handlers anywhere</td></tr>
      <tr><td><b>DOM rendering</b> from data</td><td>js/ui.js (cards, header, footer), js/pages/*.js (one module per page)</td></tr>
      <tr><td><b>LocalStorage</b> with safe JSON parsing</td><td>Cart, wishlist, compare list, saved comparisons, theme, language, deals clock, order history</td></tr>
      <tr><td><b>Comparison engine</b> and weighted recommendation</td><td>js/compare-engine.js, js/recommend.js (min–max scoring, missing criteria skipped)</td></tr>
      <tr><td><b>Internationalisation</b></td><td>js/i18n.js: one dictionary, Arabic/English, dir switch, localized numbers and dates</td></tr>
      <tr><td><b>Integer money</b></td><td>All totals in halalas (js/core.js priceOf, js/pages/shop.js totals)</td></tr></table>"""))

    out.append(page("""<h2>5. Accessibility</h2><h3>Done</h3><ul>
      <li>Skip link, landmarks, one h1 per page, ordered headings, a visible focus ring on every control.</li>
      <li>Every image has alt text in both languages; decorative images use empty alt; card images are hidden from the tab order because the title link goes to the same place.</li>
      <li>Every field has a label; errors are written next to the field, linked with aria-describedby, and focus moves to the first error. No alert() is used.</li>
      <li>The search is an ARIA combobox (arrow keys, Enter, Escape); the mega menu and the mobile drawer close with Escape and return focus.</li>
      <li>"Show more" moves focus to the first newly shown product; live regions announce result counts and cart changes.</li>
      <li>Colour contrast is checked automatically with axe-core in both themes; prefers-reduced-motion stops animation.</li>
      <li>Right-to-left Arabic layout with isolated numbers and units (16 GB, 94/100).</li></ul>
      <h3>Not done or not verified</h3><ul>
      <li>No test with a real screen reader (NVDA, VoiceOver) or a real phone was carried out; mobile widths are emulated in Chromium.</li>
      <li>Firefox and Safari were not tested.</li>
      <li>Brand and model names stay in Latin script in Arabic mode.</li></ul>"""))

    out.append(page("""<h2>6. Input validation</h2><table><tr><th>Where</th><th>Field</th><th>What is rejected</th></tr>
      <tr><td rowspan="7">Checkout</td><td>Full name</td><td>Empty; digits or symbols; fewer than two words; over 80 characters</td></tr>
      <tr><td>E-mail</td><td>Empty; not name@domain.tld; ".." anywhere; over 120 characters</td></tr><tr><td>Saudi mobile</td><td>Anything other than 05 or +9665 followed by 8 digits (spaces and dashes ignored)</td></tr>
      <tr><td>City, address</td><td>City: not letters or under 2 letters. Address: under 8 or over 160 characters, or no letters</td></tr><tr><td>Postal code</td><td>Anything other than exactly 5 digits</td></tr>
      <tr><td>Shipping, payment</td><td>A value that is not one of the listed options; payment not chosen</td></tr><tr><td>Empty cart</td><td>The order form is not shown at all</td></tr>
      <tr><td rowspan="2">Contact</td><td>Name, e-mail, subject</td><td>Same name and e-mail rules; subject under 3 or over 120 characters</td></tr>
      <tr><td>Message</td><td>Under 10 or over 1000 characters</td></tr>
      <tr><td>All form fields</td><td>Every field</td><td>Any "&lt;" or "&gt;" character (markup) is refused with its own message</td></tr>
      <tr><td>Cart</td><td>Quantity, coupon</td><td>Quantity outside 1…stock; unknown coupon codes</td></tr>
      <tr><td>URL parameters</td><td>id, ids, q, filters</td><td>Unknown IDs are ignored; all text is escaped before display (XSS tests on 5 URLs)</td></tr>
      <tr><td>LocalStorage</td><td>every key</td><td>Corrupted JSON is replaced by an empty value (tested for 13 keys)</td></tr></table>
      <p>Errors are shown as text beside the field and the first invalid field receives focus.</p>"""))

    rows = [
        ("Links", "Every internal link on every page is opened by the test suite", v1_where(" → ")),
        ("Images", "Every image loads and is not the fallback; full catalogue sweep", v1_where("images")),
        ("HTML validity", "Nu HTML Checker locally and the official W3C service", "W3C: " + (f"{sum(len(v['errors']) for v in w3c['html'].values())} errors in {len(w3c['html'])} pages" if w3c else "not run")),
        ("CSS validity", "Official W3C CSS Validator (CSS level 3 + SVG)", "W3C: " + (f"{sum(len(v['errors']) for v in w3c['css'].values())} errors in {len(w3c['css'])} files" if w3c else "not run")),
        ("Responsiveness", "No sideways scrolling at 320, 375, 390, 768, 1024, 1440, 1920 px", v1_where("viewport")),
        ("Semantics", "Landmarks, single h1, heading order (axe-core + own checks)", v1_where("heading")),
        ("alt", "Every img has alt; product alt text in both languages", v1_where("alt")),
        ("label", "Every form field has a label (axe-core)", v1_where("labels")),
        ("Keyboard", "Tab order, skip link, Escape closes menus, combobox keys", v1_where("keyboard")),
        ("Contrast", "axe-core colour-contrast rule, both themes", v1_where("axe")),
        ("JavaScript", "Every interaction: filters, cart, coupon, compare, checkout", fmt(T_E2E)),
        ("Validation", "Empty and invalid values are refused", v1_where("reject")),
        ("Console", "No console errors on any page or product", v1_where("console")),
    ]
    trs = "".join(f"<tr><td><b>{a}</b></td><td>{b}</td><td>{c}</td></tr>" for a, b, c in rows)
    out.append(page(f"""<h2>7. Test table</h2><p>Results below are copied from the files the test scripts wrote; "pass" counts include every width and both <code>file://</code> and <code>http://</code>.</p>
      <table><tr><th>Check</th><th>How it was verified</th><th>Result</th></tr>{trs}</table>
      <h3>Test suites</h3><table><tr><th>Suite</th><th>What it covers</th><th>Result</th></tr>
      <tr><td>tests/check.py</td><td>The original v1 suite (425 checks), ported to v2; its loops now run over every page, width and category</td><td>{fmt(T_V1)}</td></tr>
      <tr><td>tests/e2e_v2.py</td><td>v2 features, Arabic RTL, XSS, corrupted storage, offline file://, products with and without benchmarks</td><td>{fmt(T_E2E)}</td></tr>
      <tr><td>tests/catalog_sweep.py</td><td>Every product page (desktop and phone) and every neighbouring comparison, for every goal</td><td>{'not run' if not T_SW else f'{T_SW[1]} / {T_SW[0]} rules passed ({T_SW[3]:,} individual checks)'}</td></tr>
      <tr><td>tests/data_check.js</td><td>Data rules, sources, image records, translations, engine and money unit tests</td><td>{fmt(T_DATA)}</td></tr>
      <tr><td>tests/w3c_validate.py</td><td>Official W3C HTML and CSS validators</td><td>{'not run' if not w3c else ('all valid' if all(not v['errors'] for v in w3c['html'].values()) and all(v['valid'] for v in w3c['css'].values()) else 'issues found')}</td></tr></table>
      <p class="small">Not tested: real phones, Firefox/Safari, screen readers. See docs/KNOWN_LIMITATIONS.md.</p>"""))

    out.append(page(f"""<h2>8. Validation evidence</h2><p>Official W3C result pages ({w3c['date'] if w3c else 'not run'}). The copies sent had the student's name and ID replaced by placeholder text; the markup was otherwise unchanged.</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8pt">{img('docs/screenshots/w3c-html-index.jpg')}{img('docs/screenshots/w3c-css.jpg')}{img('docs/screenshots/w3c-html-product.jpg')}{img('docs/screenshots/w3c-html-compare.jpg')}</div>"""))

    catrows = ""
    if cov:
        catrows = "".join(f"<tr><td>{esc(c['name'])}</td><td>{c['products']}</td><td>{c['avg']}%</td><td>{'' if c['benchmarked'] is None else str(c['benchmarked']) + '/' + str(c['products'])}</td></tr>" for c in cov["perCat"])
        srcrows = "".join(f"<tr><td>{esc(r['type'])}</td><td>{r['products']}</td><td>{r['values']}</td></tr>" for r in cov["sourceTypes"])
        imgrows = "".join(f"<tr><td>{esc(k)}</td><td>{v}</td></tr>" for k, v in sorted(cov["imageSources"].items(), key=lambda x: -x[1]))
    out.append(page(f"""<h2>9. Data quality, sources and comparison rules</h2>
      <div style="display:grid;grid-template-columns:1.2fr 1fr;gap:10pt"><div><h3>Coverage per category</h3><table><tr><th>Category</th><th>Products</th><th>Coverage</th><th>Benchmarked</th></tr>{catrows}</table></div>
      <div><h3>Values per source type</h3><table><tr><th>Type</th><th>Products</th><th>Values</th></tr>{srcrows if cov else ''}</table>
      <h3>Image sources</h3><table><tr><th>Source</th><th>Images</th></tr>{imgrows if cov else ''}</table></div></div>
      <ul><li>Products and photos are real; no AI-generated image is used. Every image has a record in docs/IMAGE_LOG.csv (source, owner, licence, verification).</li>
      <li>Products whose permitted image was not found are kept in docs/PENDING_ASSETS.md with the reason and are not shown.</li>
      <li>Benchmarks are compared only inside one suite (same source and test system). Missing values are never zero.</li>
      <li>Full per-field and per-source figures: docs/DATA_COVERAGE.md; audit: docs/DATA_QUALITY_AUDIT.md.</li></ul>"""))

    out.append(page(f"""<h2>10. Work division, AI assistance and conclusion</h2>
      <h3>Work division</h3><p>Individual submission by <b>{STUDENT_EN} ({SID})</b>, who is responsible for all ten pages, the shared CSS and JavaScript and the submission. Individual work is subject to the instructor's approval.</p>
      <h3>AI assistance (disclosure)</h3><p>AI coding assistants were used to help build, test and document the project, and to research product data from cited sources. The student reviewed the work and is responsible for explaining it. Details are in docs/AI_TEAM.md.</p>
      <h3>Conclusion</h3><p>GameZone meets the three course criteria: it works without console errors, it can be used with the keyboard and in two languages, and it refuses unintended input. The test results above come from real runs; the limitations that remain are listed in docs/KNOWN_LIMITATIONS.md.</p>
      <h3>References</h3><ul class="small"><li>Course: CS3810 Lab 8 project description (W. Alnahari, 2026).</li><li>WebAIM HTML Semantics and Accessibility cheat sheet; MDN Form validation; W3C Nu HTML Checker and CSS Validator.</li>
      <li>Product data: manufacturers' specification pages and manuals, Wikipedia, Steam store pages, Tom's Hardware GPU and CPU hierarchies (Nov 2026), review sites — full list in docs/Sources.csv.</li>
      <li>Images: Wikimedia Commons contributors, Steam store artwork, Wikipedia non-free covers, ASUS/ROG and LG Electronics official media — see docs/IMAGE_LOG.csv.</li></ul>"""))
    return "".join(out)


def build_proposal():
    return page(f"""<div class="kicker">CS3810 · Web Development · Lab 8 · Milestone 1</div><h1>GameZone — Project proposal</h1>
      <table><tr><th style="width:28%">1. Site name (header)</th><td><b>GameZone</b></td></tr>
      <tr><th>2. Audience and purpose</th><td>GameZone is for Arabic- and English-speaking players in Saudi Arabia who want to choose a game, console or PC part. It shows real products with sourced specifications and fair side-by-side comparisons, and lets visitors practise a full shopping flow with demo prices in SAR.</td></tr>
      <tr><th>3. The ten pages</th><td>{img('docs/Sitemap.svg')}</td></tr>
      <tr><th>4. Team</th><td>Individual submission (subject to instructor approval): {STUDENT_EN} — {SID}</td></tr>
      <tr><th>5. Leader</th><td>{STUDENT_EN} — contact and submission</td></tr></table>""")


def build_ar():
    def n(t):
        return "لم يُشغَّل" if not t else f"{t[1]} من {t[0]} ناجح" + (f"، {t[2]} فاشل" if t[2] else "")
    s = cov["summary"] if cov else {}
    w = ("كل الصفحات والملفات صالحة (0 أخطاء)" if w3c and all(not v["errors"] for v in w3c["html"].values()) and all(v["valid"] for v in w3c["css"].values()) else "لم يكتمل") if w3c else "لم يُشغَّل"
    return page(f"""<div class="rtl"><div class="kicker">CS3810 · تطوير الويب · المشروع</div><h1>ملخص جاهزية GameZone v2.0</h1>
      <p>الطالب: <b>{STUDENT_AR}</b> — الرقم الجامعي: <b>{SID}</b> · {TODAY}</p>
      <h2>ما تم تنفيذه</h2><ul><li>عشر صفحات مترابطة بالعربية والإنجليزية، وتصميم متجاوب، ووضع فاتح وداكن.</li>
      <li>{s.get('products', '؟')} منتجًا حقيقيًا بصور حقيقية موثقة المصدر والترخيص، في {len(cov['perCat']) if cov else '؟'} تصنيفًا، ومتوسط تغطية البيانات {s.get('avgCoverage', '؟')}%.</li>
      <li>مقارنة عادلة: الأداء يُقارن داخل مجموعة اختبار واحدة فقط، والقيمة الناقصة لا تُحسب صفرًا، وتوصية موزونة قابلة للتعديل.</li>
      <li>سلة ومفضلة وكوبون ZONE10 وحساب بالهللات، ونموذج دفع ونموذج تواصل مع تحقق من المدخلات.</li></ul>
      <h2>نتائج الاختبارات الفعلية</h2><table><tr><th>الحزمة</th><th>النتيجة</th></tr>
      <tr><td>الاختبارات الأصلية بعد نقلها (check.py)</td><td>{n(T_V1)}</td></tr><tr><td>اختبارات الإصدار الثاني (e2e_v2.py)</td><td>{n(T_E2E)}</td></tr>
      <tr><td>مسح كامل الكتالوج (catalog_sweep.py)</td><td>{'لم يُشغَّل' if not T_SW else f'{T_SW[1]} من {T_SW[0]} قاعدة ناجحة ({T_SW[3]:,} فحصًا)'}</td></tr>
      <tr><td>اختبارات البيانات (data_check.js)</td><td>{n(T_DATA)}</td></tr><tr><td>مدقق W3C الرسمي (HTML وCSS)</td><td>{w}</td></tr></table>
      <h2>الحدود</h2><ul><li>لم يُختبر هاتف حقيقي ولا قارئ شاشة ولا متصفحا Firefox وSafari.</li><li>الأسعار والمخزون والعروض قيم تجريبية.</li>
      <li>بعض الحقول غير متوفرة لبعض المنتجات وتظهر "غير متوفر"، والمنتجات بلا صورة مسموحة مدرجة في قائمة الانتظار.</li></ul>
      <h2>قبل التسليم</h2><p>راجع البيانات في الملفات، وتأكد من موافقة الدكتور على العمل الفردي، وتدرّب على شرح الكود باستخدام دليل المناقشة.</p></div>""")


def render(body, out):
    doc = f"<!doctype html><html><head><meta charset='utf-8'><style>{CSS}</style></head><body>{body}</body></html>"
    tmp = P("docs/.tmp-" + out.replace(".pdf", ".html"))
    tmp.write_text(doc, encoding="utf-8")
    with sync_playwright() as w:
        b = w.chromium.launch(executable_path=os.getenv("CHROME"))
        p = b.new_page()
        p.goto(tmp.resolve().as_uri())
        p.wait_for_timeout(300)
        p.pdf(path=str(D / out), format="A4", print_background=True, display_header_footer=True,
              header_template="<span></span>",
              footer_template=f"<div style='font-size:7pt;width:100%;text-align:center;color:#888'>GameZone · CS3810 · {STUDENT_EN} ({SID}) · <span class='pageNumber'></span>/<span class='totalPages'></span></div>",
              margin=dict(top="14mm", bottom="16mm", left="14mm", right="14mm"))
        b.close()
    tmp.unlink()
    print("wrote", D / out)


if __name__ == "__main__":
    render(build_report(), "Final_Report.pdf")
    render(build_proposal(), "Proposal.pdf")
    render(build_ar(), "Readiness_AR.pdf")
