/* =====================================================================
   GameZone — pages/shop.js
   cart.html (cart + wishlist), checkout.html and contact.html.
   MONEY RULE: every amount is an integer number of halalas.
   Rounding happens once per line with integer arithmetic:
     coupon = round(net × 10%)        → floor((net + 5) / 10)
     VAT    = round(taxable × 15%)    → floor((taxable × 15 + 50) / 100)
   ===================================================================== */
window.GZ = window.GZ || {};
GZ.pages = GZ.pages || {};

(function () {
  "use strict";
  const { esc, t, state, $ } = GZ;

  /* ------------------------------------------------------- Totals */
  GZ.cartItems = () => Object.keys(state.cart).map(GZ.byId).filter(Boolean);
  GZ.cartCount = () => Object.values(state.cart).reduce((a, b) => a + b, 0);
  GZ.totals = function () {
    let list = 0, net = 0;
    for (const p of GZ.cartItems()) {
      list += GZ.listPriceOf(p) * state.cart[p.id];
      net += GZ.priceOf(p) * state.cart[p.id];
    }
    const discount = state.coupon ? Math.floor((net + 5) / 10) : 0;
    const taxable = net - discount;
    const tax = Math.floor((taxable * 15 + 50) / 100);
    const shipping = GZ.cartItems().length ? (state.express ? 4000 : 2000) : 0;
    return { list, sale: list - net, net, discount, taxable, tax, shipping, total: taxable + tax + shipping };
  };

  GZ.billHtml = function () {
    const b = GZ.totals();
    const line = (label, v, cls = "") => `<div class="${cls}"><dt>${label}</dt><dd>${v < 0 ? "−" + GZ.money(-v) : GZ.money(v)}</dd></div>`;
    return `<section class="summary" aria-labelledby="sumTitle"><h2 id="sumTitle">${t("summary")}</h2>
      <ul class="sum-items">${GZ.cartItems().map((p) => `<li><span>${esc(p.name)} × ${state.cart[p.id]}</span><span>${GZ.money(GZ.priceOf(p) * state.cart[p.id])}</span></li>`).join("")}</ul>
      <dl class="sum-lines">${line(t("listSubtotal"), b.list)}${b.sale ? line(t("dealSavings"), -b.sale, "save") : ""}${b.discount ? line(t("couponLine"), -b.discount, "save") : ""}
      ${line(t("shipping"), b.shipping)}${line(t("taxLine"), b.tax)}${line(t("total"), b.total, "grand")}</dl>
      <p class="note">${t("moneyNote")}</p></section>`;
  };

  /* --------------------------------------------------------- Cart */
  function cartView() {
    const items = GZ.cartItems();
    if (!items.length) {
      return GZ.empty(t("cartEmpty"), t("cartEmptyText"), `<a class="btn btn-primary" href="games.html">${t("continueShopping")}</a>`);
    }
    const rows = items.map((p) => `<tr>
        <th scope="row"><div class="cart-prod"><img src="${GZ.imgSrc(p)}" alt="" width="64" height="64"><span><a href="${GZ.productUrl(p)}">${esc(p.name)}</a><small>${esc(p.brand)} · ${GZ.stockText(p)}</small></span></div></th>
        <td data-label="${t("unitPrice")}">${GZ.priceHtml(p)}</td>
        <td data-label="${t("quantity")}"><label class="sr-only" for="qty-${esc(p.id)}">${t("qtyOf", { x: esc(p.name) })}</label>
          <div class="stepper"><button type="button" class="icon-btn" data-act="dec" data-id="${esc(p.id)}" aria-label="−1: ${esc(p.name)}"${state.cart[p.id] <= 1 ? " disabled" : ""}>${GZ.icon("minus")}</button>
          <input type="number" id="qty-${esc(p.id)}" data-qty="${esc(p.id)}" min="1" max="${p.stock}" value="${state.cart[p.id]}" inputmode="numeric" aria-describedby="max-${esc(p.id)}">
          <button type="button" class="icon-btn" data-act="inc" data-id="${esc(p.id)}" aria-label="+1: ${esc(p.name)}"${state.cart[p.id] >= p.stock ? " disabled" : ""}>${GZ.icon("plus")}</button></div>
          <small id="max-${esc(p.id)}">${t("upTo", { n: p.stock })}</small></td>
        <td data-label="${t("lineTotal")}">${GZ.money(GZ.priceOf(p) * state.cart[p.id])}</td>
        <td class="cart-del"><button type="button" class="btn btn-ghost btn-sm" data-act="delete" data-id="${esc(p.id)}">${GZ.icon("trash")}<span>${t("remove")}</span><span class="sr-only">: ${esc(p.name)}</span></button></td></tr>`).join("");
    return `<div class="cart-layout"><div>
      <div class="table-wrap scroll" role="region" tabindex="0" aria-label="${t("cartTable")}"><table class="cart-table"><caption class="sr-only">${t("cart")}</caption>
        <thead><tr><th scope="col">${t("product")}</th><th scope="col">${t("unitPrice")}</th><th scope="col">${t("quantity")}</th><th scope="col">${t("lineTotal")}</th><th scope="col">${t("actions")}</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="coupon"><div class="field"><label for="code">${t("coupon")}</label><input id="code" value="${state.coupon ? "ZONE10" : ""}" maxlength="20" autocomplete="off" aria-describedby="codeHint codeError"><small id="codeHint">${t("couponHint")}</small></div>
        ${state.coupon ? `<button type="button" class="btn btn-ghost" data-act="undo">${t("removeCoupon")}</button>` : `<button type="button" class="btn btn-ghost" data-act="apply">${t("apply")}</button>`}</div>
      <p class="error" id="codeError" role="alert"></p>
    </div><div><div id="bill">${GZ.billHtml()}</div><a class="btn btn-primary btn-block" href="checkout.html">${t("toCheckout")}</a></div></div>`;
  }

  function wishView() {
    const list = state.wish.map(GZ.byId).filter(Boolean);
    if (!list.length) return GZ.empty(t("wishEmpty"), t("wishEmptyText"), `<a class="btn btn-primary" href="games.html">${t("continueShopping")}</a>`);
    return `<div class="row-actions"><button type="button" class="btn btn-ghost btn-sm" data-act="emptyWish">${GZ.icon("trash")}${t("clearWish")}</button></div>${GZ.grid(list)}`;
  }

  GZ.pages.cart = {
    render(main) {
      const wishTab = location.hash === "#saved";
      main.innerHTML = `${GZ.breadcrumbs([{ label: t("page.index"), href: "index.html" }, { label: wishTab ? t("wishlist") : t("cart"), href: "#" }])}
        <div class="page-head"><h1>${t("page.cart")}</h1></div>
        <nav class="tabs" aria-label="${t("page.cart")}"><a href="cart.html" class="tab${wishTab ? "" : " active"}"${wishTab ? "" : ' aria-current="page"'}>${GZ.icon("cart")}${t("cart")} <span class="count">${GZ.cartCount()}</span></a>
          <a href="cart.html#saved" class="tab${wishTab ? " active" : ""}"${wishTab ? ' aria-current="page"' : ""}>${GZ.icon("heart")}${t("wishlist")} <span class="count">${state.wish.length}</span></a></nav>
        <section aria-labelledby="tabTitle"><h2 id="tabTitle" class="sr-only">${wishTab ? t("wishlist") : t("cart")}</h2>${wishTab ? wishView() : cartView()}</section>`;
    },
  };

  /* ------------------------------------------------------ Forms */
  const letters = /^[\p{L}\p{M} .’'-]+$/u;
  /** [id, validator] — messages come from i18n "err.<id>". */
  GZ.formFields = function (checkout) {
    const common = [
      ["fullname", (v) => letters.test(v) && v.split(/\s+/).filter((x) => /\p{L}/u.test(x)).length >= 2 && v.length <= 80],
      ["email", (v) => /^[^\s@<>]+@[^\s@<>.]+(?:\.[^\s@<>.]+)+$/.test(v) && !v.startsWith(".") && !v.includes(".@") && !v.includes("..") && v.length <= 120],
    ];
    return checkout
      ? common.concat([
          ["phone", (v) => /^(0|\+966)5\d{8}$/.test(v.replace(/[ -]/g, ""))],
          ["city", (v) => v.length <= 60 && letters.test(v) && (v.match(/\p{L}/gu) || []).length >= 2],
          ["address", (v) => v.length >= 8 && v.length <= 160 && /\p{L}/u.test(v)],
          ["postal", (v) => /^\d{5}$/.test(v)],
          ["shipping", (v) => ["standard", "express"].includes(v)],
          ["payment", (v) => ["cash", "simulation"].includes(v)],
        ])
      : common.concat([
          ["subject", (v) => v.length >= 3 && v.length <= 120],
          ["message", (v) => v.length >= 10 && v.length <= 1000],
        ]);
  };

  function input(id, type = "text", extra = "") {
    return `<div class="field"><label for="${id}">${t(id === "shipping" ? "shippingMethod" : id)} <span class="req" aria-hidden="true">*</span></label>${
      id === "shipping"
        ? `<select id="shipping" aria-describedby="shippingError"><option value="standard"${state.express ? "" : " selected"}>${t("standard")}</option><option value="express"${state.express ? " selected" : ""}>${t("express")}</option></select>`
        : id === "payment"
          ? `<select id="payment" required aria-describedby="paymentError"><option value="">${t("choose")}</option><option value="cash">${t("payCash")}</option><option value="simulation">${t("paySim")}</option></select>`
          : id === "message"
            ? `<textarea id="message" required maxlength="1000" rows="5" aria-describedby="messageError"></textarea>`
            : `<input id="${id}" type="${type}" required ${extra} aria-describedby="${id}Error">`
    }<p class="error" id="${id}Error"></p></div>`;
  }

  function checkoutForm() {
    return `<form id="orderForm" class="form" novalidate>
      <p class="note">${t("practice")}</p>
      <div class="form-grid">
        ${input("fullname", "text", 'autocomplete="off" maxlength="80"')}${input("email", "email", 'autocomplete="off" maxlength="120"')}
        ${input("phone", "tel", 'autocomplete="off" maxlength="16" inputmode="tel"')}${input("city", "text", 'autocomplete="off" maxlength="60"')}
        ${input("address", "text", 'autocomplete="off" maxlength="160"')}${input("postal", "text", 'autocomplete="off" maxlength="5" inputmode="numeric"')}
        ${input("shipping")}${input("payment")}
      </div>
      <p class="error form-summary" id="formSummary" role="alert"></p>
      <button type="submit" class="btn btn-primary btn-lg">${t("placeOrder")}</button>
      <p role="status" id="feedback" class="success"></p></form>`;
  }

  function orderHistory() {
    return `<section class="block" aria-labelledby="ohTitle"><h2 id="ohTitle">${t("orderHistory")}</h2><p class="note">${t("orderHistoryNote")}</p>${
      state.orders.length
        ? `<div class="table-wrap" role="region" tabindex="0" aria-label="${t("orderHistory")}"><table class="simple"><caption class="sr-only">${t("orderHistory")}</caption><thead><tr><th scope="col">${t("orderRef")}</th><th scope="col">${t("date")}</th><th scope="col">${t("items", { n: "" }).trim()}</th><th scope="col">${t("total")}</th></tr></thead><tbody>${state.orders
            .map((o) => `<tr><th scope="row">${esc(o.id)}</th><td>${o.date ? GZ.fmtDate(o.date) : "—"}</td><td>${Number.isInteger(o.count) ? o.count : "—"}</td><td>${GZ.money(o.total)}</td></tr>`).join("")}</tbody></table></div>`
        : `<p>${t("noOrders")}</p>`}</section>`;
  }

  GZ.pages.checkout = {
    render(main) {
      main.innerHTML = `${GZ.breadcrumbs([{ label: t("page.index"), href: "index.html" }, { label: t("cart"), href: "cart.html" }, { label: t("page.checkout"), href: "#" }])}
        <div class="page-head"><h1>${t("page.checkout")}</h1></div>
        <p role="status" class="success" id="orderDone" tabindex="-1">${GZ._orderMsg || ""}</p>
        ${GZ.cartItems().length ? `<div class="cart-layout">${checkoutForm()}<div id="bill">${GZ.billHtml()}</div></div>` : GZ.empty(t("cartEmpty"), t("cartEmptyCheckout"), `<a class="btn btn-primary" href="games.html">${t("continueShopping")}</a>`)}
        ${orderHistory()}`;
    },
  };

  /* ------------------------------------------------------ Contact */
  const faqs = [
    [["How are prices and stock decided?", "كيف تحدد الأسعار والمخزون؟"], ["They are demo values in SAR for this university project, derived from launch prices where known. They are not market prices.", "هي قيم تجريبية بالريال لهذا المشروع، مشتقة من أسعار الإطلاق عند توفرها، وليست أسعار السوق."]],
    [["Where do specifications come from?", "من أين تأتي المواصفات؟"], ["From manufacturers, publishers and reference pages listed under “Sources” on every product, with the date they were accessed.", "من الشركات المصنعة والناشرين والمراجع المذكورة تحت “المصادر” في كل منتج مع تاريخ الوصول."]],
    [["How does the comparison decide a winner?", "كيف تحدد المقارنة الأفضل؟"], ["Only fields with a clear direction (e.g. more VRAM, lower latency) and values for every product are ranked. Missing data is never counted as zero, and benchmarks are compared only inside the same test suite.", "يتم ترتيب الحقول ذات الاتجاه الواضح فقط (مثل ذاكرة أكبر أو زمن استجابة أقل) وعند توفر القيم لكل المنتجات. لا تُحسب البيانات الناقصة كصفر، ونتائج الأداء تقارن فقط ضمن نفس مجموعة الاختبار."]],
    [["What is the ZONE10 code?", "ما هو كود ZONE10؟"], ["A demo coupon that removes 10% from the discounted merchandise total. VAT (15%) is then calculated on the remaining amount.", "كوبون تجريبي يخصم 10% من مجموع المنتجات بعد العروض، ثم تُحسب ضريبة 15% على المبلغ المتبقي."]],
    [["Shipping and returns?", "الشحن والإرجاع؟"], ["Standard shipping is 20 SAR and express is 40 SAR in the demo. Nothing is actually shipped or charged.", "الشحن العادي 20 ريالًا والسريع 40 ريالًا في التجربة. لا يتم شحن أو تحصيل أي مبلغ فعليًا."]],
    [["Is my data stored?", "هل يتم حفظ بياناتي؟"], ["Only your preferences, cart, wishlist, comparisons and the reference/total of demo orders are kept in this browser's LocalStorage. Form details are never stored or sent.", "يتم حفظ تفضيلاتك والسلة والمفضلة والمقارنات ورقم وإجمالي الطلبات التجريبية فقط في التخزين المحلي للمتصفح. لا يتم حفظ أو إرسال بيانات النماذج."]],
    [["Why does a value say “Not available”?", "لماذا تظهر قيمة “غير متوفر”؟"], ["Because no reliable source was found for it. GameZone prefers an honest gap over a guessed number.", "لعدم العثور على مصدر موثوق لها. يفضل GameZone إظهار النقص بدل رقم مخمن."]],
  ];

  GZ.pages.contact = {
    render(main) {
      main.innerHTML = `${GZ.breadcrumbs([{ label: t("page.index"), href: "index.html" }, { label: t("page.contact"), href: "#" }])}
        <div class="page-head"><h1>${t("page.contact")}</h1></div>
        <div class="contact-layout">
          <div>
            <section class="block" aria-labelledby="aboutTitle"><h2 id="aboutTitle">${t("aboutTitle")}</h2><p>${t("aboutText")}</p>
              <h3>${t("dataPolicy")}</h3><p>${t("dataPolicyText")}</p></section>
            <section class="block" aria-labelledby="faqTitle"><h2 id="faqTitle">${t("faq")}</h2>${faqs.map(([q, a]) => `<details class="faq"><summary>${esc(GZ.L({ en: q[0], ar: q[1] }))}</summary><p>${esc(GZ.L({ en: a[0], ar: a[1] }))}</p></details>`).join("")}</section>
            <section class="block" aria-labelledby="projTitle"><h2 id="projTitle">${t("projectInfo")}</h2>
              <table class="simple"><caption class="sr-only">${t("projectInfo")}</caption><tbody>
                <tr><th scope="row">${t("student")}</th><td>${t("teamGroup")}</td></tr>
                <tr><th scope="row">${t("course")}</th><td>CS3810 Web Development · Lab 8 Course Project · 2026/27</td></tr>
                <tr><th scope="row">${t("productsCount")}</th><td>${GZ.products.length}</td></tr></tbody></table></section>
          </div>
          <section class="block" aria-labelledby="formTitle"><h2 id="formTitle">${t("contactForm")}</h2>
            <form id="contactForm" class="form" novalidate><p class="note">${t("practice")}</p>
              ${input("fullname", "text", 'autocomplete="off" maxlength="80"')}${input("email", "email", 'autocomplete="off" maxlength="120"')}
              ${input("subject", "text", 'maxlength="120"')}${input("message")}
              <p class="error form-summary" id="formSummary" role="alert"></p>
              <button type="submit" class="btn btn-primary">${t("sendCheck")}</button><p role="status" id="feedback" class="success"></p></form></section>
        </div>`;
    },
  };

  /* --------------------------------------------- Form submission */
  /** Validate a form, show messages beside fields and focus the first error. */
  GZ.validateForm = function (checkout, focusError = true) {
    let first = null, bad = 0;
    for (const [id, valid] of GZ.formFields(checkout)) {
      const el = $("#" + id);
      const v = el.value.trim();
      let msg = "";
      if (!v) msg = t("err.empty") + " " + t("err." + id);
      else if (/[<>]/.test(v)) msg = t("err.markup");
      else if (!valid(v) || !el.validity.valid) msg = t("err." + id);
      $("#" + id + "Error").textContent = msg;
      el.setAttribute("aria-invalid", String(Boolean(msg)));
      if (msg) { bad++; if (!first) first = el; }
    }
    $("#formSummary").textContent = bad ? t("formErrors", { n: bad }) : "";
    if (first && focusError) first.focus();
    return !first;
  };

  GZ.submitForm = function (form) {
    const checkout = form.id === "orderForm";
    $("#feedback").textContent = "";
    if (!GZ.validateForm(checkout)) return;
    if (!checkout) {
      $("#feedback").textContent = t("contactDone");
      form.reset();
      return;
    }
    if (!GZ.cartItems().length) return; // guards double submission
    const totals = GZ.totals();
    const order = { id: "GZ-" + Date.now(), total: totals.total, date: new Date().toISOString().slice(0, 10), count: GZ.cartCount() };
    state.orders.unshift(order);
    state.orders = state.orders.slice(0, 25);
    GZ.save("orders", state.orders);
    state.cart = {};
    state.coupon = false;
    GZ.save("cart", state.cart);
    GZ.save("coupon", false);
    GZ._orderMsg = t("orderDone", { id: order.id });
    GZ.render();
    $("#orderDone").focus();
  };
})();
