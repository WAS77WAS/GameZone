"""Package the working site, full source, documentation and final submission."""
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

rows = [
    build("GameZone-Website.zip", SITE),
    build("GameZone-Source-Code.zip", SITE + ["tools","tests","CHANGELOG.md","docs"]),
    build("GameZone-Documentation.zip", ["docs"]),
    build("GameZone-Final-Submission.zip", SITE + ["docs"]),
]
lines = ["# GameZone • CS3810 • Section 2 / Group 3", "", "Milestone 4 uses GameZone-Final-Submission.zip. Extract and open GameZone/index.html. Reports are under GameZone/docs. The source edition includes development tools. Confirm actual contributions before submission.", "", "|File|Files inside|Size (MB)|SHA-256|", "|---|---|---|---|"]
for n, c, s, h in rows:
    lines.append(f"|{n}|{c}|{s / 1048576:.1f}|`{h}`|")
    print(n, c, f"{s / 1048576:.1f} MB")
(OUT / "RELEASE.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
