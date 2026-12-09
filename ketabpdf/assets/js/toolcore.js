/* منطق أدوات PDF: يعمل في المتصفح وفي Node. يعتمد على pdf-lib. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(root.PDFLib || (typeof global !== "undefined" ? global.PDFLib : undefined));
  else root.KTool = factory(root.PDFLib);
})(typeof self !== 'undefined' ? self : this, function (PDFLib) {
  var PDFDocument = PDFLib && PDFLib.PDFDocument, degrees = PDFLib && PDFLib.degrees;
  function toLatinDigits(s) { return String(s).replace(/[\u0660-\u0669]/g, function (d) { return d.charCodeAt(0) - 0x660; }).replace(/[\u06F0-\u06F9]/g, function (d) { return d.charCodeAt(0) - 0x6F0; }).replace(/[،؛]/g, ','); }
  // "1-3, 5" -> [[1,2,3],[5]] (كل نطاق مجموعة). يرمي خطأ برسالة عربية عند الإدخال غير الصالح.
  function parseRanges(str, max) {
    var s = toLatinDigits(str).replace(/\s+/g, '');
    if (!s) throw new Error('اكتب رقم صفحة أو نطاقًا مثل 1-3');
    return s.split(',').filter(Boolean).map(function (part) {
      var m = part.match(/^(\d+)(?:-(\d+))?$/);
      if (!m) throw new Error('صيغة غير صحيحة: ' + part);
      var a = +m[1], b = m[2] ? +m[2] : a;
      if (a < 1 || b < 1 || a > max || b > max) throw new Error('الصفحة خارج النطاق (عدد الصفحات ' + max + ')');
      var out = []; if (a <= b) for (var i = a; i <= b; i++) out.push(i); else for (var j = a; j >= b; j--) out.push(j);
      return out;
    });
  }
  async function load(bytes) { return PDFDocument.load(bytes, { ignoreEncryption: false }); }
  async function pageCount(bytes) { return (await load(bytes)).getPageCount(); }
  async function merge(list) {
    var out = await PDFDocument.create();
    for (var i = 0; i < list.length; i++) {
      var d = await load(list[i]);
      var pages = await out.copyPages(d, d.getPageIndices());
      pages.forEach(function (p) { out.addPage(p); });
    }
    return out.save();
  }
  async function pick(bytes, pageNums) {
    var src = await load(bytes), out = await PDFDocument.create();
    var pages = await out.copyPages(src, pageNums.map(function (n) { return n - 1; }));
    pages.forEach(function (p) { out.addPage(p); });
    return out.save();
  }
  async function split(bytes, rangeStr, eachPage) {
    var n = await pageCount(bytes), groups;
    if (eachPage) { groups = []; for (var i = 1; i <= n; i++) groups.push([i]); } else groups = parseRanges(rangeStr, n);
    var res = [];
    for (var g = 0; g < groups.length; g++) res.push({ pages: groups[g], bytes: await pick(bytes, groups[g]) });
    return res;
  }
  async function extract(bytes, rangeStr) {
    var n = await pageCount(bytes), flat = [].concat.apply([], parseRanges(rangeStr, n));
    return pick(bytes, flat);
  }
  async function removePages(bytes, rangeStr) {
    var n = await pageCount(bytes), del = {};
    [].concat.apply([], parseRanges(rangeStr, n)).forEach(function (p) { del[p] = 1; });
    var keep = []; for (var i = 1; i <= n; i++) if (!del[i]) keep.push(i);
    if (!keep.length) throw new Error('لا يمكن حذف كل الصفحات');
    return pick(bytes, keep);
  }
  async function rotate(bytes, angle, rangeStr) {
    var d = await load(bytes), n = d.getPageCount(), set = null;
    if (rangeStr && rangeStr.trim()) { set = {}; [].concat.apply([], parseRanges(rangeStr, n)).forEach(function (p) { set[p] = 1; }); }
    d.getPages().forEach(function (p, i) {
      if (!set || set[i + 1]) p.setRotation(degrees(((p.getRotation().angle + angle) % 360 + 360) % 360));
    });
    return d.save();
  }
  async function imagesToPdf(items) { // items: [{bytes, type:'jpg'|'png'}]
    var out = await PDFDocument.create();
    for (var i = 0; i < items.length; i++) {
      var img = items[i].type === 'png' ? await out.embedPng(items[i].bytes) : await out.embedJpg(items[i].bytes);
      var W = 595.28, H = 841.89, m = 28;
      var sc = Math.min((W - 2 * m) / img.width, (H - 2 * m) / img.height, 1 * (W - 2 * m) / img.width);
      var w = img.width * sc, h = img.height * sc;
      var page = out.addPage([W, H]);
      page.drawImage(img, { x: (W - w) / 2, y: (H - h) / 2, width: w, height: h });
    }
    return out.save();
  }
  return { parseRanges: parseRanges, pageCount: pageCount, merge: merge, split: split, extract: extract, removePages: removePages, rotate: rotate, imagesToPdf: imagesToPdf, toLatinDigits: toLatinDigits };
});
