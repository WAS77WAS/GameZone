# GameZone data format and collection rules (the brief given to every data agent)

GameZone is a university web-dev project (vanilla HTML/CSS/JS, offline). It is a
gaming store + technical comparison platform. We are replacing fake products with
REAL products, REAL freely-licensed photos, and VERIFIED specifications.

The spec schema is in `js/data/specs.js`. Read it.
Use EXACTLY the field keys of the schema group for your category, with values in
the unit written in the schema (numbers as JSON numbers, booleans true/false, text
as short English strings). Omit a key when you cannot verify it — never guess.

## Hard rules (the project owner is strict about these)
1. Real products only, exact model names. No invented products or numbers.
2. Every product needs ONE real photo of THAT exact model (or the same model in
   another colour). Photos must come from Wikimedia Commons with a free license
   (CC0, Public domain, CC BY, CC BY-SA — any version). No AI-generated images,
   no renders that are not the product, no photo of a different model, no reusing
   one photo for two products. If a candidate product has no suitable free photo,
   DROP it and choose another real product that has one. Quality > count.
3. Look at each candidate image yourself (download a thumbnail and open it with
   the Read tool) to confirm it shows the product clearly and matches the model.
   Reject: blurry, product tiny in frame, heavy watermark, box-only shots when a
   product shot exists, packaging, disassembled boards (unless no other exists —
   then prefer to drop the product).
4. Specs: verify against a source you actually read. Allowed tools:
   - curl to `en.wikipedia.org` (API: `https://en.wikipedia.org/w/api.php?action=parse&page=TITLE&prop=wikitext&format=json`)
     and `commons.wikimedia.org` / `upload.wikimedia.org`.
   - The WebSearch tool (returns summaries + URLs, e.g. official spec pages).
   Other hosts are blocked by the network proxy. Use a descriptive User-Agent:
   `curl -sS -A "GameZoneStudentProject/2.0 (educational; offline catalogue)"`.
   Be polite: no parallel hammering, small pauses between Commons downloads.
   For each product list the sources you used and which keys each covers.
   If a value comes only from memory and you could not confirm it, either omit it
   or put the key in `unverified`.
5. Prefer official manufacturer specifications. Measured/benchmark numbers are
   NOT needed from you (we handle benchmarks separately) — do not invent any.

## Finding images on Commons
Search: `https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6&srlimit=30&format=json&srsearch=QUERY`
Metadata + thumbnail URL:
`https://commons.wikimedia.org/w/api.php?action=query&titles=File:NAME&prop=imageinfo&iiprop=url|extmetadata|size|mime&iiurlwidth=900&format=json`
Read `extmetadata.LicenseShortName`, `Artist` (strip HTML), `LicenseUrl`.
Also useful: category browsing, e.g. `list=categorymembers&cmtitle=Category:PlayStation_5&cmtype=file`.

Download the `thumburl` (900 px wide) and convert to WebP with Python PIL:
```
python3 -I -c "from PIL import Image;import sys;im=Image.open(sys.argv[1]);im=im.convert('RGBA') if im.mode in('P','LA') else im;im.thumbnail((900,900));im.save(sys.argv[2],'WEBP',quality=82,method=6)" in.jpg out.webp
```
Save the final file as `<staging>/img/<id>.webp`
(keep raw downloads in your own temp folder under the scratchpad, not in img/).
Use the product id as filename. Keep total size reasonable (< 150 KB each).

## Output
Write ONE JSON file: `<staging>/data/<yourname>.json`
containing an array of products:
```json
{
  "id": "gpu-rtx-4070",                 // lowercase kebab, category prefix, unique
  "cat": "gpu",                         // category key (see list below)
  "sub": "nvidia",                      // sub-category key (see list below)
  "name": "GeForce RTX 4070",           // display name
  "brand": "NVIDIA",
  "model": "GeForce RTX 4070 Founders Edition",   // exact model shown in the photo / sold
  "released": "2023-04-13",             // ISO date (or "2023" if only year known)
  "msrpUsd": 599,                       // official launch price in USD if verified, else omit
  "desc": {"en": "1–2 factual sentences.", "ar": "نفس المعنى بالعربية الفصحى."},
  "compat": ["PC"],                     // platforms / compatibility strings
  "specs": { "vram": 12, "memType": "GDDR6X", ... },
  "unverified": [],                     // keys whose values could not be confirmed
  "sources": [
    {"name": "Wikipedia — GeForce 40 series", "url": "https://en.wikipedia.org/wiki/GeForce_40_series",
     "type": "reference", "accessed": "2026-12-09", "covers": ["vram","memBus","bandwidth","shaders"]},
    {"name": "NVIDIA — GeForce RTX 4070 family", "url": "https://www.nvidia.com/...", "type": "official",
     "accessed": "2026-12-09", "covers": ["tbp","psu"]}
  ],
  "image": {
    "file": "gpu-rtx-4070.webp",
    "commons": "File:NVIDIA RTX 4070 Founders Edition.jpg",
    "page": "https://commons.wikimedia.org/wiki/File:...",
    "author": "Author name",
    "license": "CC BY-SA 4.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "alt": {"en": "NVIDIA GeForce RTX 4070 Founders Edition graphics card", "ar": "بطاقة رسوميات NVIDIA GeForce RTX 4070 Founders Edition"},
    "note": "optional: e.g. 'white edition shown'"
  }
}
```
`source.type` is one of: official, reference (Wikipedia etc.), review, measured.
Do NOT add prices in SAR, stock or discounts — the lead developer adds demo pricing.

Category / sub-category keys:
- console: playstation | xbox | nintendo        handheld: valve | asus | lenovo | msi | nintendo | sony | other
- gpu: nvidia | amd | intel                      cpu: amd | intel
- motherboard: amd | intel                        ram: ddr4 | ddr5      ssd: nvme | sata | external
- psu: atx                                        cooler: air | liquid   case: atx | compact
- monitor: oled | qd-oled | ips | va | tn | portable
- controller: playstation | xbox | nintendo | pc
- headset: wireless | wired     mouse: wireless | wired     keyboard: magnetic | mechanical
- microphone: usb | xlr   chair: gaming   wheel: racing   charging: station   accessory: other

Finally, reply with a short summary: products delivered per category, products you
considered but dropped (and why), and any doubts the lead developer should check.
