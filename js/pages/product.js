/* =====================================================================
   GameZone — pages/product.js   (product.html?id=…)
   One template for every category: it reads the product's spec group
   from js/data/specs.js, so new categories need no new page code.
   ===================================================================== */
window.GZ = window.GZ || {};
GZ.pages = GZ.pages || {};

(function () {
  "use strict";
  const { esc, t, L, state } = GZ;

  /** The source entry that documents a spec key (if any). */
  GZ.sourceFor = (p, key) => p.sources.find((s) => (s.covers || []).includes(key));

  function sourceLink(s) {
    if (!s) return "";
    if (!s.url) return `<span>${esc(s.name)}</span>`; // calculated values have no URL
    return `<a href="${esc(s.url)}" rel="noopener" target="_blank">${esc(s.name)}<span class="sr-only"> (opens in a new tab)</span></a>`;
  }

  function specTables(p) {
    const group = GZ.specGroup(p);
    return (GZ.specs[group] || [])
      .filter((sec) => GZ.sectionApplies(sec, p))
      .map((sec) => {
        const rows = sec.fields
          .map((f) => {
            const raw = p.specs[f.key];
            const unverified = p.unverified.includes(f.key);
            const value = unverified ? `<span class="na">${t("notVerified")}</span>` : GZ.fmt(f, raw);
            const src = GZ.sourceFor(p, f.key);
            const kind = GZ.engine.isMissing(raw) ? "" : `<span class="kind kind-${f.kind}">${t("kind." + f.kind)}</span>`;
            return `<tr><th scope="row">${esc(L(f))}</th><td>${value}</td><td class="src-cell">${kind}${src && !GZ.engine.isMissing(raw) ? " " + sourceLink(src) : ""}</td></tr>`;
          })
          .join("");
        return `<details class="spec-block" open><summary><h3>${esc(L(sec))}</h3></summary>
          <div class="table-wrap" role="region" tabindex="0" aria-label="${esc(L(sec))}"><table class="spec-table"><caption class="sr-only">${esc(L(sec))} — ${esc(p.name)}</caption>
          <thead><tr><th scope="col">${t("specifications")}</th><th scope="col">${esc(p.name)}</th><th scope="col">${t("sources")}</th></tr></thead><tbody>${rows}</tbody></table></div></details>`;
      })
      .join("");
  }

  function scoreTile(p, key) {
    const f = GZ.fieldDef("game", key), v = p.specs[key];
    if (GZ.engine.isMissing(v)) return `<li class="score missing"><span class="score-name">${esc(L(f))}</span><span class="score-val na">${t("notAvailable")}</span></li>`;
    const src = GZ.sourceFor(p, key);
    const scale = f.unit === "%" ? 100 : Number(f.unit.slice(1));
    const pct = scale ? Math.round((v / scale) * 100) : 0;
    const note = p.scoreNotes && p.scoreNotes[key] ? `<small>${esc(p.scoreNotes[key])}</small>` : "";
    return `<li class="score"><span class="score-name">${esc(L(f))}</span><span class="score-val">${GZ.fmt(f, v)}</span>
      ${GZ.barSvg(pct, "score-meter")}${note}${src ? `<small>${sourceLink(src)}</small>` : ""}</li>`;
  }

  function reviews(p) {
    if (p.cat !== "game") return "";
    const critics = ["metacritic", "opencritic", "ign", "gamespot", "pcgamer", "eurogamer"];
    const steam = p.specs.steamPositive !== undefined
      ? scoreTile(p, "steamPositive")
      : `<li class="score missing"><span class="score-name">${esc(L(GZ.fieldDef("game", "steamPositive")))}</span><span class="score-val na">${t("notAvailable")}</span></li>`;
    const count = p.specs.steamReviews ? `<p class="note">${esc(L(GZ.fieldDef("game", "steamReviews")))}: ${GZ.num(p.specs.steamReviews)}</p>` : "";
    return `<section class="block" aria-labelledby="revTitle"><h2 id="revTitle">${t("reviewsTitle")}</h2>
      <div class="two-col"><div><h3>${t("critics")}</h3><ul class="scores">${critics.map((k) => scoreTile(p, k)).join("")}</ul></div>
      <div><h3>${t("players")}</h3><ul class="scores">${steam}</ul>${count}</div></div></section>`;
  }

  function playtime(p) {
    if (p.cat !== "game") return "";
    const keys = ["main", "extras", "complete", "allStyles"];
    const rows = keys.map((k) => {
      const f = GZ.fieldDef("game", k), v = p.specs[k];
      return { label: esc(L(f)), value: typeof v === "number" ? v : null, text: typeof v === "number" ? t("hours", { n: GZ.num(v, 1) }) : "" };
    });
    const src = GZ.sourceFor(p, "main");
    return `<section class="block" aria-labelledby="ptTitle"><h2 id="ptTitle">${t("playtimeTitle")}</h2>
      ${GZ.bars(rows, { cls: "bars-time" })}${src ? `<p class="note">${t("sources")}: ${sourceLink(src)}${src.note ? " — " + esc(src.note) : ""}</p>` : ""}</section>`;
  }

  /** Every benchmark suite that tested this product, shown against nearby rivals. */
  function benchmarks(p) {
    const suites = (GZ.benchmarks || []).filter((s) => s.results[p.id]);
    if (!suites.length) {
      // GPUs and CPUs are expected to have benchmarks: say so instead of hiding the gap.
      const tested = (GZ.benchmarks || []).some((s) => s.group === GZ.specGroup(p));
      return tested ? `<section class="block" id="benchNone" aria-labelledby="benchTitle"><h2 id="benchTitle">${t("benchTitle")}</h2><p class="note">${t("benchNone")}</p></section>` : "";
    }
    return `<section class="block" aria-labelledby="benchTitle"><h2 id="benchTitle">${t("benchTitle")}</h2>${suites
      .map((s) => {
        const ranked = Object.entries(s.results).map(([id, r]) => [GZ.byId(id), GZ.engine.benchValue(r), r]).filter(([q, v]) => q && typeof v === "number").sort((a, b) => b[1] - a[1]);
        const i = ranked.findIndex(([q]) => q.id === p.id);
        const slice = ranked.slice(Math.max(0, i - 2), i + 3);
        const rows = slice.map(([q, v, r]) => ({ label: q.id === p.id ? `<b>${esc(q.name)}</b>` : `<a href="${GZ.productUrl(q)}">${esc(q.name)}</a>`, value: v, highlight: q.id === p.id, text: GZ.num(v, 1) + (s.unit || "") + (r.fps ? ` · ${GZ.num(r.fps, 1)} FPS` : "") }));
        return `<figure class="bench"><figcaption><b>${esc(L(s.title))}</b><small>${esc(s.source.name)} · ${GZ.fmtDate(s.source.updated || s.source.published)} — <a href="${esc(s.source.url)}" rel="noopener" target="_blank">${t("sources")}</a></small></figcaption>${GZ.bars(rows)}
          <details class="cond"><summary>${t("conditions")}</summary><p>${esc(s.conditions)}</p></details></figure>`;
      })
      .join("")}</section>`;
  }

  function sourcesList(p) {
    if (!p.sources.length) return "";
    return `<section class="block" aria-labelledby="srcTitle"><h2 id="srcTitle">${t("sources")}</h2><ul class="sources">${p.sources
      .map((s) => `<li><span class="kind">${t("src." + (s.type || "reference"))}</span> ${sourceLink(s)} <small>${t("accessed", { d: GZ.fmtDate(s.accessed) })}</small>${s.note ? ` <small>— ${esc(s.note)}</small>` : ""}</li>`)
      .join("")}</ul></section>`;
  }

  function imageCredit(p) {
    const im = p.image || {};
    if (p.cat === "game" && im.holder) return t("coverCredit", { h: esc(im.holder) });
    // The build stores one attribution line per image (author, licence and the real source:
    // Wikimedia Commons, Steam, a manufacturer's media page, ...).
    const text = im.attribution || (im.author ? t("imageCreditFull", { a: im.author, l: im.license }) : "");
    if (!text) return "";
    const link = im.page || im.original;
    const pictured = im.exactModel && im.exactModel !== p.name ? ` <small>${t("pictured", { m: esc(im.exactModel) })}</small>` : "";
    return esc(text) + (link ? ` — <a href="${esc(link)}" rel="noopener" target="_blank">${t("sources")}</a>` : "") + pictured;
  }

  function keyFacts(p) {
    const group = GZ.specGroup(p);
    const keys = (GZ.cardSpecs[group] || []).concat(group === "game" ? ["developer", "publisher", "released"] : ["released"]);
    const items = [...new Set(keys)].map((k) => {
      const f = GZ.fieldDef(group, k), v = k === "released" ? p.specs.released || p.released : p.specs[k];
      if (!f || GZ.engine.isMissing(v)) return "";
      return `<div><dt>${esc(L(f))}</dt><dd>${GZ.fmt(f, v)}</dd></div>`;
    }).join("");
    return items ? `<dl class="facts">${items}</dl>` : "";
  }

  GZ.pages.product = {
    render(main) {
      const p = GZ.byId(GZ.params.get("id"));
      if (!p) {
        document.title = t("notFound") + " | GameZone";
        main.innerHTML = `${GZ.breadcrumbs([{ label: t("page.index"), href: "index.html" }, { label: t("notFound"), href: "#" }])}
          <h1>${t("notFound")}</h1>${GZ.empty(t("notFound"), t("notFoundText"), `<a class="btn btn-primary" href="index.html">${t("page.index")}</a>`)}`;
        return;
      }
      // Remember as recently viewed (most recent first, max 8).
      state.recent = [p.id, ...state.recent.filter((id) => id !== p.id)].slice(0, 8);
      GZ.save("recent", state.recent);
      document.title = p.name + " | GameZone";

      const dept = GZ.deptOf(p.cat);
      const trail = [{ label: t("page.index"), href: "index.html" }];
      if (dept) trail.push({ label: L(dept.label), href: dept.page + (dept.cats.length > 1 || dept.page === "accessories.html" ? "?cat=" + p.cat : "") });
      if (dept && dept.page === "accessories.html") trail.push({ label: GZ.catLabel(p.cat), href: GZ.catUrl(p.cat) });
      if (GZ.subLabel(p)) trail.push({ label: GZ.subLabel(p), href: GZ.catUrl(p.cat, p.sub) });
      trail.push({ label: p.name, href: "#" });

      const related = GZ.products.filter((q) => q.cat === p.cat && q.id !== p.id).sort((a, b) => (a.sub === p.sub ? 0 : 1) - (b.sub === p.sub ? 0 : 1) || Math.abs(a.price - p.price) - Math.abs(b.price - p.price)).slice(0, 4);
      const cov = GZ.coverage(p);
      const maxQty = Math.max(1, p.stock - (state.cart[p.id] || 0));

      main.innerHTML = `${GZ.breadcrumbs(trail)}
        <div class="product-top">
          <figure class="gallery card--${esc(GZ.specGroup(p))}"><div class="gallery-media"><img src="${GZ.imgSrc(p)}" alt="${esc(GZ.alt(p))}"></div>
            <figcaption>${imageCredit(p)}</figcaption></figure>
          <div class="buybox">
            <p class="card-kicker">${esc(p.brand)} · ${esc(GZ.catLabel(p.cat, true))}${GZ.subLabel(p) ? " · " + esc(GZ.subLabel(p)) : ""}</p>
            <h1>${esc(p.name)}</h1>
            ${p.model && p.model !== p.name ? `<p class="model">${esc(p.model)}</p>` : ""}
            <p class="desc">${esc(L(p.desc))}</p>
            ${keyFacts(p)}
            <div class="buy-row">${GZ.priceHtml(p)}<span class="stock${p.stock <= 0 ? " out" : ""}">${GZ.stockText(p)}</span></div>
            <p class="note">${t("pricesDemo")}</p>
            ${p.stock > 0 ? `<div class="qty-row"><div class="field inline"><label for="qty">${t("quantity")}</label><input id="qty" type="number" min="1" max="${maxQty}" value="1" inputmode="numeric"></div>${GZ.cartBtn(p)}</div>` : ""}
            <div class="row-actions">${GZ.wishBtn(p)}${GZ.compareBtn(p)}</div>
            <div class="coverage-box"><span>${t("coverage")}</span><meter min="0" max="100" value="${cov}" aria-label="${t("coverage")}">${cov}%</meter><b>${cov}%</b><small>${t("coverageHelp")}</small></div>
            ${p.compat.length ? `<p class="compat"><b>${t("compat")}:</b> ${p.compat.map(esc).join(" · ")}</p>` : ""}
          </div>
        </div>
        ${reviews(p)}
        ${playtime(p)}
        ${benchmarks(p)}
        <section class="block" aria-labelledby="specTitle"><h2 id="specTitle">${t("specifications")}</h2>
          <p class="legend"><b>${t("prov")}:</b> ${["o", "m", "c", "u", "p", "t"].map((k) => `<span class="kind kind-${k}">${t("kind." + k)}</span>`).join(" ")}</p>
          ${specTables(p)}</section>
        ${related.length ? `<section class="block" aria-labelledby="cmpTitle"><h2 id="cmpTitle">${t("compareWith")}</h2><ul class="quick-compare">${related
          .slice(0, 3).map((q) => `<li><a href="compare.html?ids=${encodeURIComponent(p.id)},${encodeURIComponent(q.id)}">${esc(p.name)} <span>${t("vs")}</span> ${esc(q.name)}</a></li>`).join("")}</ul></section>` : ""}
        ${sourcesList(p)}
        ${related.length ? `<section class="block" aria-labelledby="relTitle"><h2 id="relTitle">${t("related")}</h2>${GZ.grid(related)}</section>` : ""}`;
    },
  };
})();
