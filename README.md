# GameZone v2.0 (RC1) | CS3810 Web Development – Lab 8 course project

Student: **GameZone Team — REDACTED**. Arabic quick start: `START_HERE.md`.

GameZone is a static storefront for games, consoles, PC hardware and accessories. It is built with HTML5, CSS3 (Flexbox, Grid and media queries), Vanilla JavaScript, inline SVG icons and LocalStorage. It has no framework, build step, server code, account or API key.

## Running it

* **Simplest option:** extract the archive and open `index.html` (the `file://` scheme). Everything works offline because the data is in local `.js` files, not fetched JSON.
* **Recommended option** (one storage area shared by every page, so links can be shared):
  `python3 -m http.server 8000 --bind 127.0.0.1`, then open http://127.0.0.1:8000/index.html.

## Pages (10)

| Page | Purpose |
|---|---|
| `index.html` | Home: spotlight carousel, featured items, categories, data-coverage stats |
| `games.html` | Game list with filters (search, platform, genre, brand, max price, in stock, on sale, spec ranges), sorting, grid/list view |
| `consoles.html` | Consoles and handhelds |
| `accessories.html` | PC hardware and accessories (`?cat=gpu`, `cpu`, `monitor`, …) |
| `deals.html` | Demo offers with a countdown |
| `product.html?id=…` | Product page: gallery, buy box, measured performance, specifications grouped with a source for each value, related items |
| `compare.html?ids=a,b,c` | Comparison of 2–3 items: key differences, performance (one test suite at a time), specification table, price and value, weighted recommendation, sources |
| `cart.html` | Cart and wishlist, ZONE10 coupon, money in integer halalas |
| `checkout.html` | Demo order form (no payment, no stored personal data) |
| `contact.html` | Contact form with local validation |

Every page has English and Arabic (RTL) versions, a light/dark theme, grouped live search, a mega menu, and a footer with the student's name, ID and the current date and time.

## Data rules

* Products are real and their images are real photos. **No AI-generated images.** Every image has a record in `docs/IMAGE_LOG.csv` with its source, owner, license or permission, and verification status.
* Every specification value has a source in `docs/Sources.csv`, and each value is tagged with its type: official specification, independently measured, critic score, player score, community data, or catalogue fact.
* A missing value shows as "Not available". It is never zero, and it is never guessed.
* Critic and player scores keep their original scales (Metacritic /100, user score /10, OpenCritic %, Steam %). HowLongToBeat playtimes are labelled as community data.
* For GPUs shown as a partner card (ASUS, Gigabyte, Sapphire, …), the chip specification and the partner card's own data (clock, power, length, slots, cooling) are kept in separate sections.
* Benchmarks are compared only within one suite, which has one source and one test system.
* Products that are still missing a permitted image are listed in `docs/PENDING_ASSETS.md` and are not shown in the store.
* Prices and stock are **demo values** derived from the US launch price (USD × 3.75 SAR). They are not real offers.

## Project layout

```
*.html            10 pages (static shell; content rendered by JS)
css/              base.css (tokens, themes) · layout.css · components.css · pages.css
js/core.js        GZ namespace, storage, formatting, routing helpers
js/i18n.js        English/Arabic dictionary and RTL switch
js/ui.js          header, mega menu, search, cards, footer, icons
js/compare-engine.js / js/recommend.js   comparison and weighted recommendation
js/pages/*.js     one module per page
js/data/*.js      specs schema, products (games, consoles, pc, displays, accessories), benchmarks
images/           logo, real product photos (WebP), fallback image
tools/            build scripts (source data → js/data/*.js), reports, coverage, screenshots, PDFs (make_docs.py), Testing_Report (test_report.py), ZIPs (package.py)
tests/            check.py (port of the original 425 checks), e2e_v2.py, catalog_sweep.py, data_check.js, w3c_validate.py, w3c_screens.py, legacy/
docs/             reports, logs, sources, guides
```

More detail: `docs/SOURCE_CODE_INDEX.md`, `docs/CODE_EXPLANATION_AR.md`, `docs/HOW_TO_EDIT_AR.md`, `docs/DATA_FORMAT.md`.

## Tests

```
node tests/data_check.js                 # data, i18n, engine and money unit checks
CHROME=… AXE=… VNU=… python3 tests/check.py   # ported v1 suite, 7 widths, file:// and http
python3 tests/e2e_v2.py                  # v2 features, RTL, XSS, corrupted storage, offline
python3 tests/catalog_sweep.py           # every product page and every neighbouring comparison
python3 tests/w3c_validate.py            # official W3C HTML + CSS validators (name/ID redacted in the copy sent)
```

Rebuild the data and documents (developer tools, Python 3 + Node):

```
node tools/coverage.js                   # docs/DATA_COVERAGE.md, docs/data-coverage.json
python3 tools/reports.py                 # docs/IMAGE_LOG.csv, docs/Sources.csv, docs/PENDING_ASSETS.md
CHROME=… python3 tools/make_docs.py      # docs/Final_Report.pdf, Proposal.pdf, Readiness_AR.pdf (numbers read from test output)
python3 tools/screens.py                 # docs/screenshots/mobile-*.jpg (390 px)
python3 tools/test_report.py             # docs/Testing_Report.md from the result files
python3 tools/package.py                 # release/*.zip (4 delivery ZIPs) + release/RELEASE.md
```

The results are recorded in `docs/Testing_Report.md`, `docs/results.json` and `docs/validation.txt`. They are produced by real runs only.

## Limitations

See `docs/KNOWN_LIMITATIONS.md`. Submission checklist: `docs/QA_HANDOFF.md`. Deadline: 24 December 2026.
