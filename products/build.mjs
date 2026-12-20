#!/usr/bin/env node
/**
 * build.mjs - يبني products/index.html من products/data.json
 *
 * الاستخدام:
 *   node build.mjs                    # يقرا data.json ويكتب index.html جنبه
 *   node build.mjs --data path --out path
 *
 * الصور روابط لملفات على نفس الريبو (img/<id>.jpg) مش base64.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));

export function renderHtml(data) {
    const cats = data.categories || [];
    const products = (data.products || []).filter((p) => p && p.id && p.name);
    const catLabel = (id) => (cats.find((c) => c.id === id) || { label: "منتجات أخرى" }).label;
    const usableCats = cats.filter((c) => products.some((p) => p.category === c.id));
    const liveCount = products.filter((p) => p.available !== false).length;
    const external = (data.external || []).filter((x) => x && x.url && x.name);
    const tees = (data.tees || []).filter((x) => x && x.url && x.name && x.image);

    const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

    const items = products.map((p) => ({
        id: p.id,
        name: p.name,
        price: p.price,
        cat: p.category,
        catLabel: catLabel(p.category),
        url: p.url,
        img: p.image,
        available: p.available !== false,
        platform: p.platform || "Beacons",
        cta: p.cta || "افتح الصفحة",
        note: p.note || "",
    }));

    const paidCount = products.filter((p) => p.price).length;
    const folderCount = products.length - paidCount;

    const chips = [{ id: "all", label: "كل المنتجات" }].concat(usableCats.map((c) => ({ id: c.id, label: c.label })));

    return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>كل منتجاتي الرقمية في صفحة واحدة</title>
<meta name="description" content="كل منتجاتي الرقمية في صفحة واحدة: ${paidCount} منتج بسعرهم على ${esc(data.platform || "Beacons")} و${folderCount} في فولدرات على درايف. كتب، بلانرز، دفاتر عمل، جورنالز، أنشطة أطفال وتلوين.">
<meta property="og:title" content="كل منتجاتي الرقمية في صفحة واحدة">
<meta property="og:description" content="${products.length} منتج رقمي: كتب، بلانرز، دفاتر عمل، جورنالز، أنشطة أطفال وتلوين.">
<meta property="og:type" content="website">
<style>
:root{--ink:#2b2622;--ink2:#6b625b;--hair:#e4dcd5;--cream:#faf7f4;--teal:#1f6f63;--frame:#f2ece6}
*{box-sizing:border-box}
html,body{margin:0;padding:0}
body{background:var(--cream);color:var(--ink);font-family:"Segoe UI",system-ui,-apple-system,"Noto Naskh Arabic",Arial,sans-serif;line-height:1.6;-webkit-text-size-adjust:100%}
.wrap{max-width:1040px;margin:0 auto;padding:28px 20px 56px}
.top{text-align:center;padding:8px 0 26px;border-bottom:1px solid var(--hair)}
h1{font-family:Georgia,"Iowan Old Style","Times New Roman",serif;font-size:clamp(26px,5.2vw,40px);line-height:1.25;margin:0 0 10px;font-weight:600}
.fact{color:var(--teal);font-size:14px;margin:0 0 14px}
.intro{color:var(--ink2);font-size:15px;margin:0 auto;max-width:60ch}
section{padding-top:26px}
h2{font-family:Georgia,"Iowan Old Style","Times New Roman",serif;font-size:clamp(20px,4vw,26px);margin:0 0 14px;font-weight:600}
.search{width:100%;padding:12px 14px;font:inherit;color:var(--ink);background:#fff;border:1px solid var(--hair);border-radius:6px}
.search:focus{outline:2px solid var(--teal);outline-offset:1px}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 10px}
.chip{padding:9px 14px;min-height:42px;font:inherit;color:var(--ink2);background:#fff;border:1px solid var(--hair);border-radius:999px;cursor:pointer}
.chip.on{color:var(--ink);border-color:var(--teal);box-shadow:inset 0 0 0 1px var(--teal);font-weight:600}
.filterbar{display:block}
.fbtn{display:none}
.sheet-bg{position:fixed;inset:0;background:rgba(24,20,17,.42);z-index:40}
.sheet{position:fixed;inset-inline:0;bottom:0;z-index:41;background:#fff;border-radius:16px 16px 0 0;padding:10px 16px calc(14px + env(safe-area-inset-bottom));max-height:72vh;overflow:auto;box-shadow:0 -10px 34px rgba(0,0,0,.22)}
.sheet[hidden],.sheet-bg[hidden]{display:none}
.sheet-h{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:4px 0 10px;border-bottom:1px solid var(--hair)}
.sheet-h h2{margin:0;font-size:19px}
.sheet-x{padding:8px 12px;min-height:40px;font:inherit;color:var(--ink2);background:#fff;border:1px solid var(--hair);border-radius:8px;cursor:pointer}
.sheet-item{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;padding:12px 4px;min-height:48px;font:inherit;text-align:start;color:var(--ink);background:none;border:0;border-bottom:1px solid var(--hair);cursor:pointer}
.sheet-item:last-child{border-bottom:0}
.sheet-item[aria-pressed="true"]{color:var(--teal);font-weight:600}
.sheet-item .tick{color:var(--teal);font-weight:700}
@media(max-width:639px){
.frame{height:180px}
}
@media(max-width:576px){
.wrap{padding:18px 16px 44px}
.top{padding:2px 0 16px}
h1{font-size:24px;margin:0 0 8px}
.intro{font-size:14px;line-height:1.5}
section{padding-top:18px}
h2{margin:0 0 10px}
.filterbar{display:flex;align-items:center;gap:8px;height:48px;max-height:48px;margin:10px 0 10px;overflow:hidden}
.fbtn{display:inline-flex;flex:0 0 auto;align-items:center;gap:7px;height:40px;padding:0 14px;font:inherit;font-size:14px;font-weight:700;color:#fff;background:var(--teal);border:1px solid var(--teal);border-radius:999px;cursor:pointer}
.fbtn .fi{flex:0 0 auto;display:block}
.fbtn[aria-expanded="true"]{background:#17564c}
.fbtn .n{font-weight:400;color:#d8ece7;font-size:12px}
.chips{flex:1 1 auto;min-width:0;display:flex;align-items:center;flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch;scrollbar-width:none;-ms-overflow-style:none;padding:0;margin:0;height:48px}
.chips::-webkit-scrollbar{display:none}
.chip{flex:0 0 auto;scroll-snap-align:start;height:40px;min-height:40px;padding:0 14px;white-space:nowrap}
}
.count{margin:0 0 16px;color:var(--ink2);font-size:13px}
.grid{display:grid;grid-template-columns:1fr;gap:16px}
@media(min-width:640px){.grid{grid-template-columns:1fr 1fr}}
@media(min-width:980px){.grid{grid-template-columns:1fr 1fr 1fr}}
.card{display:flex;flex-direction:column;border:1px solid var(--hair);border-radius:12px;overflow:hidden;background:#fff}
.card.off{opacity:.72}
.frame{background:var(--frame);height:200px;display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden}
.frame img{width:100%;height:100%;object-fit:contain;object-position:center center;display:block}
.badge{position:absolute;inset-block-start:10px;inset-inline-start:10px;background:#8a3b2e;color:#fff;font-size:12px;padding:4px 10px;border-radius:999px}
.body{display:flex;flex-direction:column;gap:6px;padding:12px 14px 14px;flex:1}
.type{margin:0;font-size:12px;color:var(--ink2)}
.name{margin:0;font-size:15px;line-height:1.45;font-weight:600}
.meta{margin:0;display:flex;align-items:baseline;gap:10px}
.price{font-weight:600;color:var(--teal);font-size:15px}
.platform{font-size:12px;color:var(--ink2)}
.open{margin-top:auto;align-self:flex-start;display:inline-block;padding:9px 16px;min-height:42px;border:1px solid var(--teal);border-radius:6px;color:var(--teal);text-decoration:none;font-size:14px;font-weight:600}
.open:hover{background:var(--teal);color:#fff}
.off-label{margin-top:auto;align-self:flex-start;padding:9px 16px;min-height:42px;border:1px dashed var(--hair);border-radius:6px;color:var(--ink2);font-size:14px}
.empty{margin:18px 0 0;color:var(--ink2)}
.close{margin-top:34px;padding-top:18px;border-top:1px solid var(--hair);color:var(--ink2);font-size:13px}
</style>
</head>
<body>
<div class="wrap">
  <header class="top">
    <h1>كل منتجاتي الرقمية في صفحة واحدة</h1>
    <p class="fact">${products.length} منتج رقمي في ${usableCats.length} أقسام</p>
    <p class="intro">الكتب والبلانرز والجورنالز وأنشطة الأطفال في مكان واحد: ${paidCount} منتج بسعرهم بيتباعوا على ${esc(data.platform || "Beacons")}، و${folderCount} معروضين في فولدرات على درايف من غير سعر.</p>
  </header>
  <section>
    <h2>ابحث واختار</h2>
    <input id="q" class="search" type="search" placeholder="ابحث باسم المنتج…" aria-label="ابحث في المنتجات">
    <div class="filterbar" id="filterbar">
      <button type="button" class="fbtn" id="fbtn" aria-expanded="false" aria-controls="sheet"><svg class="fi" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 5h18l-7 8v6l-4 2v-8z"/></svg><span>الفلاتر</span><span class="n" id="fbn"></span></button>
      <div class="chips" id="chips" role="group" aria-label="فلتر بالنوع"></div>
    </div>
    <p class="count" id="count"></p>
    <div class="grid" id="grid"></div>
    <p class="empty" id="empty" hidden>مفيش منتج بالاسم ده في النوع المختار. جرّب كلمة تانية أو اختار «كل المنتجات».</p>
  </section>
  ${external.length ? `<section id="tees">
    <h2>تيشيرتات</h2>
    ${external.map((x) => `<p class="count">${esc(x.note || "")}</p>`).join("")}
    <div class="grid">
      ${external.map((x) => `<article class="card">
        <div class="frame"><img src="${esc(x.image || "")}" alt="${esc(x.name)}" loading="lazy" width="720" height="540"></div>
        <div class="body">
          <p class="type">${esc(x.kind || "تيشيرتات")}</p>
          <h3 class="name">${esc(x.name)}</h3>
          <p class="meta"><span class="price">${esc(x.price || "")}</span><span class="platform">${esc(x.store || "")}</span></p>
          <a class="open" href="${esc(x.url)}" target="_blank" rel="noopener">افتح المتجر</a>
        </div>
      </article>`).join("")}
    </div>
    ${tees.length ? `<h3 class="subh">تصاميم تيشيرتات لايف (${tees.length})</h3>
    <div class="grid">
      ${tees.map((x) => `<article class="card">
        <div class="frame"><img src="${esc(x.image || "")}" alt="${esc(x.name)}" loading="lazy" width="600" height="720"></div>
        <div class="body">
          <p class="type">${esc(x.kind || "تيشيرت")}</p>
          <h3 class="name">${esc(x.name)}</h3>
          <p class="meta"><span class="platform">${esc(x.store || "")}</span></p>
          <a class="open" href="${esc(x.url)}" target="_blank" rel="noopener">افتح التصميم</a>
        </div>
      </article>`).join("")}
    </div>` : ""}
  </section>` : ""}
  <div class="sheet-bg" id="sbg" hidden></div>
  <div class="sheet" id="sheet" role="dialog" aria-modal="true" aria-labelledby="sh" hidden>
    <div class="sheet-h"><h2 id="sh">الفلاتر</h2><button type="button" class="sheet-x" id="sx">إغلاق</button></div>
    <div id="slist"></div>
  </div>
  <p class="close">المنتجات والأسعار دي مقروءة من متجر ${esc(data.platform || "Beacons")} يوم ${esc(data.updated || "")}. الدفع والتسليم بيحصلوا على ${esc(data.platform || "Beacons")}، والصفحة دي مش بتاخد فلوس ولا بتستقبل طلبات.</p>
</div>
<script>
const CATS = ${JSON.stringify(chips)};
const PRODUCTS = ${JSON.stringify(items)};
const LIVE_COUNT = ${liveCount};
let cat = "all", q = "";
const chips = document.getElementById("chips");
const grid = document.getElementById("grid");
const countEl = document.getElementById("count");
const emptyEl = document.getElementById("empty");
const qEl = document.getElementById("q");
CATS.forEach(c => {
  const b = document.createElement("button");
  b.type = "button"; b.className = "chip" + (c.id === "all" ? " on" : "");
  b.textContent = c.label; b.setAttribute("aria-pressed", c.id === "all" ? "true" : "false");
  b.addEventListener("click", () => { cat = c.id; paint(); });
  chips.appendChild(b);
});
qEl.addEventListener("input", e => { q = e.target.value; paint(); });
const fbtn = document.getElementById("fbtn"), fbn = document.getElementById("fbn");
const sheet = document.getElementById("sheet"), sbg = document.getElementById("sbg"), slist = document.getElementById("slist");
function closeSheet() { sheet.hidden = true; sbg.hidden = true; fbtn.setAttribute("aria-expanded", "false"); }
function openSheet() {
  slist.innerHTML = "";
  CATS.forEach(c => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "sheet-item";
    b.setAttribute("aria-pressed", c.id === cat ? "true" : "false");
    const t = document.createElement("span"); t.textContent = c.label;
    const k = document.createElement("span"); k.className = "tick"; k.textContent = c.id === cat ? "✓" : "";
    b.appendChild(t); b.appendChild(k);
    b.addEventListener("click", () => { cat = c.id; paint(); closeSheet(); });
    slist.appendChild(b);
  });
  sheet.hidden = false; sbg.hidden = false; fbtn.setAttribute("aria-expanded", "true");
}
fbtn.addEventListener("click", () => { sheet.hidden ? openSheet() : closeSheet(); });
document.getElementById("sx").addEventListener("click", closeSheet);
sbg.addEventListener("click", closeSheet);
document.addEventListener("keydown", e => { if (e.key === "Escape" && !sheet.hidden) closeSheet(); });
function paint() {
  [...chips.children].forEach((b, i) => {
    const on = CATS[i].id === cat;
    b.className = "chip" + (on ? " on" : "");
    b.setAttribute("aria-pressed", on ? "true" : "false");
  });
  const needle = q.trim().toLowerCase();
  const list = PRODUCTS.filter(p => (cat === "all" || p.cat === cat) &&
    (needle === "" || (p.name + " " + p.catLabel).toLowerCase().includes(needle)));
  const active = CATS.find(c => c.id === cat) || CATS[0];
  fbn.textContent = cat === "all" ? "" : " · " + active.label;
  countEl.textContent = list.length + " من " + PRODUCTS.length + " منتج";
  emptyEl.hidden = list.length !== 0;
  grid.innerHTML = "";
  list.forEach(p => {
    const card = document.createElement("article");
    card.className = "card" + (p.available ? "" : " off");
    card.innerHTML = '<div class="frame"><img alt="" loading="lazy"></div>' +
      '<div class="body"><p class="type"></p><h3 class="name"></h3>' +
      '<p class="meta"><span class="price"></span><span class="platform"></span></p></div>';
    const img = card.querySelector("img");
    img.src = p.img; img.alt = p.name; img.width = 720; img.height = 540;
    if (!p.available) {
      const badge = document.createElement("span");
      badge.className = "badge"; badge.textContent = "مش متاح حاليًا";
      card.querySelector(".frame").appendChild(badge);
    }
    card.querySelector(".type").textContent = p.catLabel;
    card.querySelector(".name").textContent = p.name;
    card.querySelector(".price").textContent = p.price ? "$" + p.price : "";
    card.querySelector(".platform").textContent = p.platform;
    const body = card.querySelector(".body");
    if (p.available) {
      const a = document.createElement("a");
      a.className = "open"; a.href = p.url; a.target = "_blank"; a.rel = "noopener";
      a.textContent = p.cta;
      body.appendChild(a);
    } else {
      const s = document.createElement("span");
      s.className = "off-label"; s.textContent = "الصفحة اتشالت من المتجر";
      body.appendChild(s);
    }
    grid.appendChild(card);
  });
}
paint();
</script>
</body>
</html>
`;
}

export function build({ dataPath, outPath } = {}) {
    const dPath = dataPath || resolve(HERE, "data.json");
    const oPath = outPath || resolve(HERE, "index.html");
    const data = JSON.parse(readFileSync(dPath, "utf8"));
    const html = renderHtml(data);
    writeFileSync(oPath, html, "utf8");
    return { data, bytes: Buffer.byteLength(html), outPath: oPath };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
    const args = process.argv.slice(2);
    const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
    const res = build({ dataPath: opt("--data"), outPath: opt("--out") });
    console.log(JSON.stringify({
        built: res.outPath,
        bytes: res.bytes,
        products: res.data.products.length,
        available: res.data.products.filter((p) => p.available !== false).length,
    }));
}
