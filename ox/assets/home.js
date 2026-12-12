/* ===== home.js — الصفحة الرئيسية: بحث وفلاتر وعرض كروت/جدول ===== */
(function () {
  const { SITES, META, fmt, pct, egp, normDomain, isDomainLike, toast, copyText, saved, sel, bulkOrderText, openWhatsApp, cardHTML, rowHTML, strengthBar } = window.APP;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  const CUR = { list: [], slice: [] };
  const state = { q: "", country: "", category: "", tMin: null, tMax: null, gccMin: 0, pMin: null, pMax: null, showReq: false, gulfOnly: false, sort: "default", page: 1, size: 24, view: "cards" };

  /* عناصر */
  const el = {
    q: $("#f-q"), country: $("#f-country"), category: $("#f-category"),
    tMin: $("#f-tmin"), tMax: $("#f-tmax"), gcc: $("#f-gcc"),
    pMin: $("#f-pmin"), pMax: $("#f-pmax"), showReq: $("#f-showreq"), gulfOnly: $("#f-gulf"),
    sort: $("#f-sort"), size: $("#f-size"), cards: $("#cards"), tableWrap: $("#tableWrap"), tbody: $("#tbody"),
    count: $("#resultsCount"), pager: $("#pager"), clear: $("#clearFilters"), viewBtns: $$(".view-toggle button")
  };

  function fillSelect(sel, items, allLabel) {
    sel.innerHTML = '<option value="">' + allLabel + "</option>" + items.map(v => '<option value="' + v + '">' + v + "</option>").join("");
  }
  fillSelect(el.country, META.countries, "كل الدول");
  fillSelect(el.category, META.categories, "كل التخصصات");

  function matches(s) {
    if (state.country && s.country !== state.country) return false;
    if (state.category && s.category !== state.category) return false;
    if (state.gulfOnly && !(s.gccPct >= 50)) return false;
    if (state.tMin !== null && s.traffic < state.tMin) return false;
    if (state.tMax !== null && s.traffic > state.tMax) return false;
    if (state.gccMin && s.gccPct < state.gccMin) return false;
    if (state.pMin !== null && (s.price === null || s.price < state.pMin)) return false;
    if (state.pMax !== null && (s.price === null || s.price > state.pMax)) return false;
    if (!state.showReq && s.onRequest) return false;
    if (state.q) {
      const q = state.q.trim().toLowerCase();
      const nd = normDomain(q);
      const hay = (s.domain + " " + s.name + " " + s.category + " " + s.country + " " + s.id).toLowerCase();
      if (isDomainLike(q)) { if (!s.domain.toLowerCase().includes(nd)) return false; }
      else if (!hay.includes(q)) return false;
    }
    return true;
  }

  function sortList(list) {
    const a = list.slice();
    switch (state.sort) {
      case "traffic_desc": a.sort((x, y) => y.traffic - x.traffic); break;
      case "traffic_asc": a.sort((x, y) => x.traffic - y.traffic); break;
      case "price_asc": a.sort((x, y) => (x.price ?? 1e12) - (y.price ?? 1e12)); break;
      case "price_desc": a.sort((x, y) => (y.price ?? -1) - (x.price ?? -1)); break;
      case "country_desc": a.sort((x, y) => y.countryPct - x.countryPct); break;
      case "gcc_desc": a.sort((x, y) => y.gccPct - x.gccPct || y.traffic - x.traffic); break;
      case "strength_desc": a.sort((x, y) => y.strength - x.strength || (x.price ?? 1e12) - (y.price ?? 1e12)); break;
      case "value_asc": a.sort((x, y) => (x.price === null ? 1e12 : x.price / Math.max(1, x.traffic)) - (y.price === null ? 1e12 : y.price / Math.max(1, y.traffic))); break;
      default: a.sort((x, y) => y.strength - x.strength || (x.price ?? 1e12) - (y.price ?? 1e12));
    }
    return a;
  }

  function render() {
    const list = sortList(SITES.filter(matches));
    const pages = Math.max(1, Math.ceil(list.length / state.size));
    if (state.page > pages) state.page = pages;
    const start = (state.page - 1) * state.size;
    const slice = list.slice(start, start + state.size);
    CUR.list = list; CUR.slice = slice;

    el.count.innerHTML = list.length ? "المواقع المتاحة: <b>" + fmt(list.length) + "</b> موقع مطابق" : "مفيش نتائج مطابقة";
    el.cards.innerHTML = slice.map(cardHTML).join("");
    el.tbody.innerHTML = slice.map((s, i) => rowHTML(s, start + i + 1)).join("");

    el.cards.style.display = state.view === "cards" ? "" : "none";
    el.tableWrap.style.display = state.view === "table" ? "" : "none";

    /* pagination */
    const btns = [];
    btns.push('<button data-p="' + (state.page - 1) + '" ' + (state.page <= 1 ? "disabled" : "") + '>›</button>');
    const win = [];
    for (let p = 1; p <= pages; p++) {
      if (p === 1 || p === pages || Math.abs(p - state.page) <= 1) win.push(p);
      else if (win[win.length - 1] !== "…") win.push("…");
    }
    win.forEach(p => {
      if (p === "…") btns.push('<button disabled>…</button>');
      else btns.push('<button data-p="' + p + '" aria-current="' + (p === state.page) + '">' + p + "</button>");
    });
    btns.push('<button data-p="' + (state.page + 1) + '" ' + (state.page >= pages ? "disabled" : "") + '>‹</button>');
    el.pager.innerHTML = btns.join("");

    /* حالة فلاتر */
    el.gulfOnly.setAttribute("aria-pressed", state.gulfOnly ? "true" : "false");
    el.showReq.checked = state.showReq;

    const parts = [];
    if (state.q) parts.push("بحث: " + state.q);
    if (state.country) parts.push(state.country);
    if (state.category) parts.push(state.category);
    if (state.gulfOnly) parts.push("خليجي فقط");
    if (state.gccMin) parts.push("خليج " + state.gccMin + "%+");
    if (state.tMin !== null) parts.push("ترافيك ≥ " + fmt(state.tMin));
    if (state.tMax !== null) parts.push("ترافيك ≤ " + fmt(state.tMax));
    if (state.pMin !== null) parts.push("سعر ≥ " + fmt(state.pMin));
    if (state.pMax !== null) parts.push("سعر ≤ " + fmt(state.pMax));
    if (state.showReq) parts.push("مع «عند الطلب»");
    window.APP.filterSummary(parts);
  }

  /* ربط الأحداث */
  let t;
  el.q.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => { state.q = el.q.value; state.page = 1; render(); }, 250); });
  [["country", el.country], ["category", el.category], ["gccMin", el.gcc], ["sort", el.sort]].forEach(([k, node]) => {
    node.addEventListener("change", () => { state[k] = k === "gccMin" ? Number(node.value) || 0 : node.value; state.page = 1; render(); });
  });
  [["tMin", el.tMin], ["tMax", el.tMax], ["pMin", el.pMin], ["pMax", el.pMax]].forEach(([k, node]) => {
    node.addEventListener("input", () => { state[k] = node.value === "" ? null : Number(node.value); state.page = 1; render(); });
  });
  el.size.addEventListener("change", () => { state.size = Number(el.size.value); state.page = 1; render(); });
  el.showReq.addEventListener("change", () => { state.showReq = el.showReq.checked; state.page = 1; render(); });
  el.gulfOnly.addEventListener("click", () => { state.gulfOnly = !state.gulfOnly; state.page = 1; render(); });
  function clearAll() {
    Object.assign(state, { q: "", country: "", category: "", tMin: null, tMax: null, gccMin: 0, pMin: null, pMax: null, showReq: false, gulfOnly: false, sort: "default", page: 1 });
    el.q.value = ""; el.country.value = ""; el.category.value = ""; el.tMin.value = ""; el.tMax.value = ""; el.gcc.value = "0";
    el.pMin.value = ""; el.pMax.value = ""; el.sort.value = "default"; el.showReq.checked = false;
    render();
  }
  el.clear.addEventListener("click", clearAll);
  el.pager.addEventListener("click", e => {
    const b = e.target.closest("button[data-p]"); if (!b || b.disabled) return;
    state.page = Number(b.dataset.p); render();
    document.getElementById("resultsTop").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  el.viewBtns.forEach(b => b.addEventListener("click", () => {
    state.view = b.dataset.view;
    el.viewBtns.forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
    render();
  }));
  $$(".chip[data-quick]").forEach(c => c.addEventListener("click", () => {
    const k = c.dataset.quick;
    if (k === "gulf") { state.gulfOnly = !state.gulfOnly; }
    if (k === "under1000") { const on = state.pMax === 1000; state.pMax = on ? null : 1000; el.pMax.value = on ? "" : 1000; }
    if (k === "strong") { state.sort = state.sort === "strength_desc" ? "default" : "strength_desc"; el.sort.value = state.sort; }
    if (k === "sa") { const on = state.country === "السعودية"; state.country = on ? "" : "السعودية"; el.country.value = state.country; }
    state.page = 1; render();
  }));

  /* أدوات التحديد */
  $("#selPage").addEventListener("click", () => {
    sel.addMany(CUR.slice.map(s => s.id));
    toast("اتحدد " + CUR.slice.length + " موقع من الصفحة");
  });
  $("#selFiltered").addEventListener("click", () => {
    sel.addMany(CUR.list.map(s => s.id));
    toast("اتحدد " + CUR.list.length + " موقع من نتائج الفلتر");
  });
  $("#selAll").addEventListener("click", () => {
    sel.addMany(SITES.map(s => s.id));
    toast("اتحدد كل المواقع (" + SITES.length + ")");
  });

  /* درج المحفوظات */
  const drawer = $("#drawer"), overlay = $("#overlay");
  function openDrawer(open) {
    drawer.classList.toggle("open", open);
    overlay.classList.toggle("open", open);
    document.body.style.overflow = open ? "hidden" : "";
  }
  function renderSaved() {
    const list = saved.sites();
    $("#savedCount").textContent = list.length;
    $("#savedBody").innerHTML = list.length ? list.map(s =>
      '<div class="saved-item"><div style="flex:1;min-width:0"><div class="s-dom">' + s.domain + '</div>' +
      '<div class="s-meta">' + s.category + " · " + egp(s.price) + "</div></div>" +
      '<button class="btn btn-ghost btn-sm" data-remove="' + s.id + '">إزالة</button></div>').join("")
      : '<div class="empty">لا توجد مواقع محفوظة.<br>احفظ المواقع المناسبة أثناء البحث وهتظهر هنا.</div>';
    $("#savedTotal").textContent = fmt(list.reduce((a, s) => a + (s.price || 0), 0)) + " ج.م";
    $("#copyBulk").disabled = !list.length;
  }
  $("#openSaved").addEventListener("click", () => { renderSaved(); openDrawer(true); });
  $("#closeSaved").addEventListener("click", () => openDrawer(false));
  overlay.addEventListener("click", () => openDrawer(false));
  $("#savedBody").addEventListener("click", e => {
    const b = e.target.closest("[data-remove]"); if (!b) return;
    saved.toggle(b.dataset.remove); renderSaved(); render();
  });
  $("#clearSaved").addEventListener("click", () => { saved.clear(); renderSaved(); render(); });
  $("#copyBulk").addEventListener("click", () => copyText(bulkOrderText(saved.sites()), "تم نسخ طلب المواقع المحفوظة"));
  $("#sendBulk").addEventListener("click", () => openWhatsApp(bulkOrderText(saved.sites())));
  document.addEventListener("saved:change", () => { renderSaved(); render(); });

  /* خطة مخصصة */
  const modal = $("#planModal");
  [$("#openPlan"), $("#openPlan2")].forEach(b => b && b.addEventListener("click", () => modal.classList.add("open")));
  $("#closePlan").addEventListener("click", () => modal.classList.remove("open"));
  modal.addEventListener("click", e => { if (e.target === modal) modal.classList.remove("open"); });
  $("#planForm").addEventListener("submit", e => {
    e.preventDefault();
    const g = id => ($("#" + id).value || "").trim();
    const txt = [
      "مرحبًا، عايز خطة Guest Posts مخصصة لموقعي.",
      "",
      "رابط الموقع: " + g("pf-url"),
      "تخصص الموقع: " + g("pf-niche"),
      "الجمهور المستهدف: " + g("pf-aud"),
      "الميزانية التقديرية: " + g("pf-budget") + " " + g("pf-currency"),
      "توقيت التنفيذ: " + g("pf-time"),
      "المحتوى: " + g("pf-content"),
      g("pf-notes") ? "ملاحظات: " + g("pf-notes") : "",
      "",
      "بيانات التواصل: " + g("pf-contact")
    ].filter(Boolean).join("\n");
    copyText(txt, "تم نسخ طلب الخطة — ابعته على الواتساب");
    modal.classList.remove("open");
  });

  /* عرض المواقع عندي */
  $("#copySupplier") && $("#copySupplier").addEventListener("click", () => {
    copyText([
      "مرحبًا، عندي مواقع متاحة لنشر Guest Posts وعايز أعرضها.",
      "",
      "روابط المواقع:",
      "- ",
      "",
      "سعر كل موقع والعملة:",
      "- ",
      "",
      "مدة التنفيذ ونوع الرابط:",
      "- ",
      "",
      "شروط المحتوى:",
      "- "
    ].join("\n"), "تم نسخ نموذج عرض المواقع");
  });

  window.APP.initFilterSheet({ onClear: clearAll });
  document.addEventListener("manual:change", () => { renderSaved(); render(); });
  renderSaved();
  render();
})();
