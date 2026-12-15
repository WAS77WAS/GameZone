# Changelog

## v2.0-RC1 — 2026-12-09

Release candidate. The data-collection pass and the rebuild of the architecture, design and tests are complete. Exact counts are in `docs/Testing_Report.md` and `docs/DATA_QUALITY_AUDIT.md`.

### Final state of this release (from the result files)
- **Catalogue:** 275 real products in 20 categories (75 games, 30 GPUs, 18 CPUs, 10 motherboards), average coverage 70%, 5,117 specification values, 678 sources.
- **Benchmarks:** 9 suites with 213 mapped results.
- **Pending:** 48 researched products are not shown yet because no permitted image was found (`docs/PENDING_ASSETS.md`).
- **Tests:** check.py 608/608, e2e_v2.py 151/151, catalog_sweep.py 433/433 rules (7,072 checks), data_check.js 337/337; W3C: 0 errors on 10 pages and 4 stylesheets.
- **Late changes:**
  - catalogue pages show 24 products at a time, with a "Show more" button;
  - home-page rails;
  - stacked specification table on phones;
  - RTL fixes for numbers and units;
  - image credits with attribution;
  - tests that cover products without benchmarks;
  - image pass 3 (5 ASUS press-room GPUs and the Ryzen 7 9800X3D).

### Data (complete replacement)
- **Placeholders removed.** All 54 fictional "Zone Labs" products and every AI-generated illustration were removed.
- **Real products.** Every product is a real model. Each record has:
  - specifications that map to a typed schema;
  - a source (with type and access date) for every field;
  - an `unverified` list for any value that could not be confirmed.
- **Games.**
  - Facts come from the official Steam store: developer, publisher, PC release date, languages, Arabic interface and voice support, PC requirements, and features.
  - Critic scores, engine, platforms and first release date come from Wikipedia. Scores stay on their original scales.
  - Playtime comes from HowLongToBeat figures as quoted by a named secondary page.
- **Hardware.** Specifications come from manufacturer pages and Wikipedia. Each photo is a real, freely licensed Wikimedia Commons image with its author and license recorded.
- **Benchmarks.**
  - Tom's Hardware GPU hierarchy: raster and ray tracing at 1080p, 1440p and 4K, all native.
  - Tom's Hardware CPU hierarchy: gaming at 1080p, single-thread and multi-thread.
  - Each suite records its full test conditions. Results are only compared within one suite.
- **Demo commerce values.** Prices are the US list price × 3.75 SAR. Stock and discounts are deterministic per product. Both are clearly labelled as demo values.

### Features
- **Navigation.** Departments, categories and sub-categories, with a mega menu, a mobile drawer (focus trap, Escape to close), and breadcrumbs.
- **Catalogue.**
  - Filters live in the URL, so a filtered view can be shared.
  - Filters cover brand, sub-category, genre, platform, price, stock, sale, and spec filters per category.
  - Nine sort orders, a reset button, and grid or list view.
  - Result counts are announced to screen readers.
- **Search.** Grouped search suggestions work as an accessible combobox. A full results page lives at `index.html?q=`.
- **Product page.**
  - Specification sections are collapsible.
  - Each value shows its data kind (official, measured, critic, player, playtime).
  - Reviews separate critic and player scores.
  - Also shown: playtime bars, benchmark position with test conditions, the source list, the image credit, a data-coverage meter, and related products.
- **Compare page.**
  - Compares 2–3 products in this order: images → names and prices → key differences → measured performance (one suite) → charts → full table (differences only, section filter, collapse/expand) → pros and cons → value per 1,000 SAR → weighted recommendation with explanations → sources.
  - Products can be reordered, replaced, added and removed.
  - Comparisons can be shared, saved, and found again in the history.
- **Other.**
  - The footer shows the local date and time (updated every second), the student's name and student ID, and a full site map.
  - Every v1 feature still works: cart, wishlist, ZONE10, quantities limited by stock, checkout validation, demo orders, Arabic/English, dark/light theme, contact form, toasts and the deals countdown.

### Code
- **JavaScript** was rebuilt into 19 classic scripts on one `GZ` namespace: a schema, a taxonomy, core, i18n, UI, a compare engine, a recommendation engine, and page modules. All events go through a single delegated listener with `data-act`, so the pages contain no inline JS and no inline CSS.
- **CSS** was rewritten as 4 files using design tokens for both themes. Logical properties make right-to-left layouts work.

### Tests
- **Ported suite.** The original 425-check suite was ported 1:1 to the new architecture as `tests/check.py`. The original script is kept in `tests/legacy/`.
- **New suites.** `tests/data_check.js` covers data quality, i18n and engine unit tests. `tests/e2e_v2.py` covers the v2 features, Arabic and RTL at three widths, XSS, corrupted storage, offline use, and the absence of inline code.

## v1.0 — Codex baseline
- 10 pages, 54 placeholder products, and 425 automated checks. Kept as the Git tag `gamezone-v1-baseline`.
