/* ===== core.js — إعدادات مشتركة ودوال مساعدة ===== */
window.CONFIG = {
  brand: "أحمد عاشور",
  tagline: "خبير السيو وتنمية المواقع والتسويق الإلكتروني",
  // بيانات التواصل المعتمدة من أحمد (ديسمبر 2026) — أي تغيير بيتم من هنا بس
  whatsapp: "201026638047",                 // wa.me/201026638047
  phoneDisplay: "+20 102 663 8047",
  email: "ahmedashour406@gmail.com",
  egpPerUsd: 54.46,
  rateNote: "1 دولار = 54.46 جنيه (البنك المركزي المصري، سعر البيع 30 نوفمبر 2026)",
  // موردين / جروبات واتساب — بتظهر في تبويب الميزانية لما OX_FLAGS.suppliers = true
  // الشكل: { name: "اسم المورد", phone: "2010...", note: "سوشيال · رد سريع" }
  suppliers: []
};

/* ===== مفاتيح الميزات =====
   الأربعة اللي مستنيين رد أحمد عليهم جاهزين في الكود وكل واحد ورا مفتاح مقفول.
   لما يرد، حوّل قيمته لـ true وبس — الكروت والجدول والتصدير والتخطيط بيظهر بيهم تلقائيًا.
*/
window.OX_FLAGS = {
  manualAuthority: false, // DR/DA يدوي: أعمدة + محرر + تصدير JSON
  linkMeta: false,        // نوع اللينك + مدة النشر لكل موقع (أعمدة يدوية)
  publishSchedule: false, // جدول النشر الافتراضي (10 أيام/موقع · 2 بالتوازي) + تواريخ الأسابيع
  suppliers: false        // قسم واتساب الموردين (بيبان لما CONFIG.suppliers يبقى فيه أرقام)
};

/* معاينة سريعة من غير تعديل الكود: ?flags=manualAuthority,linkMeta,publishSchedule,suppliers */
try {
  const fq = new URLSearchParams(location.search).get("flags");
  if (fq) fq.split(",").map(x => x.trim()).filter(Boolean).forEach(k => { if (k in window.OX_FLAGS) window.OX_FLAGS[k] = true; });
} catch (e) {}

(function () {
  const D = window.OX_DATA;
  const SITES = D.sites;
  const META = D.meta;

  /* ===== البيانات اليدوية (DR/DA · نوع اللينك · مدة النشر) ===== */
  const FLAGS = window.OX_FLAGS || {};
  const MAN_KEY = "ox_manual_v1";
  const MAN_BASE = window.OX_MANUAL || {};
  const mEdits = () => { try { return JSON.parse(localStorage.getItem(MAN_KEY) || "{}"); } catch (e) { return {}; } };
  const mStore = (o) => { try { localStorage.setItem(MAN_KEY, JSON.stringify(o)); } catch (e) {} };
  function manualOf(s) {
    const out = { dr: null, da: null, linkType: "", days: null, note: "" };
    const ed = mEdits();
    [MAN_BASE[s.id] || {}, ed[s.id] || {}].forEach(o => {
      Object.keys(o).forEach(k => { const v = o[k]; if (v !== "" && v !== null && v !== undefined) out[k] = v; });
    });
    return out;
  }
  SITES.forEach(s => { s.manual = manualOf(s); });
  const manualCols = () => (FLAGS.manualAuthority ? 2 : 0) + (FLAGS.linkMeta ? 2 : 0);
  const mDash = '<span class="m-dash">—</span>';
  const mVal = (v) => (v === null || v === undefined || v === "" ? mDash : v);
  function manualMetrics(s) {
    if (!manualCols()) return "";
    const m = s.manual || manualOf(s);
    const isEmpty = (m.dr === null || m.dr === undefined) && (m.da === null || m.da === undefined) &&
      !m.linkType && (m.days === null || m.days === undefined);
    if (isEmpty) return '<div class="metric m-metric" style="grid-column:1/-1"><span class="k">بيانات يدوية</span>' +
      '<span class="v"><button type="button" class="m-edit m-add" data-manual="' + s.id + '">＋ ضيف DR/DA ونوع اللينك ومدة النشر</button></span></div>';
    const one = (k, label, val) => '<div class="metric m-metric"><span class="k">' + label +
      '</span><span class="v num"><button type="button" class="m-edit" data-manual="' + s.id + '" data-k="' + k +
      '" title="تعديل ' + label + '">' + mVal(val) + ' <i class="m-pen">✎</i></button></span></div>';
    let h = "";
    if (FLAGS.manualAuthority) h += one("dr", "DR", m.dr) + one("da", "DA", m.da);
    if (FLAGS.linkMeta) h += one("linkType", "نوع اللينك", m.linkType) + one("days", "مدة النشر", m.days ? m.days + " يوم" : "");
    return h;
  }
  function manualCells(s) {
    if (!manualCols()) return "";
    const m = s.manual || manualOf(s);
    const td = (k, label, val) => '<td data-label="' + label + '" class="nowrap m-cell"><button type="button" class="m-edit" data-manual="' +
      s.id + '" data-k="' + k + '">' + mVal(val) + ' <i class="m-pen">✎</i></button></td>';
    let h = "";
    if (FLAGS.manualAuthority) h += td("dr", "DR", m.dr) + td("da", "DA", m.da);
    if (FLAGS.linkMeta) h += td("linkType", "نوع اللينك", m.linkType) + td("days", "مدة النشر", m.days ? m.days + " يوم" : "");
    return h;
  }
  function manualHeads() {
    let h = "";
    if (FLAGS.manualAuthority) h += "<th>DR</th><th>DA</th>";
    if (FLAGS.linkMeta) h += "<th>نوع اللينك</th><th>مدة النشر</th>";
    return h;
  }
  function applyFlagColumns() {
    if (!manualCols()) return;
    const tr = document.querySelector("table thead tr");
    if (!tr) return;
    const ths = Array.from(tr.children);
    let anchor = ths.find(t => t.textContent.trim() === "القوة") || ths[ths.length - 1];
    const tmp = document.createElement("tr");
    tmp.innerHTML = manualHeads();
    Array.from(tmp.children).forEach(th => { anchor.insertAdjacentElement("afterend", th); anchor = th; });
  }

  const nf = new Intl.NumberFormat("en-US");
  const fmt = (n) => (n === null || n === undefined || isNaN(n) ? "—" : nf.format(Math.round(n)));
  const pct = (n) => (n === null || n === undefined || isNaN(n) ? "—" : (Math.round(n * 10) / 10) + "%");
  const pctH = (n) => '<span class="ltr">' + pct(n) + "</span>";
  const egp = (n) => (n === null || n === undefined ? "السعر عند الطلب" : fmt(n) + " ج.م");
  const usdVal = (n) => (Math.round((n / CONFIG.egpPerUsd) * 10) / 10).toFixed(1).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const usd = (n) => (n === null || n === undefined ? "" : '<span class="ltr">≈ $' + usdVal(n) + "</span>");

  function normDomain(q) {
    let s = String(q || "").trim().toLowerCase();
    if (!s) return "";
    s = s.replace(/^https?:\/\//, "").replace(/^www\./, "");
    s = s.split("/")[0].split("?")[0].split("#")[0];
    return s.replace(/\.$/, "");
  }
  function isDomainLike(q) {
    const s = normDomain(q);
    return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(s);
  }
  function toast(msg) {
    let t = document.getElementById("toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._h);
    t._h = setTimeout(() => t.classList.remove("show"), 2600);
  }
  async function copyText(text, okMsg) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text; ta.style.position = "fixed"; ta.style.top = "-1000px";
        document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove();
      }
      toast(okMsg || "تم النسخ");
      return true;
    } catch (e) { toast("النسخ مش متاح — حدد النص وانسخه يدويًا"); return false; }
  }
  function download(filename, text, mime) {
    const blob = new Blob([text], { type: (mime || "text/plain") + ";charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  /* ===== المحفوظات ===== */
  const LS_KEY = "ox_saved_v1";
  const saved = {
    ids() { try { return JSON.parse(localStorage.getItem(LS_KEY) || "[]"); } catch (e) { return []; } },
    _save(a) { try { localStorage.setItem(LS_KEY, JSON.stringify(a)); } catch (e) {} document.dispatchEvent(new CustomEvent("saved:change")); },
    has(id) { return this.ids().includes(id); },
    toggle(id) {
      const a = this.ids(); const i = a.indexOf(id);
      if (i >= 0) a.splice(i, 1); else a.push(id);
      this._save(a);
      return i < 0;
    },
    addMany(ids) { const a = new Set(this.ids()); ids.forEach(i => a.add(i)); this._save(Array.from(a)); },
    clear() { this._save([]); },
    sites() { const set = new Set(this.ids()); return SITES.filter(s => set.has(s.id)); }
  };

  /* ===== التحديد المتعدد (مشترك بين الصفحات) ===== */
  const SEL_KEY = "ox_sel_v1";
  const sel = {
    ids() { try { return JSON.parse(localStorage.getItem(SEL_KEY) || "[]"); } catch (e) { return []; } },
    _save(a) { try { localStorage.setItem(SEL_KEY, JSON.stringify(a)); } catch (e) {} document.dispatchEvent(new CustomEvent("sel:change")); },
    has(id) { return this.ids().includes(id); },
    count() { return this.ids().length; },
    toggle(id, on) {
      const a = this.ids();
      const i = a.indexOf(id);
      const want = on === undefined ? i < 0 : on;
      if (want && i < 0) a.push(id);
      if (!want && i >= 0) a.splice(i, 1);
      this._save(a);
      return want;
    },
    addMany(ids) { const a = new Set(this.ids()); ids.forEach(i => a.add(i)); this._save(Array.from(a)); },
    clear() { this._save([]); },
    sites() { const set = new Set(this.ids()); return SITES.filter(s => set.has(s.id)); }
  };

  /* ===== نصوص الطلبات ===== */
  function orderText(s) {
    return [
      "مساء الخير،",
      "حابب أطلب Guest Post على الموقع التالي:",
      "",
      "الموقع: " + s.domain,
      "السعر الظاهر: " + (s.price === null ? "السعر عند الطلب" : fmt(s.price) + " ج.م"),
      "الترافيك الشهري التقديري: " + fmt(s.traffic),
      "أعلى دولة: " + s.country + (s.countryPct ? " (" + pct(s.countryPct) + ")" : ""),
      "نسبة الترافيك الخليجي: " + pct(s.gccPct),
      "التخصص: " + s.category,
      "",
      "برجاء تأكيد السعر والتوافر.",
      "",
      "Ref: " + s.id
    ].join("\n");
  }
  function bulkOrderText(list) {
    const total = list.reduce((a, s) => a + (s.price || 0), 0);
    return [
      "مساء الخير،",
      "",
      "أريد التأكد من توافر وأسعار Guest Post للمواقع التالية:",
      ""
    ].concat(
      list.map((s, i) => (i + 1) + ") " + s.domain + " — " + (s.price === null ? "السعر عند الطلب" : fmt(s.price) + " ج.م") + " — Ref: " + s.id),
      ["", "الإجمالي التقديري (للأسعار المعروضة): " + fmt(total) + " ج.م", "", "هل يمكنك تأكيد السعر الإجمالي ومدة التنفيذ؟"]
    ).join("\n");
  }
  function openWhatsApp(text) {
    if (!CONFIG.whatsapp) {
      copyText(text, "تم نسخ نص الطلب — رقم الواتساب لسه مش متضاف");
      return;
    }
    window.open("https://wa.me/" + CONFIG.whatsapp + "?text=" + encodeURIComponent(text), "_blank");
  }

  /* ===== تصدير TXT / CSV ===== */
  function bandOf(p) {
    if (p === null) return "السعر عند الطلب";
    if (p < 1000) return "أقل من 1,000 ج.م";
    if (p < 2500) return "1,000 – 2,499 ج.م";
    if (p < 5000) return "2,500 – 4,999 ج.م";
    if (p < 10000) return "5,000 – 9,999 ج.م";
    return "10,000 ج.م وأكثر";
  }
  function groupKey(s, group) {
    if (group === "category") return s.category;
    if (group === "country") return s.country;
    if (group === "price") return bandOf(s.price);
    if (group === "tier") return "شريحة " + s.tier;
    return "كل المواقع";
  }
  function siteBlock(s, idx) {
    const price = s.price === null
      ? "السعر عند الطلب (يُأكد قبل الطلب)"
      : fmt(s.price) + " ج.م  (≈ $" + usdVal(s.price) + ")";
    const lines = [
      "[" + idx + "] " + s.domain + " — " + s.name,
      "    التخصص: " + s.category + " | الدولة: " + s.country + (s.countryPct ? " (" + pct(s.countryPct) + ")" : "") + " | نسبة الخليج: " + pct(s.gccPct),
      "    الترافيك الشهري التقديري: " + fmt(s.traffic) + " | مؤشر القوة: " + s.strength + "/100 (" + s.tier + ")",
      "    السعر: " + price
    ];
    if (manualCols()) {
      const m = s.manual || manualOf(s);
      const bits = [];
      if (FLAGS.manualAuthority) bits.push("DR: " + (m.dr ?? "—"), "DA: " + (m.da ?? "—"));
      if (FLAGS.linkMeta) bits.push("نوع اللينك: " + (m.linkType || "—"), "مدة النشر: " + (m.days ? m.days + " يوم" : "—"));
      lines.push("    " + bits.join(" | "));
    }
    lines.push("    الكود: " + s.id);
    return lines.join("\r\n");
  }
  function buildTxt(items, opts) {
    const o = opts || {};
    const group = o.group || "none";
    const groups = new Map();
    items.forEach(s => {
      const k = groupKey(s, group);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(s);
    });
    const keys = Array.from(groups.keys()).sort((a, b) => groups.get(b).length - groups.get(a).length || a.localeCompare(b, "ar"));
    const line = "=".repeat(56);
    const groupLabel = { category: "حسب التخصص", country: "حسب الدولة", price: "حسب الشريط السعري", tier: "حسب شريحة القوة" }[group] || "قائمة واحدة";
    const head = [
      line,
      (o.title || "OX — دليل مواقع الجيست بوست") + " — " + CONFIG.brand,
      CONFIG.tagline,
      "تصدير بتاريخ " + new Date().toLocaleDateString("en-GB") + " — عدد المواقع: " + fmt(items.length),
      "التجميع: " + groupLabel,
      line, ""
    ];
    const body = [];
    keys.forEach(k => {
      const arr = groups.get(k).slice().sort((a, b) => b.strength - a.strength || (a.price ?? 1e12) - (b.price ?? 1e12));
      body.push("### " + k + "  (" + fmt(arr.length) + " موقع)");
      body.push("-".repeat(56));
      arr.forEach((s, i) => body.push(siteBlock(s, i + 1)));
      body.push("");
    });
    const pricedItems = items.filter(s => s.price !== null);
    const total = pricedItems.reduce((a, s) => a + s.price, 0);
    const foot = [
      line,
      "الإجمالي التقديري للأسعار المعروضة: " + fmt(total) + " ج.م  (≈ $" + usdVal(total) + ")",
      "عدد المواقع بدون سعر معروض: " + fmt(items.length - pricedItems.length),
      "ملاحظة: الأسعار والترافيك أرقام تقديرية من المنصة المصدر، وتتأكد قبل أي طلب. مؤشر القوة تقديري (ترافيك + نسبة الخليج) وليس DR/DA.",
      line
    ];
    return head.concat(body, foot).join("\r\n");
  }
  function buildCsv(items) {
    const esc = v => {
      const s = String(v === null || v === undefined ? "" : v);
      return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const head = ["الكود", "الدومين", "الاسم", "التخصص", "الدولة", "نسبة الدولة %", "نسبة الخليج %", "الترافيك الشهري", "مؤشر القوة", "الشريحة", "السعر (ج.م)", "السعر (دولار)"];
    if (FLAGS.manualAuthority) head.push("DR", "DA");
    if (FLAGS.linkMeta) head.push("نوع اللينك", "مدة النشر (أيام)");
    const rows = items.map(s => {
      const r = [s.id, s.domain, s.name, s.category, s.country, s.countryPct, s.gccPct, s.traffic, s.strength, s.tier,
        s.price === null ? "" : s.price, s.price === null ? "" : usdVal(s.price).replace(/,/g, "")];
      if (manualCols()) {
        const m = s.manual || manualOf(s);
        if (FLAGS.manualAuthority) r.push(m.dr ?? "", m.da ?? "");
        if (FLAGS.linkMeta) r.push(m.linkType || "", m.days ?? "");
      }
      return r;
    });
    return "\uFEFF" + [head].concat(rows).map(r => r.map(esc).join(",")).join("\r\n");
  }

  /* ===== أدوات عرض مشتركة ===== */
  function tierBadge(s) {
    const cls = s.tier === "قوي" ? "badge-strong" : s.tier === "متوسط" ? "badge-mid" : s.tier === "اقتصادي" ? "badge-eco" : "badge-weak";
    return '<span class="badge ' + cls + '">' + s.tier + "</span>";
  }
  function strengthBar(s) {
    const w = Math.max(3, Math.min(100, s.strength));
    const color = s.strength >= 70 ? "#15803d" : s.strength >= 45 ? "#0d9488" : s.strength >= 25 ? "#b45309" : "#94a3b8";
    return '<span class="num" style="display:inline-flex;align-items:center;gap:6px"><b style="color:' + color + '">' + s.strength +
      '</b><span style="display:inline-block;width:44px;height:6px;border-radius:4px;background:#e2e8f0;overflow:hidden"><span style="display:block;width:' + w + '%;height:100%;background:' + color + '"></span></span></span>';
  }
  function pickBox(s) {
    return '<label class="pick" title="تحديد الموقع"><input type="checkbox" class="js-pick" data-id="' + s.id + '"' +
      (sel.has(s.id) ? " checked" : "") + ' aria-label="تحديد ' + s.domain + '"><span class="pick-mark"></span></label>';
  }
  function cardHTML(s) {
    const isSaved = saved.has(s.id);
    return '<article class="card" data-id="' + s.id + '">' +
      '<div class="card-top">' + pickBox(s) + '<div><div class="card-name">' + s.name + '</div><span class="card-domain ltr">' + s.domain + '</span></div>' +
      '<div class="card-badges">' + tierBadge(s) + (s.onRequest ? '<span class="badge badge-req">عند الطلب</span>' : '') + '</div></div>' +
      '<div class="card-metrics">' +
      '<div class="metric"><span class="k">التخصص</span><span class="v" style="font-size:12.5px">' + s.category + '</span></div>' +
      '<div class="metric"><span class="k">أعلى دولة</span><span class="v" style="font-size:12.5px">' + s.country + (s.countryPct ? " · " + pctH(s.countryPct) : "") + '</span></div>' +
      '<div class="metric"><span class="k">الترافيك الشهري</span><span class="v num">' + fmt(s.traffic) + '</span></div>' +
      '<div class="metric"><span class="k">نسبة الخليج</span><span class="v num">' + pctH(s.gccPct) + '</span></div>' +
      manualMetrics(s) +
      '</div>' +
      '<div class="card-foot"><div class="price">' + egp(s.price) + ' <small class="num">' + usd(s.price) + '</small></div><div class="spacer"></div>' +
      '<div class="card-actions">' +
      '<a class="btn btn-ghost btn-sm" href="site.html?code=' + s.id + '">التفاصيل</a>' +
      '<button class="btn btn-ghost btn-sm js-save" data-id="' + s.id + '">' + (isSaved ? "♥ محفوظ" : "♡ حفظ") + '</button>' +
      '<button class="btn btn-primary btn-sm js-order" data-id="' + s.id + '">اطلب</button>' +
      '</div></div></article>';
  }
  function rowHTML(s, i) {
    return '<tr>' +
      '<td class="cell-pick" data-label="تحديد">' + pickBox(s) + '</td>' +
      '<td data-label="#" class="nowrap num cell-idx">' + i + '</td>' +
      '<td class="cell-site" data-label=""><span class="dom ltr">' + s.domain + '</span><span class="nm">' + s.name + ' · ' + s.id + '</span></td>' +
      '<td data-label="التخصص">' + s.category + '</td>' +
      '<td data-label="أعلى دولة" class="nowrap">' + s.country + '</td>' +
      '<td data-label="نسبة الدولة" class="num nowrap">' + (s.countryPct ? pctH(s.countryPct) : "—") + '</td>' +
      '<td data-label="نسبة الخليج" class="num nowrap">' + pctH(s.gccPct) + '</td>' +
      '<td data-label="الترافيك" class="num nowrap">' + fmt(s.traffic) + '</td>' +
      '<td data-label="القوة" class="nowrap">' + strengthBar(s) + '</td>' +
      manualCells(s) +
      '<td data-label="السعر" class="nowrap"><b>' + egp(s.price) + '</b></td>' +
      '<td data-label="إجراء" class="nowrap"><a class="btn btn-ghost btn-sm" href="site.html?code=' + s.id + '">التفاصيل</a> ' +
      '<button class="btn btn-ghost btn-sm js-save" data-id="' + s.id + '">' + (saved.has(s.id) ? "♥" : "♡") + '</button> ' +
      '<button class="btn btn-primary btn-sm js-order" data-id="' + s.id + '">اطلب</button></td>' +
      '</tr>';
  }

  /* ===== شريط التحديد ===== */
  function ensureBar() {
    let bar = document.getElementById("selBar");
    if (bar) return bar;
    bar = document.createElement("div");
    bar.id = "selBar";
    bar.className = "selbar";
    bar.innerHTML =
      '<div class="selbar-in">' +
      '<div class="sel-stats">' +
      '<span class="sel-count"><b id="selN">0</b> موقع محدد</span>' +
      '<span>الإجمالي <b id="selCost">0</b> ج.م</span>' +
      '<span>متوسط القوة <b id="selStr">—</b></span>' +
      '<span>متوسط الترافيك <b id="selTraffic">—</b></span>' +
      '<span id="selNoPrice" class="sel-warn"></span>' +
      '</div>' +
      '<div class="sel-acts">' +
      '<button type="button" class="btn btn-ghost btn-sm" data-sel="domains">انسخ الدومينات</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-sel="codes">انسخ الأكواد</button>' +
      '<button type="button" class="btn btn-primary btn-sm" data-sel="txt">صدّر TXT</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-sel="csv">صدّر CSV</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-sel="fav">احفظ في المفضلة</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-sel="clear">مسح التحديد</button>' +
      '</div></div>';
    document.body.appendChild(bar);
    return bar;
  }
  function renderSelBar() {
    const list = sel.sites();
    const bar = ensureBar();
    bar.classList.toggle("show", list.length > 0);
    document.body.classList.toggle("has-selbar", list.length > 0);
    if (!list.length) return;
    const priced = list.filter(s => s.price !== null);
    const cost = priced.reduce((a, s) => a + s.price, 0);
    const avgS = Math.round(list.reduce((a, s) => a + s.strength, 0) / list.length);
    const avgT = Math.round(list.reduce((a, s) => a + s.traffic, 0) / list.length);
    document.getElementById("selN").textContent = fmt(list.length);
    document.getElementById("selCost").textContent = fmt(cost);
    document.getElementById("selStr").textContent = avgS + "/100";
    document.getElementById("selTraffic").textContent = fmt(avgT);
    const noPrice = list.length - priced.length;
    document.getElementById("selNoPrice").textContent = noPrice ? "(+" + fmt(noPrice) + " بسعر عند الطلب)" : "";
  }


  /* ===== شريط الفلاتر المختصر + الشيت السفلي ===== */
  function initFilterSheet(opts) {
    const panel = document.getElementById("filterPanel");
    const bar = document.getElementById("filterBar");
    if (!panel || !bar) return;
    const back = document.getElementById("filterBackdrop");
    const open = () => {
      panel.classList.add("open");
      if (back) back.classList.add("open");
      document.body.classList.add("sheet-open");
    };
    const close = () => {
      panel.classList.remove("open");
      if (back) back.classList.remove("open");
      document.body.classList.remove("sheet-open");
    };
    const b = document.getElementById("openFilters");
    if (b) b.addEventListener("click", open);
    const c = document.getElementById("closeFilters");
    if (c) c.addEventListener("click", close);
    const ap = document.getElementById("applyFilters");
    if (ap) ap.addEventListener("click", close);
    if (back) back.addEventListener("click", close);
    document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
    panel.addEventListener("change", e => {
      const t = e.target;
      if (t && t.matches && t.matches("select, input[type=checkbox], input[type=radio]")) close();
    });
    const clr = document.getElementById("clearFiltersBar");
    if (clr) clr.addEventListener("click", () => { if (opts && opts.onClear) opts.onClear(); close(); });
    return { open, close };
  }

  function filterSummary(parts) {
    const el = document.getElementById("filterSummary");
    if (!el) return;
    const clean = parts.filter(Boolean);
    el.textContent = clean.length ? clean.join(" · ") : "كل المواقع";
    el.title = el.textContent;
  }

  /* ===== محرر البيانات اليدوية ===== */
  let mdId = null;
  function ensureManualDlg() {
    let d = document.getElementById("manualDlg");
    if (d) return d;
    d = document.createElement("div");
    d.id = "manualDlg";
    d.className = "m-modal";
    d.hidden = true;
    d.innerHTML =
      '<div class="m-modal-card" role="dialog" aria-modal="true" aria-labelledby="mdTitle">' +
      '<div class="m-modal-head"><h3 id="mdTitle">بيانات يدوية</h3>' +
      '<button type="button" class="m-modal-x" id="mdClose" aria-label="إغلاق">✕</button></div>' +
      '<div class="m-modal-body"><p class="m-modal-sub" id="mdDom"></p>' +
      '<div class="m-grid" id="mdFields"></div>' +
      '<div class="m-modal-foot">' +
      '<button type="button" class="btn btn-ghost btn-sm" id="mdExport">صدّر التعديلات JSON</button>' +
      '<button type="button" class="btn btn-primary btn-sm" id="mdSave">حفظ</button>' +
      '</div>' +
      '<p class="m-note">الحفظ هنا على الجهاز ده بس (المتصفح) لحد ما تضغط «صدّر التعديلات JSON» وتحط الملف في الموقع — ساعتها البيانات تبقى ثابتة وبتظهر لأي حد يفتح الصفحة.</p>' +
      '</div></div>';
    document.body.appendChild(d);
    d.addEventListener("click", e => { if (e.target === d) closeManual(); });
    d.querySelector("#mdClose").addEventListener("click", closeManual);
    d.querySelector("#mdSave").addEventListener("click", saveManual);
    d.querySelector("#mdExport").addEventListener("click", exportManual);
    d.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches("input")) { e.preventDefault(); saveManual(); } });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !d.hidden) closeManual(); });
    return d;
  }
  function manualFields() {
    const f = [];
    if (FLAGS.manualAuthority) f.push(["dr", "DR", "number"], ["da", "DA", "number"]);
    if (FLAGS.linkMeta) f.push(["linkType", "نوع اللينك", "text"], ["days", "مدة النشر (أيام)", "number"]);
    f.push(["note", "ملاحظة", "text"]);
    return f;
  }
  function openManual(id, focusKey) {
    const s = SITES.find(x => x.id === id);
    if (!s) return;
    mdId = id;
    const d = ensureManualDlg();
    const m = s.manual || manualOf(s);
    d.querySelector("#mdDom").textContent = s.domain + " · " + s.id + " · " + s.category + " · " + s.country;
    d.querySelector("#mdFields").innerHTML = manualFields().map(([k, label, type]) =>
      '<label class="m-field"><span>' + label + '</span><input data-mk="' + k + '" type="' + type + '"' +
      (type === "number" ? ' inputmode="numeric" min="0"' : '') +
      ' value="' + (m[k] === null || m[k] === undefined ? "" : String(m[k]).replace(/"/g, "&quot;")) + '"></label>'
    ).join("");
    d.hidden = false;
    document.body.classList.add("m-modal-open");
    const t = focusKey ? d.querySelector('[data-mk="' + focusKey + '"]') : d.querySelector("[data-mk]");
    if (t) t.focus();
  }
  function closeManual() {
    const d = document.getElementById("manualDlg");
    if (d) d.hidden = true;
    document.body.classList.remove("m-modal-open");
    mdId = null;
  }
  function saveManual() {
    if (!mdId) return;
    const d = document.getElementById("manualDlg");
    const o = {};
    d.querySelectorAll("[data-mk]").forEach(inp => {
      const k = inp.dataset.mk;
      let v = inp.value.trim();
      if (inp.type === "number") v = v === "" ? "" : Number(v);
      o[k] = v;
    });
    const ed = mEdits();
    ed[mdId] = o;
    mStore(ed);
    const id = mdId;
    const s = SITES.find(x => x.id === id);
    if (s) s.manual = manualOf(s);
    closeManual();
    document.dispatchEvent(new CustomEvent("manual:change", { detail: { id } }));
    toast("اتحفظ على الجهاز ده — اصدّره JSON عشان يثبت للكل");
  }
  function exportManual() {
    const out = {};
    SITES.forEach(s => {
      const m = manualOf(s);
      const o = {};
      ["dr", "da", "linkType", "days", "note"].forEach(k => { if (m[k] !== "" && m[k] !== null && m[k] !== undefined) o[k] = m[k]; });
      if (Object.keys(o).length) out[s.id] = o;
    });
    download("manual.json", JSON.stringify(out, null, 2), "application/json");
    toast("اتصدّر manual.json — حطه مكان data/manual.json");
  }

  window.APP = { SITES, META, FLAGS, fmt, pct, pctH, egp, usd, normDomain, isDomainLike, toast, copyText, download,
    saved, sel, orderText, bulkOrderText, openWhatsApp, tierBadge, strengthBar, cardHTML, rowHTML, pickBox,
    buildTxt, buildCsv, bandOf, renderSelBar, initFilterSheet, filterSummary, CONFIG,
    manualOf, manualCols, manualCells, manualHeads, manualMetrics, applyFlagColumns, openManual };

  /* ===== أحداث عامة ===== */
  document.addEventListener("click", function (e) {
    const me = e.target.closest("[data-manual]");
    if (me) { openManual(me.dataset.manual, me.dataset.k); return; }
    const sv = e.target.closest(".js-save");
    if (sv) {
      const added = saved.toggle(sv.dataset.id);
      toast(added ? "اتحفظ في المحفوظات" : "اتشال من المحفوظات");
      return;
    }
    const od = e.target.closest(".js-order");
    if (od) {
      const s = SITES.find(x => x.id === od.dataset.id);
      if (s) openWhatsApp(orderText(s));
      return;
    }
    const sb = e.target.closest("[data-sel]");
    if (sb) {
      const act = sb.dataset.sel;
      const list = sel.sites();
      if (!list.length) return;
      if (act === "domains") copyText(list.map(s => s.domain).join("\n"), "تم نسخ " + list.length + " دومين");
      else if (act === "codes") copyText(list.map(s => s.id + "  " + s.domain).join("\n"), "تم نسخ " + list.length + " كود");
      else if (act === "txt") download("ox-selected-" + new Date().toISOString().slice(0, 10) + ".txt", buildTxt(list, { group: "category", title: "المواقع المحددة" }), "text/plain");
      else if (act === "csv") download("ox-selected-" + new Date().toISOString().slice(0, 10) + ".csv", buildCsv(list), "text/csv");
      else if (act === "fav") { saved.addMany(list.map(s => s.id)); toast("اتحفظوا في المفضلة (" + list.length + ")"); }
      else if (act === "clear") { sel.clear(); toast("اتمسح التحديد"); }
    }
  });

  document.addEventListener("change", function (e) {
    const cb = e.target.closest(".js-pick");
    if (!cb) return;
    sel.toggle(cb.dataset.id, cb.checked);
  });

  document.addEventListener("sel:change", function () {
    document.querySelectorAll(".js-pick").forEach(cb => { cb.checked = sel.has(cb.dataset.id); });
    document.querySelectorAll("[data-selcount]").forEach(n => { n.textContent = fmt(sel.count()); });
    document.querySelectorAll("[data-selbadge]").forEach(n => {
      n.textContent = fmt(sel.count());
      n.style.display = sel.count() ? "" : "none";
    });
    renderSelBar();
  });

  document.addEventListener("DOMContentLoaded", function () {
    applyFlagColumns();
    if (!document.getElementById("selBar")) ensureBar();
    renderSelBar();
  });
})();
