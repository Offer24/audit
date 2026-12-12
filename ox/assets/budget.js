/* ===== budget.js — تبويب الميزانية: تشكيلات + خطة شهرية ===== */
(function () {
  const { SITES, META, fmt, pct, pctH, egp, toast, copyText, download, strengthBar, tierBadge, CONFIG } = window.APP;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  const el = {
    amount: $("#amount"), cur: $("#cur"), country: $("#country"), category: $("#category"),
    minQ: $("#minq"), maxPrice: $("#maxprice"), minTraffic: $("#mintraffic"), days: $("#days"), par: $("#par"),
    go: $("#go"), out: $("#combos"), planOut: $("#planOut"), sumLine: $("#sumLine"),
    planBox: $("#planBox"), months: $("#months")
  };
  function fill(sel, items, all) { sel.innerHTML = '<option value="">' + all + "</option>" + items.map(v => '<option value="' + v + '">' + v + "</option>").join(""); }
  fill(el.country, META.countries, "كل الدول");
  fill(el.category, META.categories, "كل التخصصات");

  const rate = CONFIG.egpPerUsd;
  const FLAGS = window.OX_FLAGS || {};
  const toEGP = (v) => (el.cur.value === "USD" ? v * rate : v);

  function basePool() {
    const minQ = Number(el.minQ.value) || 0;
    const mp = el.maxPrice.value === "" ? null : Number(el.maxPrice.value);
    const mt = el.minTraffic && el.minTraffic.value !== "" ? Number(el.minTraffic.value) : null;
    return SITES.filter(s =>
      s.price !== null && s.price > 0 && s.strength >= minQ &&
      (!el.country.value || s.country === el.country.value) &&
      (!el.category.value || s.category === el.category.value) &&
      (mp === null || s.price <= mp) &&
      (mt === null || s.traffic >= mt)
    );
  }
  const valueOf = (s) => Math.pow(Math.max(1, s.strength), 1.35) / s.price * 1000;

  function greedy(cands, budget, maxCount, filter) {
    const arr = cands.filter(filter || (() => true)).sort((a, b) => valueOf(b) - valueOf(a));
    const picked = []; let spent = 0;
    for (const s of arr) {
      if (picked.length >= maxCount) break;
      if (spent + s.price <= budget && !picked.some(p => p.domain === s.domain)) { picked.push(s); spent += s.price; }
    }
    return { picked, spent };
  }

  function combo(title, sub, tag, picked, budget) {
    if (!picked || picked.length < 2) return null;
    const cost = picked.reduce((a, s) => a + s.price, 0);
    if (cost > budget) return null;
    const avgS = Math.round(picked.reduce((a, s) => a + s.strength, 0) / picked.length);
    const countries = Array.from(new Set(picked.map(s => s.country)));
    const cats = Array.from(new Set(picked.map(s => s.category)));
    const avgGcc = Math.round(picked.reduce((a, s) => a + s.gccPct, 0) / picked.length);
    const minT = Math.min(...picked.map(s => s.traffic));
    const avgT = Math.round(picked.reduce((a, s) => a + s.traffic, 0) / picked.length);
    const val = Math.round((picked.reduce((a, s) => a + s.strength, 0)) / (cost / 1000));
    return { title, sub, tag, picked, cost, avgS, avgGcc, minT, avgT, countries, cats, val };
  }

  function pickBest(cands, budget, count, filter) {
    const f = filter || (() => true);
    const g = greedy(cands.filter(f), budget, count);
    let spent = g.picked.reduce((a, x) => a + x.price, 0);
    for (let guard = 0; guard < 30; guard++) {
      let changed = false;
      for (let i = 0; i < g.picked.length; i++) {
        const cur = g.picked[i];
        const room = budget - spent;
        const better = cands.filter(f)
          .filter(x => x.strength > cur.strength && x.price <= cur.price + room && !g.picked.some(y => y.domain === x.domain))
          .sort((a, b) => b.strength - a.strength || a.price - b.price)[0];
        if (better) { spent += better.price - cur.price; g.picked[i] = better; changed = true; }
      }
      if (!changed) break;
    }
    return { picked: g.picked, spent };
  }

  function buildCombos(pool, budget) {
    const out = [];
    const strong = pool.filter(s => s.strength >= 70);
    const mid = pool.filter(s => s.strength >= 45 && s.strength < 70);
    const eco = pool.filter(s => s.strength >= 25 && s.strength < 45);

    /* 1) هرمي 3 مواقع: قوي + متوسط + اقتصادي، كل مستوى بياخد حصته وبيترقى لأفضل المتاح */
    (function () {
      const p = [];
      const g1 = pickBest(strong, budget * 0.6, 1);
      p.push(...g1.picked);
      const g2 = pickBest(mid, budget * 0.85, 1);
      p.push(...g2.picked.filter(x => !p.some(y => y.domain === x.domain)));
      const g3 = pickBest(eco, budget, 1);
      p.push(...g3.picked.filter(x => !p.some(y => y.domain === x.domain)));
      if (p.length < 3) {
        const rest = pickBest(pool, budget - p.reduce((a, x) => a + x.price, 0), 3 - p.length, x => !p.some(y => y.domain === x.domain));
        p.push(...rest.picked);
      }
      out.push(combo("تشكيلة هرمية · 3 مواقع", "موقع قوي للصفحة الأساسية + متوسط + اقتصادي للدعم", "الأكثر توازنًا", p.slice(0, 3), budget));
    })();

    /* 2) اقتصادية 5 مواقع */
    (function () {
      const cap = Math.max(1, Math.floor(budget / 5));
      const g = greedy(pool.filter(x => x.price <= cap), budget, 5);
      out.push(combo("تشكيلة اقتصادية · 5 مواقع", "أكبر عدد روابط بأقل تكلفة، مناسبة لبناء قاعدة روابط", "أكبر عدد", g.picked, budget));
    })();

    /* 3) توازن 4 مواقع (2 قوي + 2 متوسط) */
    (function () {
      const p = [];
      p.push(...pickBest(strong, budget * 0.55, 2).picked);
      p.push(...pickBest(mid, budget, 2, x => !p.some(y => y.domain === x.domain)).picked);
      if (p.length < 3) p.push(...pickBest(pool, budget, 4, x => !p.some(y => y.domain === x.domain)).picked);
      out.push(combo("توازن القوة · 4 مواقع", "موقعان بقوة عالية + موقعان متوسطان لتوزيع المخاطر", "قوة + تنويع", p.slice(0, 4), budget));
    })();

    /* 4) تركيز دولة */
    (function () {
      const byC = new Map();
      pool.forEach(x => { if (!byC.has(x.country)) byC.set(x.country, []); byC.get(x.country).push(x); });
      let best = null;
      byC.forEach((arr, c) => {
        if (arr.length < 2) return;
        const g = pickBest(arr, budget, 3);
        if (g.picked.length >= 2) {
          const score = g.picked.reduce((a, x) => a + x.strength, 0) / g.picked.length + (g.picked.length === 3 ? 5 : 0);
          if (!best || score > best.score) best = { c, g, score };
        }
      });
      if (best) out.push(combo("تركيز على دولة واحدة · " + best.c, "كل المواقع من " + best.c + " لاستهداف سوق واحد", "سوق واحد", best.g.picked, budget));
    })();

    /* 5) تركيز تخصص */
    (function () {
      const byK = new Map();
      pool.forEach(x => { if (!byK.has(x.category)) byK.set(x.category, []); byK.get(x.category).push(x); });
      let best = null;
      byK.forEach((arr, c) => {
        if (arr.length < 2) return;
        const g = pickBest(arr, budget, 3);
        if (g.picked.length >= 2) {
          const score = g.picked.reduce((a, x) => a + x.strength, 0) / g.picked.length + (g.picked.length === 3 ? 5 : 0);
          if (!best || score > best.score) best = { c, g, score };
        }
      });
      if (best) out.push(combo("تركيز على تخصص · " + best.c, "روابط من مواقع في نفس مجالك = ملاءمة موضوعية أعلى", "تخصص واحد", best.g.picked, budget));
    })();

    /* 5b) سعودي خالص */
    (function () {
      const arr = pool.filter(x => x.country === "السعودية");
      if (arr.length >= 2) {
        const g = pickBest(arr, budget, 3);
        out.push(combo("سعودي خالص · " + g.picked.length + " مواقع", "كل المواقع بأعلى نسبة زيارات من السعودية", "السعودية", g.picked, budget));
      }
    })();

    /* 6) أقصى قوة */
    (function () {
      const g = pickBest(pool, budget, 3);
      out.push(combo("أقصى قوة · 3 مواقع", "أقوى 3 مواقع ممكنة داخل الميزانية، بأقل عدد روابط", "أقوى روابط", g.picked, budget));
    })();

    /* 7) خليجي أولًا */
    (function () {
      const arr = pool.filter(x => x.gccPct >= 60);
      const g = pickBest(arr, budget, 4, x => x.gccPct >= 60);
      out.push(combo("جمهور خليجي · حتى 4 مواقع", "مواقع 60%+ من زوارها من الخليج", "استهداف خليجي", g.picked, budget));
    })();

    /* 8) أفضل قيمة */
    (function () {
      const g = pickBest(pool, budget, 6);
      out.push(combo("أفضل قيمة مقابل السعر · حتى 6 مواقع", "أعلى نقاط قوة لكل 1,000 ج.م", "أفضل سعر/قيمة", g.picked, budget));
    })();

    /* فلترة وتوحيد وترتيب */
    const seen = new Set();
    const clean = [];
    out.filter(Boolean).forEach(c => {
      const key = c.picked.map(s => s.id).sort().join("|");
      if (seen.has(key)) return;
      seen.add(key); clean.push(c);
    });
    clean.sort((a, b) => b.val - a.val);
    /* تنويع: بحد أقصى تشكيلتين متشابهتين في الترتيب */
    const picked = []; const perTag = {};
    clean.forEach(c => {
      if (picked.length >= 9) return;
      perTag[c.tag] = (perTag[c.tag] || 0) + 1;
      if (perTag[c.tag] <= 2) picked.push(c);
    });
    return picked;
  }

  function durationDays(count) {
    const d = Number(el.days.value) || 10;
    const par = Math.max(1, Number(el.par.value) || 2);
    return Math.ceil(count / par) * d;
  }

  /* ===== جدول النشر الافتراضي (ورا OX_FLAGS.publishSchedule) ===== */
  function arDate(d) {
    try { return d.toLocaleDateString("ar-EG", { day: "numeric", month: "long" }); }
    catch (e) { return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }); }
  }
  function weekRange(i) {
    const d = Number(el.days.value) || 10;
    const st = new Date(); st.setHours(0, 0, 0, 0); st.setDate(st.getDate() + i * d);
    const en = new Date(st); en.setDate(en.getDate() + d - 1);
    return arDate(st) + " – " + arDate(en);
  }
  function renderSchedNote() {
    const n = $("#schedNote");
    if (!n) return;
    if (!FLAGS.publishSchedule) { n.hidden = true; n.innerHTML = ""; return; }
    const d = Number(el.days.value) || 10;
    const par = Math.max(1, Number(el.par.value) || 2);
    n.hidden = false;
    n.innerHTML = 'جدول النشر الافتراضي: <b>' + d + ' يوم</b> للموقع الواحد و<b>' + par + ' مواقع بالتوازي</b> — ' +
      'المدة التقديرية = (عدد المواقع ÷ ' + par + ') × ' + d + ' يوم، وبداية كل أسبوع في الخطة متحسوبة على الأساس ده.';
  }

  /* ===== قسم الموردين (ورا OX_FLAGS.suppliers + CONFIG.suppliers) ===== */
  function renderSuppliers() {
    const box = $("#suppliersBox");
    if (!box) return;
    const list = (CONFIG.suppliers || []).filter(x => x && x.phone);
    if (!FLAGS.suppliers || !list.length) { box.hidden = true; box.innerHTML = ""; return; }
    box.hidden = false;
    box.innerHTML = '<div class="wrap"><div class="section-head"><h2>موردين وقروبات واتساب</h2></div>' +
      '<div class="sup-grid">' + list.map(x => {
        const ph = String(x.phone).replace(/[^0-9]/g, "");
        return '<a class="sup-card" href="https://wa.me/' + ph + '" target="_blank" rel="noopener">' +
          '<b>' + x.name + '</b>' + (x.note ? '<span>' + x.note + '</span>' : '') +
          '<em class="ltr">+' + ph + '</em></a>';
      }).join("") + '</div></div>';
  }

  function sortCombos(list, mode) {    const a = list.slice();
    if (mode === "strength") a.sort((x, y) => (y.avgS * y.picked.length) - (x.avgS * x.picked.length) || x.cost - y.cost);
    else if (mode === "cost") a.sort((x, y) => x.cost - y.cost);
    else if (mode === "count") a.sort((x, y) => y.picked.length - x.picked.length || x.cost - y.cost);
    else a.sort((x, y) => y.val - x.val);
    return a;
  }

  function siteCard(s, weekLabel) {
    return '<div class="site-card">' +
      '<div class="sc-top">' +
      '<span class="sc-dom ltr">' + s.domain + '</span>' +
      tierBadge(s) +
      (weekLabel ? '<span class="batch-tag">' + weekLabel + '</span>' : '') +
      '<span class="sc-price">' + fmt(s.price) + ' ج.م</span>' +
      '</div>' +
      '<div class="sc-grid">' +
      '<span><b>التخصص</b>' + s.category + '</span>' +
      '<span><b>الدولة</b>' + s.country + (s.countryPct ? ' · ' + pctH(s.countryPct) : '') + '</span>' +
      '<span><b>نسبة الخليج</b>' + pctH(s.gccPct) + '</span>' +
      '<span><b>الترافيك</b><span class="num ltr">' + fmt(s.traffic) + '</span> /شهر</span>' +
      '<span><b>القوة</b><span class="num">' + s.strength + '/100</span><i class="sc-note">مش DR</i></span>' +
      '<span><b>الكود</b><span class="ltr">' + s.id + '</span></span>' +
      '</div></div>';
  }

  function comboHTML(c, budget) {
    const left = budget - c.cost;
    return '<article class="combo">' +
      '<div class="combo-head"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start">' +
      '<div><h3>' + c.title + '</h3><div class="sub">' + c.sub + '</div></div>' +
      '<span class="badge badge-mid">' + c.tag + '</span></div></div>' +
      '<div class="combo-stats">' +
      '<div class="metric"><span class="k">التكلفة الإجمالية</span><span class="v">' + fmt(c.cost) + ' ج.م</span></div>' +
      '<div class="metric"><span class="k">عدد المواقع</span><span class="v num">' + c.picked.length + '</span></div>' +
      '<div class="metric"><span class="k">متوسط مؤشر القوة</span><span class="v num">' + c.avgS + '/100</span></div>' +
      '<div class="metric"><span class="k">متوسط نسبة الخليج</span><span class="v num">' + c.avgGcc + '%</span></div>' +
      '<div class="metric"><span class="k">الدول</span><span class="v" style="font-size:12px">' + c.countries.join(" · ") + '</span></div>' +
      '<div class="metric"><span class="k">التخصصات</span><span class="v" style="font-size:12px">' + c.cats.join(" · ") + '</span></div>' +
      '<div class="metric"><span class="k">متوسط الترافيك</span><span class="v num">' + fmt(c.avgT) + '</span></div>' +
      '<div class="metric"><span class="k">أقل ترافيك في التشكيلة</span><span class="v num">' + fmt(c.minT) + '</span></div>' +
      '<div class="metric"><span class="k">استخدام الميزانية</span><span class="v num">' + Math.round((c.cost / budget) * 100) + '%</span></div>' +
      '<div class="metric"><span class="k">مدة تقديرية</span><span class="v num">' + durationDays(c.picked.length) + ' يوم</span></div>' +
      '</div>' +
      '<div class="combo-sites">' + c.picked.map(s => siteCard(s)).join("") + '</div>' +
      '<div class="combo-foot">' +
      '<div class="combo-total">' + fmt(c.cost) + ' ج.م <small style="font-weight:700;color:#64748b">· متبقي ' + fmt(left) + ' ج.م</small></div>' +
      '<div style="margin-inline-start:auto;display:flex;gap:6px;flex-wrap:wrap">' +
      '<span class="badge badge-weak">مدة تقديرية ' + durationDays(c.picked.length) + ' يوم</span>' +
      '<button class="btn btn-ghost btn-sm js-copycombo" data-k="' + encodeURIComponent(c.picked.map(s => s.domain).join(",")) + '">نسخ القائمة</button>' +
      '<button class="btn btn-primary btn-sm js-usecombo" data-k="' + encodeURIComponent(c.picked.map(s => s.domain).join(",")) + '">اعتمدها للخطة</button>' +
      '</div></div></article>';
  }

  let LAST = { budget: 0, combos: [], pool: [] };

  function run() {
    const raw = Number(el.amount.value);
    if (!raw || raw <= 0) { toast("اكتب ميزانية أكبر من صفر"); el.amount.focus(); return; }
    const budget = toEGP(raw);
    const pool = basePool();
    if (pool.length < 3) {
      el.out.innerHTML = '<div class="note">مفيش مواقع كفاية بالفلتر الحالي (المواقع المتاحة بعد الفلتر: ' + pool.length + '). وسّع الفلتر أو قلل الحد الأدنى للجودة.</div>';
      el.planBox.style.display = "none";
      return;
    }
    const combos = buildCombos(pool, budget);
    LAST = { budget, combos, pool };
    if (!combos.length) {
      el.out.innerHTML = '<div class="note">الميزانية صغيرة على تشكيلة من موقعين بالفلتر الحالي. أقل سعر في الفلتر: ' +
        fmt(Math.min(...pool.map(s => s.price))) + ' ج.م — جرّب ميزانية أعلى أو وسّع الفلتر.</div>';
      el.planBox.style.display = "none";
      return;
    }
    const sortMode = ($("#comboSort") || {}).value || "value";
    el.out.innerHTML = sortCombos(combos, sortMode).map(c => comboHTML(c, budget)).join("");
    const inBudget = combos.filter(c => c.cost <= budget).length;
    el.sumLine.innerHTML = 'الميزانية: <b>' + fmt(budget) + ' ج.م</b> (≈ $' + (Math.round(budget / rate * 10) / 10).toFixed(1) + ') — ' +
      'عدد المواقع المؤهلة: <b>' + fmt(pool.length) + '</b> — التشكيلات المقترحة: <b>' + combos.length + '</b>' +
      ' — أقل ترافيك: <b>' + (el.minTraffic && el.minTraffic.value !== "" ? fmt(Number(el.minTraffic.value)) + '+' : "بدون حد") + '</b>';
    el.planBox.style.display = "";
    renderSchedNote();
    buildPlan(budget, pool);
  }

  /* ===== الخطة الشهرية ===== */
  function buildPlan(budget, pool) {
    const months = Math.max(1, Math.min(6, Number(el.months.value) || 3));
    const used = new Set();
    const rows = [];
    const strategies = ["هرمية (قوي + متوسط + اقتصادي)", "تركيز على تخصص", "تركيز على دولة / خليجي", "أفضل قيمة", "توازن القوة", "اقتصادية"];
    for (let m = 1; m <= months; m++) {
      const avail = pool.filter(s => !used.has(s.domain));
      if (!avail.length) { rows.push({ m, empty: true }); break; }
      const cs = buildCombos(avail, budget);
      let chosen = cs[0];
      /* اختيار استراتيجية مختلفة كل شهر */
      if (m === 1) chosen = cs.find(c => c.tag === "أقوى روابط") || chosen;
      if (m === 2) chosen = cs.find(c => c.tag === "تخصص واحد") || chosen;
      if (m === 3) chosen = cs.find(c => c.tag === "سوق واحد" || c.tag === "استهداف خليجي") || chosen;
      if (m >= 4) chosen = cs.find(c => c.tag === "أفضل سعر/قيمة") || chosen;
      if (!chosen) { rows.push({ m, empty: true }); break; }
      chosen.picked.forEach(s => used.add(s.domain));
      rows.push({ m, combo: chosen, strategy: strategies[m - 1] || "تنويع" });
    }
    const totalLinks = rows.reduce((a, r) => a + (r.combo ? r.combo.picked.length : 0), 0);
    const totalCost = rows.reduce((a, r) => a + (r.combo ? r.combo.cost : 0), 0);

    const monthCards = rows.map(r => {
      if (!r.combo) return '<div class="month-card"><div class="mc-head"><h3>الشهر ' + r.m + '</h3></div><p>المواقع المؤهلة خلصت. وسّع الفلتر (دولة/تخصص) أو قلل الحد الأدنى للجودة.</p></div>';
      const c = r.combo;
      const avgT = Math.round(c.picked.reduce((a, s) => a + s.traffic, 0) / c.picked.length);
      const weeks = [[], [], [], []];
      c.picked.forEach((s, i) => weeks[i % 4].push(s));
      return '<div class="month-card">' +
        '<div class="mc-head">' +
        '<div><h3>الشهر ' + r.m + '</h3><div class="mc-strategy">الاستراتيجية: ' + r.strategy + '</div></div>' +
        '<div class="mc-cost">' + fmt(c.cost) + ' ج.م</div>' +
        '</div>' +
        '<div class="mc-sum">' +
        '<span>التكلفة <b>' + fmt(c.cost) + ' ج.م</b></span>' +
        '<span>عدد الروابط <b>' + c.picked.length + '</b></span>' +
        '<span>متوسط القوة <b>' + c.avgS + '/100</b></span>' +
        '<span>متوسط الترافيك <b class="num">' + fmt(avgT) + '</b></span>' +
        '<span>متوسط الخليج <b>' + c.avgGcc + '%</b></span>' +
        '<span>الدول <b>' + c.countries.join(" · ") + '</b></span>' +
        '</div>' +
        '<div class="weeks">' + weeks.map((w, i) => w.length ?
          '<div class="week-block"><div class="week-head">أسبوع ' + (i + 1) +
          (FLAGS.publishSchedule ? '<i class="wk-date">' + weekRange(i) + '</i>' : '') +
          '<span>' + fmt(w.reduce((a, s) => a + s.price, 0)) + ' ج.م</span></div>' +
          w.map(s => siteCard(s)).join("") + '</div>' : '').join("") + '</div>' +
        '</div>';
    }).join("");

    el.planOut.innerHTML =
      '<div class="grid-2" style="margin-bottom:12px">' +
      '<div class="tile"><h3>إجمالي ' + months + ' شهور</h3><p><b>' + totalLinks + '</b> رابط · <b>' + fmt(totalCost) + ' ج.م</b> · متوسط ' + Math.round(totalLinks / months) + ' رابط في الشهر</p></div>' +
      '<div class="tile"><h3>قاعدة عدم التكرار</h3><p>الخطة تستبعد أي دومين اتستخدم في شهر سابق، فكل شهر بيبني على روابط جديدة مش تكرار.</p></div>' +
      '</div>' + monthCards;

    el.planBox.dataset.plan = JSON.stringify(rows.map(r => r.combo ? { m: r.m, cost: r.combo.cost, sites: r.combo.picked.map(s => s.domain) } : { m: r.m }));

    function planText(sep) {
      const L = ["OX — خطة جيست بوست شهرية — " + CONFIG.brand, "الميزانية الشهرية: " + fmt(budget) + " ج.م", ""];
      rows.filter(r => r.combo).forEach(r => {
        const c = r.combo;
        const avgT = Math.round(c.picked.reduce((a, s) => a + s.traffic, 0) / c.picked.length);
        L.push("الشهر " + r.m + " — " + r.strategy);
        L.push("  التكلفة: " + fmt(c.cost) + " ج.م · عدد الروابط: " + c.picked.length + " · متوسط القوة: " + c.avgS + "/100 · متوسط الترافيك: " + fmt(avgT) + " · الدول: " + c.countries.join(" · "));
        const weeks = [[], [], [], []];
        c.picked.forEach((s, i) => weeks[i % 4].push(s));
        weeks.forEach((w, i) => {
          if (!w.length) return;
          L.push("  أسبوع " + (i + 1) + ":");
          w.forEach(s => L.push("    - " + s.domain + " (" + s.id + ") — " + s.category + " — " + s.country + " — خليج " + pct(s.gccPct) + " — ترافيك " + fmt(s.traffic) + "/شهر — قوة " + s.strength + "/100 (مش DR) — " + fmt(s.price) + " ج.م"));
        });
        L.push("");
      });
      L.push("ملاحظة: مؤشر القوة تقديري محسوب من الترافيك ونسبة الخليج وليس DR/DA. الأسعار والتوافر يتأكدوا قبل أي طلب.");
      return L.join(sep);
    }

    const btn = $("#planCopy");
    if (btn) btn.onclick = () => copyText(planText("\n"), "تم نسخ الخطة الشهرية بالتفاصيل");
    const dl = $("#planDl");
    if (dl) dl.onclick = () => { download("ox-monthly-plan.txt", planText("\r\n")); };
  }

  /* أحداث */
  el.go.addEventListener("click", run);
  const csSel = $("#comboSort");
  if (csSel) csSel.addEventListener("change", () => { if (LAST.combos.length) el.out.innerHTML = sortCombos(LAST.combos, csSel.value).map(c => comboHTML(c, LAST.budget)).join(""); });
  el.amount.addEventListener("keydown", e => { if (e.key === "Enter") run(); });
  el.months.addEventListener("change", () => { if (LAST.budget) buildPlan(LAST.budget, LAST.pool); });
  [el.days, el.par].forEach(n => n.addEventListener("change", () => { if (LAST.budget) run(); }));
  if (el.minTraffic) el.minTraffic.addEventListener("change", () => { if (Number(el.amount.value)) run(); });
  document.addEventListener("click", e => {
    const b = e.target.closest(".js-copycombo, .js-usecombo");
    if (!b) return;
    const domains = decodeURIComponent(b.dataset.k).split(",");
    const sites = SITES.filter(s => domains.includes(s.domain));
    if (b.classList.contains("js-copycombo")) {
      copyText(sites.map(s => s.domain + " — " + fmt(s.price) + " ج.م — " + s.id).join("\n"), "تم نسخ قائمة التشكيلة");
      return;
    }
    $("#planBox").scrollIntoView({ behavior: "smooth", block: "start" });
    toast("التشكيلة اتحددت — شوف الخطة الشهرية تحت");
  });
  $$(".preset").forEach(p => p.addEventListener("click", () => { el.amount.value = p.dataset.v; el.cur.value = "EGP"; run(); }));

  window.APP.renderSuppliers = renderSuppliers;

  /* تشغيل تلقائي بميزانية 60 دولار (خطة ديسمبر) */
  renderSuppliers();
  el.amount.value = 3267;
  run();
})();
