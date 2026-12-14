/* ============================================================
   قطرة عسل — كود التصميم الشامل (v4.0) — طبقة السلوك
   آمن: يعمل مرة واحدة لكل صفحة، بلا مراقب DOM، وكل خطوة داخل try/catch
   ============================================================ */
(function () {
  "use strict";
  if (window.__qgDesignV4) return;
  window.__qgDesignV4 = true;

  var CERT = "https://qatretasal.com/%D8%B4%D9%87%D8%A7%D8%AF%D8%A7%D8%AA-%D8%AA%D8%AD%D9%84%D9%8A%D9%84-%D8%B9%D8%B3%D9%84-%D9%82%D8%B7%D8%B1%D8%A9-%D8%B9%D8%B3%D9%84/page-833094119";

  var I = {
    truck: '<svg viewBox="0 0 24 24"><path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17.5" cy="18" r="1.6"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    shield: '<svg viewBox="0 0 24 24"><path d="M12 3.5l7 2.5v5.5c0 4.3-2.9 7.6-7 9-4.1-1.4-7-4.7-7-9V6z"/><path d="M8.8 12.2l2.2 2.2 4.2-4.4"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="4.5" y="10.5" width="15" height="9.5" rx="2"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M4.5 12.5l5 5 10-11"/></svg>',
    flask: '<svg viewBox="0 0 24 24"><path d="M9 3.5h6"/><path d="M10 3.5v6.2L5.4 17a2.4 2.4 0 002 3.5h9.2a2.4 2.4 0 002-3.5L14 9.7V3.5"/><path d="M7.6 14.5h8.8"/></svg>',
    arrow: '<svg viewBox="0 0 24 24"><path d="M14 6l-6 6 6 6"/></svg>',
    tag: '<svg viewBox="0 0 24 24"><path d="M3.5 12.5l8-8h8v8l-8 8z"/><circle cx="16" cy="8" r="1.4"/></svg>',
    chev: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>'
  };
  function el(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }
  function isMobile() { return window.matchMedia("(max-width:767px)").matches; }

  /* ---------- 1) شريط الثقة العلوي ---------- */
  var MSGS = [
    I.truck + 'شحن <b>١٥ ريالًا</b> لكل مناطق المملكة',
    I.clock + 'تجهيز <b>١–٢ يوم عمل</b> · توصيل <b>٣–٥ أيام</b>',
    I.shield + '<b>الضمان الذهبي</b> — استرداد كامل خلال ٧ أيام',
    I.flask + 'شهادات <b>تحليل معملية</b> لكل دفعة'
  ];
  var annTimer = null;
  /* موبايل: رسالة واحدة في سطر واحد — لو أطول من العرض تتزحلق بهدوء بدل ما تتقطع */
  function fitAnn(item, inner) {
    try {
      item.classList.remove("qg-slide");
      item.style.removeProperty("--qg-slide");
      if (!isMobile()) return;
      var room = inner.clientWidth - 24;
      var need = item.scrollWidth;
      if (need > room) {
        item.style.setProperty("--qg-slide", (-(need - room)) + "px");
        item.classList.add("qg-slide");
      }
    } catch (e) {}
  }
  function announce() {
    if (document.querySelector(".qg-announce")) return;
    var bar = el("div", "qg-announce");
    var inner = el("div", "qg-ann-in");
    var mob = isMobile();
    MSGS.forEach(function (m, i) { var s = el("span", "qg-ann-i", m); s.hidden = mob ? i > 0 : i > 1; inner.appendChild(s); });
    bar.appendChild(inner);
    var host = document.querySelector("header.store-header");
    if (host && host.parentNode) host.parentNode.insertBefore(bar, host);
    else document.body.insertBefore(bar, document.body.firstChild);
    if (isMobile()) { var firstI = inner.querySelector(".qg-ann-i:not([hidden])"); if (firstI) fitAnn(firstI, inner); }
    /* تدوير الرسائل على الموبايل فقط (الديسكتوب يعرض ثلاثًا معًا) */
    if (annTimer) clearInterval(annTimer);
    annTimer = setInterval(function () {
      try {
        var items = bar.querySelectorAll(".qg-ann-i");
        if (!items.length) return;
        if (isMobile()) {
          var cur = 0;
          items.forEach(function (n, i) { if (!n.hidden) cur = i; });
          items[cur].hidden = true;
          items[cur].classList.remove("qg-slide");
          var nx = items[(cur + 1) % items.length];
          nx.hidden = false;
          fitAnn(nx, inner);
        } else {
          items.forEach(function (n, i) { n.hidden = i > 1; n.classList.remove("qg-slide"); });
        }
      } catch (e) {}
    }, 4200);
  }

  /* ---------- 2) ظل الهيدر عند التمرير ---------- */
  function headerShadow() {
    var on = window.scrollY > 12;
    document.body.classList.toggle("qg-scrolled", on);
  }

  /* ---------- 3) كروت المنتجات: خصم + نفاد ---------- */
  function num(t) { var m = String(t || "").replace(/[^\d.]/g, ""); return m ? parseFloat(m) : 0; }
  function cards() {
    document.querySelectorAll(".s-product-card-entry").forEach(function (card) {
      try {
        if (card.dataset.qgDone) return;
        card.dataset.qgDone = "1";
        var img = card.querySelector(".s-product-card-image");
        var priceBox = card.querySelector(".s-product-card-sale-price") || card.querySelector(".s-product-card-price");
        if (img && priceBox) {
          var now = num((priceBox.querySelector("h4") || priceBox).textContent);
          var old = priceBox.querySelector("span");
          var was = old ? num(old.textContent) : 0;
          if (now > 0 && was > now) {
            var pct = Math.round((1 - now / was) * 100);
            if (pct >= 3 && pct <= 80) img.appendChild(el("span", "qg-badge-off", "-" + pct + "%"));
          }
        }
        if (/نفدت الكمية|غير متوفر/i.test(card.textContent || "") && img && !card.querySelector(".qg-oos")) {
          img.appendChild(el("div", "qg-oos", "<span>نفدت الكمية</span>"));
        }
      } catch (e) {}
    });
  }

  /* ---------- 4) صفحة المنتج ---------- */
  function productPage() {
    var main = document.querySelector(".container--product-details .main-content");
    if (!main) return;

    /* 4-أ وسم التوفير بجانب السعر */
    var pbox = main.querySelector('[data-testid="store-product-price"]');
    try {
      if (pbox && !pbox.querySelector(".qg-save")) {
        var cur = num((pbox.querySelector("p, h4") || pbox).textContent);
        var wasEl = pbox.querySelector("del, .line-through, span");
        var was = wasEl ? num(wasEl.textContent) : 0;
        if (cur > 0 && was > cur) {
          var pct = Math.round((1 - cur / was) * 100);
          if (pct >= 3 && pct <= 85) pbox.appendChild(el("span", "qg-save", I.tag + "وفّر " + pct + "٪"));
        }
      }
    } catch (e) {}

    /* 4-ب كتلة الثقة + التوصيل + الضمان + شهادات التحليل (تحت السعر مباشرة) */
    try {
      if (!main.querySelector(".qg-stack")) {
        var stack = el("div", "qg-stack");
        stack.appendChild(el("div", "qg-trust",
          '<div class="qg-trust-i">' + I.truck + '<span>شحن ثابت<b>١٥ ريالًا · كل المملكة</b></span></div>' +
          '<div class="qg-trust-i">' + I.clock + '<span>توصيل<b>٣–٥ أيام عمل</b></span></div>' +
          '<div class="qg-trust-i">' + I.shield + '<span>ضمان ذهبي<b>استرداد كامل ٧ أيام</b></span></div>' +
          '<div class="qg-trust-i">' + I.lock + '<span>دفع آمن<b>مدى · فيزا · Apple Pay</b></span></div>'));
        stack.appendChild(el("div", "qg-eta", I.check + "<span>يُجهّز طلبك في ١–٢ يوم عمل، ويوصلك خلال ٣–٥ أيام عمل بعد الشحن.</span>"));
        var cert = el("a", "qg-cert");
        cert.href = CERT; cert.target = "_blank"; cert.rel = "noopener";
        cert.innerHTML = '<span class="qg-cert-ic">' + I.flask + '</span>' +
          '<span class="qg-cert-tx"><b>شهادات التحليل المعملية</b><span>نتائج مختبرات التأكيد لكل دفعة — اضغط للاطلاع</span></span>' +
          '<span class="qg-cert-go">' + I.arrow + '<span>عرض</span></span>';
        stack.appendChild(cert);
        stack.appendChild(el("div", "qg-guarantee",
          "الضمان الذهبي: لو لم ينل المنتج إعجابك، استرداد كامل للمبلغ شاملًا رسوم الشحن خلال ٧ أيام من الاستلام."));
        var anchorEl = pbox || main.querySelector("h1");
        if (anchorEl && anchorEl.parentNode) anchorEl.parentNode.insertBefore(stack, anchorEl.nextSibling);
        else main.appendChild(stack);
      }
    } catch (e) {}

    /* 4-د وصف قابل للطي + أكورديون الشحن والضمان */
    try {
      var desc = main.querySelector(".product__description");
      var transformed = desc && (desc.querySelector(".custom-cards-container") || desc.querySelector(".custom-specs-table"));
      if (desc && !main.querySelector(".qg-more") && !transformed && desc.scrollHeight > (isMobile() ? 500 : 600)) {
        desc.classList.add("qg-clamped");
        var btn = el("button", "qg-more", "اقرأ الوصف كامل " + I.chev);
        btn.type = "button";
        btn.addEventListener("click", function () {
          var open = desc.classList.toggle("qg-clamped");
          btn.classList.toggle("qg-open", !open);
          btn.innerHTML = (open ? "اقرأ الوصف كامل " : "إخفاء الوصف ") + I.chev;
        });
        desc.parentNode.insertBefore(btn, desc.nextSibling);
      }
      if (!main.querySelector(".qg-acc")) {
        var acc = el("div", "qg-acc",
          '<details><summary>' + I.truck + 'الشحن والتوصيل</summary>' +
          '<div class="qg-acc-b">شحن ثابت ١٥ ريالًا لكل مناطق المملكة. يُجهّز الطلب في ١–٢ يوم عمل، ويصل خلال ٣–٥ أيام عمل بعد الشحن، مع رقم تتبّع يصلك على الجوال.</div></details>' +
          '<details><summary>' + I.shield + 'الضمان الذهبي والاسترداد</summary>' +
          '<div class="qg-acc-b">استرداد كامل للمبلغ شاملًا رسوم الشحن خلال ٧ أيام من الاستلام، وفق شروط الضمان وسياسة الاسترداد المعتمدة في المتجر.</div></details>' +
          '<details><summary>' + I.lock + 'الدفع والأمان</summary>' +
          '<div class="qg-acc-b">مدى · فيزا · ماستركارد · Apple Pay عبر بوابة دفع مشفّرة، ولا نحتفظ ببيانات البطاقة على المتجر.</div></details>');
        var more = main.querySelector(".qg-more");
        var after = more ? more : desc;
        if (after && after.parentNode) after.parentNode.insertBefore(acc, after.nextSibling);
        else main.appendChild(acc);
      }
    } catch (e) {}
  }

  /* ---------- 5) إشعار الإضافة للسلة ---------- */
  function toast() {
    if (document.querySelector(".qg-toast")) return;
    var t = el("div", "qg-toast", I.check + "<span>تمت الإضافة إلى السلة</span>");
    document.body.appendChild(t);
    var hide = null;
    document.addEventListener("click", function (ev) {
      try {
        var b = ev.target && ev.target.closest ? ev.target.closest("salla-add-product-button, .s-add-product-button-with-sticky-bar") : null;
        if (!b) return;
        t.classList.add("qg-show");
        if (hide) clearTimeout(hide);
        hide = setTimeout(function () { t.classList.remove("qg-show"); }, 2600);
      } catch (e) {}
    }, true);
  }

  /* ---------- 6) شريط ثقة في السلة ---------- */
  function cartTrust() {
    if (!/\/cart/.test(location.pathname)) return;
    var host = document.querySelector("main");
    if (!host || host.querySelector(".qg-cart-trust")) return;
    var box = el("div", "qg-cart-trust",
      '<div class="qg-trust-i">' + I.truck + '<span>شحن ثابت<b>١٥ ريالًا · كل المملكة</b></span></div>' +
      '<div class="qg-trust-i">' + I.clock + '<span>تجهيز<b>١–٢ يوم عمل</b></span></div>' +
      '<div class="qg-trust-i">' + I.shield + '<span>ضمان ذهبي<b>٧ أيام</b></span></div>' +
      '<div class="qg-trust-i">' + I.lock + '<span>دفع آمن<b>مشفّر</b></span></div>');
    host.insertBefore(box, host.firstChild);
  }

  /* ---------- 7) شريط ثقة قبل الفوتر ---------- */
  function footerTrust() {
    if (document.querySelector(".qg-footer-trust")) return;
    var f = document.querySelector("footer.store-footer");
    if (!f || !f.parentNode) return;
    var bar = el("div", "qg-footer-trust",
      '<div class="qg-ft-in">' +
      '<div class="qg-ft-i">' + I.truck + '<span><b>توصيل لكل المملكة</b>شحن ثابت ١٥ ريالًا</span></div>' +
      '<div class="qg-ft-i">' + I.shield + '<span><b>الضمان الذهبي</b>استرداد كامل ٧ أيام</span></div>' +
      '<div class="qg-ft-i">' + I.flask + '<span><b>شهادات تحليل معملية</b>نتائج مختبرات التأكيد</span></div>' +
      '<div class="qg-ft-i">' + I.lock + '<span><b>دفع آمن</b>مدى · فيزا · Apple Pay</span></div>' +
      '</div>');
    f.parentNode.insertBefore(bar, f);
  }

  /* ---------- 8) رابط التخطي (وصولية) ---------- */
  function skip() {
    if (document.querySelector(".qg-skip")) return;
    var a = el("a", "qg-skip", "تخطَّ إلى المحتوى");
    a.href = "#main-content";
    document.body.insertBefore(a, document.body.firstChild);
  }

  function run() {
    try { skip(); } catch (e) {}
    try { announce(); } catch (e) {}
    try { headerShadow(); } catch (e) {}
    try { productPage(); } catch (e) {}
    try { cards(); } catch (e) {}
    try { cartTrust(); } catch (e) {}
    try { footerTrust(); } catch (e) {}
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
  window.addEventListener("scroll", function () { try { headerShadow(); } catch (e) {} }, { passive: true });
  setTimeout(run, 1200);
  setTimeout(run, 3500);
  toast();
})();
