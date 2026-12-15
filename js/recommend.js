/* =====================================================================
   GameZone — recommend.js  (local recommendation engine)
   ---------------------------------------------------------------------
   1. The user picks a goal (Best performance, Best value, 4K gaming …).
   2. Each goal lists weighted CRITERIA per spec group. A criterion is a
      spec field, a benchmark result, the price, or performance per SAR.
   3. A criterion is used ONLY if every compared product has a value.
      Otherwise it is skipped and reported (missing ≠ zero).
   4. Each used criterion is normalised to 0…1 (min–max, inverted when
      lower is better) and multiplied by its weight.
   5. The best total wins; the explanation quotes the real differences,
      e.g. "A is 45% faster (measured), while B costs 20% less".
   ===================================================================== */
window.GZ = window.GZ || {};

(function () {
  "use strict";
  const E = GZ.engine;

  /* Criterion builders ------------------------------------------------ */
  const spec = (key, weight = 1, better) => ({ type: "spec", key, weight, better });
  const bench = (mode, res, weight = 1) => ({ type: "bench", mode, res, weight, better: 1 });
  const price = (weight = 1) => ({ type: "price", key: "price", weight, better: -1 });
  const perSar = (mode, res, weight = 1) => ({ type: "value", mode, res, weight, better: 1 });

  /* Goals: which criteria matter for which spec group. ---------------- */
  GZ.goals = {
    performance: {
      gpu: [bench("native-raster", "1440p", 2), bench("native-raster", "4k", 1), bench("native-rt", "1440p", 1)],
      cpu: [bench("cpu-gaming", "1080p", 2), bench("cpu-multi", null, 1), bench("cpu-single", null, 1)],
      console: [spec("tflops", 2), spec("memBandwidth", 1), spec("cpuClock", 1)],
      monitor: [spec("refresh", 2), spec("response", 1)],
      ssd: [spec("read", 2), spec("write", 1), spec("randRead", 1)],
      ram: [spec("speed", 1), spec("latencyNs", 2)],
      mouse: [spec("polling", 1), spec("ips", 1), spec("dpi", 1)],
      keyboard: [spec("polling", 1), spec("rapidTrigger", 2, 1)],
      controller: [spec("polling", 1), spec("backButtons", 1)],
      game: [spec("metacritic", 1), spec("opencritic", 1)],
    },
    value: {
      gpu: [perSar("native-raster", "1440p", 2), perSar("native-raster", "1080p", 1)],
      cpu: [perSar("cpu-gaming", "1080p", 2), perSar("cpu-multi", null, 1)],
      game: [spec("metacritic", 1), price(1)],
      console: [spec("tflops", 1), price(1)],
      _default: [price(1)],
    },
    price: { _default: [price(1)] },
    competitive: {
      gpu: [bench("native-raster", "1080p", 2), bench("native-raster", "1440p", 1)],
      cpu: [bench("cpu-gaming", "1080p", 1)],
      monitor: [spec("refresh", 2), spec("response", 2)],
      mouse: [spec("weight", 2), spec("polling", 1), spec("ips", 1)],
      keyboard: [spec("rapidTrigger", 2, 1), spec("hallEffect", 1, 1), spec("polling", 1)],
      controller: [spec("polling", 2), spec("backButtons", 1)],
      headset: [spec("weight", 1)],
      console: [spec("maxFps", 1), spec("vrr", 1, 1)],
      game: [spec("multiplayer", 2, 1), spec("crossplay", 1, 1)],
    },
    "4k": {
      gpu: [bench("native-raster", "4k", 2), bench("native-rt", "4k", 1), spec("vram", 1)],
      console: [spec("tflops", 1), spec("memBandwidth", 1)],
      monitor: [spec("ppi", 2), spec("brightnessHdr", 1)],
    },
    story: {
      game: [spec("storyMode", 2, 1), spec("main", 1, 1), spec("metacritic", 1)],
    },
    multiplayer: {
      game: [spec("multiplayer", 2, 1), spec("onlineCoop", 1, 1), spec("localCoop", 1, 1), spec("crossplay", 1, 1)],
    },
    portability: {
      console: [spec("weight", 2), spec("battery", 1), spec("screenSize", 1, 1)],
      headset: [spec("weight", 1)],
      mouse: [spec("weight", 1)],
      monitor: [spec("size", 1, -1)],
    },
    battery: {
      console: [spec("battery", 1)],
      controller: [spec("batteryLife", 1)],
      headset: [spec("batteryLife", 1)],
      mouse: [spec("batteryLife", 1)],
      keyboard: [spec("batteryLife", 1)],
    },
    playtime: {
      game: [spec("main", 1, 1), spec("extras", 1, 1), spec("complete", 1, 1)],
    },
    ratings: {
      game: [spec("metacritic", 1), spec("opencritic", 1), spec("steamPositive", 1), spec("ign", 1), spec("gamespot", 1)],
    },
  };

  /** Goals that have criteria for a group (shown in the drop-down). */
  GZ.goalsFor = (group) =>
    Object.keys(GZ.goals).filter((g) => GZ.goals[g][group] || GZ.goals[g]._default);
  GZ.criteriaFor = (goal, group) => {
    const g = GZ.goals[goal];
    return g ? g[group] || g._default || [] : [];
  };

  /** Label of a criterion in the current language. */
  GZ.criterionLabel = function (c, group) {
    if (c.type === "price") return GZ.t("crit.price");
    if (c.type === "bench" || c.type === "value") {
      const s = findSuite(group, c.mode, c.res);
      const name = s ? GZ.L(s.title) : c.mode + (c.res ? " " + c.res : "");
      return c.type === "value" ? GZ.t("perSar", { x: name }) : name;
    }
    const f = GZ.fieldDef(group, c.key);
    return f ? GZ.L(f) : c.key;
  };

  function findSuite(group, mode, res) {
    return (GZ.benchmarks || []).find((s) => s.group === group && s.mode === mode && (!res || s.res === res));
  }

  /** Raw value of a criterion for one product (undefined = missing). */
  function rawValue(c, p, group) {
    if (c.type === "price") return GZ.priceOf(p) / 100;
    if (c.type === "spec") {
      const v = E.value(p, c.key);
      return typeof v === "boolean" ? (v ? 1 : 0) : typeof v === "number" ? v : undefined;
    }
    const s = findSuite(group, c.mode, c.res);
    const v = s ? E.benchValue(s.results[p.id]) : null;
    if (v === null || v === undefined) return undefined;
    if (c.type === "value") return (v / (GZ.priceOf(p) / 100)) * 1000; // score per 1,000 SAR
    return v;
  }

  function directionOf(c, group) {
    if (c.better !== undefined) return c.better;
    const f = GZ.fieldDef(group, c.key);
    return f && f.better ? f.better : 1;
  }

  /**
   * Score products for a goal.
   * weights: optional {criterionIndex: weight} overrides from the sliders.
   * Returns {scores, used, skipped, winner, runnerUp, tie, theoretical}
   */
  GZ.recommend = function (list, goal, group, weights = {}) {
    const criteria = GZ.criteriaFor(goal, group);
    const used = [], skipped = [];
    const scores = list.map(() => 0);
    let totalWeight = 0;

    criteria.forEach((c, i) => {
      const w = weights[i] !== undefined ? Number(weights[i]) : c.weight;
      const values = list.map((p) => rawValue(c, p, group));
      if (values.some((v) => v === undefined)) {
        skipped.push({ c, i });
        return;
      }
      if (w <= 0) return;
      const dir = directionOf(c, group);
      const min = Math.min(...values), max = Math.max(...values);
      values.forEach((v, k) => {
        const norm = max === min ? 0.5 : (v - min) / (max - min);
        scores[k] += w * (dir < 0 ? 1 - norm : norm);
      });
      totalWeight += w;
      used.push({ c, i, values, dir, weight: w });
    });

    if (!used.length || list.length < 2) {
      return { scores: null, used, skipped, winner: null, insufficient: true };
    }
    const final = scores.map((s) => s / totalWeight); // 0 … 1
    const order = final.map((s, i) => i).sort((a, b) => final[b] - final[a]);
    const allTheory = group === "console" && used.every((u) => u.c.type === "spec" && ["tflops", "memBandwidth", "cpuClock"].includes(u.c.key));
    return {
      scores: final, used, skipped, order,
      winner: list[order[0]], runnerUp: list[order[1]],
      tie: final[order[0]] - final[order[1]] < 0.05,
      theoretical: allTheory,
    };
  };

  /**
   * Human explanation: the winner's biggest advantages over the runner-up,
   * and the runner-up's biggest advantage (the trade-off). Every number is
   * a calculated percentage of real values.
   */
  GZ.explain = function (result, list, group) {
    if (!result || result.insufficient) return [];
    const w = list.indexOf(result.winner), r = list.indexOf(result.runnerUp);
    const lines = [];
    const adv = [], back = [];
    for (const u of result.used) {
      const a = u.values[w], b = u.values[r];
      if (a === b) continue;
      const label = GZ.criterionLabel(u.c, group);
      const pctBetter = E.percentDiff(a, b); // relative to the other product
      const isBool = u.c.type === "spec" && typeof E.value(result.winner, u.c.key) === "boolean";
      const entry = { label, u, a, b, pct: pctBetter, isBool };
      if ((u.dir > 0 && a > b) || (u.dir < 0 && a < b)) adv.push(entry);
      else back.push(entry);
    }
    const sentence = (e, who, other) => {
      if (e.isBool) return GZ.state.lang === "ar"
        ? `${who.name} يدعم «${e.label}» بينما ${other.name} لا يدعمه`
        : `${who.name} supports ${e.label}, ${other.name} does not`;
      if (e.u.c.type === "price") {
        const p = E.roundPct(Math.abs(E.percentDiff(Math.min(e.a, e.b), Math.max(e.a, e.b))));
        return GZ.t("cheaper", { a: who.name, b: other.name, p });
      }
      const p = e.pct === null ? null : E.roundPct(Math.abs(e.pct));
      if (p === null) return `${who.name}: ${e.label}`;
      if (e.u.dir < 0) return GZ.state.lang === "ar"
        ? `${who.name} أقل في «${e.label}» بنسبة ${p}% من ${other.name}`
        : `${who.name} has ${p}% lower ${e.label} than ${other.name}`;
      return GZ.state.lang === "ar"
        ? `${who.name} أعلى في «${e.label}» بنسبة ${p}% من ${other.name}`
        : `${who.name} scores ${p}% higher on ${e.label} than ${other.name}`;
    };
    adv.sort((x, y) => (y.u.weight * Math.abs(y.pct || 1)) - (x.u.weight * Math.abs(x.pct || 1)));
    back.sort((x, y) => (y.u.weight * Math.abs(y.pct || 1)) - (x.u.weight * Math.abs(x.pct || 1)));
    adv.slice(0, 3).forEach((e) => lines.push({ type: "adv", text: sentence(e, result.winner, result.runnerUp) }));
    if (back.length) {
      const e = back[0];
      const text = sentence({ ...e, a: e.b, b: e.a, pct: e.pct === null ? null : -e.pct }, result.runnerUp, result.winner);
      lines.push({ type: "trade", text: (GZ.state.lang === "ar" ? "في المقابل: " : "On the other hand, ") + text });
    }
    return lines;
  };
})();
