/* ============================================================
   قطرة عسل — كود التصميم الشامل (v1.0) — طبقة السلوك
   آمن: كل شيء داخل try/catch، ولا يعمل مرتين، ولا يلمس السلة أو الدفع
   ============================================================ */
(function () {
  "use strict";
  if (window.__qgDesignLoaded) return;
  window.__qgDesignLoaded = true;

  var I = {
    truck: '<svg viewBox="0 0 24 24"><path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17.5" cy="18" r="1.6"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    shield: '<svg viewBox="0 0 24 24"><path d="M12 3.5l7 2.5v5.5c0 4.3-2.9 7.6-7 9-4.1-1.4-7-4.7-7-9V6z"/><path d="M8.8 12.2l2.2 2.2 4.2-4.4"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="4.5" y="10.5" width="15" height="9.5" rx="2"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M4.5 12.5l5 5 10-11"/></svg>'
  };

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  /* 1) شريط الثقة العلوي — نصوص مطابقة لسياسة الشحن والاسترداد المنشورة */
  function announce() {
    if (document.querySelector(".qg-announce")) return;
    var bar = el("div", "qg-announce", [
      '<div class="qg-ann-in">',
      '<span class="qg-ann-i">' + I.truck + 'شحن <b>١٥ ريالًا</b> لكل مناطق المملكة</span>',
      '<span class="qg-ann-i">' + I.clock + 'تجهيز الطلب <b>١–٢ يوم عمل</b> · توصيل <b>٣–٥ أيام</b></span>',
      '<span class="qg-ann-i">' + I.shield + '<b>الضمان الذهبي</b> — استرداد كامل خلال ٧ أيام</span>',
      "</div>"
    ].join(""));
    var host = document.body.querySelector("header.store-header") || document.body.firstElementChild;
    if (host && host.parentNode) host.parentNode.insertBefore(bar, host);
    else document.body.insertBefore(bar, document.body.firstChild);
  }

  /* 2) صفحة المنتج: شبكة الثقة + موعد التوصيل التقديري */
  function productTrust() {
    var main = document.querySelector(".container--product-details .main-content");
    if (!main || main.querySelector(".qg-trust")) return;
    var box = el("div", "qg-trust", [
      '<div class="qg-trust-i">' + I.truck + '<span>شحن ثابت<b>١٥ ريالًا · كل المملكة</b></span></div>',
      '<div class="qg-trust-i">' + I.clock + '<span>توصيل<b>٣–٥ أيام عمل</b></span></div>',
      '<div class="qg-trust-i">' + I.shield + '<span>ضمان ذهبي<b>استرداد كامل ٧ أيام</b></span></div>',
      '<div class="qg-trust-i">' + I.lock + '<span>دفع آمن<b>مدى · فيزا · Apple Pay</b></span></div>'
    ].join(""));
    var eta = el("div", "qg-eta", I.check + "<span>يُجهّز طلبك في ١–٢ يوم عمل ويوصلك خلال ٣–٥ أيام عمل بعد الشحن.</span>");
    var note = el("div", "qg-guarantee",
      "الضمان الذهبي: لو لم ينل المنتج إعجابك، استرداد كامل للمبلغ شاملًا رسوم الشحن خلال ٧ أيام من الاستلام، بدون إعادة المنتج.");
    var anchor = main.querySelector("salla-rating-stars") || main.querySelector("h1");
    var after = anchor ? (anchor.closest("[data-testid='store-product-rating']") || anchor) : null;
    if (after && after.parentNode) {
      after.parentNode.insertBefore(box, after.nextSibling);
      after.parentNode.insertBefore(eta, box.nextSibling);
      after.parentNode.insertBefore(note, eta.nextSibling);
    } else {
      main.appendChild(box); main.appendChild(eta); main.appendChild(note);
    }
  }

  /* 3) كروت المنتجات: شارة الخصم + غطاء نفاد المخزون (من بيانات الصفحة نفسها) */
  function cards() {
    document.querySelectorAll(".s-product-card-entry").forEach(function (card) {
      try {
        if (card.dataset.qgDone) return;
        card.dataset.qgDone = "1";
        var imgWrap = card.querySelector(".s-product-card-image") || card.querySelector(".s-product-card-entry > div");
        if (imgWrap && !imgWrap.querySelector(".qg-badge-off")) {
          var priceBox = card.querySelector(".s-product-card-sale-price") || card.querySelector(".s-product-card-price");
          var del = priceBox ? priceBox.querySelector("del, s, .old-price, span") : null;
          var nowEl = priceBox ? (priceBox.querySelector("h4, .price-now") || priceBox) : null;
          var nums = function (t) { var m = String(t || "").replace(/[^\d.]/g, ""); return m ? parseFloat(m) : 0; };
          var now = nowEl ? nums(nowEl.textContent) : 0;
          var was = del ? nums(del.textContent) : 0;
          if (now > 0 && was > now) {
            var pct = Math.round((1 - now / was) * 100);
            if (pct >= 3 && pct <= 80) {
              var b = el("span", "qg-badge-off", "-" + pct + "%");
              if (getComputedStyle(imgWrap).position === "static") imgWrap.style.position = "relative";
              imgWrap.appendChild(b);
            }
          }
        }
        var txt = card.textContent || "";
        if (/نفدت الكمية|غير متوفر|Out of stock/i.test(txt) && !card.querySelector(".qg-oos")) {
          var img2 = card.querySelector(".s-product-card-image");
          if (img2) {
            if (getComputedStyle(img2).position === "static") img2.style.position = "relative";
            img2.appendChild(el("div", "qg-oos", "<span>نفدت الكمية</span>"));
          }
        }
      } catch (e) {}
    });
  }

  /* 4) تحسين الأداء: تأجيل تحميل الصور البعيدة عن الشاشة */
  function lazyImages() {
    try {
      document.querySelectorAll("img:not([loading])").forEach(function (img, i) {
        if (i > 2) img.setAttribute("loading", "lazy");
        if (!img.getAttribute("decoding")) img.setAttribute("decoding", "async");
      });
    } catch (e) {}
  }

  function run() {
    try { announce(); } catch (e) {}
    try { productTrust(); } catch (e) {}
    try { cards(); } catch (e) {}
    try { lazyImages(); } catch (e) {}
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();

  /* إعادة التشغيل عند التنقل داخل المتجر أو تحديث الأجزاء الديناميكية */
  var t = null;
  function debounced() { clearTimeout(t); t = setTimeout(run, 400); }
  try {
    new MutationObserver(debounced).observe(document.body, { childList: true, subtree: true });
  } catch (e) {}
  window.addEventListener("popstate", debounced);
  setTimeout(run, 1500);
  setTimeout(run, 3500);
})();
