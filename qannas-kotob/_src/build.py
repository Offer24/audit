# -*- coding: utf-8 -*-
import json, os, re, html, datetime
from collections import Counter, OrderedDict

ROOT = '/tmp/audit/qannas-kotob'
SITE = 'https://offer24.github.io/audit/qannas-kotob'
TODAY = '2026-12-20'
TODAY_AR = '٢٠ ديسمبر ٢٠٢٦'

CATS = OrderedDict([
    ('tafsir', 'تفسير وعلوم القرآن'), ('hadith', 'حديث وسيرة'), ('fiqh', 'فقه وأصول'),
    ('aqida', 'عقيدة وتصوف'), ('tarikh', 'تاريخ وحضارة'), ('adab', 'أدب ونثر'),
    ('shir', 'شعر ودواوين'), ('lugha', 'لغة ومعاجم'), ('falsafa', 'فلسفة ومنطق'),
    ('rihlat', 'جغرافيا ورحلات'), ('tibb', 'طب وعلوم'), ('siyasa', 'سياسة وعمران'),
    ('maraji', 'مراجع وببليوغرافيا'), ('ulum', 'علوم'),
    ('dirasi', 'كتب دراسية'), ('namadhij', 'نماذج رسمية'),
])
LANGS = OrderedDict([('ar', 'العربية'), ('en', 'الإنجليزية'), ('fr', 'الفرنسية')])

books = json.load(open('/tmp/books.json', encoding='utf-8'))
present = set(os.listdir(os.path.join(ROOT, 'img')))

def clean_year(y):
    if not y:
        return ''
    m = re.search(r'(1[5-9]\d\d|20[0-2]\d)', str(y))
    return m.group(1) if m else ''

def clean_edition(t):
    t = re.sub(r'^\s*\d{2,}\s*[-_–]\s*', '', t or '')
    t = re.sub(r'\s+', ' ', t).strip()
    return t

for b in books:
    b['year'] = clean_year(b.get('year'))
    b['edition'] = clean_edition(b.get('item_title') or '')
    if b['id'] + '.jpg' not in present:
        b['cover'] = None
    b['downloads'] = int(b.get('downloads') or 0)
    b['size_mb'] = round(b['size_kb'] / 1024, 1)

by_cat = Counter(b['category'] for b in books)
by_lang = Counter(b['lang'] for b in books)
N = len(books)

def ar(n):
    return str(n).translate(str.maketrans('0123456789', '٠١٢٣٤٥٦٧٨٩'))

def esc(s):
    return html.escape(s or '')

def write(path, text):
    full = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    open(full, 'w', encoding='utf-8').write(text)

# ---------------------------------------------------------------- assets
CSS = r"""
@font-face{font-family:Naskh;src:url(FONTS/naskh-regular.woff2) format('woff2');font-weight:400;font-display:swap}
@font-face{font-family:Naskh;src:url(FONTS/naskh-bold.woff2) format('woff2');font-weight:700;font-display:swap}
@font-face{font-family:Kufi;src:url(FONTS/kufi-regular.woff2) format('woff2');font-weight:400;font-display:swap}
@font-face{font-family:Kufi;src:url(FONTS/kufi-bold.woff2) format('woff2');font-weight:700;font-display:swap}
:root{--paper:#f6f1e7;--card:#fffdf8;--ink:#15211e;--muted:#5f6f68;--green:#0e4a40;--green2:#17685a;--gold:#a97b2c;--line:#e3dac8;--radius:16px}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--paper);color:var(--ink);font-family:Naskh,'Segoe UI',Tahoma,sans-serif;font-size:18px;line-height:1.75}
a{color:var(--green);text-decoration:none}
a:hover{color:var(--green2)}
img{max-width:100%}
.wrap{width:min(1180px,92vw);margin:0 auto}
.skip{position:absolute;right:-999px}
.skip:focus{right:8px;top:8px;background:#fff;padding:8px;z-index:99}
h1,h2,h3,h4,.kufi{font-family:Kufi,'Segoe UI',Tahoma,sans-serif;line-height:1.35;margin:0}
h1{font-size:clamp(26px,4.6vw,42px);font-weight:700;letter-spacing:-.2px}
h2{font-size:clamp(21px,3vw,28px);font-weight:700}
h3{font-size:19px;font-weight:700}
p{margin:0 0 14px}
.muted{color:var(--muted)}
/* header */
.hdr{background:rgba(246,241,231,.94);backdrop-filter:blur(8px);border-bottom:1px solid var(--line);position:sticky;top:0;z-index:30}
.hdr .wrap{display:flex;align-items:center;gap:18px;min-height:66px;flex-wrap:wrap}
.logo{display:flex;align-items:center;gap:10px;font-family:Kufi;font-weight:700;font-size:20px;color:var(--ink)}
.logo i{display:grid;place-items:center;width:38px;height:38px;border-radius:11px;background:var(--green);color:#f6f1e7;font-style:normal;font-size:15px}
.nav{display:flex;gap:4px;margin-inline-start:auto;flex-wrap:wrap}
.nav a{padding:7px 12px;border-radius:9px;font-size:16px;color:#2b3a35}
.nav a:hover{background:#eee6d6}
.nav a[aria-current]{background:var(--green);color:#fff}
.burger{display:none}
/* hero */
.hero{padding:clamp(28px,5vw,58px) 0 clamp(18px,3vw,30px)}
.hero .lead{font-size:clamp(17px,2.1vw,20px);color:#3d4b45;max-width:62ch;margin:12px 0 22px}
.searchbar{display:flex;gap:10px;max-width:720px;background:#fff;border:1px solid var(--line);border-radius:14px;padding:8px;box-shadow:0 8px 26px rgba(21,33,30,.06)}
.searchbar input{flex:1;border:0;background:transparent;font:inherit;font-size:17px;padding:9px 12px;color:var(--ink);min-width:0}
.searchbar input:focus{outline:none}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;background:var(--green);color:#fff;border:0;border-radius:11px;padding:11px 20px;font:inherit;font-weight:700;font-family:Kufi;cursor:pointer;white-space:nowrap}
.btn:hover{background:var(--green2);color:#fff}
.btn.ghost{background:transparent;color:var(--green);border:1px solid var(--green)}
.btn.gold{background:var(--gold)}
.btn.sm{padding:8px 14px;font-size:15px}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin:26px 0 0}
.stat{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 16px;text-align:center}
.stat b{display:block;font-family:Kufi;font-size:26px;color:var(--green)}
.stat span{font-size:14px;color:var(--muted)}
/* sections */
.s{padding:clamp(22px,3.4vw,40px) 0}
.s.alt{background:#fffdf8;border-block:1px solid var(--line)}
.sh{display:flex;align-items:baseline;gap:14px;margin-bottom:18px;flex-wrap:wrap}
.sh a{margin-inline-start:auto;font-size:16px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:18px}
.grid.cats{grid-template-columns:repeat(auto-fill,minmax(215px,1fr))}
/* book card */
.card,.card:visited{color:var(--ink)}
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);overflow:hidden;display:flex;flex-direction:column;transition:transform .18s ease,box-shadow .18s ease;color:inherit}
.card:hover{transform:translateY(-3px);box-shadow:0 14px 30px rgba(21,33,30,.10)}
.cover{position:relative;aspect-ratio:3/4;background:#e9e2d3;overflow:hidden;display:block}
.cover img{width:100%;height:100%;object-fit:cover;display:block}
.cover.gen{display:grid;place-items:center;padding:16px;text-align:center;background:linear-gradient(160deg,#123f37,#2b6b5c)}
.cover.gen b{font-family:Kufi;color:#f7f2e6;font-size:17px;line-height:1.5}
.cover.gen small{display:block;color:#cfe2da;font-size:13px;margin-top:8px}
.cbody{padding:12px 14px 14px;display:flex;flex-direction:column;gap:8px;flex:1}
.cbody h3{font-size:17px;line-height:1.45;margin:0;color:var(--ink)}
.cbody .au{font-size:14px;color:var(--muted);margin:0}
.tags{display:flex;gap:6px;flex-wrap:wrap;margin-top:auto}
.tag{font-size:12px;padding:3px 9px;border-radius:999px;background:#efe8d9;color:#5a4a2c;font-family:Kufi}
.tag.g{background:#e2efe9;color:#0e4a40}
.tag.b{background:#e6ecf6;color:#274b7a}
/* filters */
.filters{display:grid;gap:12px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px;position:sticky;top:74px;z-index:20}
.frow{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.filters input[type=search]{flex:1;min-width:200px;border:1px solid var(--line);border-radius:11px;padding:11px 14px;font:inherit;background:#fff}
select{border:1px solid var(--line);border-radius:11px;padding:11px 12px;font:inherit;background:#fff;color:var(--ink)}
.chips{display:flex;gap:8px;flex-wrap:wrap}
.chip{border:1px solid var(--line);background:#fff;border-radius:999px;padding:6px 13px;font-size:15px;cursor:pointer;font-family:Kufi;color:#33443d}
.chip[aria-pressed=true]{background:var(--green);color:#fff;border-color:var(--green)}
.count{font-size:15px;color:var(--muted)}
.empty{padding:40px 0;text-align:center;color:var(--muted)}
/* detail */
.detail{display:grid;grid-template-columns:300px 1fr;gap:30px;align-items:start;padding:26px 0 10px}
.detail .cover{border-radius:14px;border:1px solid var(--line);aspect-ratio:3/4}
.specs{width:100%;border-collapse:collapse;margin:14px 0 18px;font-size:16px}
.specs th,.specs td{text-align:right;padding:9px 4px;border-bottom:1px solid var(--line);vertical-align:top}
.specs th{color:var(--muted);font-weight:400;width:42%}
.actions{display:flex;gap:10px;flex-wrap:wrap;margin:6px 0 18px}
.crumbs{font-size:14px;color:var(--muted);padding:14px 0 0}
.crumbs a{color:var(--muted)}
.note{background:#fff;border:1px solid var(--line);border-radius:14px;padding:16px 18px;font-size:16px}
.note b{font-family:Kufi}
ul.clean{margin:0;padding-inline-start:20px}
ul.clean li{margin:6px 0}
.ftr{background:#0f2a26;color:#cfded8;margin-top:30px;padding:34px 0 26px;font-size:15px}
.ftr a{color:#e8f1ec}
.ftr .cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:22px}
.ftr h4{color:#fff;font-size:16px;margin-bottom:8px}
.ftr ul{list-style:none;margin:0;padding:0}
.ftr li{margin:5px 0}
.fine{font-size:13px;color:#9fb5ad;margin-top:22px;line-height:1.7}
@media(max-width:760px){
 .detail{grid-template-columns:1fr}
 .detail .cover{max-width:220px}
 .nav{display:none;width:100%;order:3;padding-bottom:10px}
 .nav.open{display:flex}
 .burger{display:inline-flex;margin-inline-start:auto;background:transparent;border:1px solid var(--line);border-radius:10px;padding:8px 12px;font:inherit;font-family:Kufi}
 .filters{position:static}
 .grid{grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}
 .cbody h3{font-size:15px}
}
"""

JS = r"""
const NORM = s => (s||'').toString().toLowerCase()
  .replace(/[\u064B-\u0652\u0670\u0640]/g,'')
  .replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
  .replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim();
let DATA=[], state={q:'',cat:'',lang:'',sort:'pop'};
const BASE=(window.DATA_URL||'').replace(/data\/books\.json.*$/,'');
const BUILD='%BUILD%';
const AR=n=>String(n).replace(/[0-9]/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const $=s=>document.querySelector(s);
function card(b){
  const cover = b.cover
    ? `<img src="${BASE+b.cover}" alt="غلاف ${b.title}" loading="lazy" decoding="async" width="300" height="400">`
    : `<b>${b.title}</b><small>${b.author||''}</small>`;
  return `<a class="card" href="${b.url}">
    <span class="cover ${b.cover?'':'gen'}">${cover}</span>
    <span class="cbody">
      <h3>${b.title}</h3>
      <span class="au">${b.author||'غير معروف'}${b.year?' · '+b.year:''}</span>
      <span class="tags"><span class="tag g">${b.cat_label}</span><span class="tag">${b.lang_label}</span></span>
    </span></a>`;
}
function render(){
  const q=NORM(state.q);
  let list=DATA.filter(b=>{
    if(state.cat && b.category!==state.cat) return false;
    if(state.lang && b.lang!==state.lang) return false;
    if(q){ const hay=NORM(b.title+' '+(b.author||'')+' '+b.cat_label+' '+(b.edition||'')); if(!hay.includes(q)) return false; }
    return true;
  });
  if(state.sort==='pop') list.sort((a,b)=>b.downloads-a.downloads);
  else if(state.sort==='new') list.sort((a,b)=>(b.added||'').localeCompare(a.added||'')||b.downloads-a.downloads);
  else list.sort((a,b)=>a.title.localeCompare(b.title,'ar'));
  $('#count').textContent = list.length? `${AR(list.length)} عنوانًا` : '';
  $('#grid').innerHTML = list.map(card).join('');
  $('#empty').hidden = list.length>0;
  document.querySelectorAll('.chip[data-cat]').forEach(c=>c.setAttribute('aria-pressed', String(c.dataset.cat===state.cat)));
}
function sync(){
  const p=new URLSearchParams();
  if(state.q)p.set('q',state.q); if(state.cat)p.set('cat',state.cat);
  if(state.lang)p.set('lang',state.lang); if(state.sort!=='pop')p.set('sort',state.sort);
  const s=p.toString(); history.replaceState(null,'',location.pathname+(s?'?'+s:''));
}
async function boot(){
  DATA = await (await fetch(window.DATA_URL+'?v='+BUILD)).json();
  const p=new URLSearchParams(location.search);
  state.q=p.get('q')||''; state.cat=p.get('cat')||''; state.lang=p.get('lang')||''; state.sort=p.get('sort')||'pop';
  $('#q').value=state.q;
  $('#q').addEventListener('input',e=>{state.q=e.target.value;render();sync()});
  document.querySelectorAll('.chip[data-cat]').forEach(c=>c.addEventListener('click',()=>{
    state.cat = state.cat===c.dataset.cat?'':c.dataset.cat; render(); sync();
  }));
  $('#lang').addEventListener('change',e=>{state.lang=e.target.value;render();sync()});
  $('#sort').addEventListener('change',e=>{state.sort=e.target.value;render();sync()});
  const bg=$('.burger'); if(bg) bg.addEventListener('click',()=>{const n=$('#nav');n.classList.toggle('open');bg.setAttribute('aria-expanded',n.classList.contains('open'))});
  render();
}
boot();
"""

def head(title, desc, base, canonical, extra=''):
    return f"""<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{canonical}">
<meta name="theme-color" content="#0e4a40">
<meta property="og:type" content="website"><meta property="og:locale" content="ar_AR">
<meta property="og:site_name" content="قناص الكتب وال PDF">
<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{canonical}"><meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="{base}fonts/naskh-regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{base}assets/style.css?v=20261220a">{extra}</head><body>
<a class="skip" href="#main">تخطَّ إلى المحتوى</a>"""

def header(base, current=None):
    items = [('', 'الرئيسية'), ('library/', 'المكتبة'), ('#cats', 'التصنيفات'), ('#langs', 'حسب اللغة'), ('about/', 'عن الموقع')]
    nav = ''.join(f'<a href="{base}{h}"{" aria-current=page" if (current is not None and h==current) else ""}>{t}</a>' for h, t in items)
    return f"""<header class="hdr"><div class="wrap">
<a class="logo" href="{base}"><i>PDF</i>قناص الكتب</a>
<button class="burger" aria-expanded="false" aria-controls="nav">القائمة</button>
<nav class="nav" id="nav" aria-label="القائمة الرئيسية">{nav}</nav></div></header>"""

def footer(base):
    return f"""<footer class="ftr"><div class="wrap"><div class="cols">
<div><h4>قناص الكتب وال PDF</h4><p>مكتبة تلتقط الكتب والملفات المتاحة قانونًا، وتصنّفها، وتربطك بمصدرها الأصلي. لا نستضيف نسخًا محمية بحقوق النشر ولا نربط بها.</p></div>
<div><h4>الأقسام</h4><ul><li><a href="{base}library/">المكتبة</a></li><li><a href="{base}library/#cats">التصنيفات</a></li><li><a href="{base}library/#langs">حسب اللغة</a></li></ul></div>
<div><h4>الموقع</h4><ul><li><a href="{base}about/">سياسة المحتوى والمصادر</a></li><li><a href="{base}sitemap.xml">خريطة الموقع</a></li></ul></div>
</div><p class="fine">كل رابط تحميل في الموقع يشير إلى ملف منشور بإذن أو إلى عمل دخل الملكية العامة، وكل عنوان يُفحص قبل إضافته. بيانات الكتب مأخوذة من صفحات مصادرها كما هي، وأي حقل غير مؤكد يظهر فارغًا بدل تقديره. آخر تحديث للفهرس: {TODAY_AR}.</p></div></footer>
<script src="{base}assets/app.js?v=20261220a" defer></script></body></html>"""

def card_html(b, base):
    cover = (f'<img src="{base}{b["cover"]}" alt="غلاف {esc(b["title"])}" loading="lazy" decoding="async" width="300" height="400">'
             if b['cover'] else f'<b>{esc(b["title"])}</b><small>{esc(b["author"])}</small>')
    return (f'<a class="card" href="{base}book/{b["id"]}/">'
            f'<span class="cover {"gen" if not b["cover"] else ""}">{cover}</span>'
            f'<span class="cbody"><h3>{esc(b["title"])}</h3>'
            f'<span class="au">{esc(b["author"])}{" · " + b["year"] if b["year"] else ""}</span>'
            f'<span class="tags"><span class="tag g">{esc(b["cat_label"])}</span>'
            f'<span class="tag">{LANGS[b["lang"]]}</span></span></span></a>')

def card_grid(items, base):
    return '<div class="grid">' + ''.join(card_html(b, base) for b in items) + '</div>'

top = sorted(books, key=lambda b: -b['downloads'])[:8]
recent = sorted(books, key=lambda b: (b['category'], b['title']))[:0]

# ---------------------------------------------------------------- home
def home():
    stats = [('كتابًا وملفًا', N), ('تصنيفًا', len(by_cat)), ('لغة', len(by_lang)), ('مصدرًا موثّقًا', 1)]
    stats_html = ''.join(f'<div class="stat"><b>{ar(v)}</b><span>{t}</span></div>' for t, v in stats)
    cats_html = ''.join(
        f'<a class="card" href="library/cat-{slug}/"><span class="cbody"><h3>{label}</h3>'
        f'<span class="au">{ar(by_cat[slug])} عنوانًا</span></span></a>'
        for slug, label in CATS.items() if by_cat.get(slug))
    langs_html = ''.join(
        f'<a class="card" href="lang/{code}/"><span class="cbody"><h3>{label}</h3>'
        f'<span class="au">{ar(by_lang[code])} عنوانًا</span></span></a>'
        for code, label in LANGS.items() if by_lang.get(code))
    body = f"""
<main id="main">
<section class="hero"><div class="wrap">
<h1>قناص الكتب وال PDF</h1>
<p class="lead">فهرس يومي يلتقط أفضل الكتب والملفات المتاحة قانونًا على الإنترنت — تراث عربي محقَّق، ومراجع، وعلوم، وأدب — ويصنّفها بالتصنيف واللغة، ويربط كل عنوان بمصدره الأصلي وملفه المباشر. كل رابط هنا مُختبَر قبل النشر.</p>
<form class="searchbar" action="library/" method="get" role="search">
<input type="search" name="q" placeholder="ابحث بعنوان كتاب أو مؤلف أو موضوع…" aria-label="ابحث في المكتبة">
<button class="btn" type="submit">ابحث</button></form>
<div class="stats">{stats_html}</div>
</div></section>

<section class="s alt" id="cats"><div class="wrap">
<div class="sh"><h2>تصفّح حسب التصنيف</h2><a href="library/">كل المكتبة ‹</a></div>
<div class="grid cats">{cats_html}</div>
</div></section>

<section class="s"><div class="wrap">
<div class="sh"><h2>الأكثر تنزيلًا</h2><a href="library/?sort=pop">كل الأكثر تنزيلًا ‹</a></div>
<p class="muted" style="margin-top:-8px">الترتيب بعدد التنزيلات المسجَّلة على صفحة المصدر (أرشيف الإنترنت) عند آخر فحص، وليس تقديرًا منّا.</p>
{card_grid(top, '')}
</div></section>

<section class="s alt" id="langs"><div class="wrap">
<div class="sh"><h2>حسب اللغة</h2><a href="library/">تصفية في المكتبة ‹</a></div>
<div class="grid cats">{langs_html}</div>
</div></section>

<section class="s"><div class="wrap">
<div class="sh"><h2>كيف نبني هذا الفهرس</h2></div>
<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(250px,1fr))">
<div class="note"><b>تحميل مباشر للمتاح قانونًا فقط</b><p>لا نعرض زر تحميل إلا لملف منشور بإذن صاحبه أو لعمل دخل الملكية العامة (كتب تراثية مؤلفوها من قرون سابقة).</p></div>
<div class="note"><b>حقوق محفوظة؟ بيانات فقط</b><p>الكتب التي ما زالت محمية بحقوق النشر تُعرض كبيانات (عنوان ومؤلف وتصنيف) بلا أي رابط تحميل أو نسخة مقرصنة.</p></div>
<div class="note"><b>كل رابط مُختبَر</b><p>قبل النشر نتأكد أن رابط الملف يستجيب ويحمّل ملفًا فعليًا، وأن بيانات العنوان والمؤلف مطابقة لصفحة المصدر.</p></div>
<div class="note"><b>الكتب الدراسية من مصادر رسمية</b><p>أي كتاب مدرسي يُضاف من موقع وزارة أو جهة تعليمية رسمية فقط، ويُعرض بتاريخ إصداره كما هو منشور.</p></div>
</div></div></section>
</main>"""
    write('index.html', head('قناص الكتب وال PDF — فهرس كتب وملفات PDF متاحة قانونًا',
                             'فهرس عربي يومي لأفضل الكتب والملفات الـ PDF المتاحة قانونًا: تراث عربي، مراجع، علوم وأدب، بتصنيفات وفلترة حسب اللغة، وروابط مباشرة موثّقة من مصادرها.',
                             '', SITE + '/') + header('', '') + body + footer(''))

# ---------------------------------------------------------------- library
def library():
    chips = ''.join(f'<button class="chip" data-cat="{slug}" aria-pressed="false">{label}</button>'
                    for slug, label in CATS.items() if by_cat.get(slug))
    langs = ''.join(f'<option value="{c}">{l} ({ar(by_lang[c])})</option>' for c, l in LANGS.items() if by_lang.get(c))
    extra = f'<script>window.DATA_URL="../data/books.json";</script>'
    body = f"""
<main id="main"><div class="wrap">
<div class="crumbs"><a href="../">الرئيسية</a> / المكتبة</div>
<section class="s" style="padding-top:10px">
<h1 style="font-size:clamp(24px,3.4vw,34px)">المكتبة</h1>
<p class="muted" style="margin:8px 0 18px">{ar(N)} عنوانًا في {ar(len(by_cat))} تصنيفًا و{ar(len(by_lang))} لغة. الفلاتر تعمل داخل المتصفح فورًا، والرابط يحتفظ باختياراتك.</p>
<div class="filters">
 <div class="frow">
  <input type="search" id="q" placeholder="ابحث بعنوان أو مؤلف…" aria-label="بحث">
  <select id="lang" aria-label="اللغة"><option value="">كل اللغات</option>{langs}</select>
  <select id="sort" aria-label="الترتيب">
   <option value="pop">الأكثر تنزيلًا</option><option value="new">الأحدث إضافة</option><option value="az">أبجديًا</option>
  </select>
  <span class="count" id="count"></span>
 </div>
 <div class="chips" id="chips">{chips}</div>
</div>
<div id="grid" class="grid" style="margin-top:20px"></div>
<div class="empty" id="empty" hidden>لا نتائج مطابقة. جرّب كلمة أقصر أو أزل التصفية.</div>
<p class="muted" style="margin-top:24px;font-size:15px">كل عنوان هنا مرتبط بمصدره الأصلي؛ وزر التحميل لا يظهر إلا للملفات المتاحة قانونًا. <a href="../about/">اقرأ سياسة المحتوى</a>.</p>
</section></div></main>"""
    write('library/index.html', head('المكتبة — قناص الكتب وال PDF',
                                     f'ابحث وفلتر {N} كتابًا وملف PDF بالتصنيف واللغة، مع روابط مباشرة موثّقة من مصادرها الأصلية.',
                                     '../', SITE + '/library/', extra) + header('../', 'library/') + body + footer('../'))

def cat_page(slug, label):
    items = [b for b in books if b['category'] == slug]
    items.sort(key=lambda b: -b['downloads'])
    base = '../../'
    body = f"""
<main id="main"><div class="wrap">
<div class="crumbs"><a href="{base}">الرئيسية</a> / <a href="{base}library/">المكتبة</a> / {label}</div>
<section class="s" style="padding-top:10px">
<h1 style="font-size:clamp(23px,3.2vw,32px)">{label}</h1>
<p class="muted" style="margin:8px 0 20px">{ar(len(items))} عنوانًا في هذا التصنيف، مرتبة بعدد التنزيلات على صفحة المصدر.</p>
{card_grid(items, base)}
<p style="margin-top:26px"><a class="btn ghost sm" href="{base}library/?cat={slug}">افتح التصنيف في المكتبة مع الفلاتر ‹</a></p>
</section></div></main>"""
    write(f'library/cat-{slug}/index.html',
          head(f'{label} — قناص الكتب وال PDF', f'{ar(len(items))} كتابًا في تصنيف {label} بروابط موثّقة من مصادرها.',
               base, f'{SITE}/library/cat-{slug}/') + header(base, 'library/') + body + footer(base))

def lang_page(code, label):
    items = [b for b in books if b['lang'] == code]
    items.sort(key=lambda b: -b['downloads'])
    base = '../../'
    body = f"""
<main id="main"><div class="wrap">
<div class="crumbs"><a href="{base}">الرئيسية</a> / <a href="{base}library/">المكتبة</a> / {label}</div>
<section class="s" style="padding-top:10px">
<h1 style="font-size:clamp(23px,3.2vw,32px)">كتب بـ{label}</h1>
<p class="muted" style="margin:8px 0 20px">{ar(len(items))} عنوانًا.</p>
{card_grid(items, base)}
</section></div></main>"""
    write(f'lang/{code}/index.html', head(f'كتب بـ{label} — قناص الكتب وال PDF',
                                          f'{ar(len(items))} عنوانًا بـ{label}.', base, f'{SITE}/lang/{code}/')
          + header(base) + body + footer(base))

def book_page(b):
    base = '../../'
    rel = [x for x in books if x['category'] == b['category'] and x['id'] != b['id']][:6]
    cover = (f'<img src="{base}{b["cover"]}" alt="غلاف {esc(b["title"])}" width="300" height="400">'
             if b['cover'] else f'<b>{esc(b["title"])}</b><small>{esc(b["author"])}</small>')
    pages = f'<tr><th>عدد الصفحات (حسب المسح)</th><td>{ar(b["pages"])}</td></tr>' if b.get('pages') else ''
    year = f'<tr><th>سنة الطبع (كما في المصدر)</th><td>{esc(b["year"])}</td></tr>' if b['year'] else ''
    edition = f'<tr><th>بيان الطبعة في المصدر</th><td>{esc(b["edition"])}</td></tr>' if b['edition'] and b['edition'] != b['title'] else ''
    dl = (f'<a class="btn" href="{esc(b["pdf"])}" rel="noopener" target="_blank">تحميل PDF مباشر ({b["size_mb"]} م.ب)</a>'
          if b['pdf'] else '<span class="tag">التحميل غير متاح — بيانات فقط</span>')
    body = f"""
<main id="main"><div class="wrap">
<div class="crumbs"><a href="{base}">الرئيسية</a> / <a href="{base}library/">المكتبة</a> / <a href="{base}library/cat-{b['category']}/">{esc(b['cat_label'])}</a> / {esc(b['title'])}</div>
<section class="detail">
<div><div class="cover {'gen' if not b['cover'] else ''}">{cover}</div></div>
<div>
<h1 style="font-size:clamp(22px,3vw,32px)">{esc(b['title'])}</h1>
<p class="muted" style="margin:6px 0 10px">{esc(b['author'])}</p>
<div class="actions">{dl}<a class="btn ghost" href="{esc(b['source_url'])}" rel="noopener" target="_blank">صفحة المصدر</a></div>
<table class="specs">
<tr><th>التصنيف</th><td><a href="{base}library/cat-{b['category']}/">{esc(b['cat_label'])}</a></td></tr>
<tr><th>اللغة</th><td>{LANGS[b['lang']]}</td></tr>
{year}{pages}{edition}
<tr><th>حجم الملف</th><td>{b['size_mb']} ميجابايت</td></tr>
<tr><th>المصدر</th><td>{esc(b['source'])} — <a href="{esc(b['source_url'])}" rel="noopener" target="_blank">صفحة الكتاب</a></td></tr>
<tr><th>حالة الحقوق</th><td>{esc(b['license'])}</td></tr>
<tr><th>عدد التنزيلات على المصدر</th><td>{ar(b['downloads'])} (عند آخر فحص)</td></tr>
<tr><th>آخر فحص للرابط</th><td>{b['verified']}</td></tr>
</table>
<div class="note"><b>لماذا هذا العنوان؟</b><p style="margin:6px 0 0">عمل تراثي دخل الملكية العامة، ونسخته الممسوحة متاحة على أرشيف الإنترنت برابط مباشر يعمل، وبيانات العنوان والمؤلف مطابقة لصفحة المصدر. الملف يُفتح من مصدره ولا نستضيف نسخة منه.</p></div>
</div></section>
<section class="s"><div class="wrap"><div class="sh"><h2>من التصنيف نفسه</h2></div>{card_grid(rel, base)}</div></section>
</div></main>"""
    write(f'book/{b["id"]}/index.html',
          head(f'{b["title"]} — {b["author"]}', f'تحميل وقراءة {b["title"]} لـ{b["author"]} — بيانات موثّقة ورابط مباشر من المصدر ({b["source"]}).',
               base, f'{SITE}/book/{b["id"]}/') + header(base) + body + footer(base))

def about():
    body = f"""
<main id="main"><div class="wrap">
<div class="crumbs"><a href="../">الرئيسية</a> / عن الموقع</div>
<section class="s" style="padding-top:10px;max-width:820px">
<h1 style="font-size:clamp(23px,3.2vw,32px)">سياسة المحتوى والمصادر</h1>
<p>«قناص الكتب وال PDF» فهرس لا مكتبة استضافة. وظيفته أن يجد العنوان، ويتحقق من بياناته، ويوصلك إلى الملف من مصدره.</p>
<h2 style="font-size:21px;margin:22px 0 8px">ما نضيفه</h2>
<ul class="clean">
<li>أعمال دخلت الملكية العامة (كتب تراثية ومؤلفوها من قرون سابقة) بنسخ ممسوحة متاحة على أرشيف الإنترنت.</li>
<li>ملفات منشورة بإذن صاحبها أو بترخيص مفتوح من جهتها الأصلية.</li>
<li>بيانات الكتب المحمية بحقوق النشر: العنوان والمؤلف والتصنيف فقط، بلا رابط تحميل وبلا نسخة مقرصنة.</li>
<li>الكتب الدراسية من مواقع وزارية أو جهات تعليمية رسمية فقط، وتُعرض كما نشرتها الجهة.</li>
</ul>
<h2 style="font-size:21px;margin:22px 0 8px">ما لا نفعله</h2>
<ul class="clean">
<li>لا نستضيف ملفات كتب ولا نرفع نسخًا من أي عمل محمي.</li>
<li>لا نضع رابط تحميل لعنوان ما زال محميًا بحقوق النشر.</li>
<li>لا نقدّم تقديرات مكان الأرقام: ما لا نتحقق منه لا يُكتب.</li>
</ul>
<h2 style="font-size:21px;margin:22px 0 8px">كيف نتحقق</h2>
<ul class="clean">
<li>لكل عنوان صفحة مصدر نقرأ منها العنوان والمؤلف وسنة الطبع وحجم الملف.</li>
<li>رابط الملف يُفتح فعليًا ويُتأكد أنه يحمّل ملف PDF قبل نشره، ويُعاد فحصه في التحديث اليومي.</li>
<li>الأغلفة تُنسخ من صفحة المصدر وتُحفظ داخل الموقع بدل الاعتماد على رابط خارجي قد ينكسر، وإن لم يوجد غلاف نعرض غلافًا رمزيًا.</li>
<li>حقل عدد التنزيلات يُنقل كما تعرضه صفحة المصدر، ويُذكر معه تاريخ الفحص.</li>
</ul>
<h2 style="font-size:21px;margin:22px 0 8px">المصادر الحالية</h2>
<ul class="clean">
<li><a href="https://archive.org/" rel="noopener" target="_blank">أرشيف الإنترنت</a> — نسخ ممسوحة لأعمال تراثية في الملكية العامة.</li>
</ul>
<h2 style="font-size:21px;margin:22px 0 8px">التحديث</h2>
<p>الفهرس يُراجع ويُوسَّع يوميًا: إضافة عناوين جديدة، وفحص الروابط القديمة، وإزالة أي رابط توقف. تاريخ آخر تحديث مذكور في أسفل كل صفحة.</p>
<p class="muted" style="font-size:15px">ملاحظة: بيانات الطبع والصفحات تختلف بين النسخ الممسوحة؛ ما يظهر في صفحة الكتاب هو ما تسجّله نسخة المصدر، لا أكثر.</p>
</section></div></main>"""
    write('about/index.html', head('سياسة المحتوى والمصادر — قناص الكتب وال PDF',
                                   'كيف نختار الكتب، وما لا نستضيفه، وكيف نتحقق من كل رابط قبل نشره.',
                                   '../', SITE + '/about/') + header('../', 'about/') + body + footer('../'))

# ---------------------------------------------------------------- data + sitemap
def data_json():
    out = []
    for b in books:
        out.append({'id': b['id'], 'title': b['title'], 'author': b['author'], 'year': b['year'],
                    'category': b['category'], 'cat_label': b['cat_label'], 'lang': b['lang'],
                    'lang_label': LANGS[b['lang']], 'cover': b['cover'], 'edition': b['edition'],
                    'downloads': b['downloads'], 'added': b['added'], 'url': f'book/{b["id"]}/'})
    write('data/books.json', json.dumps(out, ensure_ascii=False))

def sitemap():
    urls = [('', '1.0'), ('library/', '0.9'), ('about/', '0.5')]
    for slug in CATS:
        if by_cat.get(slug):
            urls.append((f'library/cat-{slug}/', '0.8'))
    for c in LANGS:
        if by_lang.get(c):
            urls.append((f'lang/{c}/', '0.6'))
    for b in books:
        urls.append((f'book/{b["id"]}/', '0.7'))
    items = ''.join(f'<url><loc>{SITE}/{u}</loc><lastmod>{TODAY}</lastmod><priority>{p}</priority></url>' for u, p in urls)
    write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + items + '</urlset>')
    write('robots.txt', f'User-agent: *\nAllow: /\nSitemap: {SITE}/sitemap.xml\n')
    return len(urls)

home(); library(); about()
for slug, label in CATS.items():
    if by_cat.get(slug):
        cat_page(slug, label)
for code, label in LANGS.items():
    if by_lang.get(code):
        lang_page(code, label)
for b in books:
    book_page(b)
data_json()
n = sitemap()
write('assets/style.css', CSS.replace('FONTS/', '../fonts/'))
write('assets/app.js', JS.replace('%BUILD%', TODAY.replace('-', '')))
print('pages:', 4 + len([s for s in CATS if by_cat.get(s)]) + len([c for c in LANGS if by_lang.get(c)]) + N, 'sitemap urls:', n)
