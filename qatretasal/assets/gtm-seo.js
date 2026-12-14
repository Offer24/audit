/* ==========================================================================
   قطرة عسل — كود SEO الشامل (v1.0) — Google Tag Manager
   يشتغل على الصفحات اللي جوجل بيقراها بعد الريندر (DOM)
   لا يلمس السلة/الدفع/الأسعار. كل دالة معزولة داخل try/catch.
   ========================================================================== */
(function () {
  "use strict";
  if (window.__qgSeoLoaded) return;
  window.__qgSeoLoaded = true;

  var SITE = "https://qatretasal.com";
  var BRAND = "قطرة عسل";
  var LOG = [];

  /* ---------- أدوات ---------- */
  function q(s, r) { return (r || document).querySelector(s); }
  function qa(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function txt(n) { return (n && n.textContent ? n.textContent : "").replace(/\s+/g, " ").trim(); }
  function addJsonLd(id, obj) {
    if (document.getElementById(id)) return;
    var s = document.createElement("script");
    s.type = "application/ld+json";
    s.id = id;
    s.textContent = JSON.stringify(obj);
    document.head.appendChild(s);
  }
  function each(scripts, fn) {
    scripts.forEach(function (s) {
      try {
        var d = JSON.parse(s.textContent || "{}");
        var items = d["@graph"] ? d["@graph"] : [d];
        if (fn(items, d, s)) {
          if (d["@graph"]) d["@graph"] = items; else d = items[0];
          s.textContent = JSON.stringify(d);
        }
      } catch (e) {}
    });
  }
  function ldScripts() { return qa('script[type="application/ld+json"]'); }

  /* ---------- 1) إصلاح تعدد H1: يبقى H1 واحد فقط للمحتوى ---------- */
  function fixHeadings() {
    var h1s = qa("h1");
    if (h1s.length < 2) return;
    /* أول H1 لو كان اسم المتجر (لوجو) أو "آراء العملاء" نحوّله لعنصر بصري غير دلالي */
    h1s.slice(0, h1s.length - 1).forEach(function (h) {
      var t = txt(h);
      if (/Qatret|قطرة عسل$|آراء العملاء/i.test(t) || h.closest("header, .store-header")) {
        var d = document.createElement("div");
        d.className = (h.className || "") + " qg-h1-as-div";
        d.innerHTML = h.innerHTML;
        h.parentNode.replaceChild(d, h);
        LOG.push("h1->div: " + t.slice(0, 40));
      }
    });
  }

  /* ---------- 2) تصحيح Organization (اسم مختصر + sameAs + logo) ---------- */
  function fixOrganization() {
    var social = qa('a[href*="instagram.com"],a[href*="twitter.com"],a[href*="x.com"],a[href*="tiktok.com"],a[href*="snapchat.com"],a[href*="wa.me"],a[href*="whatsapp"]')
      .map(function (a) { return a.href; })
      .filter(function (v, i, arr) { return arr.indexOf(v) === i; });
    var logo = (q('img[alt*="قطرة عسل"]') || {}).src || "";
    each(ldScripts(), function (items) {
      var changed = false;
      items.forEach(function (it) {
        if (!it || it["@type"] !== "Organization") return;
        if (it.name && it.name.length > 20) { it.name = BRAND; it.alternateName = "Qatret Asal"; changed = true; }
        if (social.length && !it.sameAs) { it.sameAs = social.slice(0, 6); changed = true; }
        if (!it.logo && logo) { it.logo = logo; changed = true; }
        if (!it.areaServed) { it.areaServed = "SA"; changed = true; }
        if (!it.contactPoint) {
          it.contactPoint = { "@type": "ContactPoint", contactType: "customer service", areaServed: "SA", availableLanguage: ["ar"] };
          changed = true;
        }
      });
      return changed;
    });
  }

  /* ---------- 3) Product: brand + rating حقيقي + وصف مختصر ---------- */
  function fixProduct() {
    var ratingEl = q("salla-rating-stars");
    var realRating = null;
    if (ratingEl) {
      var v = parseFloat(ratingEl.getAttribute("value") || "");
      var c = parseInt(ratingEl.getAttribute("reviews") || "0", 10);
      if (v > 0 && c > 0) realRating = { "@type": "AggregateRating", ratingValue: v, reviewCount: c, bestRating: 5, worstRating: 1 };
    }
    var md = q('meta[name="description"]');
    var shortDesc = md ? (md.getAttribute("content") || "") : "";
    each(ldScripts(), function (items) {
      var changed = false;
      items.forEach(function (it) {
        if (!it || it["@type"] !== "Product") return;
        if (!it.brand) { it.brand = { "@type": "Brand", name: BRAND }; changed = true; }
        if (realRating && !it.aggregateRating) { it.aggregateRating = realRating; changed = true; }
        /* الوصف الحالي يحقن 3000+ حرف داخل البيانات المنظمة — نختصره لوصف الميتا */
        if (shortDesc && it.description && it.description.length > 400) {
          it.description = shortDesc.slice(0, 320);
          changed = true;
        }
        if (it.offers && it.offers.url && !it.offers.seller) {
          it.offers.seller = { "@type": "Organization", name: BRAND, url: SITE };
          changed = true;
        }
      });
      return changed;
    });
  }

  /* ---------- 4) BreadcrumbList من المسار المرئي الفعلي ---------- */
  function addBreadcrumb() {
    if (document.getElementById("qg-breadcrumb-ld")) return;
    /* لو القالب أصدر BreadcrumbList بنفسه لا نكرره */
    var has = ldScripts().some(function (sc) {
      try {
        var d = JSON.parse(sc.textContent || "{}");
        return JSON.stringify(d).indexOf("BreadcrumbList") > -1;
      } catch (e) { return false; }
    });
    if (has) return;
    var items = qa(".s-breadcrumb-item, .breadcrumbs a, nav.breadcrumbs a");
    if (items.length < 2) return;
    var list = [];
    items.forEach(function (n) {
      var a = n.tagName === "A" ? n : n.querySelector("a");
      var name = txt(n);
      if (!name) return;
      var url = a && a.href ? a.href : location.href;
      list.push({ "@type": "ListItem", position: list.length + 1, name: name, item: url });
    });
    if (list.length < 2) return;
    addJsonLd("qg-breadcrumb-ld", { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: list });
  }

  /* ---------- 5) FAQPage من أسئلة الصفحة الظاهرة (مش من تأليفنا) ---------- */
  function addFaq() {
    if (document.getElementById("qg-faq-ld")) return;
    var qs = qa("h3, h2").filter(function (h) { return /^س\s*:|^هل\s|^ما\s|^كيف\s|^لماذا\s|^متى\s/.test(txt(h)); });
    if (qs.length < 3) return;
    var out = [];
    qs.slice(0, 8).forEach(function (h) {
      var ans = "";
      var n = h.nextElementSibling;
      var hops = 0;
      while (n && hops < 3 && !ans) {
        var t = txt(n);
        if (t.length > 40) ans = t;
        n = n.nextElementSibling; hops++;
      }
      if (ans) out.push({ "@type": "Question", name: txt(h).replace(/^س\s*:\s*/, ""), acceptedAnswer: { "@type": "Answer", text: ans.slice(0, 900) } });
    });
    if (out.length < 3) return;
    addJsonLd("qg-faq-ld", { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: out });
  }

  /* ---------- 6) alt للناقص، اعتمادًا على عنوان المنتج/البلوك ---------- */
  function fixAlts() {
    var ctx = txt(q('h1[data-testid="store-product-title"]')) || txt(q("h1")) || BRAND;
    var n = 0;
    qa("img:not([alt]), img[alt='']").forEach(function (img) {
      if (n >= 12) return;
      var sec = img.closest("section, .s-block");
      var label = ctx;
      var titleEl = img.closest(".s-product-card-entry");
      if (titleEl) label = txt(titleEl.querySelector(".s-product-card-content-title")) || ctx;
      else if (sec) label = txt(sec.querySelector("h2")) || ctx;
      img.setAttribute("alt", (label || BRAND).slice(0, 110));
      n++;
    });
    if (n) LOG.push("alt fixed: " + n);
  }

  /* ---------- 7) روابط داخلية: مقالات ذات صلة لكل منتج ---------- */
  var BLOG = {
    sidr: ["https://blog.qatretasal.com/2025/10/local-sidr-honey-benefits.html",
           "https://blog.qatretasal.com/2025/10/kashmiri-sidr-honey-benefits.html",
           "https://blog.qatretasal.com/2026/09/difference-between-talh-and-sidr-honey-taste-color-benefits.html"],
    talh: ["https://blog.qatretasal.com/2026/09/difference-between-talh-and-sidr-honey-taste-color-benefits.html",
           "https://blog.qatretasal.com/2026/09/sidr-and-talh-honey-mix-benefits-best-time.html"],
    blackseed: ["https://blog.qatretasal.com/2025/10/black-seed-honey-benefits-and-uses.html",
                "https://blog.qatretasal.com/2026/09/sidr-honey-royal-jelly-bee-pollen-benefits.html"],
    blackforest: ["https://blog.qatretasal.com/2025/10/black-forest-honey-benefits-and-features.html",
                  "https://blog.qatretasal.com/2025/10/difference-between-raw-commercial-honey.html"],
    wildflower: ["https://blog.qatretasal.com/2025/10/wildflower-honey-benefits-and-taste.html",
                 "https://blog.qatretasal.com/2026/06/how-bees-choose-flowers-for-nectar.html"],
    majra: ["https://blog.qatretasal.com/2025/11/al-majra-white-honey.html"],
    royal: ["https://blog.qatretasal.com/2025/11/royal-jelly-health-benefits.html"],
    propolis: ["https://blog.qatretasal.com/2025/11/natural-propolis-antibiotic.html"],
    pollen: ["https://blog.qatretasal.com/2025/11/natural-bee-pollen-supplement.html"],
    general: ["https://blog.qatretasal.com/2026/05/common-mistakes-buying-natural-honey.html",
              "https://blog.qatretasal.com/2026/06/how-to-test-honey-quality-in-labs.html",
              "https://blog.qatretasal.com/2026/05/difference-between-raw-commercial-honey.html"]
  };
  var TITLES = {
    sidr: "عسل السدر: الفوائد والأنواع والفرق بين البيحاني والعصيمي",
    talh: "عسل الطلح: الطعم والفرق بينه وبين السدر",
    blackseed: "عسل حبة البركة: الفوائد وطريقة الاستخدام",
    blackforest: "عسل الغابة السوداء: الخصائص والفوائد",
    wildflower: "عسل الزهور: الطعم والفوائد وطرق الاختيار",
    majra: "عسل المجرى الأبيض: ما يميزه",
    royal: "غذاء ملكات النحل: الفوائد والجرعات",
    propolis: "العكبر (البروبوليس): الفوائد والاستخدام",
    pollen: "حبوب اللقاح: الفوائد والاستخدام",
    general: "كيف تعرف العسل الطبيعي قبل الشراء؟"
  };
  function relatedLinks() {
    if (q(".qg-related")) return;
    var slug = location.pathname;
    var key = /sidr/i.test(slug) ? "sidr" : /talh|african/i.test(slug) ? "talh" : /black-seed/i.test(slug) ? "blackseed"
      : /black-forest/i.test(slug) ? "blackforest" : /wildflower/i.test(slug) ? "wildflower" : /majra|المجري/i.test(slug) ? "majra"
      : /royal/i.test(slug) ? "royal" : /propolis|العكبر/i.test(slug) ? "propolis" : /pollen|اللقاح/i.test(slug) ? "pollen" : "general";
    var links = (BLOG[key] || BLOG.general);
    var host = q(".container--product-details") || q("main");
    if (!host) return;
    var box = document.createElement("section");
    box.className = "qg-related";
    box.innerHTML = '<h2>اقرأ قبل ما تشتري</h2><ul>' + links.map(function (u, i) {
      var label = TITLES[key] && i === 0 ? TITLES[key] : "دليل عملي من مدونة قطرة عسل";
      return '<li><a href="' + u + '" rel="noopener">' + label + "</a></li>";
    }).join("") + "</ul>";
    host.parentNode.insertBefore(box, host.nextSibling);
  }

  /* ---------- 8) ItemList لصفحات التصنيف ---------- */
  function categoryItemList() {
    if (document.getElementById("qg-itemlist-ld")) return;
    if (!/\/c\d+$/.test(location.pathname)) return;
    var cards = qa(".s-product-card-entry a[href*='/p']").slice(0, 20);
    if (cards.length < 3) return;
    var seen = {}, items = [];
    cards.forEach(function (a) {
      if (seen[a.href]) return; seen[a.href] = 1;
      var name = txt(a.closest(".s-product-card-entry").querySelector(".s-product-card-content-title")) || txt(a);
      items.push({ "@type": "ListItem", position: items.length + 1, url: a.href, name: name });
    });
    if (items.length < 3) return;
    addJsonLd("qg-itemlist-ld", {
      "@context": "https://schema.org", "@type": "ItemList",
      name: txt(q("h1")) || document.title, numberOfItems: items.length, itemListElement: items
    });
  }

  /* ---------- 9) WebSite + SearchAction (مربع بحث في نتائج جوجل) ---------- */
  function websiteSearch() {
    addJsonLd("qg-website-ld", {
      "@context": "https://schema.org", "@type": "WebSite",
      name: BRAND, alternateName: "Qatret Asal", url: SITE,
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: SITE + "/search?q={search_term_string}" },
        "query-input": "required name=search_term_string"
      }
    });
  }

  /* ---------- 10) preconnect للمصادر البطيئة ---------- */
  function hints() {
    [["https://cdn.files.salla.network", "preconnect"], ["https://fonts.gstatic.com", "preconnect"]].forEach(function (p) {
      if (q('link[href="' + p[0] + '"]')) return;
      var l = document.createElement("link"); l.rel = p[1]; l.href = p[0]; l.crossOrigin = ""; document.head.appendChild(l);
    });
  }

  function run() {
    [fixHeadings, fixOrganization, fixProduct, addBreadcrumb, addFaq, fixAlts,
     relatedLinks, categoryItemList, websiteSearch, hints].forEach(function (fn) {
      try { fn(); } catch (e) { LOG.push(fn.name + ":ERR"); }
    });
    window.__qgSeoLog = LOG;
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
  setTimeout(run, 1500);
  setTimeout(run, 3500);
})();
