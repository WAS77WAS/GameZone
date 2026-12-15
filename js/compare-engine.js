/* =====================================================================
   GameZone — compare-engine.js
   Pure calculation functions for comparisons (no DOM access here), so
   they can be tested on their own and explained line by line.

   Rules this file enforces:
   • Missing values are NEVER treated as 0 — they are skipped.
   • A winner is only declared when ≥2 products have the value, the
     field has a direction (higher/lower is better) and values differ.
   • Percentages are relative to the product being compared against.
   • Benchmarks are only compared inside ONE suite (same test system,
     same settings) — results from different suites are never mixed.
   ===================================================================== */
window.GZ = window.GZ || {};

(function () {
  "use strict";
  const E = (GZ.engine = {});

  /** True when a value is absent (undefined, null, empty text or NaN). */
  E.isMissing = (v) => v === undefined || v === null || v === "" || (typeof v === "number" && Number.isNaN(v));

  /** Read a spec, hiding values that are marked "unverified". */
  E.value = function (p, key) {
    if (key === "price") return GZ.priceOf(p) / 100;
    if (p.unverified && p.unverified.includes(key)) return undefined;
    return p.specs[key];
  };

  /** Common spec group of products, or null if they are from different groups. */
  E.commonGroup = function (list) {
    if (!list.length) return null;
    const g = GZ.specGroup(list[0]);
    return list.every((p) => GZ.specGroup(p) === g) ? g : null;
  };

  /**
   * Percentage difference of a relative to b: (a − b) / |b| × 100.
   * Returns null when it cannot be calculated honestly (missing or b = 0).
   */
  E.percentDiff = function (a, b) {
    if (typeof a !== "number" || typeof b !== "number" || E.isMissing(a) || E.isMissing(b) || b === 0) return null;
    return ((a - b) / Math.abs(b)) * 100;
  };

  /** Rounded, readable percentage (one decimal below 10 %, whole numbers above). */
  E.roundPct = (p) => (Math.abs(p) < 10 ? Math.round(p * 10) / 10 : Math.round(p));

  /**
   * Difference text used in the table, e.g. "+16 (100%)" or "−20 (−15%)".
   * Kept compatible with v1 tests: delta(32,16) → "+16 (100%)", delta(3,0) → "+3".
   */
  E.delta = function (a, b) {
    if (typeof a !== "number" || typeof b !== "number") return "";
    const d = Math.round((a - b) * 100) / 100;
    if (d === 0) return "=";
    const sign = d > 0 ? "+" : "−";
    const pct = E.percentDiff(a, b);
    return sign + GZ.num(Math.abs(d)) + (pct === null ? "" : " (" + GZ.num(Math.abs(E.roundPct(pct))) + "%)");
  };

  /**
   * Indexes of the winning products for one field.
   * values: array aligned with products; better: 1 | -1 | 0.
   */
  E.winners = function (values, better) {
    if (!better) return [];
    const present = values.map((v, i) => [v, i]).filter(([v]) => typeof v === "number" || typeof v === "boolean");
    if (present.length < 2) return []; // a lone value never "wins"
    const nums = present.map(([v]) => Number(v));
    if (nums.every((n) => n === nums[0])) return []; // all equal → no winner
    const target = better > 0 ? Math.max(...nums) : Math.min(...nums);
    return present.filter(([v]) => Number(v) === target).map(([, i]) => i);
  };

  /** True if every present value is identical (used by "differences only"). */
  E.allSame = function (values) {
    const present = values.filter((v) => !E.isMissing(v)).map((v) => JSON.stringify(v));
    return present.length === values.length && present.every((v) => v === present[0]);
  };

  /** Rows of the spec table: [{section, field, values, winners}] */
  E.rows = function (list, group) {
    const out = [];
    for (const sec of GZ.specs[group] || []) {
      if (!list.some((p) => GZ.sectionApplies(sec, p))) continue;
      for (const f of sec.fields) {
        const values = list.map((p) => E.value(p, f.key));
        if (values.every(E.isMissing)) continue; // nobody has it: hide row
        out.push({ section: sec, field: f, values, winners: E.winners(values, f.better) });
      }
    }
    return out;
  };

  /**
   * Key differences: numeric fields with a direction where ALL products
   * have values. Compares each product against the baseline (first one).
   * Returns [{field, a, b, pct, ratio}] sorted by size of difference.
   */
  E.keyDifferences = function (list, group, limit = 6) {
    if (list.length < 2 || !group) return [];
    const base = list[0];
    const out = [];
    for (const f of GZ.fieldsOf(group)) {
      if (!f.better || f.kind === "t") continue;
      const vb = E.value(base, f.key);
      if (typeof vb !== "number") continue;
      for (const other of list.slice(1)) {
        const vo = E.value(other, f.key);
        if (typeof vo !== "number" || vo === vb) continue;
        // Phrase it from the perspective of the product that is better.
        const goodIsOther = f.better > 0 ? vo > vb : vo < vb;
        const [winner, loser, vw, vl] = goodIsOther ? [other, base, vo, vb] : [base, other, vb, vo];
        const pct = E.percentDiff(vw, vl);
        if (pct === null) continue;
        out.push({ field: f, winner, loser, vw, vl, pct, ratio: vl ? vw / vl : null });
      }
    }
    out.sort((x, y) => Math.abs(y.pct) - Math.abs(x.pct));
    return out.slice(0, limit);
  };

  /* ---------------------------------------------------- Benchmarks */

  /** Suites of a group in which at least 2 of the products were tested. */
  E.suitesFor = function (list, group) {
    return (GZ.benchmarks || []).filter(
      (s) => s.group === group && list.filter((p) => s.results[p.id]).length >= 2,
    );
  };
  /** Main number of a result: relative % if present, else score/fps. */
  E.benchValue = (r) => (r ? (r.rel ?? r.score ?? r.fps ?? r.avg ?? null) : null);
  /** Find a suite by mode and resolution and return the product's main value. */
  E.benchOf = function (p, mode, res) {
    const s = (GZ.benchmarks || []).find((x) => x.mode === mode && (!res || x.res === res) && x.group === GZ.specGroup(p));
    return s ? E.benchValue(s.results[p.id]) : null;
  };

  /* ---------------------------------------------- Pros & trade-offs */

  /** Strengths/trade-offs derived only from data present for every product. */
  E.prosCons = function (list, group) {
    const result = list.map(() => ({ pros: [], cons: [] }));
    if (!group || list.length < 2) return result;
    for (const f of GZ.fieldsOf(group)) {
      if (!f.better) continue;
      const values = list.map((p) => E.value(p, f.key));
      if (values.some(E.isMissing)) continue; // only like-for-like evidence
      const win = E.winners(values, f.better);
      if (win.length !== 1) continue;
      const nums = values.map(Number);
      const loserIdx = nums.indexOf(f.better > 0 ? Math.min(...nums) : Math.max(...nums));
      result[win[0]].pros.push({ field: f, value: values[win[0]] });
      if (loserIdx !== win[0]) result[loserIdx].cons.push({ field: f, value: values[loserIdx] });
    }
    // Price is always comparable.
    const prices = list.map((p) => GZ.priceOf(p));
    const cheap = prices.indexOf(Math.min(...prices)), dear = prices.indexOf(Math.max(...prices));
    if (cheap !== dear) {
      result[cheap].pros.push({ field: { key: "price", en: "Lowest price", ar: "السعر الأقل", unit: "" }, value: null });
      result[dear].cons.push({ field: { key: "price", en: "Highest price", ar: "السعر الأعلى", unit: "" }, value: null });
    }
    return result;
  };
})();
