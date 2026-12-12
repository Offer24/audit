#!/usr/bin/env node
/**
 * build.mjs — يبني ideas/index.html من ideas/data.json
 * الاستخدام: node build.mjs [--data path] [--out path]
 * البيانات بتتطبع جوه الصفحة نفسها (inline) عشان الفلترة تشتغل من غير سيرفر،
 * والصفحة تفتح من الملف مباشرة (نسخة الدرايف).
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
const raw = (s) => String(s ?? ""); // محتوى متحكم فيه من data.json (فيه <b>)
const strip = (s) => String(s ?? "").replace(/<[^>]+>/g, "");
const ar = (n) => String(n).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]);

const fields = data.fields || [];
const speeds = data.speeds || [];
const statuses = data.statuses || [];
const label = (list, id) => (list.find((x) => x.id === id) || { label: id }).label;

const ideas = (data.ideas || [])
  .filter((i) => i && i.id && i.title)
  .sort((a, b) => (a.rank || 99) - (b.rank || 99));

const counts = {
  all: ideas.length,
  proposed: ideas.filter((i) => i.status === "proposed").length,
  live: ideas.filter((i) => i.status === "chosen" || i.status === "running").length,
  rejected: ideas.filter((i) => i.status === "rejected").length,
};

function card(i) {
  const search = [i.title, i.pitch, i.specialty, i.outputs, i.overlap, strip((i.tasks || []).join(" ")), strip((i.tools || []).join(" "))]
    .join(" ").toLowerCase();
  return `
      <article class="idea" data-id="${esc(i.id)}" data-field="${esc(i.field)}" data-speed="${esc(i.speed)}" data-status="${esc(i.status)}" data-q="${esc(search)}">
        <header class="idea-h">
          <span class="rank">${ar(esc(i.rank))}</span>
          <div class="idea-t">
            <h3>${esc(i.title)}</h3>
            <p class="pitch">${esc(i.pitch)}</p>
            <div class="tags">
              <span class="tag st-${esc(i.status)}">${esc(label(statuses, i.status))}</span>
              <span class="tag sp-${esc(i.speed)}">${esc(label(speeds, i.speed))}</span>
              <span class="tag">${esc(label(fields, i.field))}</span>
            </div>
          </div>
        </header>
        <div class="idea-b">
          <div class="cell">
            <h4>التخصص الدقيق</h4>
            <p>${esc(i.specialty)}</p>
          </div>
          <div class="cell">
            <h4>المخرجات اليومية</h4>
            <p>${esc(i.outputs)}</p>
          </div>
          <div class="cell wide">
            <h4>سلسلة المهام (${ar((i.tasks || []).length)} خطوة)</h4>
            <ol class="steps">${(i.tasks || []).map((t) => `<li>${raw(t)}</li>`).join("")}</ol>
          </div>
          <div class="cell">
            <h4>الأدوات المتاحة فعلاً</h4>
            <ul class="plain">${(i.tools || []).map((t) => `<li>${raw(t)}</li>`).join("")}</ul>
          </div>
          <div class="cell warn">
            <h4>اللي مش هيعمله</h4>
            <ul class="plain">${(i.limits || []).map((t) => `<li>${raw(t)}</li>`).join("")}</ul>
          </div>
          <div class="cell wide">
            <h4>مؤشر النجاح والرقم</h4>
            <div class="kpi">${(i.kpi || []).map((k) => `<span>${raw(k)}</span>`).join("")}</div>
          </div>
          <div class="cell wide link-cell">
            <h4>التعارض أو التكامل</h4>
            <p>${esc(i.overlap)}</p>
          </div>
        </div>
      </article>`;
}

function section(id, title, sub, list) {
  return `
    <section class="group grp-ideas" id="${id}">
      <div class="group-h">
        <h2>${title}</h2>
        <p>${sub}</p>
      </div>
      <div class="ideas">${list.map(card).join("")}</div>
      <p class="empty" hidden>مفيش فكرة في القسم ده مطابقة للفلتر الحالي.</p>
    </section>`;
}

const proposed = ideas.filter((i) => i.status === "proposed");
const live = ideas.filter((i) => i.status === "chosen" || i.status === "running");
const rejected = ideas.filter((i) => i.status === "rejected");

const rows = ideas.map((i) => `
          <tr data-field="${esc(i.field)}" data-speed="${esc(i.speed)}" data-status="${esc(i.status)}">
            <td data-label="#" class="n">${ar(esc(i.rank))}</td>
            <td data-label="الفكرة" class="nm">${esc(i.title)}</td>
            <td data-label="الحالة">${esc(label(statuses, i.status))}</td>
            <td data-label="المجال">${esc(label(fields, i.field))}</td>
            <td data-label="السرعة">${esc(label(speeds, i.speed))}</td>
            <td data-label="الخطوات">${ar((i.tasks || []).length)}</td>
            <td data-label="أول رقم في المؤشر">${raw((i.kpi || [])[0] || "")}</td>
          </tr>`).join("");

const chips = (list, cls, allLabel) =>
  [`<button class="chip on" data-${cls}="all">${allLabel}</button>`]
    .concat(list.map((x) => `<button class="chip" data-${cls}="${esc(x.id)}">${esc(x.label)}</button>`))
    .join("");

const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>أفكار وبوتات شغّالة — لوحة المتابعة</title>
<meta name="description" content="كل فكرة وبوت بمهامه وأدواته وحدوده ومؤشره، بحالة لكل فكرة: مقترحة، مختارة، شغالة، مرفوضة.">
<meta property="og:title" content="أفكار وبوتات شغّالة — لوحة المتابعة">
<meta property="og:description" content="${ar(ideas.length)} فكرة متخصصة، كل واحدة بمهامها وأدواتها وحدودها ومؤشر نجاحها.">
<meta property="og:type" content="website">
<style>
:root{--ink:#2b2622;--ink2:#6b625b;--hair:#e4dcd5;--cream:#faf7f4;--teal:#1f6f63;--teal2:#155e54;--frame:#f2ece6;--gold:#a16207;--red:#b91c1c;--blue:#1d4ed8}
*{box-sizing:border-box}
html,body{margin:0;padding:0}
body{background:var(--cream);color:var(--ink);font-family:"Segoe UI",system-ui,-apple-system,"Noto Naskh Arabic",Arial,sans-serif;line-height:1.7;-webkit-text-size-adjust:100%}
.wrap{max-width:1040px;margin:0 auto;padding:26px 18px 60px}
.top{text-align:center;padding:6px 0 22px;border-bottom:1px solid var(--hair)}
h1{font-family:Georgia,"Iowan Old Style","Times New Roman",serif;font-size:clamp(25px,5vw,38px);line-height:1.25;margin:0 0 10px;font-weight:600}
.intro{color:var(--ink2);font-size:15px;margin:0 auto;max-width:62ch}
.counters{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:16px}
.counters span{background:#fff;border:1px solid var(--hair);border-radius:999px;padding:5px 13px;font-size:13.5px;color:var(--ink2)}
.counters b{color:var(--teal);font-size:15px}
.controls{position:sticky;top:0;z-index:9;background:rgba(250,247,244,.96);backdrop-filter:blur(6px);border-bottom:1px solid var(--hair);padding:12px 0 10px;margin:0 0 8px}
.searchrow{display:flex;gap:8px}
input[type=search]{flex:1;min-width:0;width:100%;padding:11px 14px;border:1px solid var(--hair);border-radius:12px;background:#fff;font:inherit;font-size:15px;color:var(--ink)}
input[type=search]:focus{outline:2px solid var(--teal);outline-offset:1px}
.chiprow{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}
.ftoggle{display:none;flex:0 0 auto;border:1px solid var(--hair);background:#fff;color:var(--teal);border-radius:12px;padding:0 14px;font:inherit;font-size:14px;font-weight:700;cursor:pointer}
.ftoggle.on{background:var(--teal);color:#fff;border-color:var(--teal)}
.chiprow b{font-size:12.5px;color:var(--ink2);align-self:center;margin-inline-end:2px}
.chip{border:1px solid var(--hair);background:#fff;color:var(--ink2);border-radius:999px;padding:5px 11px;font:inherit;font-size:13px;cursor:pointer}
.chip.on{background:var(--teal);border-color:var(--teal);color:#fff;font-weight:700}
.group{padding:22px 0 4px}
.group-h h2{font-family:Georgia,serif;font-size:22px;margin:0 0 4px;font-weight:600}
.group-h p{margin:0 0 16px;color:var(--ink2);font-size:14.5px}
.idea{background:#fff;border:1px solid var(--hair);border-radius:16px;margin:0 0 18px;overflow:hidden}
.idea-h{display:flex;gap:13px;padding:16px 16px 13px;border-bottom:1px solid var(--frame);background:#fdfbf9}
.rank{flex:0 0 auto;width:40px;height:40px;border-radius:11px;background:var(--teal);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:17px}
.idea-t h3{margin:0 0 3px;font-size:18.5px;line-height:1.4;font-weight:700}
.pitch{margin:0;color:var(--ink2);font-size:14.5px}
.tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.tag{font-size:12px;border:1px solid var(--hair);border-radius:999px;padding:2px 9px;color:var(--ink2);background:#fff}
.st-proposed{color:#8a5a00;border-color:#ecd6a8;background:#fdf6e7}
.st-chosen{color:#1d4ed8;border-color:#c7d5f7;background:#eef3fd}
.st-running{color:var(--teal);border-color:#a9d6ce;background:#eaf6f3;font-weight:700}
.st-rejected{color:var(--red);border-color:#f0cfcf;background:#fdf1f1}
.sp-fast{color:var(--teal);border-color:#a9d6ce}
.sp-mid{color:#8a5a00;border-color:#ecd6a8}
.sp-slow{color:#4b5563}
.idea-b{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:14px 16px 18px}
.cell{background:#fcfaf8;border:1px solid var(--frame);border-radius:12px;padding:11px 13px}
.cell.wide{grid-column:1/-1}
.cell h4{margin:0 0 7px;font-size:13px;color:var(--teal);font-weight:800}
.cell p{margin:0;font-size:14.5px}
.cell.warn{background:#fdf6f6;border-color:#f2dede}
.cell.warn h4{color:var(--red)}
ol.steps{margin:0;padding-inline-start:19px}
ol.steps li{margin:0 0 6px;font-size:14.3px}
ul.plain{margin:0;padding-inline-start:17px}
ul.plain li{margin:0 0 5px;font-size:14px}
.kpi{display:flex;flex-wrap:wrap;gap:7px}
.kpi span{background:#fff;border:1px solid var(--hair);border-radius:9px;padding:5px 10px;font-size:13.5px}
.kpi b{color:var(--gold)}
.empty{color:var(--ink2);font-size:14.5px;padding:6px 2px 18px}
.cmp-wrap{overflow-x:auto;border:1px solid var(--hair);border-radius:14px;background:#fff}
table.cmp{width:100%;border-collapse:collapse;min-width:820px;font-size:14px}
table.cmp th,table.cmp td{padding:10px 11px;border-bottom:1px solid var(--frame);text-align:right;vertical-align:top}
table.cmp thead th{background:var(--teal);color:#fff;font-size:13px;white-space:nowrap}
table.cmp tbody tr:nth-child(even){background:#fcfaf8}
table.cmp td.n{font-weight:800;color:var(--teal)}
table.cmp td.nm{font-weight:700;min-width:180px}
footer{margin-top:26px;border-top:1px solid var(--hair);padding-top:18px;color:var(--ink2);font-size:14px}
footer b{color:var(--ink)}
@media (max-width:760px){
  .ftoggle{display:block}
  .filters{display:none}
  .filters.open{display:block}
  .idea-b{grid-template-columns:1fr}
  .controls{padding:10px 0 8px}
  h1{font-size:23px}
  .idea-h{padding:13px 13px 11px;gap:10px}
  .idea-b{padding:12px 13px 15px}
  table.cmp{min-width:0}
  table.cmp thead{display:none}
  table.cmp,table.cmp tbody,table.cmp tr,table.cmp td{display:block;width:100%}
  table.cmp tr{border:1px solid var(--hair);border-radius:12px;margin:0 0 10px;padding:8px 12px;background:#fff}
  table.cmp tbody tr:nth-child(even){background:#fff}
  table.cmp td{border:0;padding:4px 0;display:flex;justify-content:space-between;gap:12px;text-align:left}
  table.cmp td::before{content:attr(data-label);color:var(--ink2);font-size:12.5px;font-weight:700;flex:0 0 auto}
  table.cmp td.nm{font-size:16px;border-bottom:1px dashed var(--hair);margin-bottom:5px;padding-bottom:7px}
  .cmp-wrap{border:0;background:transparent;overflow:visible}
}

/* —— mobile: شريط واحد 48px مش ثابت + شيت فلاتر من تحت (دستور الجودة v4) —— */
.sbackdrop{position:fixed;inset:0;background:rgba(20,18,16,.45);z-index:74;opacity:0;pointer-events:none;transition:.2s}
.sbackdrop.open{opacity:1;pointer-events:auto}
.sheet-head{display:none}
.fclose{border:0;background:#f2ece6;color:var(--ink);width:32px;height:32px;border-radius:9px;font-size:15px;cursor:pointer;line-height:1}
@media (max-width:576px){
  .wrap{padding:16px 14px 40px}
  .top{padding:2px 0 14px}
  .intro{font-size:14px}
  .counters{margin-top:12px;gap:6px}
  .counters span{padding:4px 10px;font-size:12px}
  .controls{position:static;padding:0;margin:0 0 6px;border-bottom:0;background:transparent;backdrop-filter:none}
  .searchrow{height:48px;align-items:center;gap:8px}
  .ftoggle{display:inline-flex;align-items:center;height:38px;border-radius:999px;padding:0 16px;font-size:13.5px;order:0}
  input[type=search]{height:38px;padding:7px 12px;font-size:14px}
  .filters{position:fixed;left:0;right:0;bottom:0;z-index:75;display:block;background:var(--cream);border-radius:18px 18px 0 0;padding:14px 14px calc(20px + env(safe-area-inset-bottom));max-height:72vh;overflow:auto;transform:translateY(110%);visibility:hidden;transition:transform .26s ease, visibility 0s linear .26s;box-shadow:0 -10px 30px rgba(0,0,0,.18);border-top:1px solid var(--hair)}
  .filters.open{transform:none;visibility:visible;transition:transform .26s ease}
  .sheet-head{display:flex;align-items:center;justify-content:space-between;margin:0 0 10px;font-weight:700;font-size:15px}
  .chiprow{margin-top:8px}
  .chip{padding:8px 12px;font-size:13.5px}
}
</style>
</head>
<body>
<div class="wrap">
  <header class="top">
    <h1>أفكار وبوتات شغّالة</h1>
    <p class="intro">كل فكرة هنا بمهامها وأدواتها وحدودها ومؤشر نجاحها. الحالة بتتغيّر مع الوقت: مقترحة لحد ما تختار، ومختارة لما تبدأ، وشغالة لما تجيب أول رقم. الصفحة بتتحدّث من ملف بيانات واحد، فاللينك بيفضل زي ما هو.</p>
    <div class="counters">
      <span><b>${ar(counts.all)}</b> فكرة</span>
      <span><b>${ar(counts.proposed)}</b> مقترحة</span>
      <span><b>${ar(counts.live)}</b> مختارة أو شغالة</span>
      <span><b>${ar(counts.rejected)}</b> مرفوضة</span>
      <span>آخر تحديث: ${ar(esc(data.updated || ""))}</span>
    </div>
  </header>

  <div class="controls">
    <div class="searchrow">
      <button id="ftoggle" class="ftoggle" aria-expanded="false" aria-controls="filters">الفلاتر</button>
      <input type="search" id="q" placeholder="ابحث بالكلام: بينتريست، سيو، ستوك، فيديو…" aria-label="بحث">
    </div>
    <div id="filters" class="filters">
      <div class="sheet-head"><span>الفلاتر</span><button id="fclose" class="fclose" type="button" aria-label="إغلاق">✕</button></div>
      <div class="chiprow"><b>الحالة</b>${chips(statuses, "status", "الكل")}</div>
      <div class="chiprow"><b>المجال</b>${chips(fields, "field", "كل المجالات")}</div>
      <div class="chiprow"><b>السرعة</b>${chips(speeds, "speed", "أي سرعة")}</div>
    </div>
  </div>
  <div id="sbackdrop" class="sbackdrop"></div>

  <div id="list">
${section("sec-proposed", "أفكار لسه متختبرتش", "دي الأفكار اللي مستنية قرارك. أي فكرة جديدة تتضاف هنا بحالة «مقترحة».", proposed)}
${section("sec-live", "مختارة وشغالة", "اللي بدأت فعلاً. بتتحدّث بحالة «شغالة» أول ما تجيب رقم.", live)}
${section("sec-rejected", "مرفوضة", "اتشالت بقرار واضح عشان مفيش حد يرجعلها بالغلط.", rejected)}
  </div>

  <p id="noresults" class="empty" hidden>مفيش فكرة مطابقة للفلتر الحالي. جرّب تشيل فلتر أو تغيّر كلمة البحث.</p>

  <section class="group">
    <div class="group-h">
      <h2>جدول المقارنة</h2>
      <p>نفس الأفكار في جدول واحد. الفلاتر فوق بتشتغل عليه كمان.</p>
    </div>
    <div class="cmp-wrap">
      <table class="cmp">
        <thead><tr><th>#</th><th>الفكرة</th><th>الحالة</th><th>المجال</th><th>السرعة</th><th>الخطوات</th><th>أول رقم في المؤشر</th></tr></thead>
        <tbody>${rows}
        </tbody>
      </table>
    </div>
  </section>

  <footer>
    <p><b>إزاي تتضاف فكرة:</b> سطر جديد في <code>data.json</code>، وبعدها <code>node build.mjs</code>، وكوميت. الصفحة بتتبني من الملف، فمفيش تعديل يدوي في الـHTML. التفاصيل في README.</p>
    <p>القائمة دي اتكتبت على أساس الأدوات المتاحة فعلاً، ومفيش فيها بوت بيعمل شغل تراك شغال خلاص.</p>
  </footer>
</div>
<script>
(function(){
  var state={q:"",status:"all",field:"all",speed:"all"};
  var cards=[].slice.call(document.querySelectorAll(".idea"));
  var rows=[].slice.call(document.querySelectorAll("table.cmp tbody tr"));
  var groups=[].slice.call(document.querySelectorAll(".grp-ideas"));
  function match(el){
    if(state.status!=="all" && el.dataset.status!==state.status) return false;
    if(state.field!=="all" && el.dataset.field!==state.field) return false;
    if(state.speed!=="all" && el.dataset.speed!==state.speed) return false;
    return true;
  }
  function apply(){
    var q=state.q.trim().toLowerCase();
    cards.forEach(function(c){
      var ok=match(c) && (q==="" || c.dataset.q.indexOf(q)>-1);
      c.hidden=!ok;
    });
    rows.forEach(function(r){
      var ok=match(r);
      if(ok && q!==""){ var t=r.textContent.toLowerCase(); ok=t.indexOf(q)>-1; }
      r.hidden=!ok;
    });
    var anyVisible = cards.some(function(c){return !c.hidden;});
    var nr = document.getElementById("noresults");
    if(nr) nr.hidden = anyVisible;
    groups.forEach(function(g){
      var items=[].slice.call(g.querySelectorAll(".idea"));
      if(!items.length){ g.hidden=true; return; }
      var shown=items.some(function(c){return !c.hidden;});
      g.hidden=!shown;
      var em=g.querySelector(".empty");
      if(em) em.hidden=shown;
    });
  }
  var fT=document.getElementById("ftoggle"), fBox=document.getElementById("filters");
  var fBk=document.getElementById("sbackdrop"), fCl=document.getElementById("fclose");
  function setSheet(open){
    if(!fBox) return;
    fBox.classList.toggle("open", open);
    fT.classList.toggle("on", open || state.status!=="all"||state.field!=="all"||state.speed!=="all");
    fT.setAttribute("aria-expanded", open?"true":"false");
    if(fBk) fBk.classList.toggle("open", open);
  }
  if(fT&&fBox){ fT.addEventListener("click",function(){ setSheet(!fBox.classList.contains("open")); }); }
  if(fBk) fBk.addEventListener("click",function(){ setSheet(false); });
  if(fCl) fCl.addEventListener("click",function(){ setSheet(false); });
  document.addEventListener("keydown",function(e){ if(e.key==="Escape") setSheet(false); });
  function markFilters(){
    var on = state.status!=="all"||state.field!=="all"||state.speed!=="all";
    if(fT){ fT.classList.toggle("on", on||fBox.classList.contains("open")); }
  }
  var qEl=document.getElementById("q");
  qEl.addEventListener("input",function(e){state.q=e.target.value;apply();});
  // ?status=proposed&field=خدمات&speed=fast&q=بينتريست — يفتح الصفحة مفلترة
  try{
    var sp=new URLSearchParams(location.search);
    ["status","field","speed"].forEach(function(k){
      var v=sp.get(k); if(!v) return; state[k]=v;
      var btn=document.querySelector('.chip[data-'+k+'="'+CSS.escape(v)+'"]');
      if(btn){[].slice.call(btn.parentNode.querySelectorAll(".chip")).forEach(function(x){x.classList.remove("on");});btn.classList.add("on");}
    });
    var qv=sp.get("q"); if(qv){state.q=qv;qEl.value=qv;}
  }catch(e){}
  markFilters();
  [].slice.call(document.querySelectorAll(".chip")).forEach(function(b){
    b.addEventListener("click",function(){
      var key=Object.keys(b.dataset)[0];
      state[key]=b.dataset[key];
      [].slice.call(b.parentNode.querySelectorAll(".chip")).forEach(function(x){x.classList.remove("on");});
      b.classList.add("on");
      apply(); markFilters(); setSheet(false);
    });
  });
  apply();
})();
</script>
</body>
</html>`;

writeFileSync(OUT, html, "utf8");
console.log("built", OUT, html.length, "chars,", ideas.length, "ideas");
