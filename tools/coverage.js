/* Data coverage report — per category, per field and per source.
   Usage (from the project root):  node tools/coverage.js
   Writes docs/DATA_COVERAGE.md and docs/data-coverage.json.
   Coverage = share of the category's schema fields that hold a populated value without an unverified flag (the same rule as GZ.coverage on the product page). */
"use strict";
const fs = require("fs"), vm = require("vm"), path = require("path");
const ROOT = path.join(__dirname, "..");
const ctx = { console, Intl, Math, JSON, Date, URLSearchParams, document: {}, location: { search: "", hash: "" },
  localStorage: { getItem() { return null; }, setItem() {} } };
ctx.window = ctx;
vm.createContext(ctx);
for (const f of ["specs.js", "taxonomy.js"].map((x) => "js/data/" + x).concat(["js/core.js"],
  ["products-games", "products-consoles", "products-pc", "products-displays", "products-accessories", "benchmarks"].map((x) => `js/data/${x}.js`)))
  vm.runInContext(fs.readFileSync(path.join(ROOT, f), "utf8"), ctx, { filename: f });
const GZ = ctx.GZ;
const has = (p, k) => p.specs[k] !== undefined && p.specs[k] !== null && p.specs[k] !== "" && !(p.unverified || []).includes(k);
const pct = (a, b) => (b ? Math.round((1000 * a) / b) / 10 : 0);
const benched = new Set((GZ.benchmarks || []).flatMap((s) => Object.keys(s.results)));
const catName = (c) => (GZ.categories && GZ.categories[c] && (GZ.categories[c].en || GZ.categories[c].name)) || c;

/* ---------- per category */
const cats = {};
for (const p of GZ.products) (cats[p.cat] = cats[p.cat] || []).push(p);
const perCat = Object.entries(cats).map(([cat, list]) => {
  const covs = list.map((p) => GZ.coverage(p));
  const group = GZ.specGroup(list[0]);
  const fields = [];
  for (const sec of GZ.specs[group] || []) for (const f of sec.fields) {
    const applicable = list.filter((p) => GZ.sectionApplies(sec, p));
    if (!applicable.length) continue;
    const n = applicable.filter((p) => has(p, f.key)).length;
    fields.push({ section: sec.id, key: f.key, label: f.en || (f.label && f.label.en) || f.key, filled: n, of: applicable.length, pct: pct(n, applicable.length) });
  }
  return {
    cat, name: catName(cat), products: list.length,
    avg: Math.round(covs.reduce((a, b) => a + b, 0) / covs.length), min: Math.min(...covs), max: Math.max(...covs),
    benchmarked: ["gpu", "cpu"].includes(cat) ? list.filter((p) => benched.has(p.id)).length : null,
    lowest: list.map((p, i) => [p.id, covs[i]]).sort((a, b) => a[1] - b[1]).slice(0, 3),
    fields,
  };
}).sort((a, b) => b.products - a.products);

/* ---------- per source (host) and per source type */
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return "(calculated / no URL)"; } };
const bySrc = {}, byType = {};
let totalValues = 0, tracedValues = 0;
for (const p of GZ.products) {
  const valueKeys = Object.keys(p.specs).filter((k) => has(p, k));
  totalValues += valueKeys.length;
  const traced = new Set();
  for (const s of p.sources || []) {
    const h = host(s.url), covers = (s.covers || []).filter((k) => valueKeys.includes(k));
    covers.forEach((k) => traced.add(k));
    const e = (bySrc[h] = bySrc[h] || { host: h, products: new Set(), values: 0, cats: new Set() });
    e.products.add(p.id); e.values += covers.length; e.cats.add(p.cat);
    const t = (byType[s.type || "reference"] = byType[s.type || "reference"] || { type: s.type || "reference", products: new Set(), values: 0 });
    t.products.add(p.id); t.values += covers.length;
  }
  tracedValues += traced.size;
}
const srcRows = Object.values(bySrc).map((e) => ({ host: e.host, products: e.products.size, values: e.values, categories: [...e.cats].sort() })).sort((a, b) => b.values - a.values);
const typeRows = Object.values(byType).map((e) => ({ type: e.type, products: e.products.size, values: e.values })).sort((a, b) => b.values - a.values);

/* ---------- games: scores and playtime */
const games = cats.game || [];
const gameKeys = ["metacritic", "opencritic", "pcgamer", "steamPositive", "steamReviews", "ign", "gamespot", "eurogamer", "main", "extras", "complete", "allStyles", "pcMin", "pcRec", "storageGb", "arabicInterface", "arabicSubtitles"];
const gameRows = gameKeys.filter((k) => GZ.fieldDef("game", k)).map((k) => {
  const n = games.filter((p) => has(p, k)).length;
  return { key: k, label: GZ.fieldDef("game", k).en || k, filled: n, of: games.length, pct: pct(n, games.length) };
});
const imgSources = {};
for (const p of GZ.products) { const s = (p.image && (p.image.sourceName || p.image.source)) || "unknown"; imgSources[s] = (imgSources[s] || 0) + 1; }

const all = GZ.products.map((p) => GZ.coverage(p));
const summary = { products: GZ.products.length, avgCoverage: Math.round(all.reduce((a, b) => a + b, 0) / all.length), values: totalValues, valuesTracedToSource: tracedValues, tracedPct: pct(tracedValues, totalValues) };
fs.writeFileSync(path.join(ROOT, "docs/data-coverage.json"), JSON.stringify({ summary, perCat, games: gameRows, sources: srcRows, sourceTypes: typeRows, imageSources: imgSources }, null, 1));

/* ---------- Markdown */
let md = `# Data coverage report\n\nGenerated by \`node tools/coverage.js\` from the shipped data (${new Date().toISOString().slice(0, 10)}). Coverage = share of a category's specification fields that hold a populated value without an unverified flag. A missing value is shown as "Not available" in the store, never as zero.\n\n`;
md += `**${summary.products} products · average coverage ${summary.avgCoverage}% · ${summary.values} specification values, ${summary.tracedPct}% of them linked to a named source.**\n\n`;
md += `## 1. Per category\n\n| Category | Products | Avg coverage | Min–max | With benchmarks | Lowest-coverage products |\n|---|---:|---:|---:|---:|---|\n`;
for (const c of perCat) md += `| ${c.name} (\`${c.cat}\`) | ${c.products} | ${c.avg}% | ${c.min}–${c.max}% | ${c.benchmarked === null ? "—" : `${c.benchmarked}/${c.products}`} | ${c.lowest.map(([id, v]) => `${id} (${v}%)`).join(", ")} |\n`;
md += `\n## 2. Games — scores and playtime (${games.length} games)\n\n| Field | Filled | Share |\n|---|---:|---:|\n`;
for (const r of gameRows) md += `| ${r.label} | ${r.filled}/${r.of} | ${r.pct}% |\n`;
md += `\n## 3. Per source (by website)\n\nValues = number of specification values the source is cited for (a value can be cited by two sources).\n\n| Source | Products | Values | Categories |\n|---|---:|---:|---|\n`;
for (const r of srcRows) md += `| ${r.host} | ${r.products} | ${r.values} | ${r.categories.join(", ")} |\n`;
md += `\n## 4. Per source type\n\n| Type | Products | Values |\n|---|---:|---:|\n`;
for (const r of typeRows) md += `| ${r.type} | ${r.products} | ${r.values} |\n`;
md += `\n## 5. Image sources\n\n| Image source | Products |\n|---|---:|\n`;
for (const [k, v] of Object.entries(imgSources).sort((a, b) => b[1] - a[1])) md += `| ${k} | ${v} |\n`;
md += `\n## 6. Field coverage per category\n\nFields below 50% are the main gaps to fill in a future version.\n`;
for (const c of perCat) {
  md += `\n### ${c.name} (${c.products})\n\n| Field | Filled | Share |\n|---|---:|---:|\n`;
  for (const f of c.fields) md += `| ${f.label} | ${f.filled}/${f.of} | ${f.pct < 50 ? `**${f.pct}%**` : f.pct + "%"} |\n`;
}
fs.writeFileSync(path.join(ROOT, "docs/DATA_COVERAGE.md"), md);
console.log(JSON.stringify(summary), "\n" + perCat.map((c) => `${c.cat}:${c.products}:${c.avg}%`).join(" "));
