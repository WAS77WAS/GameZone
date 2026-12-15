/* =====================================================================
   GameZone — ui.js
   Reusable interface pieces shared by all ten pages:
   icons, value formatting, header + mega menu, live search with
   suggestions, footer with local date/time, toasts, product cards,
   breadcrumbs, empty states and the floating comparison tray.
   Every piece returns an HTML string built from ESCAPED data.
   ===================================================================== */
window.GZ = window.GZ || {};

(function () {
  "use strict";
  const { esc, t, L, state } = GZ;

  /* -------------------------------------------------------------- Icons */
  const paths = {
    cart: '<path d="M3 4h2l2.4 10.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 1.9-1.4L21 8H6.2"/><circle cx="10" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/>',
    heart: '<path d="M12 20s-7-4.4-9.2-8.6C1.3 8.4 3 5 6.4 5c2 0 3.4 1.1 4.1 2.4h3C14.2 6.1 15.6 5 17.6 5 21 5 22.7 8.4 21.2 11.4 19 15.6 12 20 12 20Z"/>',
    compare: '<path d="M7 4v16M17 4v16M3 8h8M13 16h8"/><path d="m9 6 2 2-2 2M15 14l-2 2 2 2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4.2-4.2"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3Z"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    chevron: '<path d="m9 6 6 6-6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
    filter: '<path d="M4 5h16l-6 7v6l-4 2v-8L4 5Z"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    share: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/>',
    bookmark: '<path d="M6 3h12v18l-6-4-6 4V3Z"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    arrowL: '<path d="M15 6 9 12l6 6"/>',
    arrowR: '<path d="m9 6 6 6-6 6"/>',
    swap: '<path d="M7 7h12l-3-3M17 17H5l3 3"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',
    shield: '<path d="M12 3 4 6v6c0 4.4 3.4 7.9 8 9 4.6-1.1 8-4.6 8-9V6l-8-3Z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
    chart: '<path d="M4 20V4M4 20h16"/><rect x="7" y="11" width="3" height="6"/><rect x="12" y="7" width="3" height="10"/><rect x="17" y="13" width="3" height="4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
  };
  GZ.icon = (name, cls = "") =>
    `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${paths[name] || ""}</svg>`;

  /* -------------------------------------------------- Value formatting */
  GZ.fmtDate = function (iso) {
    if (!iso) return "";
    const s = String(iso);
    if (/^\d{4}$/.test(s)) return s;
    const d = new Date(s.length === 7 ? s + "-01T00:00:00" : s + "T00:00:00");
    if (Number.isNaN(d.getTime())) return esc(s);
    const opts = s.length === 7 ? { year: "numeric", month: "short" } : { year: "numeric", month: "short", day: "numeric" };
    return new Intl.DateTimeFormat(state.lang === "ar" ? "ar-u-ca-gregory-nu-latn" : "en-GB", opts).format(d);
  };

  /** Format one spec value with its unit. Missing → "Not available". */
  GZ.fmt = function (field, v) {
    if (GZ.engine.isMissing(v)) return `<span class="na">${t("notAvailable")}</span>`;
    if (typeof v === "boolean") return v ? `<span class="yes">${GZ.icon("check")}${t("yes")}</span>` : `<span class="no">${t("no")}</span>`;
    const unit = field && field.unit ? field.unit : "";
    // Numbers with Latin units are isolated left-to-right so Arabic pages show
    // "16 GB" and "94/100" instead of "GB 16" and "100/ 94".
    const ltr = (s) => `<bdi dir="ltr">${s}</bdi>`;
    if (typeof v === "number") {
      const n = GZ.num(v);
      if (unit === "USD") return ltr("$" + n);
      if (unit.startsWith("/") || unit === "%") return ltr(n + unit);
      if (unit === "h") return t("hours", { n });
      if (unit === "in") return ltr(n + "″");
      if (unit === "°") return ltr(n + "°");
      return unit ? ltr(n + " " + esc(unit)) : n;
    }
    if (field && field.key === "released") return GZ.fmtDate(v);
    return `<bdi>${esc(v)}</bdi>`;
  };
  GZ.fmtText = (field, v) => {
    const div = document.createElement("div");
    div.innerHTML = GZ.fmt(field, v);
    return div.textContent;
  };

  /* -------------------------------------------------------------- Toast */
  let toastTimer;
  GZ.toast = function (message, type = "info") {
    const box = GZ.$("#notice");
    if (!box) return;
    box.textContent = message;
    box.dataset.type = type;
    box.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => box.classList.remove("show"), 3500);
  };

  /* ------------------------------------------------------------ Header */
  const NAV_PAGES = ["index", "games", "consoles", "accessories", "deals", "compare"];
  const ALL_PAGES = ["index", "games", "consoles", "accessories", "deals", "product", "compare", "cart", "checkout", "contact"];
  GZ.ALL_PAGES = ALL_PAGES;
  const pageLink = (key, cls = "") =>
    `<a class="${cls}${GZ.page === key ? " active" : ""}" href="${key}.html${key === "product" ? "?id=" + (state.recent[0] || "game-elden-ring") : key === "compare" && !state.compare.length ? "?ids=game-elden-ring,game-cyberpunk-2077" : ""}"${GZ.page === key ? ' aria-current="page"' : ""}>${t("page." + key)}</a>`;

  GZ.countIn = (cat, sub) => GZ.products.filter((p) => p.cat === cat && (!sub || p.sub === sub)).length;
  GZ.catUrl = (cat, sub) => {
    const d = GZ.deptOf(cat);
    return (d ? d.page : "accessories.html") + "?cat=" + cat + (sub ? "&sub=" + encodeURIComponent(sub) : "");
  };

  function megaMenu() {
    return GZ.departments
      .map((d) => {
        const cats = d.cats.filter((c) => GZ.countIn(c));
        if (!cats.length) return "";
        return `<div class="mega-col"><p class="mega-title">${esc(L(d.label))}</p><ul>${cats
          .map((c) => {
            const subs = Object.keys(GZ.categories[c].subs).filter((s) => GZ.countIn(c, s));
            return `<li><a href="${GZ.catUrl(c)}">${esc(GZ.catLabel(c))} <span class="count">${GZ.countIn(c)}</span></a>${
              subs.length > 1
                ? `<ul class="mega-subs">${subs.map((s) => `<li><a href="${GZ.catUrl(c, s)}">${esc(L(GZ.categories[c].subs[s]))}</a></li>`).join("")}</ul>`
                : ""
            }</li>`;
          })
          .join("")}</ul></div>`;
      })
      .join("");
  }

  GZ.renderHeader = function () {
    const cartCount = Object.values(state.cart).reduce((a, b) => a + b, 0);
    const header = GZ.$("header.site-header");
    header.innerHTML = `
      <div class="wrap header-row">
        <button type="button" class="icon-btn menu-btn" data-act="menu" aria-expanded="false" aria-controls="drawer">${GZ.icon("menu")}<span class="sr-only">${t("menu")}</span></button>
        <a class="logo" href="index.html"><img src="images/logo.svg" alt="" width="34" height="34"><span>Game<b>Zone</b></span></a>
        <nav class="main-nav" aria-label="${t("mainNav")}" id="nav">
          <button type="button" class="mega-btn" data-act="mega" aria-expanded="false" aria-controls="mega">${GZ.icon("grid")}<span class="mega-label">${t("browse")}</span>${GZ.icon("down")}</button>
          ${NAV_PAGES.map((k) => pageLink(k)).join("")}
        </nav>
        <div class="search" role="search">
          <label for="global" class="sr-only">${t("searchLabel")}</label>
          ${GZ.icon("search", "search-icon")}
          <input id="global" maxlength="80" type="text" enterkeyhint="search" autocomplete="off" spellcheck="false" placeholder="${t("searchPh")}"
            role="combobox" aria-expanded="false" aria-controls="hits" aria-autocomplete="list">
          <div id="hits" class="hits" role="listbox" aria-label="${t("searchLabel")}" hidden></div>
        </div>
        <div class="tools">
          <button type="button" class="icon-btn" data-act="lang" lang="${state.lang === "ar" ? "en" : "ar"}" aria-label="${t("langSwitch")} — ${t("langSwitchLabel")}">${GZ.icon("globe")}<span class="tool-text">${t("langSwitch")}</span></button>
          <button type="button" class="icon-btn" data-act="theme" aria-label="${state.theme === "light" ? t("themeDark") : t("themeLight")}" aria-pressed="${state.theme === "light"}">${GZ.icon(state.theme === "light" ? "moon" : "sun")}</button>
          <a class="icon-btn" href="cart.html#saved" ><span class="sr-only">${t("wishlist")} </span>${GZ.icon("heart")}<span class="bubble">${state.wish.length}</span></a>
          <a class="icon-btn cart-btn" href="cart.html" ><span class="sr-only">${t("cart")} </span>${GZ.icon("cart")}<span class="bubble">${cartCount}</span></a>
        </div>
      </div>
      <div class="mega" id="mega" hidden><div class="wrap mega-grid">${megaMenu()}</div></div>
      <div class="drawer" id="drawer" hidden>
        <div class="drawer-panel" role="dialog" aria-modal="true" aria-label="${t("menu")}">
          <div class="drawer-head"><span class="logo"><img src="images/logo.svg" alt="" width="28" height="28"><span>Game<b>Zone</b></span></span>
          <button type="button" class="icon-btn" data-act="menu" aria-label="${t("closeMenu")}">${GZ.icon("close")}</button></div>
          <nav aria-label="${t("mainNav")} — mobile"><ul class="drawer-pages">${ALL_PAGES.filter((k) => k !== "product").map((k) => `<li>${pageLink(k)}</li>`).join("")}</ul></nav>
          <div class="drawer-cats">${megaMenu()}</div>
        </div>
      </div>`;
  };

  /* ------------------------------------------------- Live search box */
  /** Results grouped by category, best matches (name starts with query) first. */
  GZ.searchGroups = function (query, perGroup = 4) {
    const q = String(query || "").trim();
    if (!q) return [];
    const ql = q.toLowerCase();
    const hits = GZ.products.filter((p) => GZ.matches(p, q));
    const rank = (p) => (p.name.toLowerCase().startsWith(ql) ? 0 : p.name.toLowerCase().includes(ql) ? 1 : p.brand.toLowerCase().includes(ql) ? 2 : 3);
    const groups = {};
    for (const p of hits.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name))) (groups[p.cat] = groups[p.cat] || []).push(p);
    return Object.entries(groups)
      .sort((a, b) => b[1].length - a[1].length)
      .map(([cat, list]) => ({ cat, total: list.length, items: perGroup ? list.slice(0, perGroup) : list }));
  };

  GZ.renderHits = function (query) {
    const box = GZ.$("#hits"), input = GZ.$("#global");
    const groups = GZ.searchGroups(query);
    if (!String(query).trim()) {
      box.hidden = true; box.innerHTML = ""; input.setAttribute("aria-expanded", "false");
      return;
    }
    const total = groups.reduce((a, g) => a + g.total, 0);
    box.innerHTML = groups.length
      ? groups
          .slice(0, 5)
          .map((g, gi) => `<div role="group" aria-labelledby="hg${gi}"><p class="hits-title" id="hg${gi}">${esc(GZ.catLabel(g.cat))} <span class="count">${g.total}</span></p>${g.items
            .map((p) => `<a role="option" id="hit-${esc(p.id)}" href="${GZ.productUrl(p)}" aria-selected="false" tabindex="-1"><img src="${GZ.imgSrc(p)}" alt="" loading="lazy"><span><b>${esc(p.name)}</b><small>${esc(p.brand)}</small></span><span class="hit-price">${GZ.money(GZ.priceOf(p))}</span></a>`)
            .join("")}</div>`)
          .join("") + `<a role="option" class="hits-all" id="hits-all" href="index.html?q=${encodeURIComponent(query)}#search" aria-selected="false" tabindex="-1">${t("searchAll", { n: total })}</a>`
      : `<p class="hits-none" role="presentation">${t("searchNone")}</p>`;
    box.hidden = false;
    input.setAttribute("aria-expanded", "true");
    GZ.$("#sr-status").textContent = groups.length ? t("searchHint", { n: total }) : t("searchNone");
  };

  /* ------------------------------------------------------------ Footer */
  GZ.renderFooter = function () {
    const footer = GZ.$("footer.site-footer");
    const catLinks = ["game", "console", "gpu", "cpu", "monitor", "headset"].filter((c) => GZ.countIn(c));
    footer.innerHTML = `
      <div class="wrap footer-grid">
        <div class="footer-brand">
          <a class="logo" href="index.html"><img src="images/logo.svg" alt="" width="30" height="30"><span>Game<b>Zone</b></span></a>
          <p>${t("footerNote")}</p>
          <p class="fine">${t("footerImages")}</p>
        </div>
        <nav aria-label="${t("siteMap")}"><p class="footer-title">${t("siteMap")}</p><ul>${ALL_PAGES.map((k) => `<li>${pageLink(k)}</li>`).join("")}</ul></nav>
        <div><p class="footer-title">${t("shopCol")}</p><ul>${catLinks.map((c) => `<li><a href="${GZ.catUrl(c)}">${esc(GZ.catLabel(c))}</a></li>`).join("")}</ul></div>
      </div>
      <div class="wrap footer-bottom">
        <p class="fine">© 2026 GameZone · CS3810 Web Development</p>
        <p class="fine footer-clock"><span class="sr-only">${t("localTime")}: </span><time id="clock-time"></time></p>
        <a class="fine" href="#top">${t("backTop")} ↑</a>
      </div>`;
    GZ.tickClock();
  };
  /** Small local date & time in the footer (updates every second). */
  GZ.tickClock = function () {
    const el = GZ.$("#clock-time");
    if (!el) return;
    const now = new Date();
    el.dateTime = now.toISOString();
    el.textContent = new Intl.DateTimeFormat(state.lang === "ar" ? "ar-u-ca-gregory-nu-latn" : "en-GB", {
      weekday: "short", year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit",
    }).format(now);
  };

  /* --------------------------------------------------- Breadcrumbs */
  GZ.breadcrumbs = function (trail) {
    return `<nav class="crumbs" aria-label="${t("breadcrumb")}"><ol>${trail
      .map((c, i) => i === trail.length - 1
        ? `<li><span aria-current="page">${esc(c.label)}</span></li>`
        : `<li><a href="${c.href}">${esc(c.label)}</a></li>`)
      .join("")}</ol></nav>`;
  };

  /* --------------------------------------------------- Product card */
  GZ.cardSpecs = {
    game: ["main", "arabicInterface"],
    console: ["storage", "maxOutput", "tflops"],
    gpu: ["vram", "memType", "tbp"],
    cpu: ["cores", "boostClock", "socket"],
    monitor: ["size", "resolution", "refresh"],
    controller: ["platforms", "sticks", "batteryLife"],
    headset: ["connection", "batteryLife", "weight"],
    mouse: ["weight", "polling", "sensor"],
    keyboard: ["layout", "switchType", "rapidTrigger"],
    ram: ["capacity", "speed", "cas"],
    ssd: ["capacity", "interface", "read"],
    motherboard: ["socket", "chipset", "formFactor"],
    psu: ["wattage", "efficiency", "modular"],
    cooler: ["type", "radiator", "noise"],
    case: ["formFactor", "gpuMax", "fansIncluded"],
    microphone: ["capsule", "connection", "pattern"],
    chair: ["material", "maxLoad", "recline"],
    wheel: ["drive", "torque", "rotation"],
    accessory: ["type", "platforms", "connection"],
  };

  GZ.stockText = (p) => (p.stock <= 0 ? t("soldOut") : p.stock <= 3 ? t("lowStock", { n: p.stock }) : t("inStock", { n: p.stock }));

  GZ.priceHtml = function (p) {
    const off = GZ.offOf(p);
    return `<span class="price"><strong>${GZ.money(GZ.priceOf(p))}</strong>${off ? ` <s>${GZ.money(GZ.listPriceOf(p))}</s> <b class="badge badge-sale">${t("off", { n: off })}</b>` : ""}</span>`;
  };

  GZ.ratingChip = function (p) {
    const mc = p.specs.metacritic;
    if (typeof mc === "number") return `<span class="chip chip-score" title="Metacritic">${GZ.icon("star")}${mc}<small>/100 Metacritic</small></span>`;
    return "";
  };

  GZ.wishBtn = (p) => {
    const on = state.wish.includes(p.id);
    return `<button type="button" class="icon-btn wish-btn${on ? " on" : ""}" data-act="wish" data-id="${esc(p.id)}" aria-pressed="${on}" aria-label="${(on ? t("removeWish") : t("saveWish")) + ": " + esc(p.name)}">${GZ.icon("heart")}</button>`;
  };
  GZ.compareBtn = (p, cls = "btn btn-ghost") => {
    const on = state.compare.includes(p.id);
    return `<button type="button" class="${cls}${on ? " on" : ""}" data-act="compare" data-id="${esc(p.id)}" aria-pressed="${on}">${GZ.icon("compare")}<span>${on ? t("inCompare") : t("compare")}</span><span class="sr-only">: ${esc(p.name)}</span></button>`;
  };
  GZ.cartBtn = (p, cls = "btn btn-primary") =>
    p.stock > 0
      ? `<button type="button" class="${cls}" data-act="add" data-id="${esc(p.id)}">${GZ.icon("cart")}<span>${t("addCart")}</span><span class="sr-only">: ${esc(p.name)}</span></button>`
      : `<span class="badge badge-out">${t("soldOut")}</span>`;

  GZ.alt = (p) => (p.image && p.image.alt ? L(p.image.alt) : p.name);

  GZ.card = function (p, opts = {}) {
    const group = GZ.specGroup(p);
    // Games: short platform family chips instead of the long platform text.
    const platChips = group === "game" ? (p.platforms || []).map((k) => `<li>${esc(L(GZ.platforms[k]))}</li>`).join("") : "";
    const chips = platChips + (GZ.cardSpecs[group] || [])
      .map((k) => {
        const f = GZ.fieldDef(group, k), v = p.specs[k];
        if (GZ.engine.isMissing(v) || v === false) return "";
        // true booleans show the feature name ("Arabic interface"), playtime keeps its label.
        if (v === true) return `<li>${esc(L(f))}</li>`;
        if (f.kind === "p") return `<li>${esc(L(f))}: ${GZ.fmt(f, v)}</li>`;
        return `<li><span class="sr-only">${esc(L(f))}: </span>${GZ.fmt(f, v)}</li>`;
      })
      .join("");
    const cov = GZ.coverage(p);
    const H = opts.h || "h3";
    return `<article class="card card--${esc(group)}">
      <a class="card-media" href="${GZ.productUrl(p)}" tabindex="-1" aria-hidden="true"><img src="${GZ.imgSrc(p)}" alt="" loading="lazy" decoding="async"></a>
      ${GZ.offOf(p) ? `<span class="badge badge-sale card-flag">${t("off", { n: GZ.offOf(p) })}</span>` : ""}
      <div class="card-body">
        <p class="card-kicker">${esc(p.brand)} · ${esc(GZ.subLabel(p) || GZ.catLabel(p.cat, true))}</p>
        <${H} class="card-title"><a href="${GZ.productUrl(p)}">${esc(p.name)}</a></${H}>
        ${chips ? `<ul class="chips">${chips}</ul>` : ""}
        <div class="card-meta">${GZ.ratingChip(p)}<span class="stock${p.stock <= 0 ? " out" : ""}">${GZ.stockText(p)}</span>
          <span class="cov" title="${t("coverageHelp")}"><span class="sr-only">${t("coverage")}: </span><meter min="0" max="100" value="${cov}" aria-label="${t("coverage")}"></meter>${cov}%</span></div>
        <div class="card-foot">${GZ.priceHtml(p)}
          <div class="card-actions">${GZ.cartBtn(p, "btn btn-primary btn-sm")}${GZ.wishBtn(p)}${GZ.compareBtn(p, "icon-btn cmp-btn")}</div>
        </div>
      </div>
    </article>`;
  };

  /** One horizontal bar drawn with SVG (no inline CSS needed). pct: 0–100. */
  GZ.barSvg = (pct, cls = "bar-track") =>
    `<svg class="${cls}" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false"><rect class="bar-bg" width="100" height="8" rx="4"/><rect class="bar-fill" width="${Math.max(0, Math.min(100, pct)).toFixed(1)}" height="8" rx="4"/></svg>`;

  /** Horizontal bar list (used for playtime and benchmark charts). */
  GZ.bars = function (rows, opts = {}) {
    const max = Math.max(...rows.map((r) => r.value).filter((v) => typeof v === "number"), 0);
    return `<ul class="bars${opts.cls ? " " + opts.cls : ""}">${rows
      .map((r) => {
        const pct = typeof r.value === "number" && max ? Math.max(2, (r.value / max) * 100) : 0;
        return `<li class="${r.highlight ? "hl" : ""}${typeof r.value !== "number" ? " missing" : ""}"><span class="bar-label">${r.label}</span>
          ${GZ.barSvg(pct)}
          <span class="bar-value">${typeof r.value === "number" ? r.text : `<span class="na">${r.text || t("notAvailable")}</span>`}</span></li>`;
      })
      .join("")}</ul>`;
  };

  GZ.grid = function (list, opts = {}) {
    if (!list.length) return GZ.empty(t("noResults"), t("noResultsHelp"));
    return `<div class="grid${opts.list ? " as-list" : ""}">${list.map((p) => GZ.card(p, opts)).join("")}</div>`;
  };

  GZ.empty = (title, text, extra = "") =>
    `<div class="empty"><div class="empty-art" aria-hidden="true">${GZ.icon("search")}</div><p class="empty-title">${esc(title)}</p><p>${esc(text)}</p>${extra}</div>`;

  /* ------------------------------------------------ Comparison tray */
  GZ.renderTray = function () {
    const tray = GZ.$("#tray");
    if (!tray) return;
    const list = state.compare.map(GZ.byId).filter(Boolean);
    document.body.classList.toggle("has-tray", GZ.page !== "compare" && list.length > 0);
    if (GZ.page === "compare" || !list.length) {
      tray.hidden = true;
      tray.innerHTML = "";
      return;
    }
    tray.hidden = false;
    tray.innerHTML = `<div class="wrap tray-row"><p class="tray-title">${GZ.icon("compare")}${t("compareTray")} <span class="count">${list.length}/3</span></p>
      <ul class="tray-items">${list.map((p) => `<li><img src="${GZ.imgSrc(p)}" alt=""><span>${esc(p.name)}</span><button type="button" class="icon-btn" data-act="remove" data-id="${esc(p.id)}" aria-label="${t("remove")}: ${esc(p.name)}">${GZ.icon("close")}</button></li>`).join("")}</ul>
      <a class="btn btn-primary btn-sm" href="compare.html?ids=${list.map((p) => encodeURIComponent(p.id)).join(",")}">${list.length > 1 ? t("trayGo") : t("trayNeedTwo")}</a></div>`;
  };
})();
