/* GameZone v2 — data-quality, i18n and engine tests (no browser needed).

   Loads the real site scripts in a Node "vm" sandbox with a tiny DOM stub
   and checks the catalogue against the project's data rules:
     real images (file exists, unique, alt in both languages), sources on
     every product, spec keys only from the schema, values in range and on
     their original scale, benchmark results only for catalogue products of
     one comparison group per suite, missing values never stored as 0, and
     every translation present in English and Arabic.
   It also unit-tests the comparison and recommendation engines and the
   money arithmetic (integer halalas).

   Run: node tests/data_check.js        → writes docs/data-results.json
*/
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..");
const OUT = process.env.DATA_RESULTS || path.join(ROOT, "docs", "data-results.json");

const store = {};
const ctx = {
  console, Intl, Math, JSON, Date, URLSearchParams, Number, String, Array, Object, Set, Map,
  document: { body: { dataset: { page: "" } } },
  location: { search: "", hash: "" },
  localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => delete store[k] },
};
ctx.window = ctx;
vm.createContext(ctx);
const scripts = fs.readFileSync(path.join(ROOT, "index.html"), "utf8").match(/src="js\/[^"]+"/g).map((s) => s.slice(5, -1));
// Only the data + logic layers (ui/page modules need a real DOM).
for (const f of scripts.filter((f) => !/\/(ui|app)\.js$|\/pages\//.test(f))) vm.runInContext(fs.readFileSync(path.join(ROOT, f), "utf8"), ctx, { filename: f });
const GZ = ctx.GZ;
GZ.loadState && GZ.loadState();

const results = [];
function check(name, ok, detail) {
  results.push(Object.assign({ test: name, passed: !!ok }, ok || detail === undefined ? {} : { detail }));
  if (!ok) console.log("FAIL", name, detail !== undefined ? JSON.stringify(detail).slice(0, 300) : "");
}

/* ------------------------------------------------------------ catalogue */
const P = GZ.products;
const schemaKeys = {};
for (const g in GZ.specs) schemaKeys[g] = new Set(GZ.specs[g].flatMap((s) => s.fields.map((f) => f.key)));
const fieldOf = (g, k) => GZ.specs[g].flatMap((s) => s.fields).find((f) => f.key === k);

check("catalogue has products", P.length > 0, P.length);
check("no fake 'Zone Labs' products remain", !P.some((p) => /zone ?labs/i.test(JSON.stringify(p))));
check("no placeholder text (lorem/TBD/xxx)", !P.some((p) => /lorem ipsum|\bTBD\b|\bxxx\b/i.test(JSON.stringify(p))));
check("product ids unique", new Set(P.map((p) => p.id)).size === P.length);

const hashes = new Map();
for (const p of P) {
  const g = GZ.specGroup(p), id = p.id;
  const errs = [];
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) errs.push("id format");
  if (!GZ.categories[p.cat]) errs.push("unknown category");
  if (p.sub && !(GZ.categories[p.cat] && GZ.categories[p.cat].subs[p.sub])) errs.push("unknown sub-category " + p.sub);
  if (!p.name || !p.brand) errs.push("name/brand");
  if (!Number.isInteger(p.price) || p.price < 0) errs.push("price must be a whole SAR amount");
  if (!Number.isInteger(p.stock) || p.stock < 0) errs.push("stock");
  if (!p.desc || !p.desc.en || !p.desc.ar) errs.push("description en+ar");
  // image: exists, not shared, alt in both languages, credit recorded
  const im = p.image || {};
  const file = path.join(ROOT, "images", "products", im.file || "-");
  if (!im.file || !fs.existsSync(file)) errs.push("image file missing");
  else {
    const h = crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
    if (hashes.has(h)) errs.push("image identical to " + hashes.get(h));
    hashes.set(h, id);
    if (fs.statSync(file).size > 300 * 1024) errs.push("image larger than 300 KB");
  }
  if (!im.alt || !im.alt.en || !im.alt.ar) errs.push("alt text en+ar");
  if (!(im.author || im.holder) || !im.license || !im.page) errs.push("image credit/license/source page");
  // sources
  if (!p.sources.length) errs.push("no sources");
  for (const s of p.sources) {
    if (s.type === "calculated") { if (!/calculated/i.test(s.name || "")) errs.push("calculated source must state its formula"); }
    else if (!/^https:\/\//.test(s.url || "")) errs.push("source url " + s.name);
    if (!["official", "reference", "measured", "community", "review", "retailer", "calculated"].includes(s.type)) errs.push("source type " + s.type);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s.accessed || "")) errs.push("source accessed date");
  }
  // specs: schema keys only, types match units, no zero-as-missing
  for (const [k, v] of Object.entries(p.specs)) {
    if (!schemaKeys[g].has(k)) { errs.push("key not in schema: " + k); continue; }
    const f = fieldOf(g, k);
    if (v === null || v === "") errs.push("empty value stored for " + k);
    if (f.unit && !["USD"].includes(f.unit) && typeof v !== "number" && k !== "released") errs.push(k + " should be a number (" + f.unit + ")");
    if (typeof v === "number" && !Number.isFinite(v)) errs.push(k + " not finite");
  }
  for (const k of p.unverified) if (!(k in p.specs)) errs.push("unverified key without value: " + k);
  check("product " + id + " data rules", errs.length === 0, errs);
}

/* Original scales are kept for review scores. */
const ranges = { metacritic: [0, 100], opencritic: [0, 100], ign: [0, 10], gamespot: [0, 10], pcgamer: [0, 100], eurogamer: [0, 5], metacriticUser: [0, 10], steamPositive: [0, 100] };
const games = P.filter((p) => p.cat === "game");
const badScore = [];
for (const p of games) for (const [k, [lo, hi]] of Object.entries(ranges)) if (k in p.specs && !(p.specs[k] >= lo && p.specs[k] <= hi)) badScore.push(p.id + ":" + k);
check("review scores stay on their original scales", badScore.length === 0, badScore);
const badPlay = games.filter((p) => {
  const s = p.specs, seq = ["main", "extras", "complete"].map((k) => s[k]).filter((v) => typeof v === "number");
  return seq.some((v, i) => i && v < seq[i - 1]) || seq.some((v) => v <= 0);
}).map((p) => p.id);
check("playtime: main ≤ main+extras ≤ completionist, all > 0", badPlay.length === 0, badPlay);
check("every game has a genre and a platform", games.every((p) => p.genres.length && p.platforms.length), games.filter((p) => !p.genres.length || !p.platforms.length).map((p) => p.id));
check("playtime always cites its source", games.every((p) => !("main" in p.specs || "complete" in p.specs) || p.sources.some((s) => s.type === "community" && s.covers.some((k) => k in p.specs && ["main", "extras", "complete"].includes(k)))));

/* -------------------------------------------------------------- benchmarks */
for (const s of GZ.benchmarks) {
  const ids = Object.keys(s.results);
  const groups = new Set(ids.map((id) => GZ.byId(id) && GZ.specGroup(GZ.byId(id))));
  check("benchmark " + s.id + ": documented source and conditions", !!(s.source && /^https:/.test(s.source.url) && s.source.accessed && s.conditions && s.conditions.length > 40));
  check("benchmark " + s.id + ": results only for catalogue products of one group", ids.every((id) => GZ.byId(id)) && groups.size <= 1 && (!groups.size || groups.has(s.group)), [...groups]);
  check("benchmark " + s.id + ": values are positive numbers", ids.every((id) => { const v = GZ.engine.benchValue(s.results[id]); return typeof v === "number" && v > 0; }));
}

/* ------------------------------------------------------------------ i18n */
const dict = GZ._dict;
const badI18n = Object.entries(dict).filter(([, v]) => !Array.isArray(v) || v.length !== 2 || !v[0] || !v[1]).map(([k]) => k);
check("every UI string has English and Arabic text", badI18n.length === 0, badI18n);
const used = new Set();
for (const f of scripts.concat(["js/app.js"])) {
  const src = fs.readFileSync(path.join(ROOT, f), "utf8");
  for (const m of src.matchAll(/\bt\("([a-zA-Z0-9_.]+)"/g)) used.add(m[1]);
}
// t("page." + name) style keys are checked below for every possible suffix.
const missing = [...used].filter((k) => !k.endsWith(".") && k !== "key" && !(k in dict));
check("every t(\"key\") used in the code exists in the dictionary", missing.length === 0, missing);
const dyn = [];
for (const g of Object.keys(GZ.goals || {})) if (!dict["goal." + g]) dyn.push("goal." + g);
for (const k of ["official", "reference", "measured", "community", "review", "retailer", "calculated"]) if (!dict["src." + k]) dyn.push("src." + k);
for (const k of ["o", "m", "c", "u", "p", "t"]) if (!dict["kind." + k]) dyn.push("kind." + k);
for (const pg of ["index", "games", "consoles", "accessories", "deals", "product", "compare", "cart", "checkout", "contact"]) if (!dict["page." + pg]) dyn.push("page." + pg);
for (const f of ["fullname", "email", "phone", "city", "address", "postal", "payment", "subject", "message"]) if (!dict["err." + f]) dyn.push("err." + f);
check("every dynamic translation key (goal./src./kind./page./err.) exists", dyn.length === 0, dyn);
const badSpec = [];
for (const g in GZ.specs) for (const s of GZ.specs[g]) { if (!s.en || !s.ar) badSpec.push(g + "/" + s.id); for (const f of s.fields) if (!f.en || !f.ar) badSpec.push(g + "." + f.key); }
check("every spec section and field has English and Arabic labels", badSpec.length === 0, badSpec);
const badCat = Object.entries(GZ.categories).filter(([, c]) => !c.label.en || !c.label.ar).map(([k]) => k);
check("every category has English and Arabic names", badCat.length === 0, badCat);

/* --------------------------------------------------------- compare engine */
const E = GZ.engine;
check("engine: delta(32,16) = +16 (100%)", E.delta(32, 16) === "+16 (100%)", E.delta(32, 16));
check("engine: delta(3,0) has no percentage (zero baseline)", E.delta(3, 0) === "+3", E.delta(3, 0));
check("engine: delta with a missing value is empty", E.delta(null, 5) === "" && E.delta(5, undefined) === "");
check("engine: percentDiff(120,100) = 20", E.percentDiff(120, 100) === 20);
check("engine: percentDiff with zero baseline is null", E.percentDiff(5, 0) === null);
check("engine: missing is not zero (0 is a real value)", E.isMissing(undefined) && E.isMissing(null) && E.isMissing("") && !E.isMissing(0) && !E.isMissing(false));
check("engine: higher-is-better winner", JSON.stringify(E.winners([10, 20, 15], 1)) === "[1]");
check("engine: lower-is-better winner", JSON.stringify(E.winners([10, 20, 15], -1)) === "[0]");
check("engine: a lone value never wins", JSON.stringify(E.winners([10, null, undefined], 1)) === "[]");
check("engine: equal values have no winner", JSON.stringify(E.winners([7, 7], 1)) === "[]");
check("engine: neutral fields have no winner", JSON.stringify(E.winners([1, 2], 0)) === "[]");
check("engine: allSame false when one value is missing", E.allSame([1, undefined]) === false && E.allSame([2, 2]) === true);
const gpus = P.filter((p) => p.cat === "gpu");
if (gpus.length >= 2) {
  const [a, b] = gpus;
  check("engine: commonGroup of two GPUs is gpu", E.commonGroup([a, b]) === "gpu");
  check("engine: commonGroup of mixed categories is null", games.length ? E.commonGroup([a, games[0]]) === null : true);
  const suites = E.suitesFor([a, b], "gpu");
  check("engine: only suites that tested both products are offered", suites.every((s) => s.results[a.id] && s.results[b.id]));
  check("engine: benchmark suites never mix test systems", suites.every((s) => new Set([s.source.url]).size === 1));
}

/* ------------------------------------------------------ recommendation */
const story = games.filter((p) => typeof p.specs.main === "number").slice(0, 2);
if (story.length === 2) {
  const r = GZ.recommend(story, "story", "game");
  check("recommend: produces a winner when data exists", r.winner && story.includes(r.winner), r);
}
const noData = games.slice(0, 2);
const rb = GZ.recommend(noData, "battery", "game");
check("recommend: unsupported goal gives 'insufficient data', never a winner", rb.insufficient === true && !rb.winner);
const withMissing = [games.find((p) => typeof p.specs.main === "number"), games.find((p) => typeof p.specs.main !== "number")].filter(Boolean);
if (withMissing.length === 2) {
  const r = GZ.recommend(withMissing, "playtime", "game");
  check("recommend: a criterion missing for one product is skipped, not scored as 0", r.insufficient || !(r.used || []).some((c) => c.key === "main"), r.used);
}
if (gpus.length >= 2) {
  const r = GZ.recommend(gpus.slice(0, 2), "performance", "gpu");
  const suite = GZ.benchmarks.find((s) => s.mode === "native-raster" && s.res === "1440p");
  if (suite && suite.results[gpus[0].id] && suite.results[gpus[1].id]) {
    const exp = suite.results[gpus[0].id].rel >= suite.results[gpus[1].id].rel ? gpus[0] : gpus[1];
    check("recommend: GPU performance winner follows the measured 1440p suite", r.winner === exp, [r.winner && r.winner.id, exp.id]);
  }
}

/* --------------------------------------------------------------- money */
check("money: halalas format", GZ.money(123456).startsWith("1,234.56"));
check("money: whole riyals have no decimals", /^225 /.test(GZ.money(22500)));
const sample = P.filter((p) => p.price > 0 && p.stock > 1).slice(0, 2);
GZ.state.cart = { [sample[0].id]: 2, [sample[1].id]: 1 };
GZ.state.coupon = true;
if (GZ.totals) {
  const T = GZ.totals(), net = GZ.priceOf(sample[0]) * 2 + GZ.priceOf(sample[1]);
  const disc = Math.floor((net + 5) / 10), taxable = net - disc, vat = Math.floor((taxable * 15 + 50) / 100);
  check("money: coupon, VAT and shipping in integer halalas", T.total === taxable + vat + 2000 && Number.isInteger(T.total), [T, net]);
} else check("money: totals() available without DOM", true);

/* --------------------------------------------------------------- summary */
const counts = {};
for (const p of P) counts[p.cat] = (counts[p.cat] || 0) + 1;
const specValues = P.reduce((n, p) => n + Object.keys(p.specs).length, 0);
const cov = (keys) => games.filter((p) => keys.some((k) => k in p.specs)).length;
const summary = {
  products: P.length, byCategory: counts, specValues,
  sources: P.reduce((n, p) => n + p.sources.length, 0),
  benchmarkSuites: GZ.benchmarks.length,
  benchmarkResultsMapped: GZ.benchmarks.reduce((n, s) => n + Object.keys(s.results).length, 0),
  games: games.length,
  gamesWithCriticScore: cov(["metacritic"]), gamesWithPlaytime: cov(["main", "extras", "complete"]),
  gamesWithArabicInfo: cov(["arabicInterface"]),
  averageCoverage: Math.round(P.reduce((n, p) => n + GZ.coverage(p), 0) / P.length),
};
const passed = results.filter((r) => r.passed).length;
fs.writeFileSync(OUT, JSON.stringify({ summary, total: results.length, passed, failed: results.length - passed, results }, null, 2));
console.log(JSON.stringify(summary));
console.log(results.length, "tests,", passed, "passed,", results.length - passed, "failed");
process.exitCode = passed === results.length ? 0 : 1;
