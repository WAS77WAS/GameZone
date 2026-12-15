"""Generate the data reports from the real site data (run after the builds).

Writes:
  docs/IMAGE_LOG.csv       one row per product image (id, exact model, source,
                           original URL, owner, licence/permission, attribution,
                           verification status)
  docs/Sources.csv         one row per (product, source)
  docs/PENDING_ASSETS.md   researched products still waiting for an allowed image
"""
import csv, json, os, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.join(ROOT, "docs")

JS = r"""
const fs=require('fs'),vm=require('vm');const ctx={console,Intl,URLSearchParams,document:{body:{dataset:{}}},location:{search:'',hash:''},
localStorage:{getItem(){return null},setItem(){}}};ctx.window=ctx;vm.createContext(ctx);
const files=fs.readFileSync('index.html','utf8').match(/src="js\/[^"]+"/g).map(s=>s.slice(5,-1)).filter(f=>!/\/(ui|app)\.js$|\/pages\//.test(f));
for(const f of files) vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
const G=ctx.GZ;console.log(JSON.stringify(G.products.map(p=>({id:p.id,cat:p.cat,name:p.name,brand:p.brand,model:p.model,image:p.image,sources:p.sources,
catLabel:G.categories[p.cat].label.en}))));"""


def main():
    products = json.loads(subprocess.check_output(["node", "-e", JS], cwd=ROOT))

    with open(os.path.join(DOCS, "IMAGE_LOG.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["Product ID", "Category", "Exact Product Model", "Image File", "Image Source", "Source Page",
                    "Original URL", "Photographer or Copyright Owner", "License or Usage Permission",
                    "Permission note from supplied metadata (not independently verified)", "Attribution", "Image Verification Status", "Note"])
        for p in products:
            im = p["image"] or {}
            w.writerow([p["id"], p["catLabel"], im.get("exactModel") or p.get("model") or p["name"], im.get("file", ""),
                        im.get("sourceName") or im.get("source", ""), im.get("page", ""), im.get("original", ""),
                        im.get("owner") or im.get("author") or im.get("holder", ""), im.get("license", ""),
                        im.get("permission", ""), im.get("attribution", ""), im.get("verification", "Not documented"),
                        im.get("note", "")])

    with open(os.path.join(DOCS, "Sources.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["Product ID", "Product", "Source", "URL", "Type", "Accessed", "Fields covered", "Note"])
        for p in products:
            for s in p["sources"]:
                w.writerow([p["id"], p["name"], s.get("name", ""), s.get("url", ""), s.get("type", ""), s.get("accessed", ""),
                            " ".join(s.get("covers", [])), s.get("note", "")])

    pending = []
    for fn in ("pending-assets.json", "pending-games.json"):
        path = os.path.join(ROOT, "tools", "source-data", fn)
        if os.path.exists(path):
            pending += json.load(open(path, encoding="utf-8"))
    by_cat = {}
    for p in pending:
        by_cat.setdefault(p.get("cat", "?"), []).append(p)
    lines = ["# Pending Assets", "",
             "Products whose data was researched but which are **not shown in the store yet**, because no image",
             "that is real, matches the exact model and may legally be used was found. Their specifications",
             "are kept in `tools/source-data/pending-assets.json` (hardware) and `pending-games.json` (games).",
             "", "**Total pending: %d**" % len(pending), ""]
    for cat in sorted(by_cat):
        lines += ["## " + cat + " (%d)" % len(by_cat[cat]), "", "| Product ID | Product | Specs kept | Reason | Sources already searched |", "|---|---|---|---|---|"]
        for p in by_cat[cat]:
            pe = p.get("pending") or {}
            lines.append("| `%s` | %s | %d | %s | %s |" % (p.get("id"), p.get("name", ""), len(p.get("specs") or {}),
                                                         (pe.get("reason") or "").replace("|", "/"), ", ".join(pe.get("searched") or [])))
        lines.append("")
    open(os.path.join(DOCS, "PENDING_ASSETS.md"), "w", encoding="utf-8").write("\n".join(lines))
    print("images:", len(products), "pending:", len(pending))


if __name__ == "__main__":
    main()
