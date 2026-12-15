"""Build js/data/products-games.js from collected source data.

Inputs (collected during data gathering, kept outside the website):
  --list    games-list.tsv  (id, steam_appid, title, wikipedia_article)
  --steam   folder of Steam appdetails JSON  (<appid>.json)
  --wiki    folder of Wikipedia wikitext JSON (<id>.json)
  --extra   games-extra.json (critic scores, playtime, features, covers)
  --covers  folder of Steam library covers (<id>.jpg)
  --covers2 folder with already-converted WebP covers (non-Steam titles)

Rules followed here:
  * Only values that exist in a source are written. Missing = key omitted.
  * Critic scores keep their original scale (Metacritic /100, IGN /10 ...).
  * Steam "supported_languages" decides Arabic support; Steam does not
    separate subtitles from interface, so subtitles are only set to false
    when Arabic is absent from the whole list.
  * Prices are DEMO prices: Steam US price x 3.75 (rounded), clearly
    labelled as demo on the site.

Usage: python3 tools/build_games.py --list ... (see argparse below)
"""
import argparse, csv, datetime, html, json, os, re, sys
from PIL import Image
import demo_commerce

ACCESSED = "2026-12-09"
# Games whose only available cover is NOT the exact product: kept as pending
# assets (data kept, not shown in the store) instead of using a wrong image.
PENDING = {
    "game-mario-kart-8-deluxe": "Only cover found is the Wii U 'Mario Kart 8' box, not the Switch 'Deluxe' edition",
}
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def clean_wiki(text):
    """Turn a small piece of infobox wikitext into plain text items."""
    text = re.sub(r"<ref[^>]*/>", "", text)
    text = re.sub(r"<ref[^>]*>.*?</ref>", "", text, flags=re.S)
    text = re.sub(r"<!--.*?-->", "", text, flags=re.S)
    text = re.sub(r"<br\s*/?>", "|", text)
    text = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r"\1", text)
    text = re.sub(r"\{\{(?:ubl|unbulleted list|plainlist|flatlist|hlist|collapsible list)\s*\|", "{{|", text, flags=re.I)
    text = re.sub(r"\{\{(?:nowrap|nobr)\|([^{}]*)\}\}", r"\1", text, flags=re.I)
    text = text.replace("{{|", "|").replace("{{", "|").replace("}}", "|")
    text = text.replace("'''", "").replace("''", "").replace("*", "|").replace("\n", "|")
    items = [html.unescape(x).strip(" ,;") for x in text.split("|")]
    out = []
    for x in items:
        if not x or "=" in x or x.lower() in ("title", "ubl", "vgrelease", "video game release"):
            continue
        if x not in out:
            out.append(x)
    return out


def infobox(wikitext, key):
    m = re.search(r"\n\|\s*" + key + r"\s*=(.*?)(?=\n\|\s*[a-z_ ]+\s*=|\n\}\})", wikitext, flags=re.S | re.I)
    return clean_wiki(m.group(1)) if m else []


PLAT = [("pc", r"windows|\bpc\b|steam deck"), ("playstation", r"playstation"), ("xbox", r"xbox"), ("nintendo", r"nintendo|switch|wii")]
GENRE = [
    ("action", r"action"), ("adventure", r"adventure"), ("rpg", r"role-playing|\brpg\b|soulslike"),
    ("racing", r"racing|kart"), ("sports", r"sports|football|soccer|basketball"), ("shooter", r"shooter"),
    ("strategy", r"strategy|4x|city-building|city builder"), ("simulation", r"simulat"),
    ("horror", r"horror"), ("survival", r"survival"), ("fighting", r"fighting"), ("platformer", r"platform"),
]


PLATFORM_NAME = re.compile(r"^(Windows|macOS|Mac OS X|Linux|PlayStation( \d| Portable| Vita)?|Xbox( One| 360| Series X/S)?|Nintendo Switch( 2)?|Wii U|Stadia|iOS|iPadOS|Android|Arcade|Steam Deck)$", re.I)
MONTHS = "January February March April May June July August September October November December".split()


def wiki_dates(wikitext):
    """All dates written in the infobox 'released' field, as ISO strings."""
    m = re.search(r"\n\|\s*released\s*=(.*?)(?=\n\|\s*[a-z_ ]+\s*=|\n\}\})", wikitext, flags=re.S | re.I)
    if not m:
        return []
    t, out = m.group(1), []
    mon = "(" + "|".join(MONTHS) + ")"
    for a, b, c in re.findall(mon + r"\s+(\d{1,2}),\s*(\d{4})", t):
        out.append(f"{c}-{MONTHS.index(a)+1:02d}-{int(b):02d}")
    for b, a, c in re.findall(r"(\d{1,2})\s+" + mon + r"\s+(\d{4})", t):
        out.append(f"{c}-{MONTHS.index(a)+1:02d}-{int(b):02d}")
    for y, mo, d in re.findall(r"[Ss]tart date\|(\d{4})\|(\d{1,2})\|(\d{1,2})", t):
        out.append(f"{y}-{int(mo):02d}-{int(d):02d}")
    return sorted(out)


def steam_date(s):
    for fmt in ("%b %d, %Y", "%d %b, %Y", "%B %d, %Y", "%d %B, %Y"):
        try:
            return datetime.datetime.strptime(s.strip(), fmt).date().isoformat()
        except ValueError:
            pass
    return None


def req_summary(htmltext):
    """'CPU · GPU · RAM' from Steam's requirement HTML."""
    if not htmltext:
        return None, None
    plain = re.sub(r"<br\s*/?>|</li>", "\n", htmltext)
    plain = html.unescape(re.sub(r"<[^>]+>", "", plain))
    fields = {}
    for line in plain.split("\n"):
        m = re.match(r"\s*(Processor|Memory|Graphics|Storage)\s*:\s*(.+)", line)
        if m:
            fields[m.group(1)] = re.sub(r"\s+", " ", m.group(2)).strip()
    parts = [fields.get(k) for k in ("Processor", "Graphics", "Memory") if fields.get(k)]
    storage = None
    if "Storage" in fields:
        m = re.search(r"([\d.]+)\s*(GB|TB|MB)", fields["Storage"], re.I)
        if m:
            storage = float(m.group(1)) * {"gb": 1, "tb": 1000, "mb": 0.001}[m.group(2).lower()]
            storage = int(storage) if storage == int(storage) else round(storage, 1)
    return (" · ".join(parts) or None), storage


AR_GENRE = {"action": "أكشن", "adventure": "مغامرة", "rpg": "تقمص أدوار", "racing": "سباق", "sports": "رياضة", "shooter": "تصويب",
            "strategy": "استراتيجية", "simulation": "محاكاة", "horror": "رعب", "survival": "بقاء", "fighting": "قتال",
            "platformer": "منصات", "open-world": "عالم مفتوح", "coop": "تعاوني"}
EN_GENRE = {"action": "action", "adventure": "adventure", "rpg": "role-playing", "racing": "racing", "sports": "sports", "shooter": "shooter",
            "strategy": "strategy", "simulation": "simulation", "horror": "horror", "survival": "survival", "fighting": "fighting",
            "platformer": "platform", "open-world": "open-world", "coop": "co-op"}


def to_webp(src, dst, width=600):
    im = Image.open(src)
    if im.mode not in ("RGB", "RGBA"):
        im = im.convert("RGB")
    im.thumbnail((width, width * 2))
    im.save(dst, "WEBP", quality=82, method=6)


def main():
    ap = argparse.ArgumentParser()
    for a in ("list", "steam", "wiki", "extra", "covers", "covers2"):
        ap.add_argument("--" + a, required=True)
    ap.add_argument("--steamrev", help="steam-reviews.json: positive share of English reviews from the public store page")
    ap.add_argument("--playtime", help="playtime2.json: extra playtime for games missing it in --extra")
    ap.add_argument("--out", default=os.path.join(ROOT, "js", "data", "products-games.js"))
    ap.add_argument("--img", default=os.path.join(ROOT, "images", "products"))
    args = ap.parse_args()
    os.makedirs(args.img, exist_ok=True)

    extra = json.load(open(args.extra, encoding="utf-8"))
    steamrev = json.load(open(args.steamrev, encoding="utf-8")) if args.steamrev else {}
    playtime2 = json.load(open(args.playtime, encoding="utf-8")) if args.playtime else {}
    rows = list(csv.DictReader(open(args.list, encoding="utf-8"), delimiter="\t"))
    products, skipped, pending = [], [], []

    for r in rows:
        gid, appid, title, article = r["id"], (r["steam_appid"] or "").strip(), r["title"], r["wikipedia_article"]
        ex = extra.get(gid, {})
        # Plain wikitext saved as <id>.txt (Wikipedia parse API, prop=wikitext).
        wt = ""
        wpath = os.path.join(args.wiki, gid + ".txt")
        if os.path.exists(wpath):
            wt = open(wpath, encoding="utf-8").read()
        src_url = (ex.get("scoresSource") or {}).get("url") or ex.get("infoSource") or ("https://en.wikipedia.org/wiki/" + article)
        wiki_url = src_url.split("#")[0]

        d = None
        if appid and appid != "-":
            sp = os.path.join(args.steam, appid + ".json")
            if os.path.exists(sp):
                d = json.load(open(sp, encoding="utf-8"))["details"].get("data")
            if not d or str(d.get("steam_appid")) != appid:
                skipped.append((gid, "Steam app id resolves to a different product (" + (d or {}).get("name", "?") + ")"))
                continue

        specs, unverified, sources, notes = {}, [], [], {}
        plat_text = infobox(wt, "platforms") if wt else []
        genre_text = infobox(wt, "genre") if wt else []
        engine = infobox(wt, "engine") if wt else []
        info = ex.get("info", {})

        # ---- facts --------------------------------------------------------
        if d:
            specs["developer"] = ", ".join(d.get("developers", []))
            specs["publisher"] = ", ".join(d.get("publishers", []))
            rel = steam_date(d.get("release_date", {}).get("date", ""))
            if rel:
                specs["pcReleased"] = rel
            first = wiki_dates(wt)
            # First release on any platform (Wikipedia); Steam date kept separately.
            if first and rel and rel < first[0]:
                # Steam reuses an older store page (e.g. CS:GO -> Counter-Strike 2):
                # the Steam date belongs to the predecessor, so use Wikipedia's.
                specs["pcReleased"] = rel = first[0]
            specs["released"] = first[0] if first else rel
        else:
            specs["developer"] = info.get("developer")
            specs["publisher"] = info.get("publisher")
            specs["released"] = info.get("released")
            if not plat_text:
                plat_text = info.get("platforms", [])
            if not genre_text:
                genre_text = info.get("genres", [])
        if engine:
            specs["engine"] = ", ".join(engine[:2])
        if genre_text:
            specs["genreText"] = ", ".join(genre_text[:3])
        plat_text = [x for x in plat_text if PLATFORM_NAME.match(x)]
        if plat_text:
            specs["platformText"] = ", ".join(plat_text[:8])

        platforms = [k for k, rx in PLAT if re.search(rx, " ".join(plat_text), re.I)]
        if d and "pc" not in platforms:
            platforms.insert(0, "pc")
        steam_genres = " ".join(g["description"] for g in (d or {}).get("genres", []))
        gtext = (" ".join(genre_text) + " " + steam_genres)
        genres = [k for k, rx in GENRE if re.search(rx, gtext, re.I)]

        # ---- Steam specific -----------------------------------------------
        if d:
            cats = {c["description"] for c in d.get("categories", [])}
            langs = d.get("supported_languages", "")
            lang_list = [x.strip() for x in re.sub(r"<[^>]+>", "", langs.split("<br>")[0]).split(",") if x.strip()]
            specs["languages"] = len(lang_list)
            arabic = [x for x in lang_list if x.replace("*", "").strip() == "Arabic"]
            specs["arabicInterface"] = bool(arabic)
            specs["arabicAudio"] = bool(arabic and "*" in arabic[0])
            if not arabic:
                specs["arabicSubtitles"] = False
            pc_min, storage = req_summary((d.get("pc_requirements") or {}).get("minimum") if isinstance(d.get("pc_requirements"), dict) else None)
            pc_rec, storage2 = req_summary((d.get("pc_requirements") or {}).get("recommended") if isinstance(d.get("pc_requirements"), dict) else None)
            if pc_min:
                specs["pcMin"] = pc_min
            if pc_rec:
                specs["pcRec"] = pc_rec
            if storage or storage2:
                specs["storageGb"] = storage2 or storage
            ratings = d.get("ratings") or {}
            age = []
            if ratings.get("esrb", {}).get("rating"):
                age.append("ESRB " + ratings["esrb"]["rating"].upper())
            if ratings.get("pegi", {}).get("rating"):
                age.append("PEGI " + ratings["pegi"]["rating"].upper())
            if age:
                specs["ageRating"] = " · ".join(age)
            specs["singlePlayer"] = "Single-player" in cats
            specs["multiplayer"] = bool(cats & {"Multi-player", "Online PvP", "PvP", "MMO"})
            specs["onlineCoop"] = "Online Co-op" in cats
            if cats & {"Shared/Split Screen Co-op", "LAN Co-op"}:
                specs["localCoop"] = True
            if cats & {"Shared/Split Screen", "Shared/Split Screen Co-op", "Shared/Split Screen PvP"}:
                specs["splitScreen"] = True
            if "Cross-Platform Multiplayer" in cats:
                specs["crossplay"] = True
            specs["achievements"] = "Steam Achievements" in cats
            cs = d.get("controller_support")
            specs["controller"] = "Full" if cs == "full" or "Full controller support" in cats else ("Partial" if cs or "Partial Controller Support" in cats else "Not listed")
            specs["dlc"] = bool(d.get("dlc"))
            if "In-App Purchases" in cats:
                specs["microtransactions"] = True
            drm = d.get("drm_notice") or d.get("ext_user_account_notice")
            specs["drm"] = "Steam" + (" + " + html.unescape(re.sub(r"<[^>]+>", "", drm)).strip() if drm else "")
            if d.get("recommendations", {}).get("total"):
                specs["steamReviews"] = d["recommendations"]["total"]
            if "onlineCoop" in specs and specs["onlineCoop"]:
                genres.append("coop")
            sources.append({"name": "Steam store — " + d["name"], "url": "https://store.steampowered.com/app/" + appid + "/",
                            "type": "official", "accessed": ACCESSED,
                            "covers": ["developer", "publisher", "pcReleased", "languages", "arabicInterface", "arabicAudio", "arabicSubtitles",
                                       "ageRating", "storageGb", "pcMin", "pcRec", "singlePlayer", "multiplayer", "onlineCoop", "localCoop",
                                       "splitScreen", "crossplay", "achievements", "controller", "dlc", "microtransactions", "drm", "steamReviews"]})

        # ---- Wikipedia features + scores ----------------------------------
        for k, v in (ex.get("features") or {}).items():
            if k in ("openWorld", "storyMode", "newGamePlus", "singlePlayer", "multiplayer", "onlineCoop", "localCoop", "splitScreen", "crossplay") and isinstance(v, bool):
                if k not in specs or k in ("openWorld", "storyMode", "newGamePlus"):
                    specs[k] = v
        if specs.get("openWorld") is True:
            genres.append("open-world")
        if "Open-world video games" in wt and "openWorld" not in specs:
            specs["openWorld"] = True
            genres.append("open-world")
        if "localCoop" in specs or specs.get("onlineCoop"):
            if "coop" not in genres:
                genres.append("coop")

        sc = ex.get("scores", {})
        mc = sc.get("metacritic", {})
        if isinstance(mc.get("v"), (int, float)):
            specs["metacritic"] = mc["v"]
            if mc.get("platform"):
                notes["metacritic"] = mc["platform"]
        elif d and d.get("metacritic", {}).get("score"):
            specs["metacritic"] = d["metacritic"]["score"]
            notes["metacritic"] = "PC (Steam)"
        oc = sc.get("opencritic", {})
        if isinstance(oc.get("recommendPct"), (int, float)):
            specs["opencritic"] = oc["recommendPct"]
        for key in ("ign", "gamespot", "pcgamer"):
            v = sc.get(key, {})
            if isinstance(v.get("v"), (int, float)):
                specs[key] = v["v"]
                if v.get("platform"):
                    notes[key] = v["platform"]
                if v.get("edition"):
                    notes[key] = (notes.get(key, "") + " " + v["edition"]).strip()
        eg = sc.get("eurogamer", {})
        if isinstance(eg.get("v"), (int, float)) and eg.get("scale", 5) == 5:
            specs["eurogamer"] = eg["v"]
        covers = [k for k in ("metacritic", "opencritic", "ign", "gamespot", "pcgamer", "eurogamer") if k in specs]
        wiki_covers = covers + [k for k in ("released", "engine", "genreText", "platformText", "openWorld", "storyMode", "newGamePlus") if k in specs]
        if not d:
            wiki_covers += ["developer", "publisher"]
        sources.append({"name": "Wikipedia — " + title, "url": wiki_url, "type": "reference", "accessed": ACCESSED,
                        "covers": wiki_covers, "note": "Critic scores from the article's 'Video game reviews' table; original scales kept."})

        sr = steamrev.get(gid) or {}
        if sr.get("status") == "ok" and isinstance(sr.get("pct"), int):
            specs["steamPositive"] = sr["pct"]
            sources.append({"name": "Steam store — user review summary (English)", "url": sr["url"], "type": "community", "accessed": ACCESSED,
                            "covers": ["steamPositive"], "note": "%d%% of %s English-language user reviews are positive (summary shown on the public store page)." % (sr["pct"], format(sr["n"], ","))})

        pt = ex.get("playtime") or {}
        if not any(isinstance(pt.get(k), (int, float)) for k in ("main", "extras", "complete")):
            p2 = playtime2.get(gid) or {}
            if not p2.get("skip"):
                pt = p2
        pkeys = [k for k in ("main", "extras", "complete", "allStyles") if isinstance(pt.get(k), (int, float))]
        for k in pkeys:
            specs[k] = pt[k]
        if pkeys:
            sources.append({"name": (pt.get("viaName") or "Secondary source") + " (quoting HowLongToBeat)", "url": pt.get("via"),
                            "type": "community", "accessed": pt.get("accessed", ACCESSED), "covers": pkeys, "note": pt.get("note", "")})

        specs = {k: v for k, v in specs.items() if v not in (None, "", [])}

        # ---- image --------------------------------------------------------
        file = gid + ".webp"
        cov = ex.get("cover")
        if d:
            src = os.path.join(args.covers, gid + ".jpg")
            if not os.path.exists(src):
                skipped.append((gid, "no official cover art"))
                continue
            to_webp(src, os.path.join(args.img, file))
            holder = specs.get("publisher", "")
            image = {"file": file, "source": "steam", "sourceName": "Steam store (official library artwork)",
                     "page": "https://store.steampowered.com/app/" + appid + "/",
                     "original": "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/" + appid + "/library_600x900_2x.jpg",
                     "owner": holder, "holder": holder,
                     "license": "Official store artwork, used for identification only (rights remain with the publisher)",
                     "permission": "Publisher artwork distributed by the Steam store; shown only to identify the game (educational, non-commercial)",
                     "attribution": "Cover art © " + holder + ", via Steam", "verification": "exact-model", "exactModel": title,
                     "kind": "official-cover", "alt": {"en": title + " cover art", "ar": "غلاف لعبة " + title}}
        elif gid in PENDING:
            skipped.append((gid, "pending asset: " + PENDING[gid]))
            pending.append({"id": gid, "cat": "game", "name": title, "specs": specs, "sources": sources,
                            "pending": {"reason": PENDING[gid], "searched": ["steam (not on Steam)", "en.wikipedia infobox"]}})
            continue
        elif cov:
            src = os.path.join(args.covers2, cov["file"])
            if not os.path.exists(src):
                skipped.append((gid, "no cover file"))
                continue
            to_webp(src, os.path.join(args.img, file))
            holder = cov.get("holder", "")
            image = {"file": file, "source": "wikipedia-nonfree", "sourceName": "English Wikipedia (non-free cover file)",
                     "page": cov.get("page"), "original": cov.get("page"), "owner": holder, "holder": holder,
                     "license": cov.get("license", "Non-free cover art, used for identification"),
                     "permission": "Official box art used on Wikipedia under its non-free content criteria; shown only to identify the game",
                     "attribution": "Cover art © " + holder + ", via English Wikipedia", "verification": "exact-model", "exactModel": title,
                     "note": cov.get("note", ""), "kind": "official-cover", "alt": {"en": title + " cover art", "ar": "غلاف لعبة " + title}}
        else:
            skipped.append((gid, "no cover"))
            continue

        # ---- description (factual, generated from the data above) --------
        genres = list(dict.fromkeys(genres))
        g_main = [g for g in genres if g not in ("coop", "open-world")][:2] or genres[:1]
        year = (specs.get("released") or "")[:4]
        en = f"{title} is {('an' if (g_main and EN_GENRE[g_main[0]][0] in 'aeiou') else 'a')} {' / '.join(EN_GENRE[g] for g in g_main) or 'video'} game"
        en += f" developed by {specs['developer']}" if specs.get("developer") else ""
        en += f" and published by {specs['publisher']}" if specs.get("publisher") and specs.get("publisher") != specs.get("developer") else ""
        en += f", released in {year}." if year else "."
        ar = f"{title} لعبة {' / '.join(AR_GENRE[g] for g in g_main) or 'فيديو'}"
        ar += f" من تطوير {specs['developer']}" if specs.get("developer") else ""
        ar += f" ونشر {specs['publisher']}" if specs.get("publisher") and specs.get("publisher") != specs.get("developer") else ""
        ar += f"، صدرت عام {year}." if year else "."

        # ---- demo commerce data -------------------------------------------
        price_usd = None
        if d:
            if d.get("is_free"):
                price_usd = 0
            elif (d.get("price_overview") or {}).get("currency") == "USD":
                price_usd = d["price_overview"]["initial"] / 100
        p = {
            "id": gid, "cat": "game", "sub": "", "name": title, "brand": re.sub(r"\s*\(.*?\)", "", specs.get("publisher", "").split(",")[0]).strip(),
            "model": title, "released": specs.get("released"), "genres": genres, "platforms": platforms,
            "desc": {"en": en, "ar": ar}, "compat": [GZ for GZ in ("PC", "PlayStation", "Xbox", "Nintendo") if GZ.lower() in platforms],
            "specs": specs, "unverified": unverified, "sources": sources, "image": image,
        }
        if notes:
            p["scoreNotes"] = notes
        # Steam US list price as reference; console exclusives use a demo price.
        demo_commerce.apply(p, price_usd, fallback_sar=249)
        if price_usd == 0:
            p["free"] = True
        products.append(p)

    with open(args.out, "w", encoding="utf-8") as f:
        f.write("/* GameZone — game catalogue. GENERATED by tools/build_games.py; edit the\n")
        f.write("   source data and re-run the script instead of editing by hand.\n")
        f.write("   Facts: Steam store (official) + Wikipedia (reference) + HowLongToBeat\n")
        f.write("   figures quoted by secondary sites. Missing keys = not verified. */\n")
        f.write("GZ.addProducts(" + json.dumps(products, ensure_ascii=False, indent=1) + ");\n")
    os.makedirs(os.path.join(ROOT, "tools", "source-data"), exist_ok=True)
    titles = {r["id"]: r["title"] for r in rows}
    json.dump(pending + [{"id": g, "cat": "game", "name": titles.get(g, g), "pending": {"reason": r, "searched": ["Steam store API (app id from the games list)"]}} for g, r in skipped if g not in {x["id"] for x in pending}],
              open(os.path.join(ROOT, "tools", "source-data", "pending-games.json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print("games:", len(products), "skipped:", skipped, file=sys.stderr)


if __name__ == "__main__":
    main()
