/* =====================================================================
   GameZone — pages/compare.js   (compare.html?ids=a,b,c)
   Layout (top → bottom):
    1. Product images, names, prices and actions (reorder / replace …)
    2. Key differences (auto-calculated sentences)
    3. Measured performance (only inside one benchmark suite)
    4. Specification charts (horizontal bars, original units)
    5. Full specification table (collapsible, differences-only option)
    6. Strengths & trade-offs (from data present for all products)
    7. Value for money
    8. Recommendation by priority (+ adjustable weights)
    9. Sources used
   Calculations live in compare-engine.js and recommend.js.
   ===================================================================== */
window.GZ = window.GZ || {};
GZ.pages = GZ.pages || {};

(function () {
  "use strict";
  const { esc, t, L, state, $ } = GZ;
  const E = GZ.engine;

  /* Page-level UI state (not persisted except the comparison itself). */
  const ui = (GZ.compareUI = { replace: "", diff: false, section: "", goal: "", weights: {}, closed: new Set() });

  /* ------------------------------------------------ Persist selection */
  GZ.setCompare = function (ids) {
    state.compare = GZ.cleanIds(ids, 3);
    GZ.save("compare", state.compare);
    if (GZ.page === "compare") {
      history.replaceState(null, "", "compare.html" + (state.compare.length ? "?ids=" + state.compare.map(encodeURIComponent).join(",") : ""));
      if (state.compare.length >= 2) {
        const key = state.compare.join(",");
        state.compareHistory = [state.compare.slice(), ...state.compareHistory.filter((h) => h.join(",") !== key)].slice(0, 10);
        GZ.save("compareHistory", state.compareHistory);
      }
    }
  };

  /** Add (or replace into) the comparison. Returns true on success. */
  GZ.insertCompare = function (id) {
    const p = GZ.byId(id);
    if (!p) return false;
    if (state.compare.includes(id)) { GZ.toast(t("duplicate"), "error"); return false; }
    if (ui.replace && state.compare.includes(ui.replace)) {
      GZ.setCompare(state.compare.map((x) => (x === ui.replace ? id : x)));
      ui.replace = "";
      return true;
    }
    if (state.compare.length >= 3) { GZ.toast(t("limit3"), "error"); return false; }
    GZ.setCompare([...state.compare, id]);
    return true;
  };

  /* --------------------------------------------------- Small helpers */
  const names = (list) => list.map((p) => p.name);
  const fieldLabel = (f) => esc(L(f));
  const popular = () => [
    ["gpu-rx-9070-xt", "gpu-rtx-4070"], ["console-ps5-pro", "console-ps5-slim"], ["console-xbox-series-x", "console-ps5"],
    ["handheld-steam-deck-oled", "handheld-rog-ally"], ["game-elden-ring", "game-cyberpunk-2077"], ["game-gta-v", "game-red-dead-redemption-2"],
    ["cpu-ryzen-7-9800x3d", "cpu-core-i7-14700k"], ["console-switch-2", "handheld-steam-deck-oled"],
  ].filter((pair) => pair.every(GZ.byId));
  GZ.popularCompares = popular;

  /* Candidates for the add / replace box. Without a typed query only products
     of the same comparison group are offered; a typed query also finds other
     categories (as in v1) and the page then compares general data only. */
  function candidates(list, group, query) {
    const typed = String(query || "").trim() !== "";
    const others = ui.replace ? list.filter((p) => p.id !== ui.replace) : list;
    const g = E.commonGroup(others) || (others.length ? null : group);
    return GZ.products
      .filter((p) => !list.includes(p) && GZ.matches(p, query) && (!g || typed || GZ.specGroup(p) === g))
      .sort((a, b) => (GZ.specGroup(a) === g ? 0 : 1) - (GZ.specGroup(b) === g ? 0 : 1))
      .slice(0, 60);
  }

  /* ---------------------------------------------- 1. Product header */
  function headerCards(list) {
    return `<section aria-labelledby="cmpSel"><h2 id="cmpSel" class="sr-only">${t("cmpSelected")}</h2><ol class="cmp-heads cols-${list.length}">${list
      .map((p, i) => `<li class="cmp-head${ui.replace === p.id ? " replacing" : ""}">
        ${i === 0 && list.length > 1 ? `<span class="badge badge-base">${t("baseline")}</span>` : ""}
        <a href="${GZ.productUrl(p)}" class="cmp-img"><img src="${GZ.imgSrc(p)}" alt="${esc(GZ.alt(p))}"></a>
        <p class="card-kicker">${esc(p.brand)} · ${esc(GZ.catLabel(p.cat, true))}</p>
        <h3><a href="${GZ.productUrl(p)}">${esc(p.name)}</a></h3>
        ${GZ.priceHtml(p)}<p class="stock${p.stock <= 0 ? " out" : ""}">${GZ.stockText(p)}</p>
        <div class="cmp-actions">${GZ.cartBtn(p, "btn btn-primary btn-sm")}${GZ.wishBtn(p)}</div>
        <div class="cmp-tools">
          <button type="button" class="icon-btn" data-act="moveLeft" data-id="${esc(p.id)}" aria-label="${t("moveLeft")}: ${esc(p.name)}"${i === 0 ? " disabled" : ""}>${GZ.icon("arrowL")}</button>
          <button type="button" class="icon-btn" data-act="moveRight" data-id="${esc(p.id)}" aria-label="${t("moveRight")}: ${esc(p.name)}"${i === list.length - 1 ? " disabled" : ""}>${GZ.icon("arrowR")}</button>
          ${i > 0 ? `<button type="button" class="btn btn-ghost btn-sm" data-act="move" data-id="${esc(p.id)}">${t("makeFirst")}<span class="sr-only">: ${esc(p.name)}</span></button>` : ""}
          <button type="button" class="btn btn-ghost btn-sm" data-act="replace" data-id="${esc(p.id)}">${GZ.icon("swap")}${t("replace")}<span class="sr-only">: ${esc(p.name)}</span></button>
          <button type="button" class="btn btn-ghost btn-sm" data-act="remove" data-id="${esc(p.id)}">${GZ.icon("trash")}${t("remove")}<span class="sr-only">: ${esc(p.name)}</span></button>
        </div></li>`)
      .join("")}</ol></section>`;
  }

  /* ------------------------------------------------- Add / search box */
  function picker(list, group) {
    const q = ui.query || "";
    const cands = candidates(list, group, q);
    const full = list.length >= 3 && !ui.replace;
    const replacing = ui.replace ? GZ.byId(ui.replace) : null;
    return `<section class="block picker" aria-labelledby="pickTitle"><h2 id="pickTitle">${t("addProduct")}</h2>
      ${replacing ? `<p class="note warn" role="status">${t("replacing", { x: esc(replacing.name) })} <button type="button" class="btn btn-ghost btn-sm" data-act="cancel">${t("cancel")}</button></p>` : ""}
      ${full ? `<p class="note">${t("limit3")}</p>` : `
      <div class="picker-row">
        <div class="field"><label for="find">${t("findProduct")}</label><input id="find" type="search" value="${esc(q)}" placeholder="${t("findPh")}" autocomplete="off" maxlength="60"></div>
        <div class="field"><label for="candidate">${t("pickResult")}</label><select id="candidate">${cands.map((p) => `<option value="${esc(p.id)}">${esc(p.name)} — ${esc(GZ.catLabel(p.cat, true))}</option>`).join("")}</select></div>
        <button type="button" class="btn btn-primary" data-act="insert">${GZ.icon("plus")}${ui.replace ? t("replace") : t("add")}</button>
      </div>
      ${group ? `<p class="note">${t("sameGroupOnly", { x: esc(list[0].name) })}</p>` : ""}`}
    </section>`;
  }

  /* ----------------------------------------------- 2. Key differences */
  function keyDiffs(list, group) {
    const diffs = E.keyDifferences(list, group, 6);
    const items = diffs.map((d) => {
      const label = L(d.field).toLowerCase ? L(d.field) : "";
      const pct = E.roundPct(Math.abs(d.pct));
      let text;
      if (d.field.better < 0) text = GZ.state.lang === "ar"
        ? `${d.winner.name}: «${label}» أقل بنسبة ${pct}% من ${d.loser.name}`
        : `${d.winner.name} has ${pct}% lower ${label} than ${d.loser.name}`;
      else if (d.ratio && d.ratio >= 2 && Number.isInteger(Math.round(d.ratio * 10) / 10)) text = t("timesMore", { a: d.winner.name, b: d.loser.name, k: GZ.num(d.ratio, 1), x: label });
      else text = t("moreThan", { a: d.winner.name, b: d.loser.name, p: pct, x: label });
      return `<li class="diff-card"><span class="diff-big">${d.field.better < 0 ? "−" : "+"}${pct}%</span><p>${esc(text)}</p>
        <small>${GZ.fmt(d.field, d.vw)} ${t("vs")} ${GZ.fmt(d.field, d.vl)} · ${d.field.better > 0 ? t("higherBetter") : t("lowerBetter")} · ${t("kind." + d.field.kind)}</small></li>`;
    });
    // Measured performance difference (same suite) goes first when available.
    const suite = E.suitesFor(list, group).find((s) => list.every((p) => s.results[p.id]));
    if (suite && list.length >= 2) {
      const vals = list.map((p) => E.benchValue(suite.results[p.id]));
      const hi = vals.indexOf(Math.max(...vals)), lo = vals.indexOf(Math.min(...vals));
      if (hi !== lo) {
        const pct = E.roundPct(E.percentDiff(vals[hi], vals[lo]));
        items.unshift(`<li class="diff-card diff-perf"><span class="diff-big">+${pct}%</span><p>${esc(t("fasterBy", { a: list[hi].name, b: list[lo].name, p: pct }))}</p>
          <small>${esc(L(suite.title))} · ${esc(suite.source.name)}</small></li>`);
      }
    }
    // Price difference (demo prices).
    const prices = list.map((p) => GZ.priceOf(p));
    const cheap = prices.indexOf(Math.min(...prices)), dear = prices.indexOf(Math.max(...prices));
    if (cheap !== dear) {
      const pct = E.roundPct(Math.abs(E.percentDiff(prices[cheap], prices[dear])));
      items.push(`<li class="diff-card diff-price"><span class="diff-big">−${pct}%</span><p>${esc(t("cheaper", { a: list[cheap].name, b: list[dear].name, p: pct }))}</p><small>${t("priceDemo")}</small></li>`);
    }
    return `<section class="block" aria-labelledby="kdTitle"><h2 id="kdTitle">${GZ.icon("bolt")}${t("keyDiffs")}</h2>
      ${items.length ? `<ul class="diff-grid">${items.join("")}</ul>` : `<p class="note">${t("noKeyDiffs")}</p>`}</section>`;
  }

  /* --------------------------------------------- 3. Measured performance */
  function performance(list, group) {
    if (!["gpu", "cpu"].includes(group)) {
      const note = group === "console" ? `<p class="note">${t("perfNone")}</p>` : "";
      return note ? `<section class="block" aria-labelledby="perfTitle"><h2 id="perfTitle">${GZ.icon("chart")}${t("perfTitle")}</h2>${note}</section>` : "";
    }
    const suites = E.suitesFor(list, group);
    if (!suites.length) return `<section class="block" aria-labelledby="perfTitle"><h2 id="perfTitle">${GZ.icon("chart")}${t("perfTitle")}</h2><p class="note">${t("perfNone")}</p></section>`;
    const modes = [...new Set(suites.map((s) => s.mode))];
    const modeLabel = { "native-raster": ["Native rendering · ray tracing off", "دقة أصلية · بدون تتبع أشعة"], "native-rt": ["Native rendering · ray tracing on", "دقة أصلية · مع تتبع الأشعة"], "cpu-gaming": ["Gaming (CPU-limited)", "الألعاب (محدودة بالمعالج)"], "cpu-single": ["Single-threaded apps", "تطبيقات أحادية المسار"], "cpu-multi": ["Multi-threaded apps", "تطبيقات متعددة المسارات"] };
    const body = modes.map((m) => {
      const ms = suites.filter((s) => s.mode === m);
      return `<div class="perf-mode"><h3>${esc(GZ.state.lang === "ar" ? (modeLabel[m] || [m, m])[1] : (modeLabel[m] || [m])[0])}</h3><div class="perf-grid">${ms.map((s) => {
        const rows = list.map((p) => {
          const r = s.results[p.id], v = E.benchValue(r);
          return { label: esc(p.name), value: v, text: v === null ? t("notTested") : GZ.num(v, 1) + "%" + (r && r.fps ? ` · ${GZ.num(r.fps, 1)} FPS` : "") };
        });
        const present = rows.filter((r) => typeof r.value === "number");
        const best = present.length >= 2 ? Math.max(...present.map((r) => r.value)) : null;
        rows.forEach((r) => (r.highlight = best !== null && r.value === best));
        return `<figure class="bench"><figcaption><b>${esc(s.res || L(s.title))}</b><small>${esc(L(s.title))}</small></figcaption>${GZ.bars(rows)}</figure>`;
      }).join("")}</div></div>`;
    }).join("");
    const src = suites[0].source;
    return `<section class="block" id="cmpPerf" aria-labelledby="perfTitle"><h2 id="perfTitle">${GZ.icon("chart")}${t("perfTitle")}</h2>
      <p class="note">${GZ.state.lang === "ar"
        ? "النسب مأخوذة من مجموعة اختبار واحدة لكل رسم (نفس الجهاز والإعدادات). الدقة الأصلية بدون رفع دقة (DLSS/FSR/XeSS) أو توليد إطارات. القيم: نسبة مئوية من أقوى منتج في الاختبار، ومتوسط الإطارات."
        : "Each chart comes from one test suite (same system and settings). Native resolution, no upscaling (DLSS/FSR/XeSS) and no frame generation. Values: % of the fastest product in that suite, plus average FPS."}</p>
      ${body}
      <details class="cond"><summary>${t("conditions")} — ${esc(src.name)}</summary><p>${esc(suites[0].conditions)}</p><p><a href="${esc(src.url)}" rel="noopener" target="_blank">${esc(src.url)}</a></p></details></section>`;
  }

  /* -------------------------------------------------- 4. Spec charts */
  function charts(list, group) {
    const secs = (GZ.specs[group] || []).map((sec) => {
      const figs = sec.fields
        .filter((f) => list.filter((p) => typeof E.value(p, f.key) === "number").length >= 2 && f.unit !== "USD" && f.key !== "steamReviews")
        .map((f) => {
          const vals = list.map((p) => E.value(p, f.key));
          const win = E.winners(vals, f.better);
          const rows = list.map((p, i) => ({ label: esc(p.name), value: typeof vals[i] === "number" ? vals[i] : null, highlight: win.includes(i), text: typeof vals[i] === "number" ? GZ.fmt(f, vals[i]) + (win.includes(i) ? ` <span class="best">${GZ.icon("check")}${t("best")}</span>` : "") : "" }));
          const base = vals[0];
          const deltas = list.slice(1).map((p, k) => (typeof vals[k + 1] === "number" && typeof base === "number" ? `<small>${esc(p.name)}: ${E.delta(vals[k + 1], base)} ${t("vs")} ${esc(list[0].name)}</small>` : "")).join("");
          return `<figure class="chart"><figcaption><b>${fieldLabel(f)}</b><small>${f.better > 0 ? t("higherBetter") : f.better < 0 ? t("lowerBetter") : t("noRanking")} · ${t("kind." + f.kind)}</small></figcaption>${GZ.bars(rows)}${deltas ? `<p class="deltas">${deltas}</p>` : ""}</figure>`;
        });
      return figs.length ? `<details class="chart-sec"${ui.closed.has("c-" + sec.id) ? "" : " open"} data-sec="c-${esc(sec.id)}"><summary><h3>${esc(L(sec))}</h3></summary><div class="chart-grid">${figs.join("")}</div></details>` : "";
    }).join("");
    return secs ? `<section class="block" aria-labelledby="chTitle"><h2 id="chTitle">${GZ.icon("chart")}${t("chartsTitle")}</h2>${secs}</section>` : "";
  }

  /* --------------------------------------------- 5. Specification table */
  function table(list, group) {
    const head = `<thead><tr><th scope="col">${t("specifications")}</th>${list.map((p) => `<th scope="col">${esc(p.name)}</th>`).join("")}</tr></thead>`;
    // General rows are shown for every comparison (also mixed categories).
    const general = [
      { field: { key: "price", en: "Price (demo, SAR)", ar: "السعر (تجريبي، ريال)", better: -1, unit: "" }, values: list.map((p) => GZ.priceOf(p) / 100), money: true },
      { field: { key: "brand", en: "Brand", ar: "الشركة", better: 0 }, values: list.map((p) => p.brand) },
      { field: { key: "category", en: "Category", ar: "التصنيف", better: 0 }, values: list.map((p) => GZ.catLabel(p.cat, true)) },
      { field: { key: "stock", en: "Stock (demo)", ar: "المخزون (تجريبي)", better: 0 }, values: list.map((p) => GZ.stockText(p)) },
      { field: { key: "coverage", en: "Data coverage", ar: "تغطية البيانات", better: 0, unit: "%" }, values: list.map((p) => GZ.coverage(p)) },
    ];
    general.forEach((r) => (r.winners = E.winners(r.values, r.field.better)));
    const sections = [{ id: "general", en: "General", ar: "عام", rows: general }];
    if (group) {
      const rows = E.rows(list, group);
      for (const sec of GZ.specs[group]) {
        const secRows = rows.filter((r) => r.section.id === sec.id);
        if (secRows.length) sections.push({ id: sec.id, en: sec.en, ar: sec.ar, rows: secRows });
      }
    }
    const shown = sections.filter((s) => !ui.section || s.id === ui.section);
    const cell = (r, i) => {
      const v = r.values[i];
      const f = r.field;
      const val = r.money ? GZ.money(Math.round(v * 100)) : GZ.fmt(f, v);
      const win = r.winners.includes(i);
      const delta = i > 0 && typeof v === "number" && typeof r.values[0] === "number" && !r.money && f.key !== "coverage" ? `<small class="delta">${E.delta(v, r.values[0])}</small>` : "";
      return `<td class="${win ? "win" : ""}">${val}${win ? ` <span class="best">${GZ.icon("check")}${t("best")}</span>` : ""}${delta}</td>`;
    };
    const blocks = shown.map((s) => {
      const rows = s.rows.filter((r) => !ui.diff || !E.allSame(r.values));
      if (!rows.length) return "";
      const body = rows.map((r) => `<tr><th scope="row">${fieldLabel(r.field)}${r.field.better ? `<small>${r.field.better > 0 ? t("higherBetter") : t("lowerBetter")}</small>` : ""}</th>${list.map((p, i) => cell(r, i)).join("")}</tr>`).join("");
      return `<details class="spec-block" data-sec="${esc(s.id)}"${ui.closed.has(s.id) ? "" : " open"}><summary><h3>${esc(L(s))}</h3></summary>
        <div class="table-wrap scroll" role="region" tabindex="0" aria-label="${esc(L(s))}"><table class="cmp-table cols-${list.length}"><caption class="sr-only">${esc(L(s))}: ${esc(names(list).join(" / "))}</caption>${head}<tbody>${body}</tbody></table></div></details>`;
    }).join("");
    const secOpts = sections.map((s) => `<option value="${esc(s.id)}"${ui.section === s.id ? " selected" : ""}>${esc(L(s))}</option>`).join("");
    return `<section class="block" id="cmpTable" aria-labelledby="tblTitle"><h2 id="tblTitle">${t("specTable")}</h2>
      <div class="table-tools">
        <label class="check"><input type="checkbox" id="diff"${ui.diff ? " checked" : ""}> ${t("diffOnly")}</label>
        <div class="field inline"><label for="group">${t("section")}</label><select id="group"><option value="">${t("allSections")}</option>${secOpts}</select></div>
        <button type="button" class="btn btn-ghost btn-sm" data-act="expandAll">${t("expandAll")}</button>
        <button type="button" class="btn btn-ghost btn-sm" data-act="collapseAll">${t("collapseAll")}</button>
      </div>${blocks || `<p class="note">${t("noKeyDiffs")}</p>`}</section>`;
  }

  /* --------------------------------------------- 6. Strengths & trade-offs */
  function prosCons(list, group) {
    if (!group) return "";
    const pc = E.prosCons(list, group);
    const item = (x) => `<li>${esc(L(x.field))}${x.value !== null && x.value !== undefined && typeof x.value !== "boolean" ? ": " + GZ.fmt(x.field, x.value) : ""}</li>`;
    return `<section class="block" aria-labelledby="pcTitle"><h2 id="pcTitle">${t("prosCons")}</h2><div class="pc-grid cols-${list.length}">${list
      .map((p, i) => `<div class="pc-card"><h3>${esc(p.name)}</h3><p class="pc-h pro">${GZ.icon("check")}${t("strengths")}</p>${pc[i].pros.length ? `<ul>${pc[i].pros.slice(0, 6).map(item).join("")}</ul>` : `<p class="note">${t("noneFound")}</p>`}
        <p class="pc-h con">${GZ.icon("minus")}${t("tradeoffs")}</p>${pc[i].cons.length ? `<ul>${pc[i].cons.slice(0, 6).map(item).join("")}</ul>` : `<p class="note">${t("noneFound")}</p>`}</div>`)
      .join("")}</div></section>`;
  }

  /* ----------------------------------------------------- 7. Value */
  function value(list, group) {
    const priceRows = list.map((p) => ({ label: esc(p.name), value: GZ.priceOf(p) / 100, text: GZ.money(GZ.priceOf(p)) }));
    const minP = Math.min(...priceRows.map((r) => r.value));
    priceRows.forEach((r) => (r.highlight = r.value === minP));
    let perf = "";
    const suite = ["gpu", "cpu"].includes(group) ? E.suitesFor(list, group).find((s) => list.every((p) => s.results[p.id]) && (s.res === "1440p" || s.mode === "cpu-gaming")) : null;
    if (suite) {
      const rows = list.map((p) => {
        const v = (E.benchValue(suite.results[p.id]) / (GZ.priceOf(p) / 100)) * 1000;
        return { label: esc(p.name), value: v, text: GZ.num(v, 2) + " " + (GZ.state.lang === "ar" ? "نقطة أداء لكل 1,000 ريال" : "perf. points per 1,000 SAR") };
      });
      const best = Math.max(...rows.map((r) => r.value));
      rows.forEach((r) => (r.highlight = r.value === best));
      perf = `<figure class="chart"><figcaption><b>${esc(t("perSar", { x: L(suite.title) }))}</b><small>${t("higherBetter")} · ${esc(suite.source.name)} ÷ ${t("priceDemo")}</small></figcaption>${GZ.bars(rows)}</figure>`;
    }
    return `<section class="block" aria-labelledby="valTitle"><h2 id="valTitle">${t("valueTitle")}</h2><div class="chart-grid">
      <figure class="chart"><figcaption><b>${t("priceDemo")}</b><small>${t("lowerBetter")}</small></figcaption>${GZ.bars(priceRows)}</figure>${perf}</div>
      ${perf ? "" : `<p class="note">${t("valueNone")}</p>`}</section>`;
  }

  /* ------------------------------------------------ 8. Recommendation */
  function recommendation(list, group) {
    if (!group) return "";
    const goals = GZ.goalsFor(group);
    if (!goals.includes(ui.goal)) ui.goal = goals[0] || "";
    const crits = GZ.criteriaFor(ui.goal, group);
    const sliders = crits.map((c, i) => {
      const w = ui.weights[ui.goal + ":" + i] ?? c.weight;
      return `<div class="field slider"><label for="w-${i}">${esc(GZ.criterionLabel(c, group))}</label><input type="range" id="w-${i}" data-weight="${i}" min="0" max="3" step="1" value="${w}" aria-valuetext="${w}"><output for="w-${i}">${w}</output></div>`;
    }).join("");
    return `<section class="block reco" aria-labelledby="recoTitle"><h2 id="recoTitle">${GZ.icon("star")}${t("recoTitle")}</h2>
      <div class="reco-grid"><div>
        <div class="field"><label for="goal">${t("goal")}</label><select id="goal">${goals.map((g) => `<option value="${g}"${g === ui.goal ? " selected" : ""}>${t("goal." + g)}</option>`).join("")}</select></div>
        ${crits.length ? `<details class="weights"><summary>${t("weights")}</summary>${sliders}</details>` : ""}
      </div><div id="pick" class="pick" aria-live="polite">${pickHtml(list, group)}</div></div></section>`;
  }
  function pickHtml(list, group) {
    const weights = {};
    GZ.criteriaFor(ui.goal, group).forEach((c, i) => { const w = ui.weights[ui.goal + ":" + i]; if (w !== undefined) weights[i] = w; });
    const res = GZ.recommend(list, ui.goal, group, weights);
    const skipped = res.skipped.length ? `<p class="note">${esc(t("recoSkipped", { x: res.skipped.map((s) => GZ.criterionLabel(s.c, group)).join(", ") }))}</p>` : "";
    if (res.insufficient) return `<p class="pick-title">${t("recoInsufficient")}</p>${skipped}`;
    const lines = GZ.explain(res, list, group);
    return `<p class="pick-title">${GZ.icon("check")}${esc(t("recoPick", { x: res.winner.name }))}</p>
      ${res.tie ? `<p class="note warn">${t("recoTie")}</p>` : ""}
      <ul class="explain">${lines.map((l) => `<li class="${l.type}">${esc(l.text)}</li>`).join("")}</ul>
      <div class="score-bars">${GZ.bars(list.map((p, i) => ({ label: esc(p.name), value: Math.round(res.scores[i] * 100), highlight: p === res.winner, text: Math.round(res.scores[i] * 100) + "/100" })))}</div>
      <p class="note">${t("recoScore")} · ${res.used.map((u) => esc(GZ.criterionLabel(u.c, group)) + " ×" + u.weight).join(" · ")}</p>
      ${res.theoretical ? `<p class="note warn">${t("recoTheoretical")}</p>` : ""}${skipped}`;
  }
  GZ.updatePick = function () {
    const list = state.compare.map(GZ.byId).filter(Boolean);
    const group = E.commonGroup(list);
    if ($("#pick")) $("#pick").innerHTML = pickHtml(list, group);
  };

  /* ------------------------------------------------------ 9. Sources */
  function sources(list, group) {
    const seen = new Set(), items = [];
    for (const p of list) for (const s of p.sources) {
      const key = s.url || s.name;
      if (seen.has(key)) continue;
      seen.add(key);
      const link = s.url ? `<a href="${esc(s.url)}" rel="noopener" target="_blank">${esc(s.name)}</a>` : `<span>${esc(s.name)}</span>`;
      items.push(`<li><span class="kind">${t("src." + (s.type || "reference"))}</span> ${link} <small>${esc(p.name)} · ${t("accessed", { d: GZ.fmtDate(s.accessed) })}</small></li>`);
    }
    for (const s of E.suitesFor(list, group)) {
      if (seen.has(s.source.url)) continue;
      seen.add(s.source.url);
      items.push(`<li><span class="kind">${t("src.measured")}</span> <a href="${esc(s.source.url)}" rel="noopener" target="_blank">${esc(s.source.name)}</a> <small>${t("accessed", { d: GZ.fmtDate(s.source.accessed) })}</small></li>`);
    }
    return items.length ? `<section class="block" aria-labelledby="srcsTitle"><h2 id="srcsTitle">${t("sourcesUsed")}</h2><ul class="sources">${items.join("")}</ul></section>` : "";
  }

  function savedLists() {
    const saved = state.savedCompares.map((s, i) => `<li><a href="compare.html?ids=${s.ids.map(encodeURIComponent).join(",")}">${esc(s.name)}</a> <button type="button" class="btn btn-ghost btn-sm" data-act="delSaved" data-id="${i}">${t("delete")}<span class="sr-only">: ${esc(s.name)}</span></button></li>`).join("");
    const hist = state.compareHistory.map((ids) => `<li><a href="compare.html?ids=${ids.map(encodeURIComponent).join(",")}">${esc(ids.map((id) => GZ.byId(id).name).join(" vs "))}</a></li>`).join("");
    if (!saved && !hist) return "";
    return `<section class="block two-col" aria-label="${t("savedCompares")}">${saved ? `<div><h2>${t("savedCompares")}</h2><ul class="link-list">${saved}</ul></div>` : ""}${hist ? `<div><h2>${t("history")}</h2><ul class="link-list">${hist}</ul></div>` : ""}</section>`;
  }

  /* --------------------------------------------------------- Render */
  GZ.pages.compare = {
    render(main) {
      if (GZ.params.has("ids") && !GZ._cmpUrlRead) {
        GZ._cmpUrlRead = true;
        GZ.setCompare(GZ.params.get("ids").split(","));
      }
      const list = state.compare.map(GZ.byId).filter(Boolean);
      const group = E.commonGroup(list);
      const trail = GZ.breadcrumbs([{ label: t("page.index"), href: "index.html" }, { label: t("page.compare"), href: "#" }]);
      const tools = list.length ? `<div class="cmp-toolbar">
          <button type="button" class="btn btn-ghost btn-sm" data-act="share">${GZ.icon("share")}${t("shareCompare")}</button>
          ${list.length >= 2 ? `<button type="button" class="btn btn-ghost btn-sm" data-act="saveCmp">${GZ.icon("bookmark")}${t("saveCompare")}</button>` : ""}
          <button type="button" class="btn btn-ghost btn-sm" data-act="clear">${GZ.icon("trash")}${t("clearCompare")}</button></div><div id="share"></div>` : "";
      let body = "";
      if (!list.length) {
        body = `${GZ.empty(t("compareEmpty"), t("compareEmptyText"))}<ul class="quick-compare">${popular().map((pair) => `<li><a href="compare.html?ids=${pair.join(",")}">${esc(GZ.byId(pair[0]).name)} <span>${t("vs")}</span> ${esc(GZ.byId(pair[1]).name)}</a></li>`).join("")}</ul>`;
      } else {
        body = headerCards(list);
        if (list.length >= 2) {
          if (!group) body += `<p class="note warn" role="note">${t("mixedWarn")}</p>`;
          else body += keyDiffs(list, group) + performance(list, group) + charts(list, group);
          body += table(list, group);
          if (group) body += prosCons(list, group) + value(list, group) + recommendation(list, group);
          body += sources(list, group);
        } else {
          body += table(list, group);
        }
      }
      main.innerHTML = `${trail}<div class="page-head"><h1>${t("compareH1")}</h1><p class="lead">${t("compareIntro")}</p></div>
        ${tools}${picker(list, group)}${body}${savedLists()}`;
    },
    /** Live update of the candidate list while typing in #find. */
    filterCandidates(query) {
      ui.query = query;
      const list = state.compare.map(GZ.byId).filter(Boolean);
      const group = E.commonGroup(list);
      const sel = $("#candidate");
      if (sel) sel.innerHTML = candidates(list, group, query).map((p) => `<option value="${esc(p.id)}">${esc(p.name)} — ${esc(GZ.catLabel(p.cat, true))}</option>`).join("");
    },
  };
})();
