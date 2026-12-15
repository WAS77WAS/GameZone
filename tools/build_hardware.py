"""Build the hardware product files and benchmarks.js from collected data.

Inputs: product JSON arrays written during data collection (one per
research stream, format described in docs/DATA_FORMAT.md) plus the
benchmarks JSON. Output:
  js/data/products-consoles.js     console, handheld
  js/data/products-pc.js           gpu, cpu, motherboard, ram, ssd, psu, cooler, case
  js/data/products-displays.js     monitor
  js/data/products-accessories.js  everything else
  js/data/benchmarks.js
  images/products/<id>.webp
  tools/build-report.json          what was dropped / unmatched and why

Checks performed (a product is DROPPED, never silently fixed, when):
  * id duplicated, category unknown, or image file missing;
  * image already used by another product (one photo = one product).
Spec keys that are not in the schema are reported and removed.

Usage:
  python3 tools/build_hardware.py --img-dir STAGING/img --bench STAGING/benchmarks.json STAGING/*.json
"""
import argparse, json, os, re, shutil, subprocess, sys, hashlib

import demo_commerce

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = {
    "consoles": {"console", "handheld"},
    "pc": {"gpu", "cpu", "motherboard", "ram", "ssd", "psu", "cooler", "case"},
    "displays": {"monitor"},
}
# Demo fallback price (SAR) when no verified launch price exists.
FALLBACK_SAR = {"gpu": 1999, "cpu": 999, "monitor": 1499, "console": 1999, "handheld": 2499, "motherboard": 899,
                "ram": 399, "ssd": 449, "psu": 499, "cooler": 349, "case": 449, "controller": 299, "headset": 449,
                "mouse": 249, "keyboard": 399, "microphone": 399, "chair": 1299, "wheel": 1499}


def schema():
    """Field keys per spec group + categories, read from the real JS files."""
    js = r"""
const fs=require('fs'),vm=require('vm');const ctx={console};ctx.window=ctx;vm.createContext(ctx);
for(const f of ['js/data/specs.js','js/data/taxonomy.js']) vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
const G=ctx.GZ,out={groups:{},groupOf:G.specGroupOf,cats:{}};
for(const g in G.specs) out.groups[g]=G.specs[g].flatMap(s=>s.fields.map(f=>f.key));
for(const c in G.categories) out.cats[c]=Object.keys(G.categories[c].subs);
console.log(JSON.stringify(out));"""
    return json.loads(subprocess.check_output(["node", "-e", js], cwd=ROOT))


def normalize_image(im):
    """Convert round-1 Commons records to the round-2 image object."""
    if im.get("commons") and not im.get("source"):
        im["source"] = "commons"
        im["sourceName"] = "Wikimedia Commons"
        im.setdefault("original", "")
    im.setdefault("sourceName", im.get("source", ""))
    if not im.get("owner"):
        im["owner"] = im.get("author", "")
    if not im.get("author"):
        im["author"] = im.get("owner", "")
    if not im.get("attribution"):
        im["attribution"] = "Photo: %s, %s, via %s" % (im.get("owner", "?"), im.get("license", "?"), im.get("sourceName", "?"))
    im.setdefault("permission", im.get("license", ""))
    im.setdefault("verification", "exact-model")
    return im


def norm(name):
    n = name.lower()
    n = re.sub(r"\b(nvidia|geforce|amd|radeon|intel|core|processor|graphics|founders edition|edition)\b", " ", n)
    n = n.replace("gb", "")
    return re.sub(r"[^a-z0-9]", "", n)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--img-dir", required=True)
    ap.add_argument("--bench", required=True)
    ap.add_argument("--pending", nargs="*", default=[], help="pending-asset JSON files")
    ap.add_argument("inputs", nargs="+")
    args = ap.parse_args()
    sch = schema()
    report = {"dropped": [], "unknownKeys": {}, "unmatchedBench": {}, "badSub": [], "counts": {}}
    out_img = os.path.join(ROOT, "images", "products")
    os.makedirs(out_img, exist_ok=True)

    # Later input files replace earlier records with the same id (round-2 files
    # carry corrected records), so collect first, then validate.
    records, order = {}, []
    for path in args.inputs:
        if os.path.abspath(path) == os.path.abspath(args.bench) or path.endswith("games-extra.json"):
            continue
        for p in json.load(open(path, encoding="utf-8")):
            if not p.get("id"):
                continue
            if p["id"] not in records:
                order.append(p["id"])
            p["_file"] = os.path.basename(path)
            records[p["id"]] = p

    products, seen, img_hash = [], set(), {}
    # Hash game covers too, so no hardware photo duplicates any image.
    for f in os.listdir(out_img):
        if f.startswith("game-"):
            img_hash[hashlib.sha256(open(os.path.join(out_img, f), "rb").read()).hexdigest()] = f[:-5]

    for _one in [0]:
        for p in (records[i] for i in order):
            path = p.pop("_file")
            pid = p.get("id")
            why = None
            if not pid or pid in seen:
                why = "duplicate or missing id"
            elif p.get("cat") not in sch["cats"]:
                why = "unknown category " + str(p.get("cat"))
            img = (p.get("image") or {}).get("file")
            src = os.path.join(args.img_dir, img) if img else None
            if not why and (not src or not os.path.exists(src)):
                why = "image file missing"
            if not why:
                h = hashlib.sha256(open(src, "rb").read()).hexdigest()
                if h in img_hash:
                    why = "image identical to " + img_hash[h]
                else:
                    img_hash[h] = pid
            if why:
                report["dropped"].append({"id": pid, "file": os.path.basename(path), "reason": why})
                continue
            seen.add(pid)
            # Unknown values are omitted, never stored as null/"" (missing != 0).
            p["specs"] = {k: v for k, v in (p.get("specs") or {}).items() if v not in (None, "", [])}
            for k in ("released", "msrpUsd"):
                if p.get(k) in (None, ""):
                    p.pop(k, None)
            group = sch["groupOf"].get(p["cat"], "accessory")
            allowed = set(sch["groups"][group])
            bad = [k for k in p.get("specs", {}) if k not in allowed]
            if bad:
                report["unknownKeys"][pid] = bad
                for k in bad:
                    p["specs"].pop(k)
            for s_ in p.get("sources", []):
                if str(s_.get("name", "")).lower().startswith("calculated"):
                    s_["type"], s_["url"] = "calculated", ""  # derived value, formula in the name
            p["unverified"] = [k for k in p.get("unverified", []) if k in p.get("specs", {})]
            if p.get("sub") and p["sub"] not in sch["cats"][p["cat"]]:
                report["badSub"].append([pid, p["sub"]])
                p["sub"] = ""
            p.setdefault("sub", "")
            shutil.copyfile(src, os.path.join(out_img, pid + ".webp"))
            p["image"]["file"] = pid + ".webp"
            p["image"] = normalize_image(p["image"])
            demo_commerce.apply(p, p.get("msrpUsd"), FALLBACK_SAR.get(p["cat"], 299))
            products.append(p)

    # Feature the newest product of every category on the home page.
    newest = {}
    for p in products:
        if str(p.get("released", "")) > str(newest.get(p["cat"], {}).get("released", "")):
            newest[p["cat"]] = p
    for p in newest.values():
        p["featured"] = True

    buckets = {k: [] for k in ("consoles", "pc", "displays", "accessories")}
    for p in products:
        name = next((k for k, cats in FILES.items() if p["cat"] in cats), "accessories")
        buckets[name].append(p)
        report["counts"][p["cat"]] = report["counts"].get(p["cat"], 0) + 1
    for name, items in buckets.items():
        with open(os.path.join(ROOT, "js", "data", f"products-{name}.js"), "w", encoding="utf-8") as f:
            f.write(f"/* GameZone — {name} catalogue. GENERATED by tools/build_hardware.py from the\n")
            f.write("   collected product records; edit those and re-run the script.\n")
            f.write("   Prices, stock and discounts are DEMO values (see tools/demo_commerce.py). */\n")
            f.write("GZ.addProducts(" + json.dumps(items, ensure_ascii=False, indent=1) + ");\n")

    # ---- benchmarks: map printed names to product ids ----------------------
    by_norm = {}
    for p in products:
        for n in [p["name"], p.get("model", "")] + p.get("benchAliases", []):
            if n:
                by_norm.setdefault(norm(n), p["id"])
    suites = json.load(open(args.bench, encoding="utf-8"))
    for s in suites:
        res, miss = {}, []
        for name, r in s["results"].items():
            pid = by_norm.get(norm(name))
            if pid:
                res[pid] = {k: v for k, v in r.items() if isinstance(v, (int, float))}
            else:
                miss.append(name)
        s["resultsByName"] = s["results"]
        s["results"] = res
        report["unmatchedBench"][s["id"]] = len(miss)
    with open(os.path.join(ROOT, "js", "data", "benchmarks.js"), "w", encoding="utf-8") as f:
        f.write("/* GameZone — benchmark suites. GENERATED by tools/build_hardware.py.\n")
        f.write("   Each suite = ONE source and ONE test system. Values are only ever compared\n")
        f.write("   inside the same suite. 'resultsByName' keeps every row exactly as printed\n")
        f.write("   by the source; 'results' holds the rows that match a catalogue product. */\n")
        f.write("GZ.benchmarks = " + json.dumps(suites, ensure_ascii=False, indent=1) + ";\n")

    # Pending assets: researched products still waiting for an allowed image.
    pending = []
    live = {p["id"] for p in products}
    for path in args.pending:
        for p in json.load(open(path, encoding="utf-8")):
            if p.get("id") and p["id"] not in live and p["id"] not in {x["id"] for x in pending}:
                pending.append(p)
    for d in report["dropped"]:
        if d["reason"] == "image file missing" and d["id"] in records:
            r = dict(records[d["id"]])
            r.setdefault("pending", {"reason": "image file missing at build time", "searched": []})
            pending.append(r)
    os.makedirs(os.path.join(ROOT, "tools", "source-data"), exist_ok=True)
    json.dump(pending, open(os.path.join(ROOT, "tools", "source-data", "pending-assets.json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    report["pending"] = len(pending)
    json.dump(report, open(os.path.join(ROOT, "tools", "build-report.json"), "w"), indent=1, ensure_ascii=False)
    print(json.dumps({k: report[k] for k in ("counts", "dropped", "badSub", "unmatchedBench", "pending")}, ensure_ascii=False), file=sys.stderr)
    if report["unknownKeys"]:
        print("unknown spec keys removed:", report["unknownKeys"], file=sys.stderr)


if __name__ == "__main__":
    main()
