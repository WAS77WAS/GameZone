"""Development helper: writes the ten HTML page shells (run once; the HTML
files are plain, editable HTML and do not need this script to work)."""
import pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGES = [
    ("index", "Home", "GameZone — gaming store and technical comparison platform: real games, consoles and PC hardware with sourced specifications, benchmarks and reviews."),
    ("games", "Games", "Browse real video games with critic scores, playtime and PC requirements."),
    ("consoles", "Consoles", "Gaming consoles and handheld gaming PCs with detailed specifications."),
    ("accessories", "Hardware & Accessories", "Graphics cards, processors, monitors and gaming accessories with official specs."),
    ("deals", "Deals", "Demo discounts on games, consoles and hardware."),
    ("product", "Product details", "Product specifications, reviews, measured performance and sources."),
    ("compare", "Compare", "Compare two or three products side by side with charts, benchmarks and recommendations."),
    ("cart", "Cart & Wishlist", "Your shopping cart and wishlist."),
    ("checkout", "Checkout", "Demo checkout with input validation. No real payment."),
    ("contact", "About & Contact", "About GameZone, frequently asked questions and contact form."),
]
SCRIPTS = ["js/data/specs.js", "js/data/taxonomy.js", "js/core.js", "js/data/products-games.js", "js/data/products-consoles.js",
           "js/data/products-pc.js", "js/data/products-displays.js", "js/data/products-accessories.js", "js/data/benchmarks.js",
           "js/i18n.js", "js/ui.js", "js/compare-engine.js", "js/recommend.js",
           "js/pages/home.js", "js/pages/catalog.js", "js/pages/product.js", "js/pages/compare.js", "js/pages/shop.js", "js/app.js"]
STYLES = ["css/base.css", "css/layout.css", "css/components.css", "css/pages.css"]

queries = {"product":"?id=game-elden-ring","compare":"?ids=game-elden-ring,game-cyberpunk-2077"}
def nav(current, label):
    links = "\n".join(
        f'          <li><a href="{k}.html{queries.get(k, "")}"{" aria-current=\"page\"" if k == current else ""}>{t}</a></li>' for k, t, _ in PAGES)
    return f'<nav aria-label="{label}">\n        <ul>\n{links}\n        </ul>\n      </nav>'

for key, title, desc in PAGES:
    html = f'''<!doctype html>
<html lang="en" dir="ltr" data-theme="dark">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="{desc}">
    <meta name="color-scheme" content="dark light">
    <title>{title} | GameZone</title>
    <link rel="icon" href="images/logo.svg" type="image/svg+xml">
{chr(10).join(f'    <link rel="stylesheet" href="{s}">' for s in STYLES)}
{chr(10).join(f'    <script defer src="{s}"></script>' for s in SCRIPTS)}
  </head>
  <body data-page="{key}">
    <a class="skip" href="#main">Skip to content</a>
    <header class="site-header" id="top">
      <div class="wrap header-row">
        <a class="logo" href="index.html"><img src="images/logo.svg" alt="" width="34" height="34"><span>Game<b>Zone</b></span></a>
      {nav(key, "Main")}
      </div>
    </header>
    <main id="main" tabindex="-1">
      <h1>{title}</h1>
      <noscript><p class="note">GameZone needs JavaScript for the catalogue, comparison, cart and forms. The links above and below still reach every page.</p></noscript>
    </main>
    <div id="tray" class="tray" role="region" aria-label="Comparison tray" hidden></div>
    <p id="notice" class="toast" role="status" aria-live="polite"></p>
    <p id="sr-status" class="sr-only" role="status" aria-live="polite"></p>
    <footer class="site-footer">
      <div class="wrap">
      {nav(key, "Site map")}
        <p class="fine">© 2026 GameZone · CS3810 Web Development</p>
      </div>
    </footer>
  </body>
</html>
'''
    (ROOT / f"{key}.html").write_text(html, encoding="utf-8")
print("ok")
