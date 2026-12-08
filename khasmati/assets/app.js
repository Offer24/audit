/* app.js — تفاعل الموقع: بحث الأكواد (عربي/إنجليزي + تصحيح إملائي + اقتراحات)، النسخ، التبويبات، البحث في الويب */
(function () {
  'use strict';
  var DATA_URL = window.KH_DATA || 'data/coupons.json';
  var WEB = window.KH_WEB_SEARCH || {};
  var CSE = window.KH_CSE || {};
  var DATA = null, loading = null, INDEX = null;

  /* ---------------- تطبيع عربي ---------------- */
  var AR_DIGITS = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };
  function norm(s) {
    return (s || '').toString().toLowerCase()
      .replace(/[٠-٩]/g, function (d) { return AR_DIGITS[d]; })
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[^\w\u0621-\u064A0-9.\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function tokens(q) { return norm(q).split(' ').filter(function (t) { return t.length > 0; }); }

  /* ---------------- تحميل + فهرسة ---------------- */
  function load() {
    if (DATA) return Promise.resolve(DATA);
    if (loading) return loading;
    loading = fetch(DATA_URL).then(function (r) { return r.json(); }).then(function (d) {
      DATA = d; INDEX = buildIndex(d); return d;
    }).catch(function () { DATA = { stores: [], coupons: [], products: [] }; INDEX = buildIndex(DATA); return DATA; });
    return loading;
  }

  function buildIndex(d) {
    var vocab = Object.create(null);
    var items = [];
    function push(kind, rec, text) {
      var t = norm(text);
      items.push({ kind: kind, rec: rec, text: ' ' + t + ' ', words: t.split(' ') });
      t.split(' ').forEach(function (w) { if (w.length > 2) vocab[w] = 1; });
    }
    d.stores.forEach(function (s) { push('store', s, s.name + ' ' + s.en + ' ' + s.catName); });
    d.products.forEach(function (p) { push('product', p, p.s || (p.nm + ' ' + p.b + ' ' + p.cn)); });
    d.coupons.forEach(function (c) { push('coupon', c, c.s || (c.t + ' ' + c.c + ' ' + c.sn)); });
    return { items: items, vocab: Object.keys(vocab) };
  }

  /* ---------------- مسافة التحرير ---------------- */
  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur[0] = i;
      var best = cur[0];
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < best) best = cur[j];
      }
      if (best > max) return max + 1;
      prev = cur.slice();
    }
    return prev[b.length];
  }

  function fuzzy(token, vocab) {
    var max = token.length >= 7 ? 2 : token.length >= 4 ? 1 : 0;
    if (!max) return null;
    var best = null, bestD = max + 1;
    for (var i = 0; i < vocab.length; i++) {
      var w = vocab[i];
      if (Math.abs(w.length - token.length) > max) continue;
      if (w[0] !== token[0] && w[0] !== token[1]) continue;
      var d = lev(token, w, max);
      if (d < bestD) { bestD = d; best = w; if (d === 1) break; }
    }
    return bestD <= max ? best : null;
  }

  /* ---------------- البحث ---------------- */
  function search(q) {
    var tk = tokens(q);
    if (!tk.length) return null;
    var corrected = [];
    var resolved = tk.map(function (t) {
      if (t.length < 3) return { t: t, w: 3 };
      var hitExact = INDEX.items.some(function (it) { return it.text.indexOf(t) > -1; });
      if (hitExact) return { t: t, w: 3 };
      var f = fuzzy(t, INDEX.vocab);
      if (f) { corrected.push([t, f]); return { t: f, w: 1 }; }
      return { t: t, w: 3 };
    });
    var res = { store: [], product: [], coupon: [], corrected: corrected };
    INDEX.items.forEach(function (it) {
      var score = 0, ok = true;
      for (var i = 0; i < resolved.length; i++) {
        var r = resolved[i];
        var at = it.text.indexOf(r.t);
        if (at === -1) { ok = false; break; }
        var boundary = it.text[at - 1] === ' ' || it.text[at + r.t.length] === ' ';
        score += (r.w === 1 ? 1 : boundary ? 3 : 2);
      }
      if (!ok) return;
      if (it.kind === 'store') res.store.push({ rec: it.rec, score: score + 2 });
      else if (it.kind === 'product') res.product.push({ rec: it.rec, score: score });
      else res.coupon.push({ rec: it.rec, score: score });
    });
    ['store', 'product', 'coupon'].forEach(function (k) {
      res[k].sort(function (a, b) { return b.score - a.score; });
      res[k] = res[k].map(function (x) { return x.rec; });
    });
    return res;
  }

  /* ---------------- رسم البطاقات ---------------- */
  function logo(o, cls) {
    return '<span class="slogo ' + (cls || '') + '" style="background:' + o.bg + ';color:' + o.fg + '">' + o.letter + '</span>';
  }
  function couponCard(c) {
    return '<article class="coupon list">' +
      '<div class="coupon-stub"><span class="v">' + c.d + '</span><span class="u">' + c.u + '</span></div>' +
      '<div class="coupon-body">' +
        '<div class="coupon-top">' + logo({ bg: c.bgc, fg: c.fgc, letter: c.l }, 'sm') +
          '<a class="nm" href="../stores/' + c.st + '/">' + c.sn + '</a>' +
          (c.v ? '<span class="verified" style="margin-inline-start:auto">من المصدر</span>' : '<span class="pill tiny" style="margin-inline-start:auto">' + c.tl + '</span>') +
        '</div>' +
        '<h3><a href="../coupons/' + c.sl + '/">' + c.t + '</a></h3>' +
        '<div class="coupon-meta"><span class="i">ينتهي ' + c.e + '</span><span class="i">استُخدم ' + c.u2 + ' مرة</span></div>' +
        '<div class="code-row"><button class="code" data-copy="' + c.c + '">' + c.c + '</button>' +
        '<button class="btn btn-amber" data-copy="' + c.c + '">نسخ الكود</button></div>' +
      '</div></article>';
  }
  function productCard(p) {
    return '<article class="pcard"><a href="../products/' + p.sl + '/"><div class="ph"><span class="tagp pill pill-amber tiny">' + p.n2 + ' متاجر</span><span class="shape"></span></div></a>' +
      '<div class="pb"><h4><a href="../products/' + p.sl + '/">' + p.nm + '</a></h4>' +
      '<div class="price"><b>' + p.f.toLocaleString('en-US') + ' ر.س</b><s>' + p.w.toLocaleString('en-US') + ' ر.س</s></div>' +
      '<div class="stores"><span>أفضل سعر لدى ' + p.bs + '</span></div></div></article>';
  }
  function storeTile(s) {
    return '<a class="tile" href="../stores/' + s.id + '/">' + logo(s) +
      '<div><b>' + s.name + '</b><span>' + (s.catName === 'كل الفئات' ? 'متجر شامل' : s.catName) + ' • ' + s.n + ' كوبونًا</span></div>' +
      '<span class="arrow"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m14 6-6 6 6 6"/></svg></span></a>';
  }
  function section(kicker, title, html, more) {
    return '<div class="sec-head" style="margin-top:26px"><div><div class="k">' + kicker + '</div><h2>' + title + '</h2></div>' +
      (more ? '<a class="more" href="' + more + '">شاهد الكل ←</a>' : '') + '</div>' + html;
  }

  function render(q) {
    var box = document.getElementById('results');
    if (!box) return;
    load().then(function (d) {
      if (!tokens(q).length) {
        var top = d.coupons.filter(function (c) { return c.v; }).slice(0, 6);
        box.innerHTML = section('أحدث الأكواد', 'أكواد منشورة في مصادرها', '<div class="grid g3">' + top.map(couponCard).join('') + '</div>', '../coupons/') +
          section('المتاجر', 'متاجر نغطيها', '<div class="grid g4">' + d.stores.slice(0, 8).map(storeTile).join('') + '</div>', '../stores/');
        return;
      }
      var r = search(q);
      var head = '<div class="sbar"><div class="count">نتائج «<b>' + esc(q) + '</b>»: ' +
        r.coupon.length + ' كوبونًا' + (r.product.length ? ' • ' + r.product.length + ' منتجًا' : '') + ' • ' + r.store.length + ' متجرًا</div></div>';
      if (r.corrected.length) {
        head += '<div class="typo-note">تم البحث أيضًا عن: ' + r.corrected.map(function (p) {
          return '<a href="?q=' + encodeURIComponent(p[1]) + '">' + esc(p[1]) + '</a>';
        }).join('، ') + ' <span class="muted tiny">(تصحيح إملائي تلقائي)</span></div>';
      }
      if (!r.coupon.length && !r.product.length && !r.store.length) {
        box.innerHTML = head + '<div class="empty"><b>لا نتائج مطابقة</b><p>جرّب كلمة أقصر، أو بالإنجليزي (iphone, perfume, shoes)، أو تصفح <a href="../stores/" style="color:var(--brand);font-weight:700">فهرس المتاجر</a>.</p>' +
          '<div class="chips" style="justify-content:center;margin-top:14px"><a class="chip" href="?q=نون">نون</a><a class="chip" href="?q=ايفون">آيفون</a><a class="chip" href="?q=عطر">عطر</a><a class="chip" href="?q=256">256 جيجا</a></div></div>';
        return;
      }
      var html = head;
      if (r.store.length) html += section('متاجر', 'متاجر مطابقة', '<div class="grid g4">' + r.store.slice(0, 4).map(storeTile).join('') + '</div>');
      if (r.product.length) html += section('منتجات', r.product.length + ' منتجًا مطابقًا', '<div class="grid g4">' + r.product.slice(0, 8).map(productCard).join('') + '</div>');
      if (r.coupon.length) html += section('أكواد', r.coupon.length + ' كوبونًا مطابقًا', '<div class="grid g2">' + r.coupon.slice(0, 12).map(couponCard).join('') + '</div>');
      box.innerHTML = html;
    });
  }

  function esc(s) { return (s || '').replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

  /* ---------------- الاقتراحات أثناء الكتابة ---------------- */
  function suggestions(q) {
    var tk = tokens(q);
    if (!tk.length) return [];
    var last = tk[tk.length - 1];
    var out = [], seen = {};
    function add(label, sub, href) {
      var k = label;
      if (seen[k]) return;
      seen[k] = 1;
      out.push({ label: label, sub: sub, href: href });
    }
    load().then(function (d) {
      d.stores.forEach(function (s) {
        if (out.length >= 4) return;
        if (norm(s.name).indexOf(last) > -1 || s.en.indexOf(last) > -1) add(s.name, 'متجر • ' + s.n + ' كوبون', '?q=' + encodeURIComponent(s.name));
      });
      d.products.forEach(function (p) {
        if (out.length >= 7) return;
        if (norm(p.nm).indexOf(last) > -1 || (p.s && p.s.indexOf(last) > -1)) add(p.nm, 'منتج • ' + p.bs, '?q=' + encodeURIComponent(p.nm));
      });
      renderSuggest(out);
    });
    return out;
  }
  var sIndex = -1;
  function renderSuggest(list) {
    var box = document.getElementById('suggest');
    if (!box) return;
    if (!list.length) { box.hidden = true; box.innerHTML = ''; return; }
    sIndex = -1;
    box.innerHTML = list.map(function (s, i) {
      return '<a class="sug" data-i="' + i + '" href="' + s.href + '"><b>' + esc(s.label) + '</b><span>' + esc(s.sub) + '</span></a>';
    }).join('');
    box.hidden = false;
  }

  /* ---------------- النسخ ---------------- */
  function toast(msg) {
    var t = document.createElement('div');
    t.className = 'toast'; t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('show'); }, 10);
    setTimeout(function () { t.classList.remove('show'); setTimeout(function () { t.remove(); }, 260); }, 1900);
  }
  function copy(text, btn) {
    var done = function () {
      toast('تم نسخ الكود ' + text);
      if (btn) { var old = btn.innerHTML; btn.innerHTML = 'تم النسخ ✓'; setTimeout(function () { btn.innerHTML = old; }, 1600); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { fallback(text, done); });
    else fallback(text, done);
  }
  function fallback(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { toast('انسخ الكود يدويًا: ' + text); }
    ta.remove();
  }

  /* ---------------- البحث في الويب ---------------- */
  function cseReady() { return !!(CSE.enabled && CSE.cx); }

  function webConfigured() {
    if (cseReady()) return true;
    var p = WEB.provider || 'google';
    if (p === 'brave') return !!(WEB.brave && WEB.brave.key && WEB.brave.endpoint);
    return !!(WEB.google && WEB.google.cx && WEB.google.key);
  }

  /* محرك بحث جوجل المخصص (Element — بدون مفتاح API) */
  function cseElement() {
    try {
      return (window.google && google.search && google.search.cse && google.search.cse.element)
        ? google.search.cse.element.getElement('khasmati') : null;
    } catch (e) { return null; }
  }

  function mountCSE() {
    var host = document.getElementById('cse-slot');
    if (!host || !cseReady()) return;
    if (document.getElementById('cse-js')) return;
    var s = document.createElement('script');
    s.id = 'cse-js';
    s.async = true;
    s.src = 'https://cse.google.com/cse.js?cx=' + encodeURIComponent(CSE.cx) + (CSE.hl ? '&hl=' + CSE.hl : '');
    document.head.appendChild(s);
  }

  function cseQueryParam() {
    var m = location.search.match(/[?&]wq=([^&]*)/);
    return m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : '';
  }

  var ENGINES = {
    google: 'https://www.google.com/search?q=',
    bing: 'https://www.bing.com/search?q=',
    duckduckgo: 'https://duckduckgo.com/?q=',
    mojeek: 'https://www.mojeek.com/search?q='
  };
  function engineQuery() {
    var i = document.querySelector('.hero-search input[name="q"]') || document.querySelector('input[name="q"]');
    return (i && i.value.trim()) || new URLSearchParams(location.search).get('q') || '';
  }
  function wireEngines() {
    var links = document.querySelectorAll('.engine[data-eng]');
    if (!links.length) return;
    function update() {
      var q = engineQuery();
      Array.prototype.forEach.call(links, function (a) {
        var base = ENGINES[a.getAttribute('data-eng')];
        if (q) { a.href = base + encodeURIComponent(q); a.classList.remove('off'); a.removeAttribute('aria-disabled'); }
        else { a.href = '#'; a.classList.add('off'); a.setAttribute('aria-disabled', 'true'); }
      });
      var note = document.getElementById('eng-note');
      if (note) note.textContent = q ? ('هيفتح نتيجة «' + q + '» في تاب جديد.') : 'لو الخانة فاضية، اكتب كلمة البحث في الأعلى الأول.';
    }
    update();
    var input = document.querySelector('.hero-search input[name="q"]') || document.querySelector('input[name="q"]');
    if (input) input.addEventListener('input', update);
    Array.prototype.forEach.call(links, function (a) {
      a.addEventListener('click', function (e) {
        if (!engineQuery()) { e.preventDefault(); toast('اكتب كلمة البحث الأول'); }
      });
    });
  }

  function webPanel() {
    var host = document.getElementById('cse-slot');
    if (!host) return;
    if (!host) return;
    if (!webConfigured()) {
      host.innerHTML = '<div class="web-locked">' +
        '<div class="wl-ic"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/></svg></div>' +
        '<b>البحث في الويب قيد التجهيز</b>' +
        '<p>إحنا بنربط محرك بحث جوجل المخصص بالموقع دلوقتي، والتبويب ده هيشتغل أول ما الربط يخلص. لحد ساعتها، كل الأكواد المنشورة في المصادر موجودة في تبويب «الأكواد» وبتشتغل بالعربي والإنجليزي.</p>' +
        '<div class="row gap10" style="justify-content:center;flex-wrap:wrap;margin-top:6px">' +
        '<button class="btn btn-primary" data-goto="codes">ابحث في الأكواد الآن</button>' +
        '<a class="btn btn-ghost" href="../stores/">فهرس المتاجر</a></div>' +
        '</div>';
      return;
    }
    var p = WEB.provider || 'google';
    var onCSE = cseReady();
    host.innerHTML = '<form class="web-form" id="web-form"><div class="field">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
      '<input name="wq" placeholder="ابحث في الويب (جوجل)…" autocomplete="off"></div>' +
      '<button class="btn btn-primary" type="submit">ابحث</button></form>' +
      '<div class="web-note" id="cse-note">' + (onCSE
        ? 'النتائج من Google Programmable Search جوه الصفحة، ومحصورة في مواقع المتاجر اللي عندنا (مش الويب كله — جوجل أوقفت البحث الشامل للمحركات الجديدة). العلامة والإعلانات (إن وجدت) تخص جوجل.'
        : 'النتائج من ' + (p === 'brave' ? 'Brave Search' : 'Google Programmable Search') + ' داخل قائمة مواقع مختارة.') +
      '</div>' +
      '<div id="web-results"></div>';
    if (onCSE) {
      host.className = 'gcse-searchresults-only';
      host.setAttribute('data-queryParameterName', 'wq');
      host.setAttribute('data-gname', 'khasmati');
      mountCSE();
    }
    document.getElementById('web-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var q = this.querySelector('input[name=wq]').value.trim();
      if (q) webSearch(q);
    });
  }

  function webSearch(q) {
    if (cseReady()) {
      location.search = '?wq=' + encodeURIComponent(q);
      return;
    }
    var el = cseElement();
    if (!el && cseReady()) {
      var wr0 = document.getElementById('web-results');
      if (wr0) wr0.innerHTML = '<div class="web-loading">بنجهّز محرك البحث…</div>';
      var tries = 0;
      var iv = setInterval(function () {
        var e2 = cseElement();
        if (e2) {
          clearInterval(iv);
          if (wr0) wr0.innerHTML = '';
          e2.execute(q);
          /* محرك جوجل ممكن يستقبل الأمر قبل ما يجهّز حاويته — إعادة المحاولة مرة أو مرتين */
          var rt = 0;
          var rv = setInterval(function () {
            var got = document.querySelector('#cse-slot .gsc-results, #cse-slot .gsc-webResult, #cse-slot .gsc-result, #cse-slot .gs-title');
            if (got || ++rt > 3) { clearInterval(rv); if (!got) { try { e2.execute(q); } catch (e) {} } }
          }, 1200);
        } else if (++tries > 25) {
          clearInterval(iv);
          if (wr0) wr0.innerHTML = '<div class="empty"><b>محرك البحث لسه بيحمّل</b><p>جرّب تاني بعد لحظة أو حدّث الصفحة.</p></div>';
        }
      }, 300);
      return;
    }
    if (el) {
      var wr = document.getElementById('web-results');
      if (wr) wr.innerHTML = '';
      el.execute(q);
      return;
    }
    var out = document.getElementById('web-results');
    out.innerHTML = '<div class="web-loading">بيدور…</div>';
    var p = WEB.provider || 'google';
    var url, opts = {};
    if (p === 'brave') {
      url = WEB.brave.endpoint + (WEB.brave.endpoint.indexOf('?') > -1 ? '&' : '?') + 'q=' + encodeURIComponent(q) + '&count=' + (WEB.maxResults || 10);
      opts = { headers: { 'Accept': 'application/json', 'X-Subscription-Token': WEB.brave.key } };
    } else {
      url = 'https://www.googleapis.com/customsearch/v1?key=' + encodeURIComponent(WEB.google.key) +
        '&cx=' + encodeURIComponent(WEB.google.cx) + '&q=' + encodeURIComponent(q) +
        '&num=' + (WEB.maxResults || 10) + '&hl=ar&gl=sa&safe=off';
    }
    fetch(url, opts).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (d) {
      var items = p === 'brave'
        ? ((d.web && d.web.results) || []).map(function (x) { return { title: x.title, link: x.url, snippet: x.description, displayLink: x.url }; })
        : (d.items || []).map(function (x) { return { title: x.title, link: x.link, snippet: x.snippet, displayLink: x.displayLink }; });
      if (!items.length) { out.innerHTML = '<div class="empty"><b>لا نتائج</b><p>جرّب كلمات مختلفة.</p></div>'; return; }
      out.innerHTML = '<div class="cse-body">' + items.map(function (it) {
        return '<div class="gres"><div class="gurl">' + esc(it.displayLink || '') + '</div>' +
          '<h4><a href="' + it.link + '" target="_blank" rel="noopener nofollow">' + esc(it.title || '') + '</a></h4>' +
          '<p>' + esc(it.snippet || '') + '</p></div>';
      }).join('') + '</div><div class="cse-foot">نتائج ' + (p === 'brave' ? 'Brave' : 'Google') + ' — بتفتح في تاب جديد.</div>';
    }).catch(function () {
      out.innerHTML = '<div class="callout"><span class="ic"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 4 2.5 20h19L12 4Z"/><path d="M12 10v4"/></svg></span><div><b>البحث في الويب مش متاح دلوقتي</b><p>المفاتيح متسجلة لكن الطلب فشل (غالبًا بسبب حد الاستخدام اليومي أو حجب CORS). استخدم تبويب «الأكواد» في الوقت الحالي.</p></div></div>';
    });
  }

  /* ---------------- أحداث ---------------- */
  document.addEventListener('click', function (e) {
    var cp = e.target.closest('[data-copy]');
    if (cp) { e.preventDefault(); copy(cp.getAttribute('data-copy'), cp.classList.contains('btn') ? cp : null); return; }
    var go = e.target.closest('[data-goto]');
    if (go) { e.preventDefault(); var t = document.querySelector('.tab[data-tab="codes"]'); if (t) t.click(); return; }
    var sug = e.target.closest('.sug');
    if (sug) {
      var box = document.getElementById('suggest');
      if (box) box.hidden = true;
      return; // الرابط نفسه بيحمّل ?q=
    }
    var tab = e.target.closest('.tab');
    if (tab && tab.parentNode.classList.contains('tabs')) {
      e.preventDefault();
      Array.prototype.forEach.call(tab.parentNode.children, function (b) { b.classList.remove('on'); });
      tab.classList.add('on');
      var codes = document.getElementById('tab-codes'), web = document.getElementById('tab-web');
      if (codes && web) { var isWeb = tab.getAttribute('data-tab') === 'web'; codes.hidden = isWeb; web.hidden = !isWeb; }
      return;
    }
    var qa = e.target.closest('.qa .q');
    if (qa) qa.parentNode.classList.toggle('open');
  });

  document.addEventListener('keydown', function (e) {
    var box = document.getElementById('suggest');
    if (!box || box.hidden) return;
    var items = box.querySelectorAll('.sug');
    if (!items.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      sIndex += (e.key === 'ArrowDown' ? 1 : -1);
      if (sIndex < 0) sIndex = items.length - 1;
      if (sIndex >= items.length) sIndex = 0;
      Array.prototype.forEach.call(items, function (a, i) { a.classList.toggle('on', i === sIndex); });
    } else if (e.key === 'Enter' && sIndex > -1) {
      e.preventDefault();
      items[sIndex].click();
      location.href = items[sIndex].getAttribute('href');
    } else if (e.key === 'Escape') { box.hidden = true; }
  });

  document.addEventListener('DOMContentLoaded', function () {
    var inputs = Array.prototype.slice.call(document.querySelectorAll('input[name="q"]'));
    var input = document.querySelector('.hero-search input[name="q"]') || inputs[0];
    var params = new URLSearchParams(location.search);
    var q = params.get('q') || '';
    if (q) inputs.forEach(function (i) { i.value = q; });
    /* لو جاي من بحث الويب ?wq= — افتح تبويب الويب واملا الخانة */
    var wq = params.get('wq') || '';
    if (wq) {
      var tw = document.querySelector('.tab[data-tab="web"]');
      if (tw) tw.click();
      var wi = document.querySelector('input[name="wq"]');
      if (wi) wi.value = wq;
    }

    if (document.getElementById('results')) {
      render(q);
      /* كل خانات البحث في الصفحة تفلتر (الهيدر + الهيرو) */
      inputs.forEach(function (i2) {
        if (i2 === input) return;
        var t2;
        i2.addEventListener('input', function () {
          clearTimeout(t2);
          t2 = setTimeout(function () { render(i2.value); }, 140);
        });
      });
      if (input) {
        var field = input.parentNode;
        if (getComputedStyle(field).position === 'static') field.style.position = 'relative';
        if (!document.getElementById('suggest')) {
          var box = document.createElement('div');
          box.id = 'suggest'; box.className = 'suggest'; box.hidden = true;
          field.appendChild(box);
        }
        var timer;
        input.addEventListener('input', function () {
          var v = input.value;
          clearTimeout(timer);
          timer = setTimeout(function () {
            render(v);
            suggestions(v);
            var u = new URL(location.href);
            if (v) u.searchParams.set('q', v); else u.searchParams.delete('q');
            history.replaceState(null, '', u.toString());
          }, 200);
        });
        input.addEventListener('focus', function () { if (input.value) suggestions(input.value); });
        input.addEventListener('blur', function () { setTimeout(function () { var b = document.getElementById('suggest'); if (b) b.hidden = true; }, 160); });
      }
    }
    webPanel();
    wireEngines();
    var first = document.querySelector('.faq .qa');
    if (first) first.classList.add('open');
  });
})();
