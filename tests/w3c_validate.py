"""Validate the ten HTML pages and the CSS files with the official W3C services.

* HTML → Nu HTML Checker  (https://validator.w3.org/nu/, JSON output)
* CSS  → W3C CSS Validator (https://jigsaw.w3.org/css-validator/, JSON output)

Privacy: the student's name and ID appear in the static footer of every page.
Before a page is sent, those two strings are replaced by neutral placeholder
text of the same kind (plain text inside the same elements), so the markup
that is validated is otherwise byte-for-byte the shipped file. CSS contains no
personal data and is sent unchanged. Requests are spaced out politely.

Run from the project root:  python3 -I tests/w3c_validate.py  → docs/w3c-results.json
"""
import json, time, urllib.request, urllib.parse, uuid
from pathlib import Path as P

PRIVATE = ["GameZone Team", "فريق المشروع", "REDACTED"]
UA = "GameZone-course-project-validator/1.0"
out = {"html": {}, "css": {}, "service": {"html": "https://validator.w3.org/nu/", "css": "https://jigsaw.w3.org/css-validator/"},
       "date": time.strftime("%Y-%m-%d %H:%M UTC", time.gmtime()), "note": "Student name and ID replaced by placeholder text in the copies sent."}


def nu(html):
    req = urllib.request.Request("https://validator.w3.org/nu/?out=json", data=html.encode("utf-8"),
                                 headers={"Content-Type": "text/html; charset=utf-8", "User-Agent": UA})
    return json.load(urllib.request.urlopen(req, timeout=60))


def jigsaw(css):
    boundary = uuid.uuid4().hex
    body = (f"--{boundary}\r\nContent-Disposition: form-data; name=\"text\"\r\n\r\n{css}\r\n"
            f"--{boundary}\r\nContent-Disposition: form-data; name=\"profile\"\r\n\r\ncss3svg\r\n"
            f"--{boundary}\r\nContent-Disposition: form-data; name=\"output\"\r\n\r\njson\r\n--{boundary}--\r\n").encode("utf-8")
    req = urllib.request.Request("https://jigsaw.w3.org/css-validator/validator", data=body,
                                 headers={"Content-Type": "multipart/form-data; boundary=" + boundary, "User-Agent": UA})
    return json.load(urllib.request.urlopen(req, timeout=90))


for f in sorted(P(".").glob("*.html")):
    html = f.read_text(encoding="utf-8")
    for s in PRIVATE:
        html = html.replace(s, "Student")
    r = nu(html)
    msgs = r.get("messages", [])
    out["html"][f.name] = {"errors": [m for m in msgs if m.get("type") == "error"], "warnings": [m for m in msgs if m.get("subType") == "warning"],
                           "infos": len([m for m in msgs if m.get("type") == "info" and m.get("subType") != "warning"])}
    print(f.name, "errors", len(out["html"][f.name]["errors"]), "warnings", len(out["html"][f.name]["warnings"]), flush=True)
    time.sleep(2)

for f in sorted(P("css").glob("*.css")):
    r = jigsaw(f.read_text(encoding="utf-8"))["cssvalidation"]
    errs = r.get("errors", [])
    warns = r.get("warnings", [])
    out["css"][f.name] = {"valid": r.get("validity"), "errors": errs, "warnings": len(warns),
                          "warningSamples": [w.get("message", "")[:160] for w in warns[:8]],
                          "warningTypes": dict(__import__("collections").Counter(w.get("message", "")[:90] for w in warns))}
    print(f.name, "valid", r.get("validity"), "errors", len(errs), "warnings", len(warns), flush=True)
    time.sleep(3)

P("docs/w3c-results.json").write_text(json.dumps(out, indent=1, ensure_ascii=False))
ok = all(not v["errors"] for v in out["html"].values()) and all(v["valid"] for v in out["css"].values())
print("ALL VALID" if ok else "ISSUES FOUND")
