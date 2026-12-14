/* ============================================================
   قطرة عسل — كود التصميم الشامل (v1.1) — طبقة السلوك
   آمن: يعمل مرة واحدة لكل صفحة، بلا مراقب DOM، وكل خطوة داخل try/catch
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
  function el(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }

  function announce() {
    if (document.querySelector(".qg-announce")) return;
    var bar = el("div", "qg-announce",
      '<div class="qg-ann-in">' +
      '<span class="qg-ann-i">' + I.truck + 'شحن <b>١٥ ريالًا</b> لكل مناطق المملكة</span>' +
      '<span class="qg-ann-i">' + I.clock + 'تجهيز <b>١–٢ يوم عمل</b> · توصيل <b>٣–٥ أيام</b></span>' +
      '<span class="qg-ann-i">' + I.shield + '<b>الضمان الذهبي</b> — استرداد كامل خلال ٧ أيام</span>' +
      '</div>');
    var host = document.querySelector("header.store-header");
    if (host && host.parentNode) host.parentNode.insertBefore(bar, host);
    else document.body.insertBefore(bar, document.body.firstChild);
  }

  function productTrust() {
    var main = document.querySelector(".container--product-details .main-content");
    if (!main || main.querySelector(".qg-trust")) return;
    var box = el("div", "qg-trust",
      '<div class="qg-trust-i">' + I.truck + '<span>شحن ثابت<b>١٥ ريالًا · كل المملكة</b></span></div>' +
      '<div class="qg-trust-i">' + I.clock + '<span>توصيل<b>٣–٥ أيام عمل</b></span></div>' +
      '<div class="qg-trust-i">' + I.shield + '<span>ضمان ذهبي<b>استرداد كامل ٧ أيام</b></span></div>' +
      '<div class="qg-trust-i">' + I.lock + '<span>دفع آمن<b>مدى · فيزا · Apple Pay</b></span></div>');
    var eta = el("div", "qg-eta", I.check + "<span>يُجهّز طلبك في ١–٢ يوم عمل، ويوصلك خلال ٣–٥ أيام عمل بعد الشحن.</span>");
    var note = el("div", "qg-guarantee",
      "الضمان الذهبي: لو لم ينل المنتج إعجابك، استرداد كامل للمبلغ شاملًا رسوم الشحن خلال ٧ أيام من الاستلام، دون إعادة المنتج.");
    var anchor = main.querySelector("salla-rating-stars") || main.querySelector("h1");
    if (anchor && anchor.parentNode) {
      anchor.parentNode.insertBefore(box, anchor.nextSibling);
      anchor.parentNode.insertBefore(eta, box.nextSibling);
      anchor.parentNode.insertBefore(note, eta.nextSibling);
    } else { main.appendChild(box); main.appendChild(eta); main.appendChild(note); }
  }

  function cards() {
    var num = function (t) { var m = String(t || "").replace(/[^\d.]/g, ""); return m ? parseFloat(m) : 0; };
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
            if (pct >= 3 && pct <= 80) {
              if (getComputedStyle(img).position === "static") img.style.position = "relative";
              img.appendChild(el("span", "qg-badge-off", "-" + pct + "%"));
            }
          }
        }
        if (/نفدت الكمية|غير متوفر/i.test(card.textContent || "") && img && !card.querySelector(".qg-oos")) {
          if (getComputedStyle(img).position === "static") img.style.position = "relative";
          img.appendChild(el("div", "qg-oos", "<span>نفدت الكمية</span>"));
        }
      } catch (e) {}
    });
  }

  function run() {
    try { announce(); } catch (e) {}
    try { productTrust(); } catch (e) {}
    try { cards(); } catch (e) {}
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
  setTimeout(run, 1200);
  setTimeout(run, 3000);
  /* المتجر ينتقل بين الصفحات بتحميل كامل؛ هذه مرآة احتياطية فقط */
  var last = location.href;
  setInterval(function () { if (location.href !== last) { last = location.href; run(); } }, 1500);
})();
