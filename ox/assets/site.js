/* ===== site.js — صفحة تفاصيل موقع واحد ===== */
(function () {
  const { SITES, META, fmt, pct, pctH, egp, usd, saved, sel, orderText, openWhatsApp, tierBadge, strengthBar,
    copyText, toast, buildCsv, download, manualOf, manualCols } = window.APP;
  const $ = (s, r) => (r || document).querySelector(s);
  const wrap = $("#detailWrap");

  const params = new URLSearchParams(location.search);
  const code = (params.get("code") || "").trim().toUpperCase();
  const s = SITES.find(x => x.id.toUpperCase() === code) || SITES.find(x => x.domain.toLowerCase() === code.toLowerCase());

  function notFound() {
    $("#siteTitle").textContent = "الموقع مش موجود";
    $("#siteSub").textContent = "الكود أو الدومين اللي في الرابط مش مطابق لأي موقع في الدليل.";
    wrap.innerHTML = '<div class="note">تأكد من الكود (شكله OX-1234) أو دوّر على الموقع من ' +
      '<a href="all-sites.html">الجدول الشامل</a>، أو <a href="index.html">ارجع للرئيسية</a>.</div>';
    document.title = "الموقع مش موجود — OX";
  }

  function jsonLd(site) {
    const ld = {
      "@context": "https://schema.org",
      "@type": "Product",
      "name": "Guest Post على " + site.domain,
      "sku": site.id,
      "category": site.category,
      "description": "نشر مقال ضيفي على " + site.domain + " — تخصص " + site.category + "، أعلى دولة " + site.country +
        "، ترافيك شهري تقديري " + fmt(site.traffic) + "، مؤشر قوة " + site.strength + "/100.",
      "brand": { "@type": "Brand", "name": "OX — أحمد عاشور" },
      "offers": {
        "@type": "Offer",
        "priceCurrency": "EGP",
        "price": site.price === null ? undefined : site.price,
        "availability": site.price === null ? "https://schema.org/PreOrder" : "https://schema.org/InStock",
        "url": location.href.split("?")[0] + "?code=" + site.id,
        "seller": { "@type": "Person", "name": "أحمد عاشور" }
      }
    };
    const el = document.createElement("script");
    el.type = "application/ld+json";
    el.textContent = JSON.stringify(ld);
    document.head.appendChild(el);
  }

  function related(site) {
    const sameCountry = SITES.filter(x => x.id !== site.id && x.country === site.country && x.price !== null);
    const sameCat = SITES.filter(x => x.id !== site.id && x.category === site.category && x.price !== null && x.country !== site.country);
    const pick = [];
    const push = (arr) => arr.sort((a, b) => b.strength - a.strength).slice(0, 4).forEach(x => { if (!pick.some(y => y.id === x.id) && pick.length < 6) pick.push(x); });
    push(sameCountry); push(sameCat);
    return pick;
  }

  function manualRow(site) {
    if (!manualCols()) return "";
    const m = site.manual || manualOf(site);
    const bits = [];
    if (window.OX_FLAGS && window.OX_FLAGS.manualAuthority) bits.push(["DR", m.dr ?? "—"], ["DA", m.da ?? "—"]);
    if (window.OX_FLAGS && window.OX_FLAGS.linkMeta) bits.push(["نوع اللينك", m.linkType || "—"], ["مدة النشر", m.days ? m.days + " يوم" : "—"]);
    if (!bits.length) return "";
    return '<div class="detail-grid">' + bits.map(([k, v]) =>
      '<div class="metric"><span class="k">' + k + '</span><span class="v num">' + v + '</span></div>').join("") + '</div>';
  }

  function render(site) {
    document.title = site.domain + " — جيست بوست " + fmt(site.price) + " ج.م | OX";
    const md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute("content", "نشر مقال ضيفي على " + site.domain + " (" + site.id + "): " + site.category +
      " · " + site.country + " · ترافيك " + fmt(site.traffic) + " · قوة " + site.strength + "/100 · " + egp(site.price) + ".");
    const can = document.querySelector('link[rel="canonical"]');
    if (can) can.setAttribute("href", "https://offer24.github.io/audit/ox/site.html?code=" + site.id);
    $("#siteTitle").textContent = site.domain;
    $("#siteSub").textContent = site.name + " · " + site.category + " · " + site.country + " · " + site.id;
    $("#crumbName").textContent = site.domain;
    jsonLd(site);

    const isSel = sel.has(site.id), isSaved = saved.has(site.id);
    const rel = related(site);

    wrap.innerHTML =
      '<div class="detail-card panel">' +
      '<div class="detail-head">' +
      '<div><div class="detail-dom ltr">' + site.domain + '</div>' +
      '<div class="detail-name">' + site.name + ' · <span class="ltr">' + site.id + '</span></div></div>' +
      '<div class="detail-badges">' + tierBadge(site) + (site.onRequest ? '<span class="badge badge-req">عند الطلب</span>' : '') + '</div>' +
      '</div>' +
      '<div class="detail-price"><b>' + egp(site.price) + '</b> <small class="num">' + usd(site.price) + '</small>' +
      '<span class="detail-note">السعر يتأكد قبل الطلب</span></div>' +
      '<div class="detail-grid">' +
      '<div class="metric"><span class="k">التخصص</span><span class="v">' + site.category + '</span></div>' +
      '<div class="metric"><span class="k">أعلى دولة</span><span class="v">' + site.country + (site.countryPct ? ' · ' + pctH(site.countryPct) : '') + '</span></div>' +
      '<div class="metric"><span class="k">نسبة الترافيك الخليجي</span><span class="v num">' + pctH(site.gccPct) + '</span></div>' +
      '<div class="metric"><span class="k">الترافيك الشهري التقديري</span><span class="v num">' + fmt(site.traffic) + '</span></div>' +
      '<div class="metric"><span class="k">مؤشر القوة (مش DR)</span><span class="v">' + strengthBar(site) + '</span></div>' +
      '<div class="metric"><span class="k">الشريحة</span><span class="v">' + site.tier + '</span></div>' +
      '</div>' +
      manualRow(site) +
      '<div class="detail-actions">' +
      '<button type="button" class="btn btn-primary js-order" data-id="' + site.id + '">اطلب على واتساب</button>' +
      '<button type="button" class="btn btn-ghost js-pickone" data-id="' + site.id + '" aria-pressed="' + isSel + '">' + (isSel ? "✓ محدد في القائمة" : "ضيفه للتحديد") + '</button>' +
      '<button type="button" class="btn btn-ghost js-save" data-id="' + site.id + '">' + (isSaved ? "♥ محفوظ" : "♡ حفظ") + '</button>' +
      '<button type="button" class="btn btn-ghost js-copysite" data-id="' + site.id + '">انسخ البيانات</button>' +
      '<button type="button" class="btn btn-ghost js-csvsite" data-id="' + site.id + '">نزّل CSV</button>' +
      '</div>' +
      '<p class="detail-foot">الأرقام تقديرية من قائمة المصدر. مؤشر القوة محسوب من الترافيك ونسبة الخليج وليس DR/DA.</p>' +
      '</div>' +
      (rel.length ? '<div class="section-head" style="margin-top:18px"><h2>مواقع قريبة</h2></div>' +
        '<div class="rel-grid">' + rel.map(r =>
          '<a class="rel-card" href="site.html?code=' + r.id + '">' +
          '<b class="ltr">' + r.domain + '</b>' +
          '<span>' + r.category + ' · ' + r.country + '</span>' +
          '<span class="num">' + fmt(r.traffic) + ' زيارة · قوة ' + r.strength + '/100</span>' +
          '<em>' + egp(r.price) + '</em></a>').join("") + '</div>' : "");
  }

  if (!s) { notFound(); return; }
  render(s);

  document.addEventListener("click", e => {
    const pick = e.target.closest(".js-pickone");
    if (pick) {
      const on = sel.toggle(pick.dataset.id);
      pick.textContent = on ? "✓ محدد في القائمة" : "ضيفه للتحديد";
      pick.setAttribute("aria-pressed", on ? "true" : "false");
      toast(on ? "اتضاف للتحديد" : "اتشال من التحديد");
      return;
    }
    const cp = e.target.closest(".js-copysite");
    if (cp) {
      const site = SITES.find(x => x.id === cp.dataset.id);
      if (site) copyText([site.domain, site.category + " | " + site.country + " | " + (site.price === null ? "عند الطلب" : fmt(site.price) + " ج.م") +
        " | ترافيك " + fmt(site.traffic) + " | قوة " + site.strength + "/100 | " + site.id].join("\n"), "تم نسخ بيانات الموقع");
      return;
    }
    const cv = e.target.closest(".js-csvsite");
    if (cv) {
      const site = SITES.find(x => x.id === cv.dataset.id);
      if (site) download("ox-" + site.id + ".csv", buildCsv([site]), "text/csv");
    }
  });

  document.addEventListener("saved:change", () => {});
})();
