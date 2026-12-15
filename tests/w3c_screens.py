"""Screenshots of the official W3C validators' result pages (evidence for the report).

Submits index.html (student name/ID replaced by placeholder text, as in
w3c_validate.py) to https://validator.w3.org/nu/ and every CSS file to
https://jigsaw.w3.org/css-validator/ through their own input forms, then saves
the result pages to docs/screenshots/w3c-*.jpg.

Run from the project root:  CHROME=/path/to/chrome python3 -I tests/w3c_screens.py
"""
import os
from pathlib import Path as P
from playwright.sync_api import sync_playwright

PRIVATE = ["GameZone Team", "فريق المشروع", "REDACTED"]
shots = P("docs/screenshots")
shots.mkdir(parents=True, exist_ok=True)

with sync_playwright() as w:
    b = w.chromium.launch(executable_path=os.getenv("CHROME"))
    p = b.new_page(viewport=dict(width=1200, height=900), device_scale_factor=1)
    p.set_default_timeout(90000)
    for name in ["index.html", "product.html", "compare.html"]:
        html = P(name).read_text(encoding="utf-8")
        for s in PRIVATE:
            html = html.replace(s, "Student")
        p.goto("https://validator.w3.org/nu/#textarea")
        p.wait_for_selector("#doc")
        p.evaluate("(v)=>{document.querySelector('#doc').value=v}", html)
        p.click("#submit")
        p.wait_for_selector("#results")
        p.screenshot(path=str(shots / ("w3c-html-" + name.replace(".html", "") + ".jpg")), type="jpeg", quality=80, clip=dict(x=0, y=0, width=1200, height=900))
        print("html", name, p.inner_text("#results")[:120].replace("\n", " "))
    css = "\n\n".join("/* ---- %s ---- */\n%s" % (f.name, f.read_text(encoding="utf-8")) for f in sorted(P("css").glob("*.css")))
    p.goto("https://jigsaw.w3.org/css-validator/#validate_by_input")
    area = p.locator("textarea[name=text]")
    area.wait_for(state="attached")
    p.evaluate("(v)=>{document.querySelector('textarea[name=text]').value=v}", css)
    p.evaluate("()=>document.querySelector('textarea[name=text]').form.submit()")
    p.wait_for_load_state("load")
    p.screenshot(path=str(shots / "w3c-css.jpg"), type="jpeg", quality=80, clip=dict(x=0, y=0, width=1200, height=900))
    print("css", p.inner_text("body")[:300].replace("\n", " "))
    b.close()
