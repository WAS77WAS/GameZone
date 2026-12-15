"""GameZone v2 — end-to-end tests for the features added in v2.

Covers: mega menu, mobile drawer, grouped search combobox, search results
page, filters stored in the URL, every sort order, list view, brand counts,
product page sections, the full compare page (sections, reorder, save,
history, share), recommendation weights, Arabic/RTL at every width, XSS
through URL parameters, corrupted LocalStorage for every key, the footer
clock/identity, no inline CSS/JS, and offline file:// loading without
network requests.

Run from the project root:
  CHROME=/path/to/chrome python3 -I tests/e2e_v2.py   → docs/e2e-results.json
"""
import os, json, re, threading, http.server
from pathlib import Path as P
from playwright.sync_api import sync_playwright


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Quiet)
threading.Thread(target=server.serve_forever, daemon=True).start()
LOCAL = P.cwd().as_uri() + "/"
HTTP = "http://127.0.0.1:%s/" % server.server_port
PAGES = sorted(x.stem for x in P(".").glob("*.html"))
OUT = P(os.getenv("E2E_RESULTS", "docs/e2e-results.json"))
results, errors = [], []


def check(n, v, detail=None):
    results.append(dict(test=n, passed=bool(v), **({"detail": detail} if detail is not None and not v else {})))
    if not v:
        print("FAIL", n, detail if detail is not None else "", flush=True)
    OUT.write_text(json.dumps(results, indent=2, ensure_ascii=False))


with sync_playwright() as w:
    b = w.chromium.launch(executable_path=os.getenv("CHROME"), args=["--disable-gpu"])

    def page(width=1440, base=HTTP, offline=False):
        ctx = b.new_context(viewport=dict(width=width, height=900))
        if offline:
            ctx.set_offline(True)
        pg = ctx.new_page()
        pg.set_default_timeout(5000)
        pg.on("pageerror", lambda x: errors.append(str(x)))
        pg.on("console", lambda x: errors.append(x.text) if x.type == "error" else None)
        pg.base = base
        return pg

    def go(pg, url):
        pg.goto(pg.base + url)
        pg.wait_for_selector("#global")

    def vis(pg, act):
        pg.locator('[data-act="%s"]:visible' % act).first.click()

    p = page()
    E = p.evaluate
    go(p, "index.html")
    D = E("""()=>{const by=c=>GZ.products.filter(p=>p.cat===c);
      const benched=new Set((GZ.benchmarks||[]).filter(s=>s.group==='gpu').flatMap(s=>Object.keys(s.results||{})));
      const g=by('gpu').filter(p=>benched.has(p.id));
      return {gpu:g.map(p=>p.id), games:by('game').map(p=>p.id), cats:Object.keys(GZ.categories).filter(c=>by(c).length)}}""")

    # ---------------------------------------------------------------- header
    vis(p, "mega")
    check("mega menu opens with aria-expanded", p.locator("#mega").is_visible() and E("document.querySelector('[data-act=mega]').getAttribute('aria-expanded')==='true'"))
    check("mega menu lists every category that has products", all(p.locator('#mega a[href*="cat=%s"], #mega a[href^="games.html"]' % c).count() for c in D["cats"]))
    p.keyboard.press("Escape")
    check("Escape closes the mega menu", not p.locator("#mega").is_visible())
    check("course footer without a student number", "CS3810" in p.inner_text("footer") and not re.search(r"\d{9}", p.inner_text("footer")))
    t1 = p.inner_text("#clock-time")
    p.wait_for_timeout(1300)
    check("footer local date/time is present and ticking", bool(t1.strip()) and p.inner_text("#clock-time") != t1, t1)
    check("footer clock uses a <time datetime>", E("!!document.querySelector('time#clock-time[datetime]')"))

    # ------------------------------------------------------------ search
    p.fill("#global", "rtx")
    p.wait_for_timeout(400)
    check("search suggestions are grouped by category", p.locator("#hits [role=group], #hits .hit-group").count() >= 1)
    check("search combobox announces expanded", E("document.querySelector('#global').getAttribute('aria-expanded')==='true'"))
    p.keyboard.press("ArrowDown")
    check("ArrowDown highlights a suggestion (aria-activedescendant)", E("!!document.querySelector('#global').getAttribute('aria-activedescendant')"))
    p.keyboard.press("Escape")
    check("Escape closes suggestions", E("document.querySelector('#hits').hidden"))
    go(p, "index.html?q=elden#search")
    check("search results page shows the match", "Elden Ring" in p.inner_text("main"))
    go(p, "index.html?q=zzzz-no-match#search")
    check("search results page has an empty state", p.locator("main article").count() == 0 and len(p.inner_text("main")) > 20)

    # --------------------------------------------------------- catalogue
    go(p, "games.html?genre=rpg&sort=priceLow")
    check("filters are read from the URL", p.input_value("#f-genre") == "rpg" and p.input_value("#f-sort") == "priceLow")
    prices = E("[...document.querySelectorAll('main article h3 a')].map(a=>GZ.priceOf(GZ.byId(new URL(a.href).searchParams.get('id'))))")
    check("price low→high sort", prices == sorted(prices) and len(prices) > 1)
    check("genre filter only shows that genre", E("[...document.querySelectorAll('main article h3 a')].every(a=>GZ.byId(new URL(a.href).searchParams.get('id')).genres.includes('rpg'))"))
    p.select_option("#f-platform", "playstation")
    p.wait_for_timeout(400)
    check("changing a filter updates the URL", "platform=playstation" in p.url)
    n_f = E("GZ.applyFilters().length")
    check("result count = filtered total; cards = first batch of 24", str(n_f) in p.inner_text("#count") and p.locator("main article").count() == min(24, n_f))
    vis(p, "resetFilters")
    p.wait_for_timeout(300)
    check("reset clears every filter", "genre=" not in p.url and E("GZ.applyFilters().length") == len(D["games"]) and str(len(D["games"])) in p.inner_text("#count"))
    # Pagination: "Show more" reveals the next batch, moves focus to it, and finally shows every product.
    check("long list starts with 24 cards and a 'Show more' button", p.locator("main article").count() == min(24, len(D["games"])) and (len(D["games"]) <= 24 or p.locator("[data-act=more]").count() == 1))
    clicks = 0
    while p.locator("[data-act=more]").count() and clicks < 20:
        p.locator("[data-act=more]").click()
        clicks += 1
        if clicks == 1:
            check("'Show more' moves focus to the first new product", E("document.activeElement && document.activeElement.closest('article') === document.querySelectorAll('main article')[24]"))
    check("'Show more' eventually shows every product, then disappears", p.locator("main article").count() == len(D["games"]) and p.locator("[data-act=more]").count() == 0)
    p.select_option("#f-sort", "name")
    p.wait_for_timeout(300)
    check("changing a filter or sort goes back to the first batch", p.locator("main article").count() == min(24, len(D["games"])))
    p.select_option("#f-sort", "featured")
    for key, js in [("name", "(a,b)=>a.name.localeCompare(b.name)<=0"), ("newest", "(a,b)=>String(a.specs.released||a.released||'')>=String(b.specs.released||b.released||'')"),
                    ("priceHigh", "(a,b)=>GZ.priceOf(a)>=GZ.priceOf(b)"), ("discount", "(a,b)=>GZ.offOf(a)>=GZ.offOf(b)")]:
        p.select_option("#f-sort", key)
        p.wait_for_timeout(300)
        ok = E("(cmp)=>{const f=eval(cmp);const l=[...document.querySelectorAll('main article h3 a')].map(a=>GZ.byId(new URL(a.href).searchParams.get('id')));return l.every((x,i)=>!i||f(l[i-1],x))}", js)
        check("sort: " + key, ok)
    p.click("[data-act=view][data-id=list]")
    check("list view toggle", p.locator(".grid.as-list").count() == 1)
    p.reload()
    p.wait_for_selector("#global")
    check("view choice persists", p.locator(".grid.as-list").count() == 1)
    p.click("[data-act=view][data-id=grid]")
    go(p, "accessories.html?cat=gpu")
    brands = E("[...document.querySelectorAll('input[name=brand], [data-filter=brand]')].length")
    check("brand filter checkboxes exist for GPUs", brands >= 1)
    if brands:
        first = p.locator("[data-filter=brand]").first
        first.check()
        p.wait_for_timeout(400)
        brand = first.get_attribute("value")
        check("brand filter keeps only that brand", E("(b)=>[...document.querySelectorAll('main article h3 a')].every(a=>GZ.byId(new URL(a.href).searchParams.get('id')).brand===b)", brand))

    # ------------------------------------------------------- product page
    for pid in D["gpu"][:1] + D["games"][:1]:
        go(p, "product.html?id=" + pid)
        check(pid + ": spec sections rendered as tables", p.locator("main table").count() >= 1)
        check(pid + ": sources listed with links", p.locator("main .sources a[href^=http]").count() >= 1)
        check(pid + ": image credit/licence shown", len(p.inner_text(".gallery figcaption, .gallery").strip()) > 0)
        check(pid + ": coverage meter equals computed coverage", E("()=>+document.querySelector('.buybox meter, .coverage-box meter').value===GZ.coverage(GZ.byId(GZ.params.get('id')))"))
        check(pid + ": breadcrumbs", p.locator("nav[aria-label] ol li, .crumbs li").count() >= 3)
    go(p, "product.html?id=" + D["gpu"][0])
    check("GPU page shows benchmark charts with conditions", p.locator(".bench").count() >= 1 and p.locator(".bench details").count() >= 1)

    # ------------------------------------- products WITHOUT benchmark data
    # The fixtures above use benchmarked GPUs; these checks make sure the
    # missing-data path is still exercised and never hidden by that choice.
    gaps = E("""()=>{const b=new Set((GZ.benchmarks||[]).flatMap(s=>Object.keys(s.results)));
      const pick=c=>GZ.products.filter(p=>p.cat===c);
      return {gpuNo:pick('gpu').filter(p=>!b.has(p.id)).map(p=>p.id), cpuNo:pick('cpu').filter(p=>!b.has(p.id)).map(p=>p.id),
              gpuYes:pick('gpu').filter(p=>b.has(p.id)).map(p=>p.id), cpuYes:pick('cpu').filter(p=>b.has(p.id)).map(p=>p.id)}}""")
    print("benchmark coverage:", {k: len(v) for k, v in gaps.items()}, flush=True)
    for grp in ["gpu", "cpu"]:
        no, yes = gaps[grp + "No"], gaps[grp + "Yes"]
        if no:
            go(p, "product.html?id=" + no[0])
            txt = p.inner_text("main")
            check(grp + " without benchmarks: product page says no measured data", p.locator("#benchNone").count() == 1 and p.locator(".bench").count() == 0)
            check(grp + " without benchmarks: no NaN/undefined on page", not re.search(r"\bNaN\b|undefined|\bnull\b", txt))
        if no and yes:
            go(p, "compare.html?ids=%s,%s" % (yes[0], no[0]))
            check(grp + " benchmarked vs not: no shared suite, so no chart and an explicit note", p.locator("#cmpPerf .bench").count() == 0 and "perfTitle" in p.content())
            p.select_option("#goal", "performance")
            r = E("(ids)=>{const r=GZ.recommend(ids.map(GZ.byId),'performance',%r);return {ins:!!r.insufficient,skipBench:r.skipped.some(x=>x.c.type==='bench'),useBench:r.used.some(x=>x.c.type==='bench')}}" % grp, [yes[0], no[0]])
            check(grp + " benchmarked vs not: benchmark criteria skipped, never scored as zero", r["skipBench"] and not r["useBench"], r)
            check(grp + " benchmarked vs not: explanation lists the skipped criteria or says data is insufficient", len(p.inner_text("#pick")) > 20 and not re.search(r"NaN|undefined", p.inner_text("#pick")))
        if len(no) >= 2:
            go(p, "compare.html?ids=%s,%s" % (no[0], no[1]))
            check(grp + " two un-benchmarked: performance section says no shared suite", p.locator("#cmpPerf .bench").count() == 0)
        if len(yes) >= 2:
            go(p, "compare.html?ids=%s,%s" % (yes[0], yes[1]))
            check(grp + " two benchmarked: shared-suite charts rendered", p.locator("#cmpPerf .bench").count() >= 1)

    # -------------------------------------------------------- compare page
    a, c = D["gpu"][0], D["gpu"][1]
    go(p, "compare.html?ids=%s,%s" % (a, c))
    for sec in ["kdTitle", "perfTitle", "tblTitle", "pcTitle", "valTitle", "recoTitle", "srcsTitle"]:
        check("compare GPU section #" + sec, p.locator("#" + sec).count() == 1)
    check("performance uses one suite at a time (conditions shown)", p.locator("#cmpPerf details, #cmpPerf .cond").count() >= 1)
    vis(p, "moveRight")
    check("reorder: move right", E("GZ.state.compare.join()") == c + "," + a)
    vis(p, "saveCmp")
    check("save comparison", E("GZ.state.savedCompares.length") >= 1)
    go(p, "compare.html")
    check("saved comparisons listed", p.locator("[data-act=delSaved]").count() >= 1)
    vis(p, "delSaved")
    check("delete saved comparison", E("GZ.state.savedCompares.length") == 0)
    rng = p.locator("#pick").inner_text()
    sliders = p.locator("input[type=range][data-weight]")
    if sliders.count() >= 2:
        before = p.locator("#pick").inner_text()
        sliders.nth(0).evaluate("e=>{e.value='0';e.dispatchEvent(new Event('input',{bubbles:true}))}")
        p.wait_for_timeout(300)
        check("recommendation weights are adjustable (weight 0 changes the explanation)", p.locator("#pick").inner_text() != before and p.locator("output[for=w-0]").text_content() == "0")
    check("recommendation explains why", len(rng) > 30)
    vis(p, "share")
    check("share link contains ids in order", ("ids=" + c + "," + a) in p.input_value("#copy") or ("ids=" + c + "%2C" + a) in p.input_value("#copy"))
    if len(D["games"]) >= 2:
        go(p, "compare.html?ids=%s,%s" % (D["games"][0], D["games"][1]))
        check("game comparison has critic and player sections", "Metacritic" in p.inner_text("#cmpTable"))
        check("critic scores keep original scales (/100, /10)", "/100" in p.inner_text("#cmpTable"))

    # ------------------------------------------------ Arabic / RTL widths
    E("GZ.save('lang','ar')")
    for name in PAGES:
        for width in [320, 768, 1440]:
            q = page(width)
            go(q, "index.html")
            q.evaluate("GZ.save('lang','ar');GZ.save('compare',%s)" % json.dumps([a, c]))
            go(q, name + ".html" + ("?id=" + a if name == "product" else ""))
            ok = q.evaluate("document.documentElement.dir==='rtl'&&document.documentElement.lang==='ar'&&document.documentElement.scrollWidth<=innerWidth")
            check("Arabic RTL %s @%d (no overflow)" % (name, width), ok)
            if width == 1440:
                keys = q.evaluate("()=>{const ks=new Set(Object.keys(GZ._dict));return [...document.querySelectorAll('main *, header *, footer *')].filter(e=>e.children.length===0&&ks.has(e.textContent.trim())).map(e=>e.textContent.trim()).slice(0,5)}")
                check("Arabic %s: no raw translation keys visible" % name, not keys, keys)
            q.context.close()

    # --------------------------------------------------------------- XSS
    payload = '"><img src=x onerror="window.__x=1"><script>window.__x=1</script>'
    from urllib.parse import quote
    for url in ["index.html?q=%s#search" % quote(payload), "product.html?id=%s" % quote(payload), "compare.html?ids=%s" % quote(payload),
                "games.html?q=%s&brand=%s" % (quote(payload), quote(payload)), "accessories.html?cat=%s&sub=%s" % (quote(payload), quote(payload))]:
        q = page()
        q.goto(HTTP + url)
        q.wait_for_selector("#global")
        q.fill("#global", payload)
        q.wait_for_timeout(400)
        check("XSS blocked: " + url.split("?")[0], q.evaluate("!window.__x&&!document.querySelector('main img[src=x], #hits img[src=x]')"))
        q.context.close()

    # ---------------------------------------------- corrupted LocalStorage
    for key in ["cart", "wish", "compare", "recent", "orders", "savedCompares", "compareHistory", "lang", "theme", "coupon", "view", "end", "express"]:
        q = page()
        go(q, "index.html")
        q.evaluate("(k)=>{localStorage.setItem('gz.'+k,'{broken');}", key)
        before = len(errors)
        for name in ["index", "cart", "compare", "deals"]:
            go(q, name + ".html")
        check("corrupted gz.%s does not break the site" % key, len(errors) == before and q.locator("main h1").count() == 1, errors[before:before + 2])
        q.context.close()

    # ----------------------------------------------- no inline CSS / JS
    for name in PAGES:
        src = P(name + ".html").read_text(encoding="utf-8")
        check(name + ".html source has no inline style/script/handlers", not re.search(r"<style|style=|<script>(?!\s*</script>)|\son[a-z]+=", src))
    q = page()
    for name in PAGES:
        go(q, name + ".html")
        bad = q.evaluate("[...document.querySelectorAll('*')].filter(e=>e.hasAttribute('style')||[...e.attributes].some(a=>/^on/.test(a.name))).map(e=>e.tagName).slice(0,3)")
        check(name + " rendered DOM has no style= or on*= attributes", not bad, bad)
    q.context.close()

    # ------------------------------------------- offline file:// network
    q = page(base=LOCAL, offline=True)
    ext = []
    q.on("request", lambda r: ext.append(r.url) if r.url.startswith("http") else None)
    for name in PAGES:
        go(q, name + ".html" + ("?id=" + a if name == "product" else ""))
    check("file:// pages load fully offline with zero network requests", not ext, ext[:3])
    q.context.close()

    check("no console errors or page exceptions during e2e", not errors, errors[:5])
    print(len(results), sum(r["passed"] for r in results), flush=True)
