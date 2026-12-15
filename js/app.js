/* =====================================================================
   GameZone — app.js  (starts every page)
   ---------------------------------------------------------------------
   • Loads state from LocalStorage, applies language (lang/dir) & theme.
   • Renders header, footer and the current page into <main>.
   • ONE delegated listener per event type handles every button through
     its data-act attribute (no inline onclick anywhere).
   ===================================================================== */
window.GZ = window.GZ || {};

(function () {
  "use strict";
  const { t, state, $, $$ } = GZ;

  function pageModule() {
    const p = GZ.page;
    if (["games", "consoles", "accessories", "deals"].includes(p)) return GZ.pages.catalog;
    return GZ.pages[p];
  }

  /** Apply language, direction and theme to <html>. */
  function applyChrome() {
    const root = document.documentElement;
    root.lang = state.lang;
    root.dir = state.lang === "ar" ? "rtl" : "ltr";
    root.dataset.theme = state.theme;
    $(".skip").textContent = t("skip");
    const titleKey = "page." + GZ.page;
    if (GZ.page !== "product") document.title = t(titleKey) + " | GameZone";
  }

  /** Full render of header, page and footer. */
  GZ.render = function () {
    applyChrome();
    GZ.renderHeader();
    const main = $("#main");
    const mod = pageModule();
    if (mod) mod.render(main);
    GZ.renderFooter();
    GZ.renderTray();
    if (GZ.tickDeals) GZ.tickDeals();
  };

  /** Re-render while keeping focus, form values and scroll position. */
  function rerender(focusSelector) {
    const active = document.activeElement;
    const sel = focusSelector || (active && active.dataset && active.dataset.act
      ? `[data-act="${active.dataset.act}"]${active.dataset.id ? `[data-id="${CSS.escape(active.dataset.id)}"]` : ""}`
      : active && active.id ? "#" + CSS.escape(active.id) : null);
    // Keep drafts in memory only while changing language or theme.
    const draft = $$("#orderForm [id], #contactForm [id]").filter(x => x.matches("input,select,textarea")).map(x => [x.id, x.value]);
    const hadErrors = !!$(".form [aria-invalid=true]");
    const y = window.scrollY;
    GZ.render();
    for (const [id, value] of draft) {
      const field = document.getElementById(id);
      if (field) field.value = value;
    }
    if (hadErrors && $("#formSummary")) GZ.validateForm(!!$("#orderForm"), false);
    window.scrollTo(0, y);
    const target = sel ? $(sel) : null;
    if (target) target.focus({ preventScroll: true });
  }
  GZ.rerender = rerender;

  /* ----------------------------------------------------- Menus */
  function toggleDrawer(force) {
    const drawer = $("#drawer");
    const open = force !== undefined ? force : drawer.hidden;
    drawer.hidden = !open;
    $$(".menu-btn").forEach((b) => b.setAttribute("aria-expanded", String(open)));
    document.body.classList.toggle("no-scroll", open);
    if (open) $("#drawer a, #drawer button")?.focus();
    else $(".menu-btn")?.focus();
  }
  function toggleMega(force) {
    const mega = $("#mega"), btn = $(".mega-btn");
    const open = force !== undefined ? force : mega.hidden;
    mega.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    if (open) mega.querySelector("a")?.focus();
  }
  function toggleFilters(force) {
    const panel = $("#filters");
    if (!panel) return;
    const open = force !== undefined ? force : !panel.classList.contains("open");
    panel.classList.toggle("open", open);
    $$(".filters-open").forEach((b) => b.setAttribute("aria-expanded", String(open)));
    document.body.classList.toggle("no-scroll", open && innerWidth < 900);
    if (open) panel.querySelector("input,select,button")?.focus();
    else $(".filters-open")?.focus();
  }

  /* --------------------------------------------- Cart / wish / compare */
  function addToCart(id) {
    const p = GZ.byId(id);
    const qtyInput = $("#qty");
    const n = qtyInput && GZ.page === "product" && $(".buybox [data-act=add]")?.dataset.id === id ? Number(qtyInput.value) : 1;
    if (!p || !Number.isInteger(n) || n < 1 || n + (state.cart[id] || 0) > p.stock) {
      GZ.toast(t("stockLimit"), "error");
      if (qtyInput) qtyInput.focus();
      return false;
    }
    state.cart[id] = (state.cart[id] || 0) + n;
    GZ.save("cart", state.cart);
    GZ.toast(t("added") + " · " + p.name, "success");
    return true;
  }
  function setQty(id, n) {
    const p = GZ.byId(id);
    if (!p || !Number.isInteger(n) || n < 1 || n > p.stock) {
      GZ.toast(t("qtyRange", { n: p ? p.stock : 1 }), "error");
      return false;
    }
    state.cart[id] = n;
    GZ.save("cart", state.cart);
    return true;
  }

  /* -------------------------------------------------- Click handler */
  document.addEventListener("click", (e) => {
    // Close the mega menu when clicking outside it.
    if (!e.target.closest("#mega, .mega-btn") && $("#mega") && !$("#mega").hidden) toggleMega(false);
    if (!e.target.closest(".search") && $("#hits") && !$("#hits").hidden) GZ.renderHits("");
    if (e.target.id === "drawer") return toggleDrawer(false); // backdrop

    const b = e.target.closest("[data-act]");
    if (!b || b.disabled) return;
    const { act } = b.dataset, id = b.dataset.id || "";
    const cmpUI = GZ.compareUI;

    switch (act) {
      case "menu": return toggleDrawer();
      case "mega": return toggleMega();
      case "filters": return toggleFilters();
      case "lang":
        state.lang = state.lang === "ar" ? "en" : "ar";
        GZ.save("lang", state.lang);
        return rerender('[data-act="lang"]');
      case "theme":
        state.theme = state.theme === "light" ? "dark" : "light";
        GZ.save("theme", state.theme);
        return rerender('[data-act="theme"]');
      case "view":
        state.view = id === "list" ? "list" : "grid";
        GZ.save("view", state.view);
        $$("[data-act=view]").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.id === state.view)));
        return GZ.pages.catalog.update();
      case "resetFilters": return GZ.pages.catalog.reset();
      case "more": return GZ.pages.catalog.more();
      case "next": case "prev": {
        const n = GZ.spotlight().length;
        GZ.homeUI.slide = (GZ.homeUI.slide + (act === "next" ? 1 : n - 1)) % n;
        return rerender(`[data-act="${act}"]`);
      }
      case "add":
        if (!addToCart(id)) return;
        break;
      case "inc": case "dec":
        if (!setQty(id, (state.cart[id] || 0) + (act === "inc" ? 1 : -1))) return;
        break;
      case "delete":
        delete state.cart[id];
        GZ.save("cart", state.cart);
        GZ.toast(t("removed"));
        return rerender("main h1");
      case "wish": {
        const on = state.wish.includes(id);
        state.wish = on ? state.wish.filter((x) => x !== id) : [...state.wish, id];
        GZ.save("wish", state.wish);
        GZ.toast(on ? t("wishRemoved") : t("wishAdded"));
        if (GZ.page === "cart" && location.hash === "#saved" && on) return rerender("main h1");
        break;
      }
      case "emptyWish":
        if (!confirm(t("clearWishQ"))) return;
        state.wish = [];
        GZ.save("wish", state.wish);
        return rerender("main h1");
      case "apply": {
        const code = $("#code").value.trim().toUpperCase();
        if (code !== "ZONE10") {
          $("#codeError").textContent = t("couponBad");
          $("#code").setAttribute("aria-invalid", "true");
          return $("#code").focus();
        }
        state.coupon = true;
        GZ.save("coupon", true);
        GZ.toast(t("couponOk"), "success");
        return rerender('[data-act="undo"]');
      }
      case "undo":
        state.coupon = false;
        GZ.save("coupon", false);
        return rerender('[data-act="apply"]');
      case "compare":
        if (state.compare.includes(id)) { location.href = "compare.html"; return; }
        if (!GZ.insertCompare(id)) return;
        GZ.toast(t("compareAdded"), "success");
        if (GZ.page === "product") { location.href = "compare.html"; return; }
        break;
      /* Compare page actions */
      case "insert": {
        const sel = $("#candidate");
        if (!sel || !sel.value || !GZ.insertCompare(sel.value)) return;
        return rerender("#find");
      }
      case "replace": cmpUI.replace = id; rerender(); return $("#find")?.focus();
      case "cancel": cmpUI.replace = ""; return rerender("#find");
      case "remove":
        GZ.setCompare(state.compare.filter((x) => x !== id));
        if (cmpUI) cmpUI.replace = "";
        return rerender(GZ.page === "compare" ? "main h1" : null);
      case "move":
        GZ.setCompare([id, ...state.compare.filter((x) => x !== id)]);
        return rerender("main h1");
      case "moveLeft": case "moveRight": {
        const ids = state.compare.slice(), i = ids.indexOf(id), j = act === "moveLeft" ? i - 1 : i + 1;
        if (i < 0 || j < 0 || j >= ids.length) return;
        [ids[i], ids[j]] = [ids[j], ids[i]];
        GZ.setCompare(ids);
        return rerender(`[data-act="${act}"][data-id="${CSS.escape(id)}"]:not([disabled])`);
      }
      case "clear":
        GZ.setCompare([]);
        cmpUI.replace = "";
        return rerender("main h1");
      case "expandAll": case "collapseAll":
        $$("main details[data-sec]").forEach((d) => {
          d.open = act === "expandAll";
          if (d.open) cmpUI.closed.delete(d.dataset.sec); else cmpUI.closed.add(d.dataset.sec);
        });
        return;
      case "share": {
        const url = new URL("compare.html?ids=" + state.compare.map(encodeURIComponent).join(","), location.href).href;
        $("#share").innerHTML = `<div class="field"><label for="copy">${t("shareLabel")}</label><input id="copy" readonly></div>`;
        $("#copy").value = url;
        $("#copy").select();
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(url).then(() => GZ.toast(t("copied"), "success"), () => {});
        return;
      }
      case "saveCmp": {
        const name = state.compare.map((x) => GZ.byId(x).name).join(" vs ").slice(0, 60);
        state.savedCompares = [{ name, ids: state.compare.slice(), at: Date.now() }, ...state.savedCompares.filter((s) => s.ids.join() !== state.compare.join())].slice(0, 12);
        GZ.save("savedCompares", state.savedCompares);
        GZ.toast(t("savedCompare"), "success");
        return rerender('[data-act="saveCmp"]');
      }
      case "delSaved":
        state.savedCompares.splice(Number(id), 1);
        GZ.save("savedCompares", state.savedCompares);
        return rerender("main h1");
      default:
        return;
    }
    rerender();
  });

  /* Remember which comparison sections were folded. */
  document.addEventListener("toggle", (e) => {
    const d = e.target;
    if (d.dataset && d.dataset.sec && GZ.compareUI) {
      if (d.open) GZ.compareUI.closed.delete(d.dataset.sec); else GZ.compareUI.closed.add(d.dataset.sec);
    }
  }, true);

  /* --------------------------------------------------- Input handler */
  let searchTimer;
  document.addEventListener("input", (e) => {
    const el = e.target;
    if (el.closest("#orderForm, #contactForm")) {
      $("#feedback").textContent = "";
      if ($(".form [aria-invalid=true]")) GZ.validateForm(!!$("#orderForm"), false);
    }
    if (el.id === "code") {
      $("#codeError").textContent = "";
      el.removeAttribute("aria-invalid");
    }
    if (el.id === "global") {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => GZ.renderHits(el.value), 80);
    } else if (el.id === "find") {
      GZ.pages.compare.filterCandidates(el.value);
    } else if (el.dataset.filter && (el.type === "search" || el.type === "number")) {
      GZ.pages.catalog.onFilter(el);
    } else if (el.dataset.weight !== undefined) {
      const ui = GZ.compareUI;
      ui.weights[ui.goal + ":" + el.dataset.weight] = Number(el.value);
      el.setAttribute("aria-valuetext", el.value);
      el.nextElementSibling.textContent = el.value;
      GZ.updatePick();
    }
  });

  /* -------------------------------------------------- Change handler */
  document.addEventListener("change", (e) => {
    const el = e.target;
    if (el.dataset.filter && el.type !== "search" && el.type !== "number") return GZ.pages.catalog.onFilter(el);
    if (el.dataset.qty) {
      const id = el.dataset.qty, n = Number(el.value);
      if (!setQty(id, n)) { el.value = state.cart[id]; return; }
      return rerender("#" + CSS.escape(el.id));
    }
    if (el.id === "shipping") {
      state.express = el.value === "express";
      $("#bill").innerHTML = GZ.billHtml();
      return;
    }
    if (el.id === "goal") { GZ.compareUI.goal = el.value; return rerender("#goal"); }
    if (el.id === "diff") { GZ.compareUI.diff = el.checked; return rerender("#diff"); }
    if (el.id === "group") { GZ.compareUI.section = el.value; return rerender("#group"); }
  });

  /* -------------------------------------------------- Submit handler */
  document.addEventListener("submit", (e) => {
    e.preventDefault();
    if (e.target.id === "filterForm") return;
    GZ.submitForm(e.target);
  });

  /* ------------------------------------------- Keyboard: search & Esc */
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.id === "global") {
      const query = e.target.value.trim();
      if (query) location.href = "index.html?q=" + encodeURIComponent(query) + "#search";
      return;
    }
    if (e.key === "Enter" && e.target.id === "code") {
      e.preventDefault();
      return $("[data-act=apply]")?.click();
    }
    if (e.key === "Escape") {
      clearTimeout(searchTimer);
      if ($("#drawer") && !$("#drawer").hidden) return toggleDrawer(false);
      if ($("#mega") && !$("#mega").hidden) { toggleMega(false); return $(".mega-btn").focus(); }
      if ($("#filters")?.classList.contains("open")) return toggleFilters(false);
      if ($("#hits") && !$("#hits").hidden) { GZ.renderHits(""); return $("#global").focus(); }
    }
    // Arrow keys move through search suggestions (combobox pattern).
    if ((e.target.id === "global" || e.target.closest("#hits")) && ["ArrowDown", "ArrowUp"].includes(e.key)) {
      const opts = $$("#hits [role=option]");
      if (!opts.length) return;
      e.preventDefault();
      const i = opts.indexOf(document.activeElement);
      const next = e.key === "ArrowDown" ? (i + 1) % opts.length : i <= 0 ? opts.length - 1 : i - 1;
      opts.forEach((o, k) => o.setAttribute("aria-selected", String(k === next)));
      $("#global").setAttribute("aria-activedescendant", opts[next].id);
      opts[next].focus();
    }
    // Keep keyboard focus inside the open mobile drawer.
    if (e.key === "Tab" && $("#drawer") && !$("#drawer").hidden) {
      const f = $$("#drawer a, #drawer button");
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });

  window.addEventListener("hashchange", () => { if (GZ.page === "cart") rerender("main h1"); });
  window.addEventListener("pageshow", (e) => { if (e.persisted) location.reload(); });
  window.addEventListener("storage", (e) => { if (e.key && e.key.startsWith("gz.")) { GZ.loadState(); rerender(); } });

  /* ------------------------------------------------------------ Start */
  GZ.loadState();
  GZ._dealsWereActive = GZ.dealsActive();
  GZ.render();
  setInterval(() => { GZ.tickClock(); GZ.tickDeals(); }, 1000);
})();
