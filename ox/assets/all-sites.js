/* ===== all-sites.js — صفحة الجدول الشامل + تصدير TXT ===== */
(function () {
  const { SITES, META, fmt, pct, pctH, egp, normDomain, isDomainLike, toast, copyText, download, saved, sel, pickBox, buildTxt, strengthBar, CONFIG } = window.APP;
  const $ = (s, r) => (r || document).querySelector(s);

  const state = { q: "", country: "", category: "", pMin: null, pMax: null, tMin: null, gccMin: 0, qMin: 0, showReq: false, sort: "strength_desc", page: 1, size: 100 };

  const el = {
    q: $("#q"), country: $("#country"), category: $("#category"), pMin: $("#pmin"), pMax: $("#pmax"),
    tMin: $("#tmin"), gcc: $("#gcc"), qMin: $("#qmin"), showReq: $("#showreq"), sort: $("#sort"),
    size: $("#size"), tbody: $("#tbody"), count: $("#count"), pager: $("#pager"), stats: $("#stats"),
    clear: $("#clear"), group: $("#group"), scope: $("#scope"), preview: $("#preview"),
    download: $("#dl"), copy: $("#cp"), sum: $("#sum")
  };

  function fill(sel, items, all) {
    sel.innerHTML = '<option value="">' + all + "</option>" + items.map(v => '<option value="' + v + '">' + v + "</option>").join("");
  }
  fill(el.country, META.countries, "كل الدول");
  fill(el.category, META.categories, "كل التخصصات");

  function matches(s) {
    if (state.country && s.country !== state.country) return false;
    if (state.category && s.category !== state.category) return false;
    if (state.gccMin && s.gccPct < state.gccMin) return false;
    if (state.qMin && s.strength < state.qMin) return false;
    if (state.tMin !== null && s.traffic < state.tMin) return false;
    if (state.pMin !== null && (s.price === null || s.price < state.pMin)) return false;
    if (state.pMax !== null && (s.price === null || s.price > state.pMax)) return false;
    if (!state.showReq && s.onRequest) return false;
    if (state.q) {
      const q = state.q.trim().toLowerCase();
      const hay = (s.domain + " " + s.name + " " + s.category + " " + s.country + " " + s.id).toLowerCase();
      if (isDomainLike(q)) { if (!s.domain.toLowerCase().includes(normDomain(q))) return false; }
      else if (!hay.includes(q)) return false;
    }
    return true;
  }
  function sorted(list) {
    const a = list.slice();
    switch (state.sort) {
      case "traffic_desc": a.sort((x, y) => y.traffic - x.traffic); break;
      case "price_asc": a.sort((x, y) => (x.price ?? 1e12) - (y.price ?? 1e12)); break;
      case "price_desc": a.sort((x, y) => (y.price ?? -1) - (x.price ?? -1)); break;
      case "gcc_desc": a.sort((x, y) => y.gccPct - x.gccPct); break;
      case "country_asc": a.sort((x, y) => x.country.localeCompare(y.country, "ar")); break;
      case "cat_asc": a.sort((x, y) => x.category.localeCompare(y.category, "ar")); break;
      case "id_asc": a.sort((x, y) => x.id.localeCompare(y.id)); break;
      case "value_asc": a.sort((x, y) => (x.price === null ? 1e12 : x.price / Math.max(1, x.traffic)) - (y.price === null ? 1e12 : y.price / Math.max(1, y.traffic))); break;
      default: a.sort((x, y) => y.strength - x.strength || (x.price ?? 1e12) - (y.price ?? 1e12));
    }
    return a;
  }
  function current() { return sorted(SITES.filter(matches)); }

  function row(s, i) {
    return '<tr>' +
      '<td class="cell-pick" data-label="تحديد">' + pickBox(s) + '</td>' +
      '<td data-label="#" class="num nowrap cell-idx">' + i + '</td>' +
      '<td class="cell-site" data-label=""><span class="dom ltr">' + s.domain + '</span><span class="nm">' + s.name + '</span></td>' +
      '<td data-label="التخصص">' + s.category + '</td>' +
      '<td data-label="الدولة" class="nowrap">' + s.country + '</td>' +
      '<td data-label="نسبة الدولة" class="num nowrap">' + (s.countryPct ? pctH(s.countryPct) : "—") + '</td>' +
      '<td data-label="الخليج" class="num nowrap">' + pctH(s.gccPct) + '</td>' +
      '<td data-label="الترافيك" class="num nowrap">' + fmt(s.traffic) + '</td>' +
      '<td data-label="القوة" class="nowrap">' + strengthBar(s) + '</td>' +
      window.APP.manualCells(s) +
      '<td data-label="السعر" class="nowrap"><b>' + (s.price === null ? "عند الطلب" : fmt(s.price) + " ج.م") + '</b></td>' +
      '<td data-label="الكود" class="nowrap num" style="font-size:11.5px;color:#64748b">' + s.id + '</td>' +
      '<td data-label="" class="nowrap"><a class="btn btn-ghost btn-sm" href="site.html?code=' + s.id + '">التفاصيل</a> ' +
      '<button class="btn btn-ghost btn-sm js-copyone" data-id="' + s.id + '">نسخ</button></td>' +
      '</tr>';
  }

  function render() {
    const list = current();
    const pages = Math.max(1, Math.ceil(list.length / state.size));
    if (state.page > pages) state.page = pages;
    const start = (state.page - 1) * state.size;
    const slice = list.slice(start, start + state.size);
    el.tbody.innerHTML = slice.map((s, i) => row(s, start + i + 1)).join("") ||
      '<tr><td colspan="' + (11 + window.APP.manualCols()) + '"><div class="empty">مفيش مواقع مطابقة للفلاتر الحالية</div></td></tr>';

    const priced = list.filter(s => s.price !== null);
    const avgP = priced.length ? Math.round(priced.reduce((a, s) => a + s.price, 0) / priced.length) : 0;
    const avgS = list.length ? Math.round(list.reduce((a, s) => a + s.strength, 0) / list.length) : 0;
    const totalT = list.reduce((a, s) => a + s.traffic, 0);
    el.count.innerHTML = 'النتائج: <b>' + fmt(list.length) + '</b> من ' + fmt(SITES.length) + ' موقع';
    el.stats.innerHTML =
      '<div class="hero-stat"><b class="num">' + fmt(list.length) + '</b><span>موقع في النتائج</span></div>' +
      '<div class="hero-stat"><b class="num">' + fmt(avgP) + ' ج.م</b><span>متوسط السعر</span></div>' +
      '<div class="hero-stat"><b class="num">' + avgS + '/100</b><span>متوسط مؤشر القوة</span></div>' +
      '<div class="hero-stat"><b class="num">' + fmt(totalT) + '</b><span>إجمالي الترافيك الشهري</span></div>';

    const btns = ['<button data-p="' + (state.page - 1) + '" ' + (state.page <= 1 ? "disabled" : "") + '>›</button>'];
    const win = [];
    for (let p = 1; p <= pages; p++) {
      if (p === 1 || p === pages || Math.abs(p - state.page) <= 1) win.push(p);
      else if (win[win.length - 1] !== "…") win.push("…");
    }
    win.forEach(p => { btns.push(p === "…" ? '<button disabled>…</button>' : '<button data-p="' + p + '" aria-current="' + (p === state.page) + '">' + p + "</button>"); });
    btns.push('<button data-p="' + (state.page + 1) + '" ' + (state.page >= pages ? "disabled" : "") + '>‹</button>');
    el.pager.innerHTML = btns.join("");
    const parts = [];
    if (state.q) parts.push("بحث: " + state.q);
    if (state.country) parts.push(state.country);
    if (state.category) parts.push(state.category);
    if (state.qMin) parts.push("قوة " + state.qMin + "+");
    if (state.gccMin) parts.push("خليج " + state.gccMin + "%+");
    if (state.pMin !== null) parts.push("سعر ≥ " + fmt(state.pMin));
    if (state.pMax !== null) parts.push("سعر ≤ " + fmt(state.pMax));
    if (state.tMin !== null) parts.push("ترافيك ≥ " + fmt(state.tMin));
    if (state.showReq) parts.push("مع «عند الطلب»");
    window.APP.filterSummary(parts);

    buildExport(list);
  }

  /* ===== بناء نص TXT ===== */
  function buildExport(list) {
    const group = el.group.value;
    const scope = el.scope.value;
    const items = scope === "saved" ? saved.sites() : scope === "selected" ? sel.sites() : list;
    const txt = buildTxt(items, { group: group, title: scope === "selected" ? "OX — المواقع المحددة" : "OX — دليل مواقع الجيست بوست" });
    el.preview.textContent = txt.split("\r\n").slice(0, 26).join("\n") + "\n… (" + fmt(txt.split("\r\n").length) + " سطر)";
    el.sum.textContent = "حجم الملف: " + Math.round(new Blob([txt]).size / 1024) + " ك.ب — " + fmt(items.length) + " موقع";
    el._txt = txt;
    el._items = items;
  }

  /* أحداث */
  let t;
  el.q.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => { state.q = el.q.value; state.page = 1; render(); }, 220); });
  [["country", el.country], ["category", el.category], ["sort", el.sort]].forEach(([k, n]) => n.addEventListener("change", () => { state[k] = n.value; state.page = 1; render(); }));
  [["pMin", el.pMin], ["pMax", el.pMax], ["tMin", el.tMin]].forEach(([k, n]) => n.addEventListener("input", () => { state[k] = n.value === "" ? null : Number(n.value); state.page = 1; render(); }));
  [["gccMin", el.gcc], ["qMin", el.qMin]].forEach(([k, n]) => n.addEventListener("change", () => { state[k] = Number(n.value) || 0; state.page = 1; render(); }));
  el.showReq.addEventListener("change", () => { state.showReq = el.showReq.checked; state.page = 1; render(); });
  el.size.addEventListener("change", () => { state.size = Number(el.size.value); state.page = 1; render(); });
  function clearAll() {
    Object.assign(state, { q: "", country: "", category: "", pMin: null, pMax: null, tMin: null, gccMin: 0, qMin: 0, showReq: false, sort: "strength_desc", page: 1, size: 100 });
    el.q.value = ""; el.country.value = ""; el.category.value = ""; el.pMin.value = ""; el.pMax.value = ""; el.tMin.value = "";
    el.gcc.value = "0"; el.qMin.value = "0"; el.showReq.checked = false; el.sort.value = "strength_desc"; el.size.value = "100";
    render();
  }
  el.clear.addEventListener("click", clearAll);
  el.pager.addEventListener("click", e => {
    const b = e.target.closest("button[data-p]"); if (!b || b.disabled) return;
    state.page = Number(b.dataset.p); render();
    document.getElementById("tblTop").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  el.group.addEventListener("change", () => buildExport(current()));
  el.scope.addEventListener("change", () => buildExport(current()));
  el.download.addEventListener("click", () => {
    if (!el._txt) return;
    const g = el.group.value === "category" ? "التخصص" : el.group.value === "country" ? "الدولة" : el.group.value === "price" ? "السعر" : el.group.value === "tier" ? "القوة" : "كامل";
    download("ox-sites-" + g + "-" + new Date().toISOString().slice(0, 10) + ".txt", el._txt);
    toast("تم تنزيل ملف TXT");
  });
  el.copy.addEventListener("click", () => { if (el._txt) copyText(el._txt, "تم نسخ كل النص"); });
  document.addEventListener("click", e => {
    const b = e.target.closest(".js-copyone");
    if (b) {
      const s = SITES.find(x => x.id === b.dataset.id);
      if (s) copyText([s.domain, s.category + " | " + s.country + " | " + (s.price === null ? "عند الطلب" : fmt(s.price) + " ج.م") + " | ترافيك " + fmt(s.traffic) + " | قوة " + s.strength + "/100 | " + s.id].join("\n"), "تم نسخ بيانات الموقع");
    }
  });

  /* أدوات التحديد */
  function pageIds() {
    const list = current();
    const start = (state.page - 1) * state.size;
    return list.slice(start, start + state.size).map(s => s.id);
  }
  $("#selPage").addEventListener("click", () => { const ids = pageIds(); sel.addMany(ids); toast("اتحدد " + ids.length + " موقع من الصفحة"); });
  $("#selFiltered").addEventListener("click", () => { const ids = current().map(s => s.id); sel.addMany(ids); toast("اتحدد " + ids.length + " موقع من نتائج الفلتر"); });
  $("#selAll").addEventListener("click", () => { sel.addMany(SITES.map(s => s.id)); toast("اتحدد كل المواقع (" + SITES.length + ")"); });
  const thPick = document.querySelector("thead th");
  if (thPick) thPick.innerHTML = '<input type="checkbox" id="pickPage" aria-label="تحديد كل الصفحة">';
  const pickPage = $("#pickPage");
  if (pickPage) pickPage.addEventListener("change", () => {
    const ids = pageIds();
    if (pickPage.checked) { sel.addMany(ids); toast("اتحدد " + ids.length + " موقع من الصفحة"); }
    else { ids.forEach(id => sel.toggle(id, false)); toast("اتشال تحديد الصفحة"); }
  });
  document.addEventListener("sel:change", () => {
    if (!pickPage) return;
    const ids = pageIds();
    pickPage.checked = !!(ids.length && ids.every(id => sel.has(id)));
  });

  window.APP.initFilterSheet({ onClear: clearAll });
  document.addEventListener("manual:change", render);
  render();
})();
