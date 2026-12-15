/* =====================================================================
   GameZone — pages/catalog.js
   Listing pages: games.html, consoles.html, accessories.html, deals.html
   • Sidebar filters (drawer on phones) built from the taxonomy and the
     per-category filter definitions (GZ.filtersFor).
   • Filters live in the URL (?cat=gpu&sub=amd&sort=priceLow …) so every
     filtered view can be bookmarked, shared and reached from the menu.
   ===================================================================== */
window.GZ = window.GZ || {};
GZ.pages = GZ.pages || {};

(function () {
  "use strict";
  const { esc, t, L, state, $, $$ } = GZ;

  /** Categories that each listing page shows. */
  function scopeCats() {
    if (GZ.page === "games") return ["game"];
    if (GZ.page === "consoles") return ["console", "handheld"];
    if (GZ.page === "accessories") return GZ.departments.filter((d) => d.page === "accessories.html").flatMap((d) => d.cats);
    return Object.keys(GZ.categories); // deals: everything on sale
  }
  function pool() {
    const cats = scopeCats();
    return GZ.products.filter((p) => cats.includes(p.cat) && (GZ.page !== "deals" || GZ.offOf(p) > 0));
  }

  /* ---------------------------------------------- Filter state ⇄ URL */
  const F = (GZ.filters = {});
  function readUrl() {
    const P = GZ.params;
    const cats = scopeCats();
    F.cat = cats.includes(P.get("cat")) ? P.get("cat") : cats.length === 1 ? cats[0] : "";
    F.sub = F.cat && Object.hasOwn(GZ.categories[F.cat].subs, P.get("sub")) ? P.get("sub") : "";
    F.q = (P.get("q") || "").slice(0, 80);
    F.brands = (P.get("brand") || "").split("|").filter(Boolean).slice(0, 20);
    F.genre = Object.hasOwn(GZ.genres, P.get("genre")) ? P.get("genre") : "";
    F.platform = Object.hasOwn(GZ.platforms, P.get("platform")) ? P.get("platform") : "";
    const max = Number(P.get("max"));
    F.max = P.get("max") !== null && P.get("max") !== "" && Number.isFinite(max) && max >= 0 ? max : "";
    F.stock = P.get("stock") === "1";
    F.sale = P.get("sale") === "1";
    F.sort = SORTS.includes(P.get("sort")) ? P.get("sort") : GZ.page === "deals" ? "discount" : "featured";
    F.spec = {};
    for (const def of GZ.filtersFor[F.cat] || []) {
      const v = P.get("f_" + def.key);
      if (v !== null && v !== "") F.spec[def.key] = v;
    }
  }
  function writeUrl() {
    const P = new URLSearchParams();
    if (F.cat && scopeCats().length > 1) P.set("cat", F.cat);
    if (F.sub) P.set("sub", F.sub);
    if (F.q) P.set("q", F.q);
    if (F.brands.length) P.set("brand", F.brands.join("|"));
    if (F.genre) P.set("genre", F.genre);
    if (F.platform) P.set("platform", F.platform);
    if (F.max !== "") P.set("max", F.max);
    if (F.stock) P.set("stock", "1");
    if (F.sale) P.set("sale", "1");
    if (F.sort !== "featured" && !(GZ.page === "deals" && F.sort === "discount")) P.set("sort", F.sort);
    for (const [k, v] of Object.entries(F.spec)) P.set("f_" + k, v);
    const qs = P.toString();
    history.replaceState(null, "", GZ.page + ".html" + (qs ? "?" + qs : ""));
    GZ.params = P;
  }

  /* --------------------------------------------------------- Sorting */
  const SORTS = ["featured", "priceLow", "priceHigh", "newest", "rating", "performance", "popular", "discount", "name"];
  /** Measured score used for "performance" sort (one suite per group). */
  function perfScore(p) {
    const g = GZ.specGroup(p);
    if (g === "gpu") return GZ.engine.benchOf(p, "native-raster", "1440p");
    if (g === "cpu") return GZ.engine.benchOf(p, "cpu-gaming", "1080p");
    return null;
  }
  const sorters = {
    featured: (a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || a.order - b.order,
    priceLow: (a, b) => GZ.priceOf(a) - GZ.priceOf(b),
    priceHigh: (a, b) => GZ.priceOf(b) - GZ.priceOf(a),
    newest: (a, b) => String(b.released || "").localeCompare(String(a.released || "")),
    rating: (a, b) => (b.specs.metacritic ?? -1) - (a.specs.metacritic ?? -1),
    performance: (a, b) => (perfScore(b) ?? -1) - (perfScore(a) ?? -1),
    popular: (a, b) => (b.pop || 0) - (a.pop || 0),
    discount: (a, b) => GZ.offOf(b) - GZ.offOf(a),
    name: (a, b) => a.name.localeCompare(b.name),
  };

  /* ------------------------------------------------------- Filtering */
  function specPass(p, def, raw) {
    const v = p.specs[def.key];
    if (def.type === "bool") return raw !== "1" || v === true;
    if (def.type === "min") return typeof v === "number" && v >= Number(raw);
    if (def.type === "max") return typeof v === "number" && v <= Number(raw);
    if (def.type === "genre" || def.type === "platform") return true;
    return String(v) === raw;
  }
  GZ.applyFilters = function () {
    return pool().filter((p) =>
      (!F.cat || p.cat === F.cat) &&
      (!F.sub || p.sub === F.sub) &&
      (!F.brands.length || F.brands.includes(p.brand)) &&
      (!F.genre || (p.genres || []).includes(F.genre)) &&
      (!F.platform || (p.platforms || []).includes(F.platform)) &&
      (F.max === "" || GZ.priceOf(p) <= F.max * 100) &&
      (!F.stock || p.stock > 0) &&
      (!F.sale || GZ.offOf(p) > 0) &&
      (!F.q || GZ.matches(p, F.q)) &&
      (GZ.filtersFor[F.cat] || []).every((def) => F.spec[def.key] === undefined || specPass(p, def, F.spec[def.key])),
    ).sort((a, b) => sorters[F.sort](a, b) || a.order - b.order);
  };

  /* -------------------------------------------------- Sidebar markup */
  const opt = (value, label, current) => `<option value="${esc(value)}"${String(value) === String(current) ? " selected" : ""}>${esc(label)}</option>`;
  function selectField(id, label, options, current) {
    return `<div class="field"><label for="${id}">${esc(label)}</label><select id="${id}" data-filter="${id}">${options.map(([v, l]) => opt(v, l, current)).join("")}</select></div>`;
  }

  function sidebar() {
    const base = pool();
    const cats = scopeCats().filter((c) => base.some((p) => p.cat === c));
    const inCat = base.filter((p) => !F.cat || p.cat === F.cat);
    const brands = [...new Set(inCat.map((p) => p.brand))].sort();
    let html = `<div class="field"><label for="f-query">${t("keyword")}</label><input id="f-query" type="search" data-filter="f-query" value="${esc(F.q)}" maxlength="80" autocomplete="off"></div>`;
    if (cats.length > 1) {
      html += selectField("f-cat", t("category"), [["", t("all") + " (" + base.length + ")"], ...cats.map((c) => [c, GZ.catLabel(c) + " (" + base.filter((p) => p.cat === c).length + ")"])], F.cat);
    }
    if (F.cat) {
      const subs = Object.keys(GZ.categories[F.cat].subs).filter((s) => inCat.some((p) => p.sub === s));
      if (subs.length > 1) html += selectField("f-sub", t("subcategory"), [["", t("all")], ...subs.map((s) => [s, L(GZ.categories[F.cat].subs[s]) + " (" + inCat.filter((p) => p.sub === s).length + ")"])], F.sub);
    }
    if (F.cat === "game") {
      const genres = Object.keys(GZ.genres).filter((g) => inCat.some((p) => (p.genres || []).includes(g)));
      html += selectField("f-genre", t("genre"), [["", t("all")], ...genres.map((g) => [g, L(GZ.genres[g]) + " (" + inCat.filter((p) => (p.genres || []).includes(g)).length + ")"])], F.genre);
      html += selectField("f-platform", t("platform"), [["", t("all")], ...Object.keys(GZ.platforms).map((k) => [k, L(GZ.platforms[k]) + " (" + inCat.filter((p) => (p.platforms || []).includes(k)).length + ")"])], F.platform);
    }
    if (brands.length > 1) {
      html += `<fieldset class="field brands"><legend>${t("brand")}</legend><div class="check-list">${brands
        .map((b, i) => `<label class="check"><input type="checkbox" data-filter="brand" value="${esc(b)}" id="f-brand-${i}"${F.brands.includes(b) ? " checked" : ""}> ${esc(b)} <span class="count">${inCat.filter((p) => p.brand === b).length}</span></label>`)
        .join("")}</div></fieldset>`;
    }
    // Category-specific spec filters.
    for (const def of GZ.filtersFor[F.cat] || []) {
      if (def.type === "genre" || def.type === "platform") continue;
      const group = GZ.specGroupOf[F.cat];
      const f = GZ.fieldDef(group, def.key);
      if (!f) continue;
      const values = inCat.map((p) => p.specs[def.key]).filter((v) => !GZ.engine.isMissing(v));
      if (!values.length) continue;
      const id = "f_" + def.key, cur = F.spec[def.key] ?? "";
      if (def.type === "bool") {
        html += `<label class="check field"><input type="checkbox" id="${id}" data-filter="${id}" value="1"${cur === "1" ? " checked" : ""}> ${esc(L(f))}</label>`;
      } else if (def.type === "select") {
        const uniq = [...new Set(values.map(String))].sort((a, b) => (Number(a) - Number(b)) || a.localeCompare(b));
        html += selectField(id, L(f), [["", t("all")], ...uniq.map((v) => [v, GZ.fmtText(f, typeof values[0] === "number" ? Number(v) : v)])], cur);
      } else {
        const nums = values.filter((v) => typeof v === "number");
        if (!nums.length) continue;
        const lo = Math.min(...nums), hi = Math.max(...nums);
        const label = (def.type === "min" ? t("minOf", { x: L(f) }) : t("maxOf", { x: L(f) })) + (f.unit && f.unit[0] !== "/" ? " (" + f.unit + ")" : "");
        html += `<div class="field"><label for="${id}">${esc(label)}</label><input type="number" id="${id}" data-filter="${id}" min="0" step="${def.step || 1}" value="${esc(cur)}" placeholder="${GZ.num(def.type === "min" ? lo : hi)}"></div>`;
      }
    }
    html += `<div class="field"><label for="f-max">${t("maxPrice")}</label><input id="f-max" type="number" min="0" step="50" inputmode="numeric" data-filter="f-max" value="${esc(F.max)}"></div>`;
    html += `<label class="check field"><input type="checkbox" id="f-stock" data-filter="f-stock"${F.stock ? " checked" : ""}> ${t("inStockOnly")}</label>`;
    if (GZ.page !== "deals") html += `<label class="check field"><input type="checkbox" id="f-sale" data-filter="f-sale"${F.sale ? " checked" : ""}> ${t("onSaleOnly")}</label>`;
    html += `<button type="button" class="btn btn-ghost btn-block" data-act="resetFilters">${GZ.icon("close")}${t("resetFilters")}</button>`;
    return html;
  }

  function sortOptions() {
    const keys = SORTS.filter((k) => {
      if (k === "rating") return pool().some((p) => typeof p.specs.metacritic === "number");
      if (k === "performance") return ["gpu", "cpu"].includes(F.cat);
      return true;
    });
    return keys.map((k) => [k, t("sort." + k)]);
  }

  /* --------------------------------------------------------- Render */
  function heading() {
    if (GZ.page === "deals") return t("page.deals");
    if (F.cat && scopeCats().length > 1) return F.sub ? L(GZ.categories[F.cat].subs[F.sub]) + " · " + GZ.catLabel(F.cat) : GZ.catLabel(F.cat);
    if (F.sub) return L(GZ.categories[F.cat].subs[F.sub]) + " · " + GZ.catLabel(F.cat);
    return t("page." + GZ.page);
  }

  function crumbs() {
    const trail = [{ label: t("page.index"), href: "index.html" }, { label: t("page." + GZ.page), href: GZ.page + ".html" }];
    if (F.cat && scopeCats().length > 1) trail.push({ label: GZ.catLabel(F.cat), href: GZ.page + ".html?cat=" + F.cat });
    if (F.sub) trail.push({ label: L(GZ.categories[F.cat].subs[F.sub]), href: "#" });
    return GZ.breadcrumbs(trail);
  }

  function chipsRow() {
    const base = pool();
    const cats = scopeCats().filter((c) => base.some((p) => p.cat === c));
    if (cats.length < 2) return "";
    return `<ul class="cat-chips" aria-label="${t("shopBy")}">${cats
      .map((c) => `<li><a href="${GZ.page}.html?cat=${c}" class="cat-chip${F.cat === c ? " active" : ""}"${F.cat === c ? ' aria-current="true"' : ""}>${esc(GZ.catLabel(c))} <span class="count">${base.filter((p) => p.cat === c).length}</span></a></li>`)
      .join("")}</ul>`;
  }

  /* Results are shown in batches so long categories stay easy to scan. */
  const PAGE = 24;
  let shown = PAGE;

  GZ.pages.catalog = {
    render(main) {
      readUrl();
      shown = PAGE;
      const intro = GZ.page === "deals"
        ? `<p class="lead">${t("dealsIntro")}</p><p class="deal-clock" id="dealClock" role="timer" aria-live="off"></p>`
        : `<p class="lead">${t("pricesDemo")}</p>`;
      main.innerHTML = `${crumbs()}
        <div class="page-head"><h1 id="pageTitle">${esc(heading())}</h1>${intro}</div>
        ${chipsRow()}
        <div class="catalog">
          <aside class="filters" id="filters" aria-labelledby="filtersTitle">
            <div class="filters-head"><h2 id="filtersTitle">${GZ.icon("filter")}${t("filters")}</h2>
              <button type="button" class="icon-btn filters-close" data-act="filters" aria-label="${t("hideFilters")}">${GZ.icon("close")}</button></div>
            <form class="filters-form" id="filterForm" novalidate>${sidebar()}</form>
          </aside>
          <section class="results" aria-labelledby="count">
            <div class="toolbar">
              <h2 id="count" aria-live="polite"></h2>
              <button type="button" class="btn btn-ghost btn-sm filters-open" data-act="filters" aria-expanded="false" aria-controls="filters">${GZ.icon("filter")}${t("showFilters")}</button>
              <div class="field inline"><label for="f-sort">${t("sort")}</label><select id="f-sort" data-filter="f-sort">${sortOptions().map(([v, l]) => opt(v, l, F.sort)).join("")}</select></div>
              <div class="view-toggle" role="group" aria-label="${t("gridView")} / ${t("listView")}">
                <button type="button" class="icon-btn" data-act="view" data-id="grid" aria-pressed="${state.view === "grid"}" aria-label="${t("gridView")}">${GZ.icon("grid")}</button>
                <button type="button" class="icon-btn" data-act="view" data-id="list" aria-pressed="${state.view === "list"}" aria-label="${t("listView")}">${GZ.icon("list")}</button>
              </div>
            </div>
            <p class="note" id="sortNote"></p>
            <div id="results"></div>
          </section>
        </div>`;
      GZ.pages.catalog.update();
    },
    /** Re-run filters and redraw only the results area. */
    update() {
      const list = GZ.applyFilters();
      const visible = list.slice(0, shown);
      const rest = list.length - visible.length;
      $("#count").textContent = t("results", { n: list.length });
      $("#results").innerHTML = GZ.grid(visible, { list: state.view === "list" }) + (rest > 0
        ? `<div class="more-wrap"><p class="note">${t("showingOf", { a: visible.length, n: list.length })}</p><button type="button" class="btn btn-ghost" data-act="more">${t("showMore", { n: Math.min(PAGE, rest) })}</button></div>`
        : "");
      $("#sortNote").textContent = F.sort === "performance" ? t("perfSortNote") : F.sort === "popular" ? t("popularityNote") : "";
      $("#pageTitle").textContent = heading();
      GZ.tickDeals();
    },
    /** "Show more": reveal the next batch and move focus to its first product. */
    more() {
      const first = shown;
      shown += PAGE;
      GZ.pages.catalog.update();
      const links = document.querySelectorAll("#results article h3 a");
      if (links[first]) links[first].focus();
    },
    /** A filter control changed: update state, URL and results. */
    onFilter(el) {
      shown = PAGE;
      const id = el.dataset.filter;
      const before = F.cat;
      if (id === "f-query") F.q = el.value.trim().slice(0, 80);
      else if (id === "f-cat") { F.cat = el.value; F.sub = ""; F.spec = {}; F.brands = []; }
      else if (id === "f-sub") F.sub = el.value;
      else if (id === "f-genre") F.genre = el.value;
      else if (id === "f-platform") F.platform = el.value;
      else if (id === "f-max") F.max = el.value === "" || Number(el.value) < 0 ? "" : Number(el.value);
      else if (id === "f-stock") F.stock = el.checked;
      else if (id === "f-sale") F.sale = el.checked;
      else if (id === "f-sort") F.sort = SORTS.includes(el.value) ? el.value : "featured";
      else if (id === "brand") F.brands = $$('[data-filter="brand"]:checked').map((x) => x.value);
      else if (id.startsWith("f_")) {
        const key = id.slice(2);
        const v = el.type === "checkbox" ? (el.checked ? "1" : "") : el.value;
        if (v === "") delete F.spec[key]; else F.spec[key] = v;
      }
      writeUrl();
      if (id === "f-cat" || (id === "f-sub" && before === F.cat)) {
        // The available sub-categories / spec filters change: rebuild sidebar.
        const keep = id;
        $("#filterForm").innerHTML = sidebar();
        const sortSel = $("#f-sort");
        sortSel.innerHTML = sortOptions().map(([v, l]) => opt(v, l, F.sort)).join("");
        $("#" + keep)?.focus();
      }
      GZ.pages.catalog.update();
    },
    reset() {
      shown = PAGE;
      const keepCat = scopeCats().length === 1 ? F.cat : "";
      Object.assign(F, { cat: keepCat, sub: "", q: "", brands: [], genre: "", platform: "", max: "", stock: false, sale: false, spec: {}, sort: GZ.page === "deals" ? "discount" : "featured" });
      writeUrl();
      GZ.render();
      $("#f-query")?.focus();
    },
  };

  /* Deals countdown (24 h demo sale). */
  GZ.tickDeals = function () {
    const el = $("#dealClock");
    const left = Math.max(0, Math.ceil((state.dealsEnd - Date.now()) / 1000));
    if (el) {
      el.textContent = left
        ? t("dealsEnds", { t: [Math.floor(left / 3600), Math.floor(left / 60) % 60, left % 60].map((x) => String(x).padStart(2, "0")).join(":") })
        : t("dealsEnded");
    }
    if (!left && GZ._dealsWereActive) {
      GZ._dealsWereActive = false;
      GZ.render();
      GZ.toast(t("dealsEndedToast"));
    }
  };
})();
