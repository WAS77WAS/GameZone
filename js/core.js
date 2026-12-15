/* =====================================================================
   GameZone — core.js
   Shared foundation used by every page:
     1. Catalogue registry (products are added by the js/data files)
     2. Safe LocalStorage helpers (survive corrupted or blocked storage)
     3. Application state (language, theme, cart, wishlist, compare …)
     4. Money helpers — ALL money is integer halalas (1 SAR = 100 halalas)
     5. Small DOM / text helpers (escaping protects against DOM XSS)
   ===================================================================== */
window.GZ = window.GZ || {};

(function () {
  "use strict";

  /* ------------------------------------------------ 1. Catalogue registry */
  const products = [];
  const byId = new Map();

  /** Called by every js/data/products-*.js file. */
  GZ.addProducts = function (list) {
    for (const p of list) {
      if (!p || typeof p.id !== "string" || byId.has(p.id)) {
        console.warn("GameZone: skipped invalid or duplicate product", p && p.id);
        continue;
      }
      p.specs = p.specs || {};
      p.sources = p.sources || [];
      p.unverified = p.unverified || [];
      p.compat = p.compat || [];
      p.order = products.length; // catalogue order = "recently added" order
      products.push(p);
      byId.set(p.id, p);
    }
  };
  GZ.products = products;
  GZ.byId = (id) => byId.get(String(id));
  GZ.specGroup = (p) => GZ.specGroupOf[p.cat] || "accessory";

  /* --------------------------------------------- 2. Safe LocalStorage */
  const PREFIX = "gz.";
  GZ.storageOk = true;
  GZ.read = function (key) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw === null ? null : JSON.parse(raw);
    } catch (e) {
      return null; // corrupted JSON or storage blocked → behave as empty
    }
  };
  GZ.save = function (key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch (e) {
      GZ.storageOk = false;
      if (GZ.toast) GZ.toast(GZ.t("storageError"), "error");
    }
  };

  /** Keep only known product ids, without duplicates. */
  GZ.cleanIds = function (value, limit) {
    if (!Array.isArray(value)) return [];
    const out = [];
    for (const id of value) {
      if (typeof id === "string" && byId.has(id) && !out.includes(id)) out.push(id);
    }
    return limit ? out.slice(0, limit) : out;
  };

  /* ------------------------------------------------- 3. Application state */
  const state = (GZ.state = {});

  GZ.loadState = function () {
    // Language & theme (v1 stored booleans "ar" / "light": migrate them once).
    const lang = GZ.read("lang");
    state.lang = lang === "ar" || lang === "en" ? lang : GZ.read("ar") === true ? "ar" : "en";
    const theme = GZ.read("theme");
    state.theme = theme === "light" || theme === "dark" ? theme : GZ.read("light") === true ? "light" : "dark";

    state.wish = GZ.cleanIds(GZ.read("wish"));
    state.compare = GZ.cleanIds(GZ.read("compare"), 3);
    state.recent = GZ.cleanIds(GZ.read("recent"), 8);
    state.coupon = GZ.read("coupon") === true;
    state.view = GZ.read("view") === "list" ? "list" : "grid";

    // Cart: { productId: quantity } — clamp to stock, drop unknown/sold-out items.
    state.cart = {};
    const savedCart = GZ.read("cart");
    if (savedCart && typeof savedCart === "object" && !Array.isArray(savedCart)) {
      for (const [id, qty] of Object.entries(savedCart)) {
        const p = byId.get(id);
        if (p && p.stock > 0 && Number.isInteger(qty) && qty > 0) state.cart[id] = Math.min(qty, p.stock);
      }
    }

    // Orders keep only a reference, a date, an item count and the total.
    const orders = GZ.read("orders");
    state.orders = Array.isArray(orders)
      ? orders
          .filter((o) => o && typeof o.id === "string" && /^GZ-\d+$/.test(o.id) && Number.isSafeInteger(o.total) && o.total >= 0
            && typeof o.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(o.date) && Number.isFinite(Date.parse(o.date))
            && Number.isSafeInteger(o.count) && o.count > 0)
          .map(({ id, total, date, count }) => ({ id, total, date, count }))
          .slice(0, 25)
      : [];

    // Saved comparisons and comparison history.
    const saved = GZ.read("savedCompares");
    state.savedCompares = Array.isArray(saved)
      ? saved
          .filter((s) => s && typeof s.name === "string")
          .map((s) => ({ name: s.name.slice(0, 60), ids: GZ.cleanIds(s.ids, 3), at: Number(s.at) || 0 }))
          .filter((s) => s.ids.length >= 2)
          .slice(0, 12)
      : [];
    const history = GZ.read("compareHistory");
    state.compareHistory = Array.isArray(history)
      ? history.map((ids) => GZ.cleanIds(ids, 3)).filter((ids) => ids.length >= 2).slice(0, 10)
      : [];

    // Demo offers last 24 hours from the first visit.
    state.dealsEnd = GZ.read("end");
    if (!Number.isSafeInteger(state.dealsEnd)) {
      state.dealsEnd = Date.now() + 24 * 60 * 60 * 1000;
      GZ.save("end", state.dealsEnd);
    }
    state.express = false;
  };

  /* --------------------------------------------------------- 4. Money */
  GZ.dealsActive = () => Date.now() < state.dealsEnd;
  /** Current discount percentage (0 when the demo sale has ended). */
  GZ.offOf = (p) => (GZ.dealsActive() && p.off ? p.off : 0);
  /** Price in halalas: SAR × 100 × (100 − off) / 100 = SAR × (100 − off). Always an integer. */
  GZ.priceOf = (p) => p.price * (100 - GZ.offOf(p));
  GZ.listPriceOf = (p) => p.price * 100;
  /** Format halalas as "1,234.50 SAR" / "1,234.50 ر.س". */
  GZ.money = function (halalas) {
    const sar = halalas / 100;
    const text = new Intl.NumberFormat("en-US", {
      minimumFractionDigits: halalas % 100 ? 2 : 0,
      maximumFractionDigits: 2,
    }).format(sar);
    return state.lang === "ar" ? text + " ر.س" : text + " SAR";
  };

  /* --------------------------------------------- 5. DOM & text helpers */
  GZ.$ = (sel, root = document) => root.querySelector(sel);
  GZ.$$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  /** Escape text before inserting it into HTML (prevents DOM XSS). */
  GZ.esc = (value) =>
    String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  /** Pick the current-language text from {en, ar} objects. */
  GZ.L = (obj) => (obj ? (state.lang === "ar" && obj.ar ? obj.ar : obj.en || "") : "");
  GZ.num = (n, digits = 2) =>
    new Intl.NumberFormat("en-US", { maximumFractionDigits: digits }).format(n);
  GZ.page = document.body ? document.body.dataset.page : "";
  GZ.params = new URLSearchParams(location.search);
  GZ.productUrl = (p) => "product.html?id=" + encodeURIComponent(p.id);
  GZ.imgSrc = (p) => "images/products/" + (p.image && p.image.file ? p.image.file : "missing.svg");

  /** Category / sub-category labels. */
  GZ.catLabel = (cat, one) => {
    const c = GZ.categories[cat];
    return c ? GZ.L(one ? c.one : c.label) : cat;
  };
  GZ.subLabel = (p) => {
    const c = GZ.categories[p.cat];
    return c && c.subs[p.sub] ? GZ.L(c.subs[p.sub]) : "";
  };
  GZ.deptOf = (cat) => GZ.departments.find((d) => d.cats.includes(cat));

  /** Fields (flat list) for a product's spec group. */
  GZ.fieldsOf = (group) => (GZ.specs[group] || []).flatMap((s) => s.fields);
  GZ.fieldDef = (group, key) => GZ.fieldsOf(group).find((f) => f.key === key);

  /** Text used by search: name, brand, model, category, sub-category and specs. */
  GZ.searchText = function (p) {
    if (!p._search) {
      const cat = GZ.categories[p.cat];
      const parts = [p.name, p.brand, p.model, p.id, cat && cat.label.en, cat && cat.label.ar, cat && cat.one.en,
        p.sub, cat && cat.subs[p.sub] && cat.subs[p.sub].ar, (p.genres || []).join(" "), (p.platforms || []).join(" "),
        p.compat.join(" "), Object.values(p.specs).filter((v) => typeof v === "string" || typeof v === "number").join(" ")];
      p._search = parts.filter(Boolean).join(" ").toLowerCase();
    }
    return p._search;
  };
  /** All words of the query must appear (partial matches allowed). */
  GZ.matches = (p, query) => {
    const words = String(query || "").toLowerCase().trim().split(/\s+/).filter(Boolean);
    return words.every((w) => GZ.searchText(p).includes(w));
  };

  /** Data coverage = filled schema fields ÷ applicable schema fields. */
  GZ.coverage = function (p) {
    const group = GZ.specGroup(p);
    let total = 0, filled = 0;
    for (const sec of GZ.specs[group] || []) {
      if (!GZ.sectionApplies(sec, p)) continue;
      for (const f of sec.fields) {
        total++;
        const v = p.specs[f.key];
        if (v !== undefined && v !== null && v !== "" && !p.unverified.includes(f.key)) filled++;
      }
    }
    return total ? Math.round((filled / total) * 100) : 0;
  };
  /** Some sections only apply to some products (e.g. screen & battery to handhelds). */
  /* Sections that only exist for some products: the handheld screen/battery
     block, and the "pictured partner card" block of a graphics card (absent
     when the photo shows the reference design). */
  GZ.sectionApplies = (sec, p) =>
    (sec.id !== "handheld" || p.cat === "handheld" || p.specs.screenSize != null) &&
    (sec.id !== "partner" || p.specs.partnerModel != null);
})();
