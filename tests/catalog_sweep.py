"""GameZone v2 — full catalogue sweep.

Opens EVERY product page and compares EVERY product with its neighbour in the
same category, for every recommendation goal of that group. Products with
complete data and products with missing data (no benchmark, no score, no
playtime) are all included, so a test fixture can never hide a data gap.

Each rule is reported once per category; the detail lists the failing IDs.

Run from the project root:
  CHROME=/path/to/chrome python3 -I tests/catalog_sweep.py  → docs/sweep-results.json
"""
import os, json, re, threading, http.server
from collections import defaultdict
from pathlib import Path as P
from playwright.sync_api import sync_playwright


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Quiet)
threading.Thread(target=server.serve_forever, daemon=True).start()
HTTP = "http://127.0.0.1:%s/" % server.server_port
OUT = P(os.getenv("SWEEP_RESULTS", "docs/sweep-results.json"))
BAD = re.compile(r"\bNaN\b|\bundefined\b|\bnull\b|\[object|\bInfinity\b(?! Cache)|\{\{|\b(?:nav|err|src|goal|kind|page)\.[a-z]+\b")
fails = defaultdict(list)       # (category, rule) -> [ids]
seen = defaultdict(int)         # (category, rule) -> number checked
errors = []


def rule(cat, name, ok, pid):
    seen[(cat, name)] += 1
    if not ok:
        fails[(cat, name)].append(pid)


with sync_playwright() as w:
    b = w.chromium.launch(executable_path=os.getenv("CHROME"), args=["--disable-gpu"])
    ctx = b.new_context(viewport=dict(width=1440, height=900))
    p = ctx.new_page()
    p.set_default_timeout(8000)
    p.on("pageerror", lambda x: errors.append(str(x)))
    p.on("console", lambda x: errors.append(x.text) if x.type == "error" else None)
    E = p.evaluate

    visits = 0
    def go(url):
        global p, E, visits
        visits += 1
        # Recycle the renderer during long runs while keeping browser storage.
        if visits % 60 == 0:
            size = p.viewport_size
            p.close()
            p = ctx.new_page()
            p.set_viewport_size(size)
            p.on("pageerror", lambda x: errors.append(str(x)))
            p.on("console", lambda x: errors.append(x.text) if x.type == "error" else None)
            E = p.evaluate
            print("Navigation",visits,flush=True)
        p.goto(HTTP + url)
        p.wait_for_selector("#global")

    go("index.html")
    cat_of = E("()=>Object.fromEntries(GZ.products.map(p=>[p.id,p.cat]))")
    by_cat = defaultdict(list)
    for pid, c in cat_of.items():
        by_cat[c].append(pid)
    benched = set(E("()=>(GZ.benchmarks||[]).flatMap(s=>Object.keys(s.results))"))

    # ----------------------------------------------------------- product pages
    for width in (1440, 375):
        p.set_viewport_size(dict(width=width, height=900))
        for pid, cat in cat_of.items():
            go("product.html?id=" + pid)
            main = p.inner_text("main")
            tag = "@%d" % width
            rule(cat, "page renders the product name as h1" + tag, E("(id)=>document.querySelector('main h1') && document.querySelector('main h1').textContent.trim()===GZ.byId(id).name", pid), pid)
            rule(cat, "no NaN/undefined/null/raw keys in text" + tag, not BAD.search(main), pid)
            rule(cat, "no horizontal page overflow" + tag, E("document.documentElement.scrollWidth<=innerWidth+1"), pid)
            if width == 1440:
                p.locator(".gallery img").scroll_into_view_if_needed()
                rule(cat, "image loads (not the fallback) with alt text", E("""()=>{const i=document.querySelector('.gallery img');
                  return i && i.complete && i.naturalWidth>0 && !/missing\\.svg$/.test(i.currentSrc||i.src) && i.alt.trim().length>3}"""), pid)
                rule(cat, "image credit and licence shown", len(p.inner_text(".gallery figcaption").strip()) > 10, pid)
                rule(cat, "coverage meter 0-100 and matches GZ.coverage", E("(id)=>{const m=document.querySelector('.buybox meter, .coverage-box meter');return !!m && +m.value===GZ.coverage(GZ.byId(id)) && m.value>=0 && m.value<=100}", pid), pid)
                rule(cat, "every spec row has a value or 'Not available'", E("()=>[...document.querySelectorAll('main table tbody tr')].every(r=>r.cells[1]&&r.cells[1].textContent.trim().length>0)"), pid)
                rule(cat, "price shown (positive, or 0 only for free-to-play)", E("(id)=>{const q=GZ.byId(id);return GZ.priceOf(q)>0||(q.free===true&&GZ.priceOf(q)===0)}", pid) and len(p.inner_text(".buybox").strip()) > 0, pid)
                if cat == "game":
                    rule(cat, "critic and player score blocks present", p.locator("#revTitle").count() == 1, pid)
                    rule(cat, "playtime block present", p.locator("#ptTitle").count() == 1, pid)
                if cat in ("gpu", "cpu"):
                    if pid in benched:
                        rule(cat, "benchmarked: charts with test conditions", p.locator(".bench").count() >= 1 and p.locator(".bench details").count() >= 1, pid)
                    else:
                        rule(cat, "not benchmarked: explicit 'no measured data' note, no chart", p.locator("#benchNone").count() == 1 and p.locator(".bench").count() == 0, pid)
                if cat == "gpu" and E("(id)=>GZ.byId(id).specs.partnerModel!=null", pid):
                    rule(cat, "partner card section shown separately", "Pictured partner card" in main, pid)

    # -------------------------------------------------------------- compares
    p.set_viewport_size(dict(width=1440, height=900))
    for cat, ids in by_cat.items():
        if len(ids) < 2:
            continue
        group = E("(id)=>GZ.specGroup(GZ.byId(id))", ids[0])
        goals = E("(g)=>GZ.goalsFor(g)", group)
        for i in range(len(ids)):
            a, c = ids[i], ids[(i + 1) % len(ids)]
            go("compare.html?ids=%s,%s" % (a, c))
            rule(cat, "compare loads both products", E("GZ.state.compare.length") == 2, a + "|" + c)
            rule(cat, "compare table present", p.locator("#cmpTable table").count() >= 1, a + "|" + c)
            rule(cat, "compare: no NaN/undefined/raw keys", not BAD.search(p.inner_text("main")), a + "|" + c)
            for g in goals:
                p.select_option("#goal", g)
                pick = p.inner_text("#pick")
                r = E("([a,c,g,grp])=>{const r=GZ.recommend([GZ.byId(a),GZ.byId(c)],g,grp);return {ins:!!r.insufficient,win:r.winner&&r.winner.name,miss:r.skipped.length}}", [a, c, g, group])
                rule(cat, "recommendation is a product name or 'insufficient' (goal %s)" % g, (r["ins"] and not r["win"]) or (r["win"] and r["win"] in pick), a + "|" + c)
                rule(cat, "recommendation text has no NaN/undefined (goal %s)" % g, not BAD.search(pick), a + "|" + c)

    b.close()

results = []
for key in sorted(seen):
    cat, name = key
    results.append(dict(category=cat, rule=name, checked=seen[key], failed=len(fails[key]), passed=not fails[key], **({"ids": fails[key][:30]} if fails[key] else {})))
OUT.write_text(json.dumps(dict(rules=results, consoleErrors=sorted(set(errors))[:50]), indent=2, ensure_ascii=False))
for r in results:
    if not r["passed"]:
        print("FAIL", r["category"], r["rule"], "%d/%d" % (r["failed"], r["checked"]), r.get("ids", [])[:8], flush=True)
print("errors", sorted(set(errors))[:10])
print(len(results), sum(r["passed"] for r in results), "rules;", sum(r["checked"] for r in results), "individual checks")
