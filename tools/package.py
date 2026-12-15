"""Build the four delivery ZIPs into release/.

GameZone-Website.zip      runnable site only (open index.html)
GameZone-Source-Code.zip  site + tools + tests + source data (no reports/screenshots)
GameZone-Submission.zip   site + course documents (reports, PDFs, sitemap, screenshots, results)
GameZone-v2.0-RC1.zip     the complete project folder
"""
import zipfile, hashlib
from pathlib import Path

R = Path(__file__).resolve().parent.parent
OUT = R / "release"
SKIP_DIRS = {"__pycache__", "node_modules", ".git", "release"}
SITE = ["index.html", "games.html", "consoles.html", "accessories.html", "deals.html", "product.html",
        "compare.html", "cart.html", "checkout.html", "contact.html", "css", "js", "images",
        "README.md", "START_HERE.md"]


def walk(names):
    for n in names:
        p = R / n
        if p.is_file():
            yield p
        elif p.is_dir():
            for f in sorted(p.rglob("*")):
                if f.is_file() and not (set(f.relative_to(R).parts) & SKIP_DIRS):
                    yield f


def build(name, names):
    z = OUT / name
    files = sorted(set(walk(names)))
    with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for f in files:
            zf.write(f, "GameZone/" + f.relative_to(R).as_posix())
    h = hashlib.sha256(z.read_bytes()).hexdigest()
    return name, len(files), z.stat().st_size, h


OUT.mkdir(exist_ok=True)
everything = [p.name for p in R.iterdir()]
rows = [
    build("GameZone-Website.zip", SITE),
    build("GameZone-Source-Code.zip", SITE + ["tools", "tests", "CHANGELOG.md", "docs/DATA_FORMAT.md",
                                               "docs/SOURCE_CODE_INDEX.md", "docs/CODE_EXPLANATION_AR.md",
                                               "docs/HOW_TO_EDIT_AR.md"]),
    build("GameZone-Submission.zip", SITE + ["docs", "CHANGELOG.md"]),
    build("GameZone-v2.0-RC1.zip", everything),
]
lines = ["# Release files", "", "|File|Files inside|Size (MB)|SHA-256|", "|---|---|---|---|"]
for n, c, s, h in rows:
    lines.append(f"|{n}|{c}|{s / 1048576:.1f}|`{h}`|")
    print(n, c, f"{s / 1048576:.1f} MB")
(OUT / "RELEASE.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
