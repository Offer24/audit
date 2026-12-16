#!/usr/bin/env node
/**
 * build.mjs — يبني dropservice/index.html من dropservice/data.json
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
const ar = (n) => String(n ?? "");
const moneyRaw = (n) => (n == null ? "—" : "$" + (Number.isInteger(n) ? String(n) : Number(n).toFixed(2)));
const money = (n) => ar(moneyRaw(n));
const dayWord = (d) => (d == null ? "—" : d === 1 ? "يوم واحد" : d === 2 ? "يومين" : d === 14 ? "أسبوعين" : d === 7 ? "أسبوع" : d + " أيام");
const num = (n) => new Intl.NumberFormat("en-US").format(n ?? 0);
const LBL = { level_two_seller: "مستوى ٢", level_one_seller: "مستوى ١", top_rated_seller: "Top Rated", pro_seller: "Pro", level_two: "مستوى ٢", level_one: "مستوى ١" };
const lvl = (v) => LBL[v] || v || "—";
const lvlP = (p) => (p.level ? "مستوى " + p.level : "");

const cats = data.categories || [];
const catLabel = (id) => (cats.find((c) => c.id === id) || { label: id }).label;

const opps = (data.opportunities || [])
  .filter((o) => o && o.id && o.label)
  .map((o) => ({ ...o, score: o.metrics.score }))
  .sort((a, b) => b.score - a.score);

const totals = {
  n: opps.length,
  providers: opps.reduce((s, o) => s + o.providers.length, 0),
  gigs: opps.reduce((s, o) => s + o.market.gigs.length, 0),
  reviews: opps.reduce((s, o) => s + (o.demand.reviews || 0), 0),
  mostaql: opps.reduce((s, o) => s + (o.demand.mostaql || 0), 0),
  best: opps[0],
};

function provRow(p, minP, maxR) {
  const pills = [
    p.price === minP ? '<span class="pill cheap">الأرخص</span>' : '',
    (p.reviews || 0) === maxR && maxR > 0 ? '<span class="pill top">الأكثر تقييمات</span>' : '',
  ].join("");
  return `<tr>
      <td class="pr-name"><a href="${esc(p.url)}" target="_blank" rel="noopener nofollow">${esc(p.title)}</a>
        <span class="sub">${esc(p.seller || "")}${p.level ? " · " + esc(lvlP(p)) : ""}</span>${pills}</td>
      <td class="num"><b>${esc(money(p.price))}</b></td>
      <td class="num">${p.rating ? ar(p.rating) : "—"}</td>
      <td class="num">${p.reviews ? num(p.reviews) : "جديد"}</td>
      <td class="num">${esc(dayWord(p.days) || p.delivery || "—")}</td>
    </tr>`;
}

function gigRow(g) {
  return `<tr>
      <td class="pr-name"><a href="${esc(g.url)}" target="_blank" rel="noopener nofollow">${esc(g.title)}</a>
        <span class="sub">${esc(g.seller || "")} · ${esc(lvl(g.level))}</span></td>
      <td class="num"><b>${esc(money(g.price))}</b></td>
      <td class="num">${g.rating ? ar(g.rating) : "—"}</td>
      <td class="num">${g.reviews ? num(g.reviews) : "جديد"}</td>
      <td class="num">${dayWord(g.days)}</td>
    </tr>`;
}

function card(o, i) {
  const m = o.metrics;
  const search = [o.label, o.buyer, o.scope, ...(o.why || []), ...o.providers.map((p) => p.title), ...o.market.gigs.map((g) => g.title), catLabel(o.cat)]
    .join(" ").toLowerCase();
  const weak = (m.margin || 0) < 2;
  return `
    <article class="opp" data-cat="${esc(o.cat)}" data-score="${m.score}" data-margin="${m.margin || 0}" data-demand="${o.demand.reviews || 0}"
      data-cost="${m.cost_cred || 0}" data-delivery="${m.med_delivery || 99}" data-q="${esc(search)}">
      <div class="card-top">
        <div class="hero"><img src="${esc(o.hero || "")}" alt="${esc(o.label)}" loading="lazy" width="520" height="325"></div>
        <div class="head">
          <div class="tags">
            <span class="tag cat">${esc(catLabel(o.cat))}</span>
            <span class="tag rank">فرصة #${ar(i + 1)}</span>
            ${weak ? '<span class="tag warn">هامش ضعيف</span>' : ""}
          </div>
          <h3>${esc(o.label)}</h3>
          <p class="scope">${esc(o.scope)}</p>
        </div>
        <div class="score" title="درجة الفرصة حسب الصيغة المكتوبة فوق"><b>${ar(m.score)}</b><small>درجة الفرصة</small></div>
      </div>

      <div class="kpis">
        <div><small>أرخص مقدم موثوق</small><b>${esc(money(m.cost_cred))}</b><span>خمسات</span></div>
        <div><small>وسيط سعر السوق</small><b>${esc(money(m.market_med))}</b><span>فيفر · ${ar(o.market.gigs.length)} عروض</span></div>
        <div><small>الهامش السعري</small><b>${ar(m.margin ?? 0)} ضعف</b><span>سوق ÷ تكلفة</span></div>
        <div><small>وسيط التسليم</small><b>${dayWord(m.med_delivery)}</b><span>خمسات</span></div>
      </div>

      <div class="why">
        <h4>ليه اتختارت — قراءة في الأرقام</h4>
        <ul>${(o.why || []).map((w) => `<li>${esc(w)}</li>`).join("")}</ul>
      </div>

      <div class="cells">
        <div class="cell sug"><h4>سعر إعادة البيع المقترح</h4>
          <p><b>${esc(money(m.suggested))}</b> <span class="hint">الأساس: وسيط أسعار فيفر لأول ${ar(o.market.gigs.length)} عروض (${esc(money(m.market_med))})، مقرّب لأقرب ٥$. التكلفة عندك ${esc(money(m.cost_cred))}.</span></p></div>
        <div class="cell"><h4>لمين تبيعها</h4><p>${esc(o.buyer)}</p></div>
        <div class="cell"><h4>زاوية الفيديو</h4><p>${esc(o.video)}</p></div>
      </div>

      <div class="tbl-wrap">
        <h4 class="tbl-h">مقارنة المقدمين على خمسات <span>(${ar(o.providers.length)})</span></h4>
        <div class="tbl"><table>
          <thead><tr><th>العرض</th><th>السعر</th><th>تقييم</th><th>تقييمات</th><th>التسليم</th></tr></thead>
          <tbody>${o.providers.map((p) => provRow(p, Math.min(...o.providers.map((x) => x.price)), Math.max(...o.providers.map((x) => x.reviews || 0)))).join("")}</tbody>
        </table></div>
        <p class="note">الأرقام من صفحة كل عرض على خمسات وقت السحب. السعر «يبدأ من» = أقل باقة، والتطويرات بتزيده.</p>
      </div>

      <details class="mk">
        <summary>سعر السوق على فيفر — ${ar(o.market.gigs.length)} عروض · أقل ${esc(money(m.market_min))} · أعلى ${esc(money(m.market_max))}</summary>
        <div class="tbl"><table>
          <thead><tr><th>العرض</th><th>يبدأ من</th><th>تقييم</th><th>مراجعات</th><th>الباقة</th></tr></thead>
          <tbody>${o.market.gigs.map(gigRow).join("")}</tbody>
        </table></div>
        <p class="note">بحث «${esc(o.market.query)}» على فيفر: ${esc(ar(o.market.results || "—"))} نتيجة. من أول ٤٨ عرض في الصفحة، ${esc(ar(o.market.matched || 0))} مطابق لنوع الخدمة، والمعروض فوق هو الأعلى عدد مراجعات بينهم.</p>
      </details>

      <div class="demand">
        <span><b>${num(o.demand.reviews)}</b> تقييم/مراجعة على العروض المختارة</span>
        <span><b>${ar(o.demand.mostaql)}</b> مشروع مفتوح مطابق على مستقل (تقريبي)</span>
        ${(o.demand.examples || []).map((e) => `<a href="${esc(e.u)}" target="_blank" rel="noopener nofollow">${esc(e.t)} (${ar(e.offers)} عرض)</a>`).join("")}
      </div>

      <div class="links">
        <a href="${esc(o.khamsat.url)}" target="_blank" rel="noopener nofollow">قسم الخدمة على خمسات</a>
        <a href="${esc(o.market.url)}" target="_blank" rel="noopener nofollow">بحث فيفر</a>
      </div>
    </article>`;
}

const chips = [`<button class="chip on" data-cat="all">كل الأقسام</button>`]
  .concat(cats.map((c) => `<button class="chip" data-cat="${esc(c.id)}">${esc(c.label)}</button>`))
  .join("");

const crit = (data.criteria || []).map((c) => `<li><b>${esc(c.t)}</b> — ${esc(c.d)}</li>`).join("");
const srcs = (data.sources || []).map((s) => `<li><b><a href="${esc(s.u)}" target="_blank" rel="noopener nofollow">${esc(s.n)}</a></b> — ${esc(s.d)}</li>`).join("");
const notes = (data.notes || []).map((n) => `<li>${esc(n)}</li>`).join("");

const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>قناص الدروب سيرفيس — أفضل الخدمات لإعادة البيع بهامش</title>
<meta name="description" content="${ar(totals.n)} فرصة دروب سيرفيس متحققة الأرقام من خمسات وفيفر ومستقل: تكلفة التنفيذ، سعر السوق، الهامش، درجة الطلب، ومقارنة ${ar(totals.providers)} مقدم خدمة. بتتحدث يوميًا.">
<meta property="og:title" content="قناص الدروب سيرفيس">
<meta property="og:description" content="${ar(totals.n)} خدمة على منصات الخدمات المصغرة، بأرقام متحققة: تكلفتك، سعر السوق، وهامشك قبل ما تبيع.">
<meta property="og:type" content="website">
<link rel="canonical" href="https://offer24.github.io/audit/dropservice/">
<style>
:root{--ink:#2b2622;--ink2:#6b625b;--hair:#e4dcd5;--cream:#faf7f4;--teal:#1f6f63;--teal2:#155e54;--frame:#f2ece6;--gold:#a16207;--red:#b91c1c}
*{box-sizing:border-box}
html,body{margin:0;padding:0}
body{background:var(--cream);color:var(--ink);font-family:"Segoe UI",system-ui,-apple-system,"Noto Naskh Arabic",Arial,sans-serif;line-height:1.7;-webkit-text-size-adjust:100%}
.wrap{max-width:1120px;margin:0 auto;padding:24px 16px 64px}
.top{text-align:center;padding:6px 0 18px;border-bottom:1px solid var(--hair)}
h1{font-family:Georgia,"Iowan Old Style","Times New Roman",serif;font-size:clamp(26px,5.4vw,40px);line-height:1.22;margin:0 0 10px;font-weight:600}
.kicker{font-size:12.5px;letter-spacing:.08em;color:var(--teal);font-weight:700;margin:0 0 8px}
.intro{color:var(--ink2);font-size:15px;margin:0 auto;max-width:66ch}
.counters{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:15px}
.counters span{background:#fff;border:1px solid var(--hair);border-radius:999px;padding:5px 13px;font-size:13px;color:var(--ink2)}
.counters b{color:var(--teal);font-size:15px}
details.method{margin:16px 0 0;background:#fff;border:1px solid var(--hair);border-radius:14px;padding:0 16px}
details.method summary{cursor:pointer;padding:13px 0;font-weight:700;color:var(--teal);font-size:15px;list-style:none}
details.method summary::-webkit-details-marker{display:none}
details.method summary::before{content:"▸ ";display:inline-block}
details.method[open] summary::before{content:"▾ "}
.method-b{padding:0 0 16px;border-top:1px solid var(--frame)}
.method-b h4{margin:14px 0 6px;font-size:14px;color:var(--ink)}
.method-b ul{margin:0;padding-inline-start:20px}
.method-b li{font-size:14px;margin:0 0 7px;color:var(--ink2)}
.method-b li b{color:var(--ink)}
.howto{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:14px 0 0}
.howto div{background:#fff;border:1px solid var(--hair);border-radius:12px;padding:9px 11px;font-size:13px;color:var(--ink2)}
.howto b{display:block;color:var(--teal);font-size:12.5px;margin-bottom:2px}
.controls{position:sticky;top:0;z-index:9;background:rgba(250,247,244,.97);backdrop-filter:blur(6px);border-bottom:1px solid var(--hair);padding:11px 0 9px;margin:14px 0 6px}
.searchrow{display:flex;gap:8px}
input[type=search]{flex:1;min-width:0;width:100%;padding:11px 14px;border:1px solid var(--hair);border-radius:12px;background:#fff;font:inherit;font-size:15px;color:var(--ink)}
input[type=search]:focus{outline:2px solid var(--teal);outline-offset:1px}
select.sort{padding:11px 8px;border:1px solid var(--hair);border-radius:12px;background:#fff;font:inherit;font-size:13.5px;color:var(--ink);max-width:118px}
.chiprow{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px;align-items:center}
.chip{border:1px solid var(--hair);background:#fff;color:var(--ink2);border-radius:999px;padding:5px 11px;font:inherit;font-size:13px;cursor:pointer}
.chip.on{background:var(--teal);border-color:var(--teal);color:#fff;font-weight:700}
.count{font-size:12.5px;color:var(--ink2);margin-top:8px}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;margin-top:14px}
.opp{background:#fff;border:1px solid var(--hair);border-radius:16px;overflow:hidden;display:flex;flex-direction:column;gap:12px;padding-bottom:14px}
.card-top{display:grid;grid-template-columns:96px 1fr auto;gap:11px;padding:12px 13px 0;align-items:start}
.hero img{width:96px;height:96px;object-fit:cover;border-radius:12px;border:1px solid var(--frame);display:block;background:#f7f4f1}
.head .tags{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:5px}
.tag{font-size:11px;border:1px solid var(--hair);border-radius:999px;padding:2px 8px;color:var(--ink2);background:#fff}
.tag.cat{background:#eaf6f3;border-color:#a9d6ce;color:var(--teal2);font-weight:700}
.tag.rank{background:#fdf6e8;border-color:#eddfbe;color:var(--gold);font-weight:700}
.tag.warn{background:#fdeaea;border-color:#f3c9c9;color:var(--red);font-weight:700}
.head h3{margin:0;font-size:17px;line-height:1.4;font-weight:700}
.scope{margin:5px 0 0;font-size:12px;color:#8d847d;line-height:1.55}
.score{background:var(--teal);color:#fff;border-radius:12px;padding:6px 9px;text-align:center;min-width:64px}
.score b{display:block;font-size:19px;line-height:1.1}
.score small{font-size:9.5px;opacity:.9}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:1px;background:var(--frame);margin:0 13px;border-radius:12px;overflow:hidden;border:1px solid var(--frame)}
.kpis div{background:#fcfaf8;padding:8px 9px}
.kpis small{display:block;font-size:10.5px;color:#8d847d;margin-bottom:1px}
.kpis b{display:block;font-size:15px;color:var(--ink);line-height:1.25}
.kpis span{font-size:10.5px;color:#9a908a}
.why{margin:0 13px}
.why h4,.cells h4,.tbl-h{margin:0 0 5px;font-size:12.5px;color:var(--teal2)}
.why ul{margin:0;padding-inline-start:17px}
.why li{font-size:13.4px;color:var(--ink2);margin-bottom:3px}
.cells{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 13px}
.cell{background:#fcfaf8;border:1px solid var(--frame);border-radius:11px;padding:9px 11px}
.cell p{margin:0;font-size:13px;color:var(--ink2)}
.cell.sug{grid-column:1/-1;background:#f2f9f7;border-color:#cbe6df}
.cell.sug b{color:var(--teal2);font-size:19px}
.cell .hint{display:block;margin-top:3px;font-size:11.5px;color:#7b8a85;line-height:1.55}
.tbl-wrap{margin:0 13px}
.tbl-h span{color:#9a908a;font-weight:400}
.tbl{overflow-x:auto;border:1px solid var(--frame);border-radius:11px}
table{width:100%;border-collapse:collapse;font-size:12.4px}
th{background:#f7f3ef;color:#7c736c;font-weight:700;font-size:11px;text-align:right;padding:6px 8px;white-space:nowrap}
td{padding:6px 8px;border-top:1px solid var(--frame);vertical-align:top}
td.num{white-space:nowrap;color:var(--ink2)}
td.num b{color:var(--ink)}
td.pr-name{min-width:150px}
td.pr-name a{color:var(--ink);text-decoration:none;font-weight:600;display:block;line-height:1.45}
td.pr-name a:hover{color:var(--teal);text-decoration:underline}
td.pr-name .sub{display:block;font-size:10.5px;color:#9a908a}
.pill{display:inline-block;margin-inline-start:5px;margin-top:3px;font-size:9.5px;border-radius:999px;padding:1px 7px;border:1px solid var(--hair)}
.pill.cheap{background:#eaf6f3;border-color:#a9d6ce;color:var(--teal2);font-weight:700}
.pill.top{background:#fdf6e8;border-color:#eddfbe;color:var(--gold);font-weight:700}
.note{margin:6px 0 0;font-size:11px;color:#9a908a;line-height:1.5}
details.mk{margin:0 13px;border:1px solid var(--frame);border-radius:11px;background:#fcfaf8;padding:0 11px}
details.mk summary{cursor:pointer;padding:9px 0;font-size:12.5px;font-weight:700;color:var(--teal2);list-style:none}
details.mk summary::-webkit-details-marker{display:none}
details.mk summary::before{content:"▸ ";display:inline-block}
details.mk[open] summary::before{content:"▾ "}
details.mk .tbl{margin-bottom:8px;background:#fff}
.demand{display:flex;flex-wrap:wrap;gap:6px;margin:0 13px}
.demand span,.demand a{font-size:11.5px;background:#fcfaf8;border:1px solid var(--frame);border-radius:8px;padding:3px 9px;color:var(--ink2);text-decoration:none}
.demand b{color:var(--ink)}
.demand a{color:var(--teal)}
.demand a:hover{background:#eaf6f3}
.links{display:flex;gap:14px;margin:0 13px;padding-top:2px;border-top:1px solid var(--frame)}
.links a{font-size:12.5px;color:var(--teal);font-weight:700;text-decoration:none;padding-top:8px}
.links a:hover{text-decoration:underline}
footer{margin-top:26px;padding-top:18px;border-top:1px solid var(--hair);font-size:12.5px;color:var(--ink2)}
footer h4{margin:0 0 6px;font-size:13px;color:var(--ink)}
footer ul{margin:0 0 12px;padding-inline-start:18px}
footer li{margin-bottom:5px}
footer a{color:var(--teal)}
.empty{display:none;text-align:center;padding:40px 10px;color:#9a908a;font-size:14px}
@media(max-width:860px){
 .grid{grid-template-columns:1fr}
 .howto{grid-template-columns:1fr 1fr}
}
@media(max-width:560px){
 .wrap{padding:18px 11px 50px}
 .card-top{grid-template-columns:74px 1fr auto;gap:9px;padding:11px 11px 0}
 .hero img{width:74px;height:74px}
 .head h3{font-size:15.5px}
 .kpis{grid-template-columns:1fr 1fr;margin:0 11px}
 .why,.cells,.tbl-wrap,details.mk,.demand,.links{margin-inline:11px}
 .cells{grid-template-columns:1fr}
 .score{min-width:56px;padding:5px 7px}
 .score b{font-size:17px}
 select.sort{max-width:130px}
}
</style>
</head>
<body>
<div class="wrap">
  <header class="top">
    <p class="kicker">دروب سيرفيس · إعادة بيع الخدمات المصغرة</p>
    <h1>قناص الدروب سيرفيس</h1>
    <p class="intro">خدمات مختارة من منصات الخدمات المصغرة، كل واحدة بأرقامها الحقيقية: تكلفتك عند المقدم، سعر السوق لنفس الخدمة، الهامش قبل ما تبيع، ومقارنة أكتر من مقدم تختار منهم. الصفحة بتتحدث يوميًا بدفعة جديدة.</p>
    <div class="counters">
      <span><b>${ar(totals.n)}</b> فرصة</span>
      <span><b>${ar(totals.providers)}</b> مقدم خدمة على خمسات</span>
      <span><b>${ar(totals.gigs)}</b> عرض على فيفر</span>
      <span><b>${num(totals.reviews)}</b> تقييم ومراجعة</span>
      <span>آخر تحديث: <b>${esc(data.updated_human)}</b></span>
    </div>
    <details class="method">
      <summary>المعايير والصيغ — إزاي اخترنا وإزاي حسبنا كل رقم</summary>
      <div class="method-b">
        <h4>معايير الاختيار</h4>
        <ul>${crit}</ul>
        <h4>مصادر الأرقام</h4>
        <ul>${srcs}</ul>
        <h4>حاجات لازم تعرفها</h4>
        <ul>${notes}</ul>
      </div>
    </details>
    <div class="howto">
      <div><b>١. اختار نوع الخدمة</b> من الفلاتر أو البحث</div>
      <div><b>٢. قارن المقدمين</b> السعر والتقييم وعدد التقييمات والتسليم</div>
      <div><b>٣. حدد سعر بيعك</b> على أساس سعر السوق المكتوب</div>
      <div><b>٤. بيع الأول</b> وبعدها نفّذ عند المقدم</div>
    </div>
  </header>

  <div class="controls">
    <div class="searchrow">
      <input type="search" id="q" placeholder="ابحث: شعار، إعلانات، مونتاج، متجر…" autocomplete="off">
      <select class="sort" id="sort">
        <option value="score">درجة الفرصة</option>
        <option value="margin">الهامش</option>
        <option value="demand">الطلب</option>
        <option value="cheap">التكلفة</option>
        <option value="fast">التسليم</option>
      </select>
    </div>
    <div class="chiprow" id="cats">${chips}</div>
    <div class="count" id="count"></div>
  </div>

  <main class="grid" id="grid">${opps.map(card).join("")}</main>
  <p class="empty" id="empty">مفيش نتائج مطابقة. جرّب كلمة تانية أو شيل الفلاتر.</p>

  <footer>
    <h4>ملاحظات مهمة</h4>
    <ul>
      <li>الصفحة مش بتشتري ولا بتتواصل مع أي مقدم خدمة، وكل لينك بيروح لصفحة الخدمة على المنصة نفسها.</li>
      <li>الأسعار المعروضة «تبدأ من» على المنصتين، والسعر النهائي بيتحدد بالتطويرات اللي بتطلبها.</li>
      <li>درجة الفرصة والهامش اجتهاد محسوب من أرقام المنصات — مش وعد بأرباح. اختبر الخدمة على عميل واحد قبل ما تحجز دفعة.</li>
      <li>الدفعة الجديدة بتتضاف يوميًا الساعة ١٢ الظهر بتوقيت القاهرة.</li>
    </ul>
    <p>© ${esc(ar("2026"))} — قناص الدروب سيرفيس · <a href="https://offer24.github.io/audit/">صفحات تانية</a></p>
  </footer>
</div>
<script>
const grid=document.getElementById('grid');
const cards=[...grid.querySelectorAll('.opp')];
const q=document.getElementById('q');
const sort=document.getElementById('sort');
const countEl=document.getElementById('count');
const empty=document.getElementById('empty');
let cat='all';
const norm=(s)=>s.toLowerCase().replace(/[إأآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[ًٌٍَُِّْـ]/g,'');
function apply(){
  const term=norm(q.value.trim());
  let shown=0;
  cards.forEach(c=>{
    const okCat = cat==='all'||c.dataset.cat===cat;
    const okQ = !term || norm(c.dataset.q).includes(term);
    const vis = okCat&&okQ;
    c.style.display=vis?'':'none';
    if(vis) shown++;
  });
  empty.style.display=shown?'none':'block';
  countEl.textContent='معروض '+shown.toLocaleString('ar-EG')+' من '+cards.length.toLocaleString('ar-EG')+' فرصة';
  const key=sort.value;
  const sorted=[...cards].sort((a,b)=>{
    if(key==='margin') return (+b.dataset.margin)-(+a.dataset.margin);
    if(key==='demand') return (+b.dataset.demand)-(+a.dataset.demand);
    if(key==='cheap') return (+a.dataset.cost)-(+b.dataset.cost);
    if(key==='fast') return (+a.dataset.delivery)-(+b.dataset.delivery);
    return (+b.dataset.score)-(+a.dataset.score);
  });
  sorted.forEach(c=>grid.appendChild(c));
}
document.getElementById('cats').addEventListener('click',e=>{
  const b=e.target.closest('.chip'); if(!b) return;
  document.querySelectorAll('#cats .chip').forEach(x=>x.classList.remove('on'));
  b.classList.add('on'); cat=b.dataset.cat; apply();
});
q.addEventListener('input',apply);
sort.addEventListener('change',apply);
apply();
</script>
</body>
</html>
`;
writeFileSync(OUT, html);
console.log("built", OUT, (html.length / 1024).toFixed(1) + "KB", "opps:", opps.length);
