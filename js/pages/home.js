/* =====================================================================
   GameZone — pages/home.js   (index.html, and index.html?q=… search)
   ===================================================================== */
window.GZ = window.GZ || {};
GZ.pages = GZ.pages || {};

(function () {
  "use strict";
  const { esc, t, L, state } = GZ;
  const ui = (GZ.homeUI = { slide: 0 });

  /** Spotlight: four featured products (first featured of key categories). */
  GZ.spotlight = function () {
    const pick = (cat) => GZ.products.filter((p) => p.cat === cat && p.featured)[0] || GZ.products.find((p) => p.cat === cat);
    return ["game", "console", "gpu", "handheld"].map(pick).filter(Boolean);
  };

  function hero() {
    const spots = GZ.spotlight();
    const p = spots[ui.slide % spots.length];
    return `<section class="hero" aria-labelledby="heroTitle">
      <div class="hero-text">
        <p class="kicker">${t("heroKicker")}</p>
        <h1 id="heroTitle">${t("heroTitle")}</h1>
        <p class="lead">${t("heroText")}</p>
        <div class="hero-cta"><a class="btn btn-primary btn-lg" href="compare.html${GZ.popularCompares()[0] ? "?ids=" + GZ.popularCompares()[0].join(",") : ""}">${GZ.icon("compare")}${t("heroCta")}</a>
          <a class="btn btn-ghost btn-lg" href="games.html">${t("heroCta2")}</a></div>
      </div>
      ${p ? `<section class="spot" aria-roledescription="carousel" aria-label="${GZ.state.lang === "ar" ? "منتجات مميزة" : "Spotlight"}">
        <div class="spot-card" aria-live="polite">
          <a class="spot-media card--${esc(GZ.specGroup(p))}" href="${GZ.productUrl(p)}"><img src="${GZ.imgSrc(p)}" alt="${esc(GZ.alt(p))}"></a>
          <div class="spot-info"><p class="card-kicker">${esc(GZ.catLabel(p.cat, true))} · ${ui.slide % spots.length + 1} / ${spots.length}</p>
            <h2 class="spot-title"><a href="${GZ.productUrl(p)}">${esc(p.name)}</a></h2>${GZ.priceHtml(p)}</div>
        </div>
        <div class="spot-nav"><button type="button" class="icon-btn" data-act="prev" aria-label="${GZ.state.lang === "ar" ? "السابق" : "Previous"}">${GZ.icon("arrowL")}</button>
          <button type="button" class="icon-btn" data-act="next" aria-label="${GZ.state.lang === "ar" ? "التالي" : "Next"}">${GZ.icon("arrowR")}</button></div>
      </section>` : ""}
    </section>`;
  }

  function stats() {
    const cats = new Set(GZ.products.map((p) => p.cat)).size;
    const srcs = new Set(GZ.products.flatMap((p) => p.sources.map((s) => s.url))).size;
    const values = GZ.products.reduce((a, p) => a + Object.keys(p.specs).filter((k) => !p.unverified.includes(k)).length, 0);
    return `<ul class="stats" aria-label="GameZone">${[[GZ.products.length, t("statProducts")], [cats, t("statCats")], [srcs, t("statSources")], [values, t("statFields")]]
      .map(([n, l]) => `<li><b>${GZ.num(n)}</b><span>${l}</span></li>`).join("")}</ul>`;
  }

  function categoryTiles() {
    const tiles = GZ.departments.flatMap((d) => d.cats).filter((c) => GZ.countIn(c));
    return `<section class="block" aria-labelledby="catTitle"><h2 id="catTitle">${t("shopBy")}</h2><ul class="cat-tiles">${tiles
      .map((c) => {
        const p = GZ.products.find((x) => x.cat === c && x.featured) || GZ.products.find((x) => x.cat === c);
        return `<li><a class="cat-tile" href="${GZ.catUrl(c)}"><img src="${GZ.imgSrc(p)}" alt="" loading="lazy"><span>${esc(GZ.catLabel(c))}</span><small>${GZ.countIn(c)} ${t("products")}</small></a></li>`;
      }).join("")}</ul></section>`;
  }

  function popular() {
    const pairs = GZ.popularCompares().slice(0, 6);
    if (!pairs.length) return "";
    return `<section class="block" aria-labelledby="popTitle"><h2 id="popTitle">${t("popularCompares")}</h2><ul class="vs-grid">${pairs
      .map((ids) => {
        const [a, b] = ids.map(GZ.byId);
        return `<li><a class="vs-card" href="compare.html?ids=${ids.join(",")}"><span class="vs-img"><img src="${GZ.imgSrc(a)}" alt="" loading="lazy"></span><span class="vs-mid">${t("vs")}</span><span class="vs-img"><img src="${GZ.imgSrc(b)}" alt="" loading="lazy"></span>
          <span class="vs-names">${esc(a.name)} <i>${t("vs")}</i> ${esc(b.name)}</span></a></li>`;
      }).join("")}</ul></section>`;
  }

  function row(id, title, list, link) {
    if (!list.length) return "";
    // A horizontal rail: never leaves empty grid slots, and scrolls with snap on every width.
    return `<section class="block home-row" aria-labelledby="${id}"><div class="block-head"><h2 id="${id}">${title}</h2>${link ? `<a href="${link}">${t("seeAll")} ${GZ.icon("chevron")}</a>` : ""}</div>${GZ.grid(list)}</section>`;
  }

  function why() {
    return `<section class="block why" aria-labelledby="whyTitle"><h2 id="whyTitle">${t("whyTitle")}</h2><ul class="why-grid">
      <li>${GZ.icon("shield")}<h3>${t("why1")}</h3><p>${t("why1t")}</p></li>
      <li>${GZ.icon("chart")}<h3>${t("why2")}</h3><p>${t("why2t")}</p></li>
      <li>${GZ.icon("star")}<h3>${t("why3")}</h3><p>${t("why3t")}</p></li></ul></section>`;
  }

  /** Full search results page: grouped by category. */
  function searchResults(q) {
    const groups = GZ.searchGroups(q, 0);
    const total = groups.reduce((a, g) => a + g.total, 0);
    return `${GZ.breadcrumbs([{ label: t("page.index"), href: "index.html" }, { label: t("searchLabel"), href: "#" }])}
      <div class="page-head" id="search"><h1>${t("searchLabel")}: “${esc(q)}”</h1><p class="lead" role="status">${t("results", { n: total })}</p></div>
      ${groups.length ? groups.map((g, i) => `<section class="block" aria-labelledby="sg${i}"><div class="block-head"><h2 id="sg${i}">${esc(GZ.catLabel(g.cat))} <span class="count">${g.total}</span></h2><a href="${GZ.catUrl(g.cat)}&amp;q=${encodeURIComponent(q)}">${t("seeAll")}</a></div>${GZ.grid(g.items)}</section>`).join("")
        : GZ.empty(t("searchNone"), t("noResultsHelp"))}`;
  }

  GZ.pages.index = {
    render(main) {
      const q = (GZ.params.get("q") || "").trim().slice(0, 80);
      if (q) { main.innerHTML = searchResults(q); return; }
      const topGames = GZ.products.filter((p) => p.cat === "game" && typeof p.specs.metacritic === "number").sort((a, b) => b.specs.metacritic - a.specs.metacritic).slice(0, 10);
      const deals = GZ.products.filter((p) => GZ.offOf(p)).sort((a, b) => GZ.offOf(b) - GZ.offOf(a)).slice(0, 10);
      const latest = GZ.products.filter((p) => p.cat !== "game" && p.released).sort((a, b) => String(b.released).localeCompare(String(a.released))).slice(0, 10);
      const recent = state.recent.map(GZ.byId).filter(Boolean).slice(0, 10);
      main.innerHTML = hero() + stats() + categoryTiles() + popular()
        + row("topGames", t("featuredGames"), topGames, "games.html?sort=rating")
        + row("deals", t("bestDeals"), deals, "deals.html")
        + row("latest", t("newHardware"), latest, "accessories.html?sort=newest")
        + row("recent", t("recentlyViewed"), recent, "")
        + why();
    },
  };
})();
