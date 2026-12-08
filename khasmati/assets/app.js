/* app.js — تفاعل الموقع: البحث، النسخ، التبويبات، الأسئلة */
(function () {
  'use strict';
  var BASE = window.KH_BASE || '';
  var DATA_URL = window.KH_DATA || 'data/coupons.json';
  var DATA = null, loading = null;

  /* ---------- تطبيع عربي ---------- */
  function norm(s) {
    return (s || '')
      .toString()
      .toLowerCase()
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')   // تشكيل وتطويل
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[^\w\u0621-\u064A0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function tokens(q) { return norm(q).split(' ').filter(Boolean); }
  function hit(text, tk) { var n = norm(text); return tk.every(function (t) { return n.indexOf(t) > -1; }); }

  function load() {
    if (DATA) return Promise.resolve(DATA);
    if (loading) return loading;
    loading = fetch(DATA_URL).then(function (r) { return r.json(); }).then(function (d) { DATA = d; return d; })
      .catch(function () { return { stores: [], coupons: [], products: [] }; });
    return loading;
  }

  /* ---------- رسم البطاقات ---------- */
  function logo(o, cls) {
    return '<span class="slogo ' + (cls || '') + '" style="background:' + o.bg + ';color:' + o.fg + '">' + o.letter + '</span>';
  }
  function couponCard(c) {
    return '<article class="coupon list">' +
      '<div class="coupon-stub"><span class="v">' + c.d + '</span><span class="u">' + c.u + '</span></div>' +
      '<div class="coupon-body">' +
        '<div class="coupon-top">' + logo({ bg: c.bgc, fg: c.fgc, letter: c.l }, 'sm') +
          '<a class="nm" href="../stores/' + c.st + '/">' + c.sn + '</a>' +
          (c.v ? '<span class="verified" style="margin-inline-start:auto">تحقق اليوم</span>' : '<span class="pill tiny" style="margin-inline-start:auto">' + c.tl + '</span>') +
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
      var tk = tokens(q);
      box.setAttribute('data-q', q || '');
      if (!tk.length) {
        var top = d.coupons.filter(function (c) { return c.v; }).slice(0, 6);
        var st = d.stores.slice(0, 8);
        box.innerHTML = section('الأكثر تحققًا', 'كوبونات جاهزة الآن', '<div class="grid g3">' + top.map(couponCard).join('') + '</div>', '../coupons/') +
          section('المتاجر', 'متاجر نغطيها', '<div class="grid g4">' + st.map(storeTile).join('') + '</div>', '../stores/');
        return;
      }
      var cs = d.coupons.filter(function (c) { return hit(c.sn + ' ' + c.t + ' ' + c.c + ' ' + c.cn, tk); });
      var ps = d.products.filter(function (p) { return hit(p.nm + ' ' + p.b + ' ' + p.cn, tk); });
      var ss = d.stores.filter(function (s) { return hit(s.name + ' ' + s.catName, tk); });
      var head = '<div class="sbar"><div class="count">نتائج «<b>' + q + '</b>»: ' +
        cs.length + ' كوبونًا • ' + ps.length + ' منتجًا • ' + ss.length + ' متجرًا</div></div>';
      if (!cs.length && !ps.length && !ss.length) {
        box.innerHTML = head + '<div class="empty"><b>لا نتائج مطابقة</b><p>جرّب كلمة أقصر (مثل «نون» أو «عطر»)، أو تصفح <a href="../stores/" style="color:var(--brand);font-weight:700">فهرس المتاجر</a>.</p>' +
          '<div class="chips" style="justify-content:center;margin-top:14px"><a class="chip" href="?q=نون">نون</a><a class="chip" href="?q=أمازون">أمازون</a><a class="chip" href="?q=عطر">عطر</a><a class="chip" href="?q=جوال">جوال</a></div></div>';
        return;
      }
      var html = head;
      if (ss.length) html += section('متاجر', 'متاجر مطابقة', '<div class="grid g4">' + ss.slice(0, 4).map(storeTile).join('') + '</div>');
      if (cs.length) html += section('أكواد', cs.length + ' كوبونًا مطابقًا', '<div class="grid g2">' + cs.slice(0, 12).map(couponCard).join('') + '</div>');
      if (ps.length) html += section('منتجات', ps.length + ' منتجًا مطابقًا', '<div class="grid g4">' + ps.slice(0, 8).map(productCard).join('') + '</div>');
      box.innerHTML = html;
    });
  }

  /* ---------- نسخ ---------- */
  function toast(msg) {
    var t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('show'); }, 10);
    setTimeout(function () { t.classList.remove('show'); setTimeout(function () { t.remove(); }, 260); }, 1900);
  }
  function copy(text, btn) {
    var done = function () {
      toast('تم نسخ الكود ' + text);
      if (btn) {
        var old = btn.innerHTML;
        btn.innerHTML = 'تم النسخ ✓';
        setTimeout(function () { btn.innerHTML = old; }, 1600);
      }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallback(text, done); });
    } else fallback(text, done);
  }
  function fallback(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { toast('انسخ الكود يدويًا: ' + text); }
    ta.remove();
  }

  /* ---------- أحداث ---------- */
  document.addEventListener('click', function (e) {
    var cp = e.target.closest('[data-copy]');
    if (cp) { e.preventDefault(); copy(cp.getAttribute('data-copy'), cp.classList.contains('btn') ? cp : null); return; }
    var tab = e.target.closest('.tab');
    if (tab && tab.parentNode.classList.contains('tabs')) {
      e.preventDefault();
      Array.prototype.forEach.call(tab.parentNode.children, function (b) { b.classList.remove('on'); });
      tab.classList.add('on');
      var codes = document.getElementById('tab-codes'), web = document.getElementById('tab-web');
      if (codes && web) {
        var isWeb = tab.getAttribute('data-tab') === 'web';
        codes.hidden = isWeb; web.hidden = !isWeb;
      }
      return;
    }
    var qa = e.target.closest('.qa .q');
    if (qa) { qa.parentNode.classList.toggle('open'); }
  });

  document.addEventListener('DOMContentLoaded', function () {
    var inputs = Array.prototype.slice.call(document.querySelectorAll('input[name="q"]'));
    var input = document.querySelector('.hero-search input[name="q"], .msearch input[name="q"], input[name="q"]');
    var params = new URLSearchParams(location.search);
    var q = params.get('q') || '';
    if (q) inputs.forEach(function (i) { i.value = q; });
    if (document.getElementById('results')) {
      render(q);
      var timer;
      if (input) input.addEventListener('input', function () {
        clearTimeout(timer);
        var v = input.value;
        timer = setTimeout(function () {
          render(v);
          var u = new URL(location.href);
          if (v) u.searchParams.set('q', v); else u.searchParams.delete('q');
          history.replaceState(null, '', u.toString());
        }, 220);
      });
    }
    // فتح أول سؤال في الأسئلة الشائعة
    var first = document.querySelector('.faq .qa');
    if (first) first.classList.add('open');
  });
})();
