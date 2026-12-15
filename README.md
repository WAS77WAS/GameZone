# GameZone • Section 2, Group 3 | CS3810 Web Development – Lab 8 course project

Arabic quick start in START_HERE.md.

GameZone is a static storefront for games, consoles, PC hardware and accessories. It is built with HTML5, CSS3 (Flexbox, Grid and media queries), Vanilla JavaScript, inline SVG icons and LocalStorage. It has no framework, build step, server code, account or API key.

## Running it

* **Simplest option:** extract the archive and open `index.html` (the `file://` scheme). Cross-page storage varies by browser. Assets work offline because the data is in local `.js` files, not fetched JSON.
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
| `product.html?id=…` | Product page: gallery, buy box, measured performance, specifications grouped with recorded sources, related items |
| `compare.html?ids=a,b,c` | Comparison of 2–3 items: key differences, performance (one test suite at a time), specification table, price and value, weighted recommendation, sources |
| `cart.html` | Cart and wishlist, ZONE10 coupon, money in integer halalas |
| `checkout.html` | Demo order form (no payment, no stored personal data) |
| `contact.html` | Contact form with local validation |

Every page has English and Arabic (RTL) versions, a light/dark theme, grouped live search, a mega menu, and a footer with local date and time.

## Demo data and limits

Use the product link in the footer or open product.html?id=game-elden-ring. Compare uses the current selection or a sample pair when empty. ZONE10 applies a 10% discount before 15% demo tax and delivery. Prices, inventory and orders are simulated. The contact form sends nothing. Do not type personal information. Blocking local storage prevents reliable persistence between pages.

This build keeps the supplied 275 products. Credit records do not establish a licence. In the source edition the docs folder includes a source index, Arabic editing guide, raw test evidence and reports. No installation is needed for the site.
