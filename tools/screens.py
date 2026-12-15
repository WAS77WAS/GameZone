"""Phone screenshots (390 × 844 viewport, first screen and a half) of the ten pages
for the report → docs/screenshots/mobile-<page>.jpg.  Desktop captures come from tests/check.py.

Run from the project root:  CHROME=/path/to/chrome python3 tools/screens.py
"""
import os, threading, http.server
from pathlib import Path as P
from playwright.sync_api import sync_playwright


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Quiet)
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = "http://127.0.0.1:%d/" % srv.server_port
PAGES = {"index": "index.html", "games": "games.html", "consoles": "consoles.html", "accessories": "accessories.html?cat=gpu",
         "deals": "deals.html", "product": "product.html?id=gpu-rx-9070-xt", "compare": "compare.html?ids=gpu-rx-9070-xt,gpu-rtx-5070-ti",
         "cart": "cart.html", "checkout": "checkout.html", "contact": "contact.html"}
out = P("docs/screenshots/mobile")
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as w:
    b = w.chromium.launch(executable_path=os.getenv("CHROME"))
    ctx = b.new_context(viewport=dict(width=390, height=844), device_scale_factor=2, is_mobile=True, has_touch=True)
    p = ctx.new_page()
    p.goto(BASE + "index.html")
    p.evaluate("()=>{GZ.save('cart',{'game-elden-ring':1,'gpu-rx-9070-xt':1});}")
    for key, url in PAGES.items():
        p.goto(BASE + url)
        p.wait_for_selector("#global")
        p.evaluate("()=>document.querySelectorAll('img[loading=lazy]').forEach(i=>i.loading='eager')")
        p.wait_for_timeout(600)
        p.screenshot(path=str(out / ("mobile-%s.jpg" % key)), type="jpeg", quality=82, clip=dict(x=0, y=0, width=390, height=1260), full_page=True)
        print("mobile", key)
    b.close()
