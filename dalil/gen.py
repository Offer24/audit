# -*- coding: utf-8 -*-
import json,html,datetime,math
E=html.escape
D=json.load(open('/tmp/dalil/outputs.json',encoding='utf-8'))
items=D['items']; now=datetime.datetime.fromisoformat(D['generated'])
TYPES={"page":"صفحة","app":"تطبيق","site":"موقع","store":"متجر","report":"تقرير"}
cats=[]
for it in items:
    if it['cat'] not in cats: cats.append(it['cat'])
accts=sorted({it['acct'] for it in items})
# mind map
n=len(cats); W,H=1100,560; cx,cy=550,280
svg=[f'<svg viewBox="0 0 {W} {H}" class="mm" role="img" aria-label="خريطة المخرجات">']
svg.append(f'<circle cx="{cx}" cy="{cy}" r="70" fill="#101a30"/><text x="{cx}" y="{cy+7}" text-anchor="middle" fill="#fff" font-size="19" font-weight="700">الدليل</text>')
for i,c in enumerate(cats):
    ang=-math.pi/2+i*2*math.pi/n; x=cx+330*math.cos(ang); y=cy+195*math.sin(ang)
    cnt=sum(1 for it in items if it['cat']==c)
    sx=cx+72*math.cos(ang); sy=cy+72*math.sin(ang)
    svg.append(f'<line x1="{sx:.0f}" y1="{sy:.0f}" x2="{x:.0f}" y2="{y:.0f}" stroke="#c3cde0" stroke-width="2"/>')
    svg.append(f'<g class="node" data-cat="{E(c)}" tabindex="0" role="button"><rect x="{x-95:.0f}" y="{y-26:.0f}" width="190" height="52" rx="14" fill="#fff" stroke="#101a30" stroke-width="2"/><text x="{x:.0f}" y="{y-2:.0f}" text-anchor="middle" font-size="14" font-weight="700" fill="#101a30">{E(c)}</text><text x="{x:.0f}" y="{y+16:.0f}" text-anchor="middle" font-size="11" fill="#5a6b8c">{cnt} مخرج</text></g>')
svg.append('</svg>')
cards=[]
for it in items:
    cards.append(f'''<article class="card" data-type="{it['type']}" data-cat="{E(it['cat'])}" data-acct="{E(it['acct'])}" data-q="{E((it['name']+' '+it['desc']+' '+it['cat']+' '+it['acct']).lower())}">
<div class="top"><span class="badge t-{it['type']}">{TYPES[it['type']]}</span><span class="badge ok">شغال</span></div>
<h3>{E(it['name'])}</h3>
<p>{E(it['desc'])}</p>
<div class="meta"><span>{E(it['cat'])}</span><span>{E(it['acct'])}</span><span>{E(it['dt'])}</span></div>
<a class="btn" href="{E(it['url'])}" target="_blank" rel="noopener">افتح المخرج ↗</a></article>''')
chips=''.join(f'<button class="chip" data-f="type" data-v="{k}">{v}</button>' for k,v in TYPES.items())
cchips=''.join(f'<button class="chip" data-f="cat" data-v="{E(c)}">{E(c)}</button>' for c in cats)
achips=''.join(f'<button class="chip" data-f="acct" data-v="{E(a)}">{E(a)}</button>' for a in accts)
css="""
*{box-sizing:border-box}
body{margin:0;background:#eef2f8;color:#101a30;font-family:Tahoma,Arial,sans-serif;line-height:1.7}
header{background:linear-gradient(135deg,#101a30,#1f3a68);color:#fff;padding:26px 20px 22px}
header h1{margin:0;font-size:26px}
header p{margin:6px 0 0;font-size:13.5px;opacity:.85}
.wrap{max-width:1180px;margin:0 auto;padding:0 16px 48px}
.stats{display:flex;gap:10px;flex-wrap:wrap;margin:16px 0}
.stat{background:#fff;border-radius:12px;padding:8px 14px;font-weight:700;font-size:14px;border-right:5px solid #2f6fed}
.mm{width:100%;max-width:1100px;display:block;margin:0 auto;background:#fff;border-radius:16px;padding:6px}
.node{cursor:pointer}
.node:hover rect,.node:focus rect{fill:#e8efff;stroke:#2f6fed}
.search{display:flex;gap:10px;margin:18px 0 8px}
.search input{flex:1;padding:13px 16px;border-radius:12px;border:1px solid #c9d4e6;font-size:15px;font-family:inherit}
.search input:focus{outline:2px solid #2f6fed;border-color:transparent}
.filters{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 4px}
.filters b{font-size:13px;color:#5a6b8c;align-self:center;margin-inline-end:4px}
.chip{border:1px solid #c9d4e6;background:#fff;border-radius:20px;padding:6px 13px;font-size:13px;cursor:pointer;font-family:inherit}
.chip:hover{border-color:#2f6fed}
.chip.on{background:#101a30;color:#fff;border-color:#101a30}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px;margin-top:16px}
.card{background:#fff;border-radius:16px;padding:14px 16px;display:flex;flex-direction:column;gap:6px;box-shadow:0 1px 2px rgba(16,26,48,.06)}
.card h3{margin:0;font-size:16.5px}
.card p{margin:0;font-size:13.5px;color:#3c4a63;flex:1}
.top{display:flex;gap:6px}
.badge{font-size:11px;border-radius:8px;padding:1px 8px;color:#fff;background:#5a6b8c}
.t-page{background:#2f6fed}.t-app{background:#7a4fe0}.t-site{background:#1a9e5c}.t-store{background:#d98200}.t-report{background:#5a6b8c}
.badge.ok{background:#1a9e5c}
.meta{display:flex;gap:10px;flex-wrap:wrap;font-size:11.5px;color:#7c8aa5}
.btn{align-self:flex-start;margin-top:4px;background:#101a30;color:#fff;text-decoration:none;border-radius:10px;padding:7px 14px;font-size:13px}
.btn:hover{background:#2f6fed}
.empty{display:none;background:#fff;border-radius:14px;padding:18px;text-align:center;color:#5a6b8c}
footer{text-align:center;font-size:12px;color:#7c8aa5;padding:24px 0}
h2{font-size:19px;margin:26px 0 8px}
"""
page=f"""<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>الدليل الشامل — كل مخرجات الشغل</title>
<meta name="description" content="دليل واحد لكل المشاريع والمخرجات المنشورة: بحث وفلاتر وخريطة، محدّث تلقائيًا.">
<style>{css}</style></head><body>
<header><h1>الدليل الشامل</h1>
<p>كل مخرج منشور عندنا في صفحة واحدة · بحث وفلاتر وخريطة · آخر تحديث {now.strftime('%Y-%m-%d %H:%M')} (القاهرة)</p></header>
<div class="wrap">
<div class="stats"><div class="stat">إجمالي المخرجات: {len(items)}</div><div class="stat">مواقع وصفحات: {sum(1 for i in items if i['type'] in ('site','page','app'))}</div><div class="stat">متاجر: {sum(1 for i in items if i['type']=='store')}</div><div class="stat">تقارير: {sum(1 for i in items if i['type']=='report')}</div></div>
<h2>الخريطة</h2>
{''.join(svg)}
<h2>المخرجات</h2>
<div class="search"><input id="q" type="search" placeholder="ابحث بالاسم أو الوصف أو الرابط…" aria-label="بحث"></div>
<div class="filters"><b>النوع:</b>{chips}</div>
<div class="filters"><b>القسم:</b>{cchips}</div>
<div class="filters"><b>الحساب:</b>{achips}</div>
<div class="grid" id="grid">{''.join(cards)}</div>
<div class="empty" id="empty">مفيش نتائج مطابقة — جرّب كلمة تانية أو امسح الفلاتر.</div>
<footer>الصفحة دي بتتولد آليًا من سجل المخرجات + قوائم الدرايف، وبتتحدّث مع كل دورة. مفيش هنا أي بيانات دخول أو جرد حسابات.</footer>
</div>
<script>
var state={{q:'',type:'',cat:'',acct:''}};
var cards=[].slice.call(document.querySelectorAll('.card'));
function apply(){{
 var shown=0;
 cards.forEach(function(c){{
  var ok=(!state.q||c.dataset.q.indexOf(state.q)>-1)&&(!state.type||c.dataset.type===state.type)&&(!state.cat||c.dataset.cat===state.cat)&&(!state.acct||c.dataset.acct===state.acct);
  c.style.display=ok?'':'none'; if(ok)shown++;
 }});
 document.getElementById('empty').style.display=shown?'none':'block';
 document.querySelectorAll('.chip').forEach(function(b){{b.classList.toggle('on',state[b.dataset.f]===b.dataset.v);}});
}}
document.getElementById('q').addEventListener('input',function(e){{state.q=e.target.value.trim().toLowerCase();apply();}});
document.querySelectorAll('.chip').forEach(function(b){{b.addEventListener('click',function(){{
 var f=b.dataset.f; state[f]=(state[f]===b.dataset.v)?'':b.dataset.v; apply();
}});}});
document.querySelectorAll('.node').forEach(function(g){{g.addEventListener('click',function(){{
 state.cat=(state.cat===g.dataset.cat)?'':g.dataset.cat; apply();
 document.getElementById('grid').scrollIntoView({{behavior:'smooth',block:'start'}});
}});}});
apply();
</script></body></html>"""
open('/tmp/dalil/index.html','w',encoding='utf-8').write(page)
print('ok',len(page))
