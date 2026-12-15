"""GameZone v2 — port of the original v1 suite (tests/legacy/check_v1.py).

Every v1 scenario is kept with the same intent and (where possible) the same
test name. What changed is only HOW the page is addressed:
  * numeric product ids (1..102)  -> real product ids chosen from the data
  * v1 globals (cart, cmp, items(), totals(), delta, by, price, slide, page)
    -> GZ.state.cart, GZ.state.compare, GZ.cartItems(), GZ.totals(),
       GZ.engine.delta, GZ.byId, GZ.priceOf, GZ.homeUI.slide, GZ.page
  * v1 selectors (#query, #platform, #kind, #limit, #sort, .split, #clock,
    fold) -> #f-query, #f-platform, #f-genre, #f-max, #f-sort, .buybox,
    #dealClock, collapseAll/expandAll
  * "every product page" now loops over every real product (not 102 fakes)
  * lazy images are switched to eager before the image check, because the
    v1 check required every <img> to be loaded.
The mapping is documented in docs/Testing_Report.md.

Run from the project root:
  CHROME=/path/to/chrome AXE=/path/to/axe.min.js VNU=/path/to/vnu.jar python3 -I tests/check.py
Writes docs/results.json and docs/validation.txt.
"""
import os, json, threading, http.server, tempfile, subprocess
from pathlib import Path as P
from playwright.sync_api import sync_playwright


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Quiet)
threading.Thread(target=server.serve_forever, daemon=True).start()
local = P.cwd().as_uri() + "/"
http = "http://127.0.0.1:%s/" % server.server_port
pages = sorted(x.stem for x in P(".").glob("*.html"))
shots = P("docs/screenshots/desktop")
shots.mkdir(parents=True, exist_ok=True)
results = []
errors = []
OUT = P(os.getenv("RESULTS", "docs/results.json"))


def check(n, v, detail=None):
    results.append(dict(test=n, passed=bool(v), **({"detail": detail} if detail and not v else {})))
    if not v:
        print("FAIL", n, detail or "", flush=True)
    OUT.write_text(json.dumps(results, indent=2, ensure_ascii=False))


def go(s):
    p.goto(base + s)
    p.wait_for_selector("#global")


def click(a):
    p.locator('[data-act="' + a + '"]:visible').first.click()


def shot(n):
    p.screenshot(path=str(shots / (n + ".jpg")), type="jpeg", quality=86)


def settle():
    p.wait_for_timeout(350)  # filters / search are debounced


def new(width):
    global p, E, F
    p = b.new_page(viewport=dict(width=width, height=960))
    p.set_default_timeout(5000)
    p.on("pageerror", lambda x: errors.append(str(x)))
    p.on("console", lambda x: errors.append(x.text) if x.type == "error" else None)
    E = p.evaluate
    F = p.fill


def eager():
    E("""async()=>{document.querySelectorAll('img[loading=lazy]').forEach(i=>i.loading='eager');
        await Promise.all([...document.images].map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r})));}""")


with sync_playwright() as w, tempfile.TemporaryDirectory() as tmp:
    b = w.chromium.launch(executable_path=os.getenv("CHROME"), args=["--disable-gpu"])
    print(b.version, flush=True)
    base = http
    new(1440)
    go("index.html")
    # Fixed test data taken from the real catalogue (first products of each kind).
    D = E("""()=>{const by=c=>GZ.products.filter(p=>p.cat===c);
      const games=by('game'), cons=by('console');
      // GPUs measured in the same benchmark suite, so the performance goal has data.
      const benched=new Set((GZ.benchmarks||[]).filter(s=>s.group==='gpu').flatMap(s=>Object.keys(s.results||{})));
      const gpus=by('gpu').filter(p=>benched.has(p.id)).concat(by('gpu'));
      const cats=[...new Set(GZ.products.map(p=>p.cat))].filter(c=>by(c).length>=2);
      const soldOut=GZ.products.find(p=>p.stock<=0);
      return {G1:'game-elden-ring',G2:'game-cyberpunk-2077',G3:games[2].id,G4:games[3].id,
        GPU1:gpus[0].id,GPU2:gpus[1].id,C1:cons[0].id,ids:GZ.products.map(p=>p.id),cats,
        soldOut:soldOut&&soldOut.id, pairs:cats.map(c=>[c,by(c)[0].id,by(c)[1].id])};}""")
    G1, G2, GPU1, GPU2, C1 = D["G1"], D["G2"], D["GPU1"], D["GPU2"], D["C1"]
    E("([a,b])=>{GZ.save('cart',{[a]:2,[b]:1});GZ.save('compare',[%r,%r]);GZ.save('wish',[a])}" % (GPU1, GPU2), [G1, C1])

    QUICK = os.getenv("QUICK") == "1"  # developer shortcut: skip the per-page and per-product loops
    for name in ([] if QUICK else pages):
        go(name + ".html" + ("?id=" + GPU1 if name == "product" else ""))
        eager()
        shot(name)
        P(tmp, name + ".html").write_text(p.content())
        check(name + " landmarks, heading sequence, alt, labels and loaded images", E("""['header','nav','main','footer','h1'].every(s=>document.querySelector(s))&&[...document.images].every(x=>x.naturalWidth&&x.hasAttribute('alt'))&&[...document.querySelectorAll('input,textarea,select')].every(x=>x.labels.length||x.ariaLabel||x.getAttribute('aria-label'))&&[...document.querySelectorAll('h1,h2,h3')].every((x,i,a)=>i?+x.tagName[1]<=+a[i-1].tagName[1]+1:x.tagName==='H1')"""))
        p.add_script_tag(path=os.environ["AXE"])
        for theme in ["dark", "light"]:
            if theme == "light":
                click("theme")
            p.wait_for_timeout(300)
            issues = E("async()=> (await axe.run()).violations.map(x=>[x.id,x.nodes.length,x.nodes[0].target])")
            check(name + " axe " + theme, not issues, issues)
        click("theme")
        for width in [320, 375, 390, 768, 1024, 1440, 1920]:
            p.set_viewport_size(dict(width=width, height=960))
            p.wait_for_timeout(60)
            check(name + " viewport " + str(width), E("document.documentElement.scrollWidth<=innerWidth"))
            if width == 320 and name == "compare":
                shot("mobile")
        p.set_viewport_size(dict(width=1440, height=960))
        for target in pages:
            p.locator('footer nav a[href^="' + target + '.html"]').first.click()
            p.wait_for_selector("#global")
            check(name + " → " + target, p.url.split("?")[0].endswith("/" + target + ".html") and E("GZ.page") == target)
            go(name + ".html" + ("?id=" + GPU1 if name == "product" else ""))
    print("links complete", flush=True)

    logs = []
    css = sorted(P("css").glob("*.css"))
    for n, files in ([] if QUICK else [("HTML source", list(P(".").glob("*.html"))), ("HTML rendered", list(P(tmp).glob("*.html"))), ("CSS", css)]):
        r = subprocess.run(["java", "-jar", os.environ["VNU"], "--also-check-css", *map(str, files)], capture_output=True, text=True)
        check(n + " Nu checker", r.returncode == 0, (r.stderr + r.stdout)[:400])
        logs.append(n + " / " + str(len(files)) + " files / exit " + str(r.returncode) + "\n" + (r.stderr + r.stdout or "No diagnostics."))
    if not QUICK:
        P(os.getenv("VALIDATION", "docs/validation.txt")).write_text("\n".join(logs))
    print(str(logs)[:600], flush=True)

    for pid in ([] if QUICK else D["ids"]):
        p.goto(base + "product.html?id=" + pid)
        check("Product " + pid, E("()=>{const h=document.querySelector('main h1'),i=document.querySelector('main .gallery img');return h&&h.textContent===GZ.byId(GZ.params.get('id')).name&&i&&i.complete&&i.naturalWidth>0}"))
    p.close()

    for base, width in [(local, 1440), (http, 320)]:
        new(width)
        prefix = str(width) + " "
        if base == local:
            p.context.set_offline(True)
        go("index.html")
        p.keyboard.press("Tab")
        p.keyboard.press("Enter")
        check(prefix + "keyboard skip", E("document.activeElement.id==='main'"))
        click("next")
        check(prefix + "spotlight", E("GZ.homeUI.slide===1"))
        F("#global", "Elden")
        settle()
        check(prefix + "global search", p.locator("#hits a[id^=hit-]").count() == 1)
        go("games.html")
        if width == 320:
            click("filters")  # on phones the filters live in a slide-in panel
        F("#f-query", "Elden")
        settle()
        p.select_option("#f-platform", "pc")
        settle()
        p.select_option("#f-genre", "rpg")
        settle()
        if width == 320:
            p.keyboard.press("Escape")
        check(prefix + "filters", p.locator("main article").count() == 1)
        p.locator("main article h3 a").first.click()
        p.wait_for_selector(".buybox")
        p.locator(".buybox [data-act=wish]").click()
        p.locator(".buybox [data-act=add]").click()
        for i in [C1, GPU1]:
            go("product.html?id=" + i)
            p.locator(".buybox [data-act=add]").click()
        go("cart.html")
        check(prefix + "persistent mixed basket", E("GZ.cartItems().length===3&&GZ.state.wish[0]===%r" % G1))
        for v in ["-1", "999", "2"]:
            f = p.locator('[data-qty="%s"]' % G1)
            f.fill(v)
            f.press("Tab")
            settle()
            check(prefix + "quantity " + v, E("GZ.state.cart[%r]" % G1) == (2 if v == "2" else 1))
        F("#code", "bad")
        click("apply")
        check(prefix + "reject coupon", bool(p.inner_text("#codeError").strip()))
        F("#code", "ZONE10")
        click("apply")
        net = sum(E("GZ.cartItems().map(p=>GZ.priceOf(p)*GZ.state.cart[p.id])"))
        due = net - (net + 5) // 10
        check(prefix + "discount tax shipping", E("GZ.totals().total") == due + (due * 15 + 50) // 100 + 2000)
        p.locator('main a[href="checkout.html"]').first.click()
        p.wait_for_selector("#orderForm")
        p.click("#orderForm button[type=submit]")
        check(prefix + "empty focus", E("document.activeElement.id==='fullname'"))
        F("#email", "bad")
        F("#phone", "123")
        F("#postal", "123")
        p.click("#orderForm button[type=submit]")
        check(prefix + "invalid fields", p.locator("[aria-invalid=true]").count() == 7)
        if width == 1440:
            shot("errors")
        for k, v in dict(fullname="Demo Student", email="demo@example.org", phone="0500000000", city="جدة", address="Demo Street 42", postal="22222").items():
            F("#" + k, v)
        p.select_option("#shipping", "express")
        p.select_option("#payment", "simulation")
        E("let formNode=document.querySelector('#orderForm');formNode.requestSubmit();formNode.requestSubmit()")
        p.reload()
        p.wait_for_selector("#global")
        check(prefix + "one order, empty cart, no personal fields", E("GZ.state.orders.length===1&&GZ.cartItems().length===0&&!JSON.stringify(localStorage).includes('example.org')"))
        go("cart.html#saved")
        check(prefix + "wishlist", p.locator("main article").count() == 1)
        p.once("dialog", lambda d: d.accept())
        click("emptyWish")
        check(prefix + "clear wishlist", E("!GZ.state.wish.length"))
        go("contact.html")
        F("#fullname", "Demo Student")
        F("#email", "demo@example.org")
        F("#subject", "Test")
        F("#message", "<script>alert(1)</script>")
        p.click("#contactForm button[type=submit]")
        check(prefix + "reject markup", E("document.activeElement.id==='message'"))
        F("#message", "A valid demo message")
        p.click("#contactForm button[type=submit]")
        check(prefix + "local contact", bool(p.inner_text("#feedback").strip()))
        go("product.html?id=oops")
        check(prefix + "bad product", "unavailable" in p.inner_text("main"))
        # v1 compared one fixed pair per category; v2 does it for every category present.
        for cat, a, c in D["pairs"]:
            go("compare.html?ids=%s,%s" % (a, c))
            key = E("(c)=>{const g=GZ.specGroupOf[c]||'accessory';const ps=GZ.state.compare.map(GZ.byId);const all=GZ.specs[g].flatMap(s=>s.fields);const f=all.find(f=>f.key!=='released'&&ps.every(p=>p.specs[f.key]!=null))||all[0];return GZ.L(f)}", cat)
            check(prefix + "compare " + cat, key in p.inner_text("#cmpTable") and E("GZ.state.compare.length") == 2, key)
        go("compare.html?ids=%s,%s,bad,%s" % (G1, G1, G2))
        check(prefix + "invalid and duplicate IDs", E("GZ.state.compare.join()") == G1 + "," + G2)
        check(prefix + "missing, percent, zero baseline", "Not available" in p.inner_text("#cmpTable") and E("GZ.engine.delta(32,16)==='+16 (100%)'&&GZ.engine.delta(3,0)==='+3'"))
        p.check("#diff")
        check(prefix + "differences", "Open world" not in p.inner_text("#cmpTable"))
        p.uncheck("#diff")
        p.locator('[data-act="replace"]').first.click()
        F("#find", "PS5 Pro")
        settle()
        click("insert")
        check(prefix + "mixed general only", E("GZ.state.compare.join()") == "console-ps5-pro," + G2 and "Playtime" not in p.inner_text("#cmpTable"))
        p.locator('[data-act="remove"]').first.click()
        F("#find", "Elden")
        settle()
        click("insert")
        p.locator("[data-act=move]").last.click()
        click("share")
        u = p.input_value("#copy")
        p.goto(u)
        p.wait_for_selector("#global")
        check(prefix + "shared order", E("GZ.state.compare.join()") == G1 + "," + G2)
        go("compare.html")
        check(prefix + "restore comparison", E("GZ.state.compare.length===2"))
        # Recommendation: the expected winner is computed from the same data.
        p.select_option("#goal", "story")
        exp = E("()=>{const r=GZ.recommend(GZ.state.compare.map(GZ.byId),'story','game');return r.winner?r.winner.name:'INSUFFICIENT'}")
        check(prefix + "recommendation", exp != "INSUFFICIENT" and exp in p.inner_text("#pick"), exp)
        go("games.html")
        if width == 320:
            click("filters")
        F("#f-max", "0")
        settle()
        free = E("GZ.products.filter(p=>p.cat==='game'&&GZ.priceOf(p)===0).length")
        check(prefix + "free game filter", free > 0 and p.locator("main article").count() == free)
        F("#f-max", "")
        settle()
        if width == 320:
            p.keyboard.press("Escape")
        p.select_option("#f-sort", "priceHigh")
        settle()
        check(prefix + "price sort", E("Array.from(document.querySelectorAll('main article h3 a'),x=>GZ.priceOf(GZ.byId(new URL(x.href).searchParams.get('id')))).every((x,i,a)=>!i||x<=a[i-1])"))
        go("deals.html")
        p.select_option("#f-sort", "discount")
        settle()
        top = E("Math.max(...GZ.products.map(GZ.offOf))")
        check(prefix + "sale sort and countdown", (str(top) + "%") in p.locator("main article").first.inner_text() and ":" in p.inner_text("#dealClock"))
        if D["soldOut"]:
            go("product.html?id=" + D["soldOut"])
            check(prefix + "sold out", not p.locator(".buybox [data-act=add]:not([disabled])").count() and "Sold out" in p.inner_text(".buybox"))
        go("compare.html")
        click("clear")
        go("product.html?id=" + G1)
        p.locator(".buybox [data-act=compare]").click()
        go("compare.html")
        p.wait_for_selector("#candidate")
        check(prefix + "card comparison", E("GZ.state.compare.join()") == G1)
        E("GZ.insertCompare(%r)" % G1)
        check(prefix + "reject duplicate button", E("GZ.state.compare.length===1"))
        p.select_option("#candidate", G2)
        click("insert")
        p.select_option("#group", "playtime")
        check(prefix + "group filter", "GameSpot" not in p.inner_text("#cmpTable") and "Completionist" in p.inner_text("#cmpTable"))
        click("collapseAll")
        check(prefix + "collapse", "Completionist" not in p.inner_text("#cmpTable"))
        click("expandAll")
        click("clear")
        go("product.html?id=" + C1)
        p.locator(".buybox [data-act=add]").click()
        go("cart.html")
        click("delete")
        check(prefix + "delete cart item", E("GZ.cartItems().length===0"))
        if width == 320:
            click("menu")
            check(prefix + "mobile menu", p.locator("#drawer").is_visible())
            p.keyboard.press("Escape")
        go("compare.html?ids=%s,%s" % (GPU1, GPU2))
        p.select_option("#goal", "performance")
        exp = E("()=>{const r=GZ.recommend(GZ.state.compare.map(GZ.byId),'performance','gpu');return r.winner?r.winner.name:'INSUFFICIENT'}")
        check(prefix + "same suite GPU recommendation", exp != "INSUFFICIENT" and exp in p.inner_text("#pick"), exp)
        check(prefix + "no unsupported winner", E("GZ.recommend(GZ.state.compare.map(GZ.byId),'battery','gpu').insufficient===true"))
        go("compare.html?ids=%s,%s" % (G1, G2))
        go("compare.html?ids=%s,%s" % (GPU1, GPU2))
        if width == 1440 and p.locator("#cmpPerf").count():
            p.locator("#cmpPerf").screenshot(path=str(shots / "benchmarks.jpg"), type="jpeg", quality=86)
        check(prefix + "zero missing result", E("GZ.engine.delta(null,5)===''"))
        if D["soldOut"]:
            go("product.html?id=" + D["soldOut"])
            check(prefix + "related available alongside sold out", p.locator("main article [data-act=add]").count() > 0)
        go("compare.html?ids=%s,%s" % (G1, G2))
        p.select_option("#candidate", D["G3"])
        click("insert")
        E("GZ.insertCompare(%r)" % D["G4"])
        check(prefix + "three item cap", E("GZ.state.compare.join()") == ",".join([G1, G2, D["G3"]]))
        go("cart.html")
        check(prefix + "empty cart message", "empty" in p.inner_text("main"))
        go("checkout.html")
        check(prefix + "empty checkout blocked", not p.locator("#orderForm").count())
        go("games.html")
        if width == 320:
            click("filters")
        F("#f-query", "no-matching-title")
        settle()
        check(prefix + "empty results", not p.locator("main article").count())
        go("contact.html")
        p.focus("#fullname")
        p.keyboard.press("Tab")
        check(prefix + "keyboard field order", E("document.activeElement.id==='email'"))
        go("compare.html?ids=%s,%s" % (G1, G2))
        click("lang")
        click("theme")
        p.reload()
        p.wait_for_selector("#global")
        check(prefix + "persist RTL and theme", E("GZ.state.lang==='ar'&&GZ.state.theme==='light'&&document.documentElement.dir==='rtl'&&document.documentElement.scrollWidth<=innerWidth"))
        click("clear")
        check(prefix + "clear comparison", E("!GZ.state.compare.length"))
        E("localStorage.setItem('gz.cart','{');GZ.save('end',1)")
        go("deals.html")
        check(prefix + "corruption and expiry", E("!GZ.cartItems().length&&!document.querySelectorAll('main article').length"))
        p.close()
    print("errors", errors[:5])
    check("Browser console and page exceptions", not errors, errors[:5])
    print(len(results), sum(x["passed"] for x in results))
