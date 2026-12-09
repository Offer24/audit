/* توليد PDF عربي داخل المتصفح: رسم الصفحات على canvas (تشكيل عربي صحيح) ثم تضمينها بـ pdf-lib. */
(function () {
  var W = 1240, H = 1754, M = 120, FOOT = 90;
  var fontsReady = null;
  function loadFonts(base) {
    if (fontsReady) return fontsReady;
    var defs = [['KNaskh', 'naskh-regular.woff2', '400'], ['KNaskh', 'naskh-bold.woff2', '700'], ['KKufi', 'kufi-regular.woff2', '400'], ['KKufi', 'kufi-bold.woff2', '700']];
    fontsReady = Promise.all(defs.map(function (d) {
      var f = new FontFace(d[0], 'url(' + base + 'assets/fonts/' + d[1] + ')', { weight: d[2] });
      return f.load().then(function (ff) { document.fonts.add(ff); });
    }));
    return fontsReady;
  }
  function ar(n) { return String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); }
  function Doc(opts) {
    this.opts = opts; this.pages = []; this.newPage();
  }
  Doc.prototype.newPage = function () {
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
    x.direction = 'rtl'; x.textAlign = 'right'; x.textBaseline = 'alphabetic';
    this.pages.push(c); this.ctx = x; this.y = M;
  };
  Doc.prototype.ensure = function (h) { if (this.y + h > H - FOOT - 40) this.newPage(); };
  Doc.prototype.wrap = function (text, font, maxW) {
    var x = this.ctx; x.font = font; var out = [];
    String(text).split('\n').forEach(function (para) {
      var words = para.split(/\s+/).filter(Boolean), line = '';
      if (!words.length) { out.push(''); return; }
      words.forEach(function (w) {
        var t = line ? line + ' ' + w : w;
        if (x.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
      });
      out.push(line);
    });
    return out;
  };
  Doc.prototype.text = function (text, o) {
    o = o || {}; var size = o.size || 34, lh = o.lh || Math.round(size * 1.75);
    var font = (o.bold ? '700 ' : '400 ') + size + 'px ' + (o.kufi ? 'KKufi' : 'KNaskh') + ', Tahoma, sans-serif';
    var lines = this.wrap(text, font, W - 2 * M - (o.indent || 0));
    for (var i = 0; i < lines.length; i++) {
      this.ensure(lh); var x = this.ctx; x.font = font; x.fillStyle = o.color || '#1a1a1a';
      x.textAlign = o.center ? 'center' : 'right';
      x.fillText(lines[i], o.center ? W / 2 : W - M - (o.indent || 0), this.y + size);
      this.y += lh;
    }
    this.y += (o.after == null ? 10 : o.after);
  };
  Doc.prototype.rule = function (color, w) { this.ensure(20); var x = this.ctx; x.strokeStyle = color || '#cfcfcf'; x.lineWidth = w || 2; x.beginPath(); x.moveTo(M, this.y); x.lineTo(W - M, this.y); x.stroke(); this.y += 18; };
  Doc.prototype.cover = function (title, sub, note, brand) {
    var x = this.ctx; var g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0f3d3e'); g.addColorStop(1, '#1b6b63'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#e6c27a'; x.lineWidth = 6; x.strokeRect(70, 70, W - 140, H - 140);
    this.y = 480; var save = this.opts.footer; this.opts.footer = false;
    this.text(title, { size: 78, kufi: true, bold: true, center: true, color: '#ffffff', lh: 130, after: 30 });
    if (sub) this.text(sub, { size: 42, center: true, color: '#e6c27a', lh: 74, after: 30 });
    this.y = H - 420; this.text(note || '', { size: 30, center: true, color: '#d8ece8', lh: 52 });
    this.text(brand || '', { size: 28, center: true, color: '#e6c27a' });
    this.opts.footer = save; this.coverDone = true; this.newPage();
    this.pages[this.pages.length - 1]._skipFooter = false; this.pages[0]._skipFooter = true;
  };
  Doc.prototype.items = function (currency, raw) {
    var x = this.ctx, self = this; var rows = [];
    String(raw || '').split('\n').forEach(function (l) {
      l = l.trim(); if (!l) return; var p = l.split('|').map(function (s) { return s.trim(); });
      var q = parseFloat(window.KTool.toLatinDigits(p[1] || '1').replace(/[^\d.\-]/g, '')) || 0, pr = parseFloat(window.KTool.toLatinDigits(p[2] || '0').replace(/[^\d.\-]/g, '')) || 0;
      rows.push([p[0] || '', q, pr, q * pr]);
    });
    var cols = [{ w: 0.46, h: 'الوصف' }, { w: 0.14, h: 'الكمية' }, { w: 0.18, h: 'السعر' }, { w: 0.22, h: 'الإجمالي' }];
    var tw = W - 2 * M, total = 0; var fmt = function (n) { return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
    this.ensure(120); x = this.ctx; x.fillStyle = '#0f3d3e'; x.fillRect(M, this.y, tw, 64);
    var cx = W - M; cols.forEach(function (c) { var cw = tw * c.w; x.font = '700 30px KKufi, Tahoma'; x.fillStyle = '#fff'; x.textAlign = 'right'; x.fillText(c.h, cx - 14, self.y + 42); cx -= cw; });
    this.y += 64;
    rows.forEach(function (r, i) {
      var lines = self.wrap(r[0], '400 32px KNaskh, Tahoma', tw * 0.46 - 28), rh = Math.max(64, lines.length * 50 + 14);
      self.ensure(rh); var c2 = self.ctx; c2.fillStyle = i % 2 ? '#f4f7f6' : '#ffffff'; c2.fillRect(M, self.y, tw, rh);
      c2.fillStyle = '#1a1a1a'; c2.font = '400 32px KNaskh, Tahoma'; c2.textAlign = 'right';
      lines.forEach(function (ln, k) { c2.fillText(ln, W - M - 14, self.y + 44 + k * 50); });
      var vals = [null, String(r[1]), fmt(r[2]), fmt(r[3])], xx = W - M - tw * 0.46;
      for (var k = 1; k < 4; k++) { c2.textAlign = 'right'; c2.fillText(vals[k], xx - 14, self.y + 44); xx -= tw * cols[k].w; }
      self.y += rh; total += r[3];
    });
    this.rule('#0f3d3e', 3);
    this.text('المجموع: ' + fmt(total) + ' ' + (currency || ''), { size: 40, bold: true, kufi: true, color: '#0f3d3e', after: 24 });
  };
  Doc.prototype.finish = async function () {
    var self = this, doc = await PDFLib.PDFDocument.create();
    doc.setTitle(this.opts.title || 'مستند'); doc.setProducer('كتاب PDF'); doc.setCreator('كتاب PDF');
    for (var i = 0; i < this.pages.length; i++) {
      var c = this.pages[i];
      if (this.opts.footer !== false && i > 0 || (this.opts.footer !== false && !this.coverDone)) {
        var x = c.getContext('2d'); x.direction = 'rtl'; x.fillStyle = '#7a7a7a'; x.font = '400 24px KNaskh, Tahoma';
        x.textAlign = 'center'; x.fillText((this.opts.footerText || '') + (this.opts.footerText ? '  ·  ' : '') + 'صفحة ' + ar(i + (this.coverDone ? 0 : 1)), W / 2, H - 60);
      }
      var blob = c.toDataURL('image/jpeg', 0.9).split(',')[1], bin = atob(blob), u8 = new Uint8Array(bin.length);
      for (var k = 0; k < bin.length; k++) u8[k] = bin.charCodeAt(k);
      var img = await doc.embedJpg(u8), p = doc.addPage([595.28, 841.89]);
      p.drawImage(img, { x: 0, y: 0, width: 595.28, height: 841.89 });
    }
    return doc.save();
  };
  // blocks: [{t:'h'|'h2'|'p'|'kv'|'li'|'sig'|'items'|'ruled'|'pb', text, extra}]
  async function build(opts) {
    await loadFonts(opts.base || '');
    var d = new Doc(opts);
    if (opts.cover) d.cover(opts.cover.title, opts.cover.sub, opts.cover.note, opts.cover.brand);
    (opts.blocks || []).forEach(function (b) {
      switch (b.t) {
        case 'h': d.text(b.text, { size: 54, kufi: true, bold: true, color: '#0f3d3e', center: !!opts.centerTitle, lh: 90, after: 6 }); d.rule('#e6c27a', 4); d.y += 14; break;
        case 'h2': d.y += 14; d.text(b.text, { size: 38, kufi: true, bold: true, color: '#1b6b63', lh: 66, after: 4 }); break;
        case 'p': d.text(b.text, { size: 33, lh: 60, after: 16 }); break;
        case 'kv': d.text(b.text, { size: 33, bold: true, lh: 58, after: 4 }); break;
        case 'li': d.text('• ' + b.text, { size: 33, lh: 58, indent: 30, after: 4 }); break;
        case 'items': d.items(b.currency, b.raw); break;
        case 'ruled': for (var i = 0; i < (b.n || 10); i++) { d.ensure(70); d.y += 52; d.rule('#d9d9d9', 2); } break;
        case 'sig': d.ensure(220); d.y += 100; var x = d.ctx, parts = b.text.split('|'); x.strokeStyle = '#444'; x.lineWidth = 2;
          [W - M, W / 2 - 40].forEach(function (rx, k) { x.beginPath(); x.moveTo(rx - 420 + 20, d.y); x.lineTo(rx, d.y); x.stroke(); x.font = '700 30px KKufi, Tahoma'; x.fillStyle = '#222'; x.textAlign = 'right'; x.fillText(parts[k] || '', rx, d.y + 50); });
          d.y += 90; break;
        case 'pb': d.newPage(); break;
      }
    });
    return d.finish();
  }
  window.KPDF = { build: build, ar: ar };
})();
