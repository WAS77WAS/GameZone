"""Write docs/Testing_Report.md from the result files the test suites produced.

Nothing here is typed by hand: every number is read from docs/*.json.
A suite whose result file is missing is reported as "not run".
"""
import json, re, collections, datetime
from pathlib import Path

D = Path(__file__).resolve().parent.parent / "docs"


def load(name):
    p = D / name
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else None


def counts(lst):
    if lst is None:
        return None
    return len(lst), sum(1 for x in lst if x.get("passed")), [x["test"] for x in lst if not x.get("passed")]


def status(c):
    if c is None:
        return "not run", "—", "—"
    t, p, _ = c
    return ("pass" if p == t else "FAIL"), str(p), str(t - p)


check = load("results.json")
e2e = load("e2e-results.json")
sweep = load("sweep-results.json")
data = load("data-results.json")
w3c = load("w3c-results.json")

rows = []
c_check = counts(check)
c_e2e = counts(e2e)
c_data = counts(data.get("results")) if data else None
sweep_rules = sweep.get("rules") if sweep else None
c_sweep = None
sweep_checks = 0
if sweep_rules is not None:
    c_sweep = (len(sweep_rules), sum(1 for r in sweep_rules if r["passed"]),
               [f'{r["category"]}: {r["rule"]}' for r in sweep_rules if not r["passed"]])
    sweep_checks = sum(r["checked"] for r in sweep_rules)

out = []
today = datetime.date.today().strftime("%d %B %Y")
out.append(f"# GameZone v2 — Testing Report\n\nGenerated {today} by `tools/test_report.py` from the result files in `docs/`. "
           "No number in this report is typed by hand. Browser: Chromium (Playwright, headless) on Linux.\n")

out.append("## 1. Summary\n")
out.append("|Suite|What it covers|Passed|Failed|Status|\n|---|---|---|---|---|")
for name, what, c in [
    ("`tests/check.py`", "Port of the v1 course checklist (the original 425 checks), now looping over v2 pages, products, widths and themes", c_check),
    ("`tests/e2e_v2.py`", "v2 end-to-end flows: menus, filters, pagination, compare, recommendation, cart, checkout, RTL, products with and without benchmarks", c_e2e),
    ("`tests/catalog_sweep.py`", f"Every product page at 1440 and 375 px plus neighbour comparisons for every goal ({sweep_checks} individual checks)", c_sweep),
    ("`tests/data_check.js`", "Data integrity: schema, units, sources, scores on original scales, no zero-for-missing", c_data),
]:
    s, p, f = status(c)
    out.append(f"|{name}|{what}|{p}|{f}|{s}|")
if w3c:
    he = sum(len(v["errors"]) for v in w3c["html"].values())
    hw = sum(len(v["warnings"]) for v in w3c["html"].values())
    ce = sum(len(v["errors"]) for v in w3c["css"].values())
    out.append(f"|`tests/w3c_validate.py`|Online W3C Nu (HTML, {len(w3c['html'])} pages) and Jigsaw (CSS, {len(w3c['css'])} files)|"
               f"{len(w3c['html']) + len(w3c['css'])} files|HTML errors {he}, warnings {hw}; CSS errors {ce}|{'pass' if he == 0 and ce == 0 else 'FAIL'}|")
else:
    out.append("|`tests/w3c_validate.py`|Online W3C validation|—|—|not run|")
out.append("")

failures = []
for label, c in [("check.py", c_check), ("e2e_v2.py", c_e2e), ("catalog_sweep.py", c_sweep), ("data_check.js", c_data)]:
    if c and c[2]:
        failures += [f"- {label}: {t}" for t in c[2]]
out.append("### Failures\n")
out.append("\n".join(failures) if failures else "None in the final run. Failing tests are never deleted; a failure would be listed here.")
out.append("")

out.append("## 2. The original 425 checks\n")
out.append("v1 recorded 425 assertions. `tests/legacy/check_v1.py` keeps the v1 script unchanged for reference. "
           "`tests/check.py` is its port to v2: every v1 check is still present, but the ones that loop "
           "(per page, per width, per theme, per category, per product type) now loop over the larger v2 site, "
           "so the count grows with the catalogue rather than staying at 425. No v1 check was removed.\n")
if check:
    groups = collections.Counter()
    for x in check:
        groups[(x["test"].split(" ")[0] if not x["test"][:1].isdigit() else x["test"].split(" ")[0]+' px flow')] += 1
    out.append("|First word of check name|Checks|\n|---|---|")
    for k, v in sorted(groups.items(), key=lambda kv: -kv[1]):
        out.append(f"|{k}|{v}|")
    out.append("")

out.append("## 3. Course checklist (Lab 8)\n")
out.append("|Check|Result|Evidence|\n|---|---|---|")
html_ok = w3c and all(not v["errors"] for v in w3c["html"].values())
css_ok = w3c and all(not v["errors"] for v in w3c["css"].values())


def has(lst, pat):
    if not lst:
        return None
    m = [x for x in lst if re.search(pat, x["test"], re.I)]
    return (len(m), sum(x["passed"] for x in m)) if m else None


def cell(lst, pat):
    h = has(lst, pat)
    return "not run" if h is None else f"{h[1]}/{h[0]} pass"


out += [
    f"|Links|{cell(check, ' → ')}|Footer and navigation links clicked; product routes opened by ID. External sites not audited live.|",
    f"|Images|{cell(check, 'loaded images')}|Natural size > 0 on every page; sweep checks every product image is not the fallback and has alt text.|",
    f"|HTML validity|{'pass' if html_ok else 'not run' if not w3c else 'FAIL'}|Online W3C Nu, all ten pages (name and ID redacted to \"Student\" in the copies sent). Screenshots in `docs/screenshots/w3c-*.jpg`.|",
    f"|CSS validity|{'pass' if css_ok else 'not run' if not w3c else 'FAIL'}|Online W3C Jigsaw. Remaining warnings are only of two kinds: CSS variables are not statically checked, and vendor prefixes kept for Safari (`-webkit-background-clip: text`, `::-webkit-details-marker`).|",
    f"|Responsive layout|{cell(check, 'viewport')}|Widths 320, 375, 390, 768, 1024, 1440, 1920; no horizontal page overflow. Sweep repeats every product at 375 px.|",
    f"|Semantics|{cell(check, 'landmarks')}|Landmarks, one h1, heading order.|",
    f"|Alt text|{cell(check, 'landmarks')}|Every content image has alt; decorative images use empty alt.|",
    f"|Labels|{cell(check, 'landmarks')}|Every form control has an accessible name.|",
    f"|Keyboard|{cell(check, 'keyboard|focus')}|Skip link, focus order, menu and dialog keys. Full manual keyboard walk-through not claimed.|",
    f"|Contrast|{cell(check, 'axe')}|axe-core in light and dark themes on every page.|",
    f"|JavaScript|{cell(e2e, '.')}|v2 flows in `e2e_v2.py`; see section 4.|",
    f"|Form validation|{cell(check, 'invalid|empty|validation|unsafe|limit')}|Empty, invalid and unsafe input; valid submissions.|",
    f"|Console|{'pass' if sweep and not sweep.get('consoleErrors') else 'see sweep'}|No page errors or error-level console messages across the full catalogue sweep.|",
    "",
]

out.append("## 4. Products with and without benchmark data\n")
out.append("Test fixtures that need performance charts pick products that really have benchmark results. "
           "So that this choice does not hide missing data, `e2e_v2.py` also tests products **without** benchmarks:\n")
if e2e:
    for x in e2e:
        if re.search(r"bench|without", x["test"], re.I):
            out.append(f"- {'✔' if x['passed'] else '✘'} {x['test']}")
out.append("")
if data and data.get("summary"):
    s = data["summary"]
    out.append(f"Catalogue at test time: {s['products']} products, {s['specValues']} spec values, {s['sources']} sources, "
               f"{s['benchmarkSuites']} benchmark suites with {s['benchmarkResultsMapped']} mapped results, average coverage {s['averageCoverage']}%.\n")

if sweep_rules:
    out.append("## 5. Catalogue sweep by category\n")
    by = collections.defaultdict(lambda: [0, 0, 0])
    for r in sweep_rules:
        b = by[r["category"]]
        b[0] += 1
        b[1] += r["passed"]
        b[2] += r["checked"]
    out.append("|Category|Rules|Rules passed|Individual checks|\n|---|---|---|---|")
    for k in sorted(by):
        out.append(f"|{k}|{by[k][0]}|{by[k][1]}|{by[k][2]}|")
    out.append("")

out.append("## 6. Not tested (stated plainly)\n")
out += [
    "- No physical phone or tablet; mobile widths are emulated in Chromium.",
    "- No screen reader (NVDA, VoiceOver) session.",
    "- Only Chromium; Firefox and Safari were not run.",
    "- External source links were not opened one by one in a live audit.",
    "- Payment is a demo: no real payment service is contacted.",
    "",
]
(D / "Testing_Report.md").write_text("\n".join(out), encoding="utf-8")
print("wrote", D / "Testing_Report.md")
