#!/usr/bin/env node
/**
 * build.mjs — يبني aliexpress/index.html من aliexpress/data.json
 * الاستخدام: node build.mjs [--data path] [--out path]
 * البيانات بتتطبع جوه الصفحة نفسها (inline) عشان الفلترة تشتغل من غير سيرفر.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const argOf = (k, d) => { const i = args.indexOf(k); return i > -1 ? args[i + 1] : d; };
const DATA = resolve(argOf("--data", resolve(HERE, "data.json")));
const OUT = resolve(argOf("--out", resolve(HERE, "index.html")));

const data = JSON.parse(readFileSync(DATA, "utf8"));
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const ar = (n) => String(n ?? "").replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]);
const money = (n) => "$" + (Number.isInteger(n) ? String(n) : n.toFixed(2));
const num = (n) => new Intl.NumberFormat("en-US").format(n);

const cats = data.categories || [];
const label = (id) => (cats.find((c) => c.id === id) || { label: id }).label;

// درجة الطلب: صيغة مكتوبة على الصفحة نفسها، ومدخلاتها كلها أرقام متحققة من علي اكسبريس
const score = (p) => {
  const s1 = Math.min(1, Math.log10(Math.max(p.orders, 1)) / Math.log10(100000));
  const s2 = Math.min(1, (p.velocity || 0) / 450);
  const s3 = Math.max(0, Math.min(1, ((p.rating || 0) - 4) / 1));
  return Math.round(45 * s1 + 35 * s2 + 20 * s3);
};

const products = (data.products || [])
  .filter((p) => p && p.id && p.title_ar)
  .map((p) => ({ ...p, score: score(p) }))
  .sort((a, b) => (a.rank || 99) - (b.rank || 99));

const totals = {
  n: products.length,
  orders: products.reduce((s, p) => s + (p.orders || 0), 0),
  bestVel: Math.max(...products.map((p) => p.velocity || 0)),
  cats: new Set(products.map((p) => p.cat)).size,
  avgScore: Math.round(products.reduce((s, p) => s + p.score, 0) / Math.max(products.length, 1)),
};

const band = (p) => (p.price < 5 ? "lt5" : p.price < 10 ? "5to10" : p.price < 20 ? "10to20" : "gt20");
const velBand = (p) => ((p.velocity || 0) >= 250 ? "v250" : (p.velocity || 0) >= 100 ? "v100" : (p.velocity || 0) >= 50 ? "v50" : "v0");

const tiktok = (p) => "https://www.tiktok.com/search?q=" + encodeURIComponent((p.title_en || p.title_ar).split(/[,|–-]/)[0].trim().slice(0, 60));
const fbad = (p) => "https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=ALL&q=" + encodeURIComponent((p.title_en || "").split(/[,|–-]/)[0].trim().slice(0, 60)) + "&search_type=keyword_unordered";

function card(p) {
  const search = [p.title_ar, p.title_en, p.why, p.hook, p.buyer, p.angle, label(p.cat), p.kw].join(" ").toLowerCase();
  return `
      <article class="prod" data-id="${esc(p.id)}" data-cat="${esc(p.cat)}" data-band="${band(p)}" data-vel="${velBand(p)}"
        data-price="${p.price}" data-orders="${p.orders}" data-rating="${p.rating}" data-v="${p.velocity || 0}" data-rank="${p.rank}" data-score="${p.score}"
        data-q="${esc(search)}">
        <div class="media">
          <img src="${esc(p.img)}" alt="${esc(p.title_ar)}" loading="lazy" width="720" height="720">
          <span class="rank">${ar(p.rank)}</span>
          <span class="score" title="درجة الطلب حسب الصيغة المكتوبة في الصفحة">درجة الطلب ${ar(p.score)}</span>
        </div>
        <div class="body">
          <div class="tags">
            <span class="tag cat">${esc(label(p.cat))}</span>
            <span class="tag">${esc(p.tag)}</span>
            <span class="tag muted">${esc(p.kw)}</span>
          </div>
          <h3>${esc(p.title_ar)}</h3>
          <p class="en" dir="ltr">${esc(p.title_en)}</p>
          <div class="stats">
            <span><b>${ar(num(p.orders))}</b> طلب</span>
            <span><b>${ar(p.rating)}</b> تقييم</span>
            <span><b>${ar(p.velocity || 0)}</b> طلب/يوم</span>
            <span class="pr"><b>${esc(money(p.price))}</b> يبدأ من</span>
          </div>
          <div class="cells">
            <div class="cell wide"><h4>ليه اتختار</h4><p>${esc(ar(p.why))}</p></div>
            <div class="cell"><h4>زاوية الفيديو</h4><p>${esc(p.hook)}</p></div>
            <div class="cell"><h4>لمين</h4><p>${esc(p.buyer)}</p></div>
            <div class="cell wide price"><h4>سعر البيع المقترح</h4>
              <p><b>${esc(money(p.suggested))}</b> <span class="hint">= ٣× ${esc(money(p.price))} — توصية، قبل الشحن والإعلانات والمرتجعات</span></p></div>
            <div class="cell wide comp"><h4>المنافسة والتحقق</h4>
              <p>${ar(p.competitors)} عرض تاني على نفس كلمة البحث عندهم ١٠٠٠+ طلب · العرض مُدرج من ${ar(p.launch)} (${ar(p.days)} يوم)</p>
              <p class="links">
                <a href="https://www.aliexpress.com/item/${esc(p.id)}.html" target="_blank" rel="noopener nofollow">صفحة المنتج</a>
                <a href="${esc(tiktok(p))}" target="_blank" rel="noopener nofollow">بحث تيك توك</a>
                <a href="${esc(fbad(p))}" target="_blank" rel="noopener nofollow">مكتبة إعلانات فيسبوك</a>
              </p>
              <p class="note">لينكات البحث جاهزة للمراجعة، مش أمثلة إعلانات متحققة.</p>
            </div>
          </div>
        </div>
      </article>`;
}

const chips = (list, key, allLabel) =>
  [`<button class="chip on" data-${key}="all">${allLabel}</button>`]
    .concat(list.map((x) => `<button class="chip" data-${key}="${esc(x.id)}">${esc(x.label)}</button>`))
    .join("");

const priceBands = [
  { id: "lt5", label: "أقل من ٥$" },
  { id: "5to10", label: "٥–١٠$" },
  { id: "10to20", label: "١٠–٢٠$" },
  { id: "gt20", label: "أكتر من ٢٠$" },
];
const velBands = [
  { id: "v50", label: "٥٠+ طلب/يوم" },
  { id: "v100", label: "١٠٠+ طلب/يوم" },
  { id: "v250", label: "٢٥٠+ طلب/يوم" },
];

const crit = (data.criteria || []).map((c) => `<li><b>${esc(c.t)}</b> — ${esc(c.d)}</li>`).join("");

const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>منتجات علي اكسبريس اللي تستاهل — دفعة ${ar(data.updated)}</title>
<meta name="description" content="منتجات مختارة من علي اكسبريس بمعايير مكتوبة: طلبات حقيقية، تقييم ٤٫٦+، سرعة طلب، وسعر يسمح بهامش. ${ar(products.length)} منتج في ${ar(totals.cats)} أقسام، بتتحدث يوميًا.">
<meta property="og:title" content="منتجات علي اكسبريس اللي تستاهل">
<meta property="og:description" content="${ar(products.length)} منتج بأرقام متحققة من علي اكسبريس: الطلبات، التقييم، وسرعة الطلب، ومع كل منتج سبب اختياره وزاوية الفيديو.">
<meta property="og:type" content="website">
<link rel="canonical" href="https://offer24.github.io/audit/aliexpress/">
<style>
:root{--ink:#2b2622;--ink2:#6b625b;--hair:#e4dcd5;--cream:#faf7f4;--teal:#1f6f63;--teal2:#155e54;--frame:#f2ece6;--gold:#a16207;--red:#b91c1c}
*{box-sizing:border-box}
html,body{margin:0;padding:0}
body{background:var(--cream);color:var(--ink);font-family:"Segoe UI",system-ui,-apple-system,"Noto Naskh Arabic",Arial,sans-serif;line-height:1.7;-webkit-text-size-adjust:100%}
.wrap{max-width:1100px;margin:0 auto;padding:26px 18px 60px}
.top{text-align:center;padding:6px 0 20px;border-bottom:1px solid var(--hair)}
h1{font-family:Georgia,"Iowan Old Style","Times New Roman",serif;font-size:clamp(25px,5vw,38px);line-height:1.25;margin:0 0 10px;font-weight:600}
.intro{color:var(--ink2);font-size:15px;margin:0 auto;max-width:64ch}
.counters{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:16px}
.counters span{background:#fff;border:1px solid var(--hair);border-radius:999px;padding:5px 13px;font-size:13.5px;color:var(--ink2)}
.counters b{color:var(--teal);font-size:15px}
details.method{margin:18px 0 0;background:#fff;border:1px solid var(--hair);border-radius:14px;padding:0 16px}
details.method summary{cursor:pointer;padding:13px 0;font-weight:700;color:var(--teal);font-size:15px;list-style:none}
details.method summary::-webkit-details-marker{display:none}
details.method summary::before{content:"▸ ";display:inline-block;transition:.15s}
details.method[open] summary::before{content:"▾ "}
.method-b{padding:0 0 16px;border-top:1px solid var(--frame)}
.method-b ul{margin:12px 0 0;padding-inline-start:20px}
.method-b li{font-size:14.3px;margin:0 0 7px}
.method-b li b{color:var(--ink)}
.method-b p{font-size:14px;color:var(--ink2);margin:10px 0 0}
.controls{position:sticky;top:0;z-index:9;background:rgba(250,247,244,.97);backdrop-filter:blur(6px);border-bottom:1px solid var(--hair);padding:12px 0 10px;margin:14px 0 8px}
.searchrow{display:flex;gap:8px}
input[type=search]{flex:1;min-width:0;width:100%;padding:11px 14px;border:1px solid var(--hair);border-radius:12px;background:#fff;font:inherit;font-size:15px;color:var(--ink)}
input[type=search]:focus{outline:2px solid var(--teal);outline-offset:1px}
select.sort{padding:11px 10px;border:1px solid var(--hair);border-radius:12px;background:#fff;font:inherit;font-size:14px;color:var(--ink);max-width:170px}
.ftoggle{display:none;flex:0 0 auto;border:1px solid var(--hair);background:#fff;color:var(--teal);border-radius:12px;padding:0 14px;font:inherit;font-size:14px;font-weight:700;cursor:pointer}
.ftoggle.on{background:var(--teal);color:#fff;border-color:var(--teal)}
.chiprow{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px;align-items:center}
.chiprow b{font-size:12.5px;color:var(--ink2);margin-inline-end:2px}
.chip{border:1px solid var(--hair);background:#fff;color:var(--ink2);border-radius:999px;padding:5px 11px;font:inherit;font-size:13px;cursor:pointer}
.chip.on{background:var(--teal);border-color:var(--teal);color:#fff;font-weight:700}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;margin-top:16px}
.prod{background:#fff;border:1px solid var(--hair);border-radius:16px;overflow:hidden;display:flex;flex-direction:column}
.media{position:relative;background:#fff;aspect-ratio:4/3;overflow:hidden;border-bottom:1px solid var(--frame)}
.media img{width:100%;height:100%;object-fit:contain;display:block}
.rank{position:absolute;inset-inline-start:10px;top:10px;background:var(--teal);color:#fff;border-radius:10px;padding:3px 10px;font-weight:800;font-size:14px}
.score{position:absolute;inset-inline-end:10px;top:10px;background:rgba(255,255,255,.94);color:var(--gold);border:1px solid #eadfc8;border-radius:999px;padding:3px 10px;font-size:12.5px;font-weight:800}
.body{padding:14px 15px 16px;display:flex;flex-direction:column;gap:10px}
.tags{display:flex;flex-wrap:wrap;gap:6px}
.tag{font-size:11.5px;border:1px solid var(--hair);border-radius:999px;padding:2px 9px;color:var(--ink2);background:#fff}
.tag.cat{background:#eaf6f3;border-color:#a9d6ce;color:var(--teal2);font-weight:700}
.tag.muted{opacity:.75}
h3{margin:0;font-size:17.5px;line-height:1.45;font-weight:700}
.en{margin:0;font-size:11.5px;color:#9a908a;line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.stats{display:flex;flex-wrap:wrap;gap:6px}
.stats span{background:#fcfaf8;border:1px solid var(--frame);border-radius:9px;padding:4px 9px;font-size:12.5px;color:var(--ink2)}
.stats b{color:var(--ink);font-size:14px}
.stats .pr b{color:var(--teal)}
.cells{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.cell{background:#fcfaf8;border:1px solid var(--frame);border-radius:11px;padding:9px 11px}
.cell.wide{grid-column:1/-1}
.cell h4{margin:0 0 4px;font-size:11.5px;color:var(--teal);font-weight:800;letter-spacing:.2px}
.cell p{margin:0;font-size:13.5px}
.cell.price b{font-size:15px;color:var(--gold)}
.cell.price .hint{font-size:12px;color:var(--ink2);display:block;margin-top:2px}
.cell.comp p{font-size:12.8px;color:var(--ink2)}
.cell.comp .links{display:flex;flex-wrap:wrap;gap:8px;margin:7px 0 0}
.cell.comp .links a{font-size:12.8px;color:var(--teal);font-weight:700;text-decoration:none;border-bottom:1px dashed #a9d6ce}
.cell.comp .note{font-size:11.5px;color:#9a908a;margin:5px 0 0}
.empty{color:var(--ink2);font-size:14.5px;padding:16px 2px 30px}
footer{margin-top:30px;border-top:1px solid var(--hair);padding-top:18px;color:var(--ink2);font-size:14px}
footer b{color:var(--ink)}
footer p{margin:0 0 8px}
.sbackdrop{position:fixed;inset:0;background:rgba(20,18,16,.45);z-index:74;opacity:0;pointer-events:none;transition:.2s}
.sbackdrop.open{opacity:1;pointer-events:auto}
.sheet-head{display:none}
.fclose{border:0;background:#f2ece6;color:var(--ink);width:32px;height:32px;border-radius:9px;font-size:15px;cursor:pointer;line-height:1}
@media (max-width:860px){ .grid{grid-template-columns:1fr} }
@media (max-width:576px){
  .wrap{padding:16px 14px 40px}
  h1{font-size:23px}
  .intro{font-size:14px}
  .counters{margin-top:12px;gap:6px}
  .counters span{padding:4px 10px;font-size:12px}
  .controls{position:static;padding:0;margin:12px 0 6px;border-bottom:0;background:transparent;backdrop-filter:none}
  .searchrow{height:48px;align-items:center;gap:8px;flex-wrap:wrap}
  .ftoggle{display:inline-flex;align-items:center;height:38px;border-radius:999px;padding:0 16px;font-size:13.5px}
  input[type=search]{height:38px;padding:7px 12px;font-size:14px}
  select.sort{height:38px;padding:0 8px;font-size:13px;max-width:130px}
  .filters{position:fixed;left:0;right:0;bottom:0;z-index:75;display:block;background:var(--cream);border-radius:18px 18px 0 0;padding:14px 14px calc(20px + env(safe-area-inset-bottom));max-height:72vh;overflow:auto;transform:translateY(110%);visibility:hidden;transition:transform .26s ease, visibility 0s linear .26s;box-shadow:0 -10px 30px rgba(0,0,0,.18);border-top:1px solid var(--hair)}
  .filters.open{transform:none;visibility:visible;transition:transform .26s ease}
  .sheet-head{display:flex;align-items:center;justify-content:space-between;margin:0 0 10px;font-weight:700;font-size:15px}
  .chip{padding:8px 12px;font-size:13.5px}
  .cells{grid-template-columns:1fr}
  .cell.wide{grid-column:auto}
}
</style>
</head>
<body>
<div class="wrap">
  <header class="top">
    <h1>منتجات علي اكسبريس اللي تستاهل</h1>
    <p class="intro">مش قائمة عشوائية. كل منتج هنا عدّى خمسة معايير مكتوبة تحت، وكل رقم جنبه متاخد من علي اكسبريس نفسه يوم ${ar(data.snapshot)}: عدّاد الطلبات، التقييم، وسعر البداية. الصفحة بتتحدث كل يوم بمنتجات جديدة في أقسامها.</p>
    <div class="counters">
      <span><b>${ar(totals.n)}</b> منتج</span>
      <span><b>${ar(totals.cats)}</b> أقسام</span>
      <span><b>${ar(num(totals.orders))}</b> طلب مثبت على المنتجات دي</span>
      <span><b>${ar(totals.bestVel)}</b> أعلى سرعة طلب/يوم</span>
      <span>آخر تحديث: ${ar(data.updated)} · دفعة ${ar(data.batch || "1")}</span>
    </div>
    <details class="method">
      <summary>المعايير اللي بيتختار بيها المنتج، وصيغة درجة الطلب</summary>
      <div class="method-b">
        <ul>${crit}</ul>
        <p><b>درجة الطلب</b> = ٤٥٪ حجم الطلبات (مقياس لوغاريتمي لحد ١٠٠ ألف) + ٣٥٪ سرعة الطلب/يوم (حد ٤٥٠) + ٢٠٪ التقييم. كل مدخل رقم متحقق من علي اكسبريس، والصيغة مكتوبة عشان تقدر تراجعها.</p>
        <p><b>السعر:</b> ${esc(data.pricing_rule)} الأسعار كلها بالدولار زي ما علي اكسبريس بيعرضها، وسعر المنتج هو أقل سعر نسخة معروض على الصفحة، فالسعر النهائي بيختلف حسب النسخة والبلد.</p>
      </div>
    </details>
  </header>

  <div class="controls">
    <div class="searchrow">
      <button id="ftoggle" class="ftoggle" aria-expanded="false" aria-controls="filters">الفلاتر</button>
      <input type="search" id="q" placeholder="ابحث: مطبخ، قطط، سيارة، قبل/بعد…" aria-label="بحث">
      <select class="sort" id="sort" aria-label="الترتيب">
        <option value="rank">ترتيب الدفعة</option>
        <option value="score">درجة الطلب</option>
        <option value="vel">سرعة الطلب</option>
        <option value="orders">عدد الطلبات</option>
        <option value="pa">السعر: الأرخص</option>
        <option value="pd">السعر: الأغلى</option>
        <option value="rt">التقييم</option>
      </select>
    </div>
    <div id="filters" class="filters">
      <div class="sheet-head"><span>الفلاتر</span><button id="fclose" class="fclose" type="button" aria-label="إغلاق">✕</button></div>
      <div class="chiprow"><b>القسم</b>${chips(cats, "cat", "الكل")}</div>
      <div class="chiprow"><b>السعر</b>${chips(priceBands, "band", "أي سعر")}</div>
      <div class="chiprow"><b>سرعة الطلب</b>${chips(velBands, "vel", "أي سرعة")}</div>
    </div>
  </div>
  <div id="sbackdrop" class="sbackdrop"></div>

  <div id="grid" class="grid">
${products.map(card).join("")}
  </div>
  <p id="noresults" class="empty" hidden>مفيش منتج مطابق للفلتر الحالي. جرّب تشيل فلتر أو تغيّر كلمة البحث.</p>

  <footer>
    <p><b>مصدر الأرقام:</b> ${esc(data.source)} — لقطة ${ar(data.snapshot)}.</p>
    <p><b>إيه اللي مش متحقق:</b> تكلفة الشحن ومدته لمصر أو أي بلد تانية، والمنافسين اللي بيبيعوا المنتج على متاجر تانية. اللينكات اللي جنب كل منتج (تيك توك ومكتبة إعلانات فيسبوك) بحث جاهز تراجعه، مش أمثلة متحققة.</p>
    <p><b>إزاي تتضاف منتجات:</b> سطر في <code>data.json</code> وبعدها <code>node build.mjs</code> وكوميت. الصفحة متولّدة، مفيش تعديل يدوي في الـHTML.</p>
  </footer>
</div>
<script>
(function(){
  var state={q:"",cat:"all",band:"all",vel:"all",sort:"rank"};
  var grid=document.getElementById("grid");
  var cards=[].slice.call(grid.querySelectorAll(".prod"));
  function pass(el){
    if(state.cat!=="all" && el.dataset.cat!==state.cat) return false;
    if(state.band!=="all" && el.dataset.band!==state.band) return false;
    if(state.vel!=="all"){
      var v=parseFloat(el.dataset.v||"0");
      if(state.vel==="v50" && v<50) return false;
      if(state.vel==="v100" && v<100) return false;
      if(state.vel==="v250" && v<250) return false;
    }
    return true;
  }
  function cmp(a,b){
    var k=state.sort;
    if(k==="rank") return (+a.dataset.rank)-(+b.dataset.rank);
    if(k==="score") return (+b.dataset.score)-(+a.dataset.score);
    if(k==="vel") return (+b.dataset.v)-(+a.dataset.v);
    if(k==="orders") return (+b.dataset.orders)-(+a.dataset.orders);
    if(k==="pa") return (+a.dataset.price)-(+b.dataset.price);
    if(k==="pd") return (+b.dataset.price)-(+a.dataset.price);
    if(k==="rt") return (+b.dataset.rating)-(+a.dataset.rating);
    return 0;
  }
  function apply(){
    var q=state.q.trim().toLowerCase(), shown=0;
    cards.sort(cmp).forEach(function(c){
      var ok=pass(c) && (q==="" || c.dataset.q.indexOf(q)>-1);
      c.hidden=!ok; if(ok) shown++;
      grid.appendChild(c);
    });
    document.getElementById("noresults").hidden = shown>0;
  }
  var fT=document.getElementById("ftoggle"), fBox=document.getElementById("filters"), fBk=document.getElementById("sbackdrop"), fCl=document.getElementById("fclose");
  function sheet(open){ if(!fBox) return; fBox.classList.toggle("open",open); fT.classList.toggle("on",open); fT.setAttribute("aria-expanded",open?"true":"false"); if(fBk) fBk.classList.toggle("open",open); }
  if(fT) fT.addEventListener("click",function(){ sheet(!fBox.classList.contains("open")); });
  if(fBk) fBk.addEventListener("click",function(){ sheet(false); });
  if(fCl) fCl.addEventListener("click",function(){ sheet(false); });
  document.addEventListener("keydown",function(e){ if(e.key==="Escape") sheet(false); });
  document.getElementById("q").addEventListener("input",function(e){ state.q=e.target.value; apply(); });
  document.getElementById("sort").addEventListener("change",function(e){ state.sort=e.target.value; apply(); });
  [].slice.call(document.querySelectorAll(".chip")).forEach(function(b){
    b.addEventListener("click",function(){
      var key=Object.keys(b.dataset)[0];
      state[key]=b.dataset[key];
      [].slice.call(b.parentNode.querySelectorAll(".chip")).forEach(function(x){ x.classList.remove("on"); });
      b.classList.add("on"); apply(); sheet(false);
    });
  });
  try{
    var sp=new URLSearchParams(location.search);
    ["cat","band","vel","sort"].forEach(function(k){
      var v=sp.get(k); if(!v) return; state[k]=v;
      if(k==="sort"){ document.getElementById("sort").value=v; return; }
      var btn=document.querySelector('.chip[data-'+k+'="'+CSS.escape(v)+'"]');
      if(btn){ [].slice.call(btn.parentNode.querySelectorAll(".chip")).forEach(function(x){x.classList.remove("on");}); btn.classList.add("on"); }
    });
    var qv=sp.get("q"); if(qv){ state.q=qv; document.getElementById("q").value=qv; }
  }catch(e){}
  apply();
})();
</script>
</body>
</html>`;

writeFileSync(OUT, html, "utf8");
console.log("built", OUT, html.length, "chars,", products.length, "products");
