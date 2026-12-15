from pathlib import Path
from html import escape as e
import json
from datetime import date
k=json.loads(Path('knowledge.json').read_text()); ar=str.maketrans('0123456789','٠١٢٣٤٥٦٧٨٩'); num=lambda x:str(x).translate(ar)
dec=lambda v: num(str(v)).replace('.','٫')
date_label=lambda t: f'{num(date.fromisoformat(t).day)} '+['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'][date.fromisoformat(t).month-1]+f' {num(date.fromisoformat(t).year)}'
groups={'dog':'الكلاب','cat':'القطط','lion':'الأسود','project':'ملفات المشروع','method':'المنهج'}; n=len(k['milestones']); d=sum(m['done'] for m in k['milestones']); pct=round(d/n*100); cites=lambda ids:' · '.join(f'<a href="#{e(i)}"><bdi>{e(i)}</bdi></a>' for i in ids)
rows=''; allrows=''; sources=''; media=''; cycles=''; questions=''
for g, label in groups.items():
    mm=[m for m in k['milestones'] if m['group']==g]; ss=[s for s in k['sources'] if s['species']==g]
    if mm:
        c=sum(m['done'] for m in mm)
        rows+=f'<div class="barrow"><div><strong>{label}</strong><span>{num(c)} من {num(len(mm))} مراحل</span></div><meter min="0" max="{len(mm)}" value="{c}" aria-label="مراحل {label}">{c}/{len(mm)}</meter></div>'
        allrows+=f'<li><strong>{label}</strong><ul>'+''.join(f'<li>{"مكتمل" if m["done"] else "مفتوح"}: {e(m["label"])}</li>' for m in mm)+'</ul></li>'
    for r in ss:
        sources+=f'<article id="{e(r["id"])}" class="source"><span class="tag">{label} · {e(r["kind"])}</span><h3>{e(r["author"])}، {num(r["year"])}</h3><p>{e(r["finding"])}</p><p class="muted"><b>حد الدليل:</b> {e(r["limit"])}</p><a href="{e(r["url"],quote=True)}">افتح المصدر <bdi>{e(r["id"])}</bdi></a></article>'
for m in k['media']:
    path=e(m['file'],quote=True)
    if m['kind']=='audio': item=f'<audio controls preload="metadata" dir="ltr" aria-label="{e(m["name"])}" src="{path}"></audio>'
    elif m['kind']=='video':
        poster=f' poster="{e(m["poster"],quote=True)}"' if m.get('poster') else ''
        rend=''.join(f'<source src="{e(x["file"],quote=True)}" type="{e(x["type"],quote=True)}">' for x in m.get('renditions',[]))
        item=f'<video controls playsinline preload="metadata"{poster} dir="ltr" aria-label="{e(m["name"])}">{rend}<source src="{path}" type="{e(m.get("mime","video/mp4"),quote=True)}"></video>'
    if m['kind']=='audio' and 'alternate' in m:
        alt=e(m['alternate']['file'],quote=True)
        item=f'<audio controls preload="metadata" dir="ltr" aria-label="{e(m["name"])}"><source src="{alt}" type="audio/mp4"><source src="{path}" type="audio/ogg; codecs=opus"></audio><a class="muted" href="{alt}">نسخة <bdi>AAC/M4A</bdi></a>'
    if m['kind']=='image': item=f'<img src="{path}" alt="{e(m["alt"])}">'
    duration=f'<p class="duration">المدة: {e(m["duration_label"])}</p>' if 'duration_label' in m else ''
    media+=f'<article id="{e(m["id"])}" class="source media-card"><span class="tag">{groups[m["species"]]} · مادة توثيق</span><h3>{e(m["name"])}</h3>{duration}{item}<p>{e(m["status"])}</p><p class="muted"><a href="{e(m["url"],quote=True)}">المصدر</a> · <a href="{e(m["license_url"],quote=True)}"><bdi>{e(m["license"])}</bdi></a> · <bdi>{e(m["credit"])}</bdi></p><a href="{path}">افتح الملف</a></article>'
obs=''.join(f'<li><a href="#{e(o["source_id"])}"><bdi>{e(o["source_id"])}</bdi></a> · <strong>{e(o["evidence"])}</strong><p>{e(o["finding"])}</p><p class="muted">{e(o["limit"])}</p></li>' for o in k['observations'])
for c in reversed(k['cycles']): cycles+=f'<li><time datetime="{e(c["date"])}">{date_label(c["date"])}</time><p>{e(c["summary"])}</p></li>'
punct=lambda s: s if s.endswith(tuple('.!?؟؛…')) else s+'.'
for o in k['open_questions']: questions+=f'<li><strong>{groups[o["species"]]}:</strong> {e(punct(o["question"]))} {e(punct(o["status"]))}</li>'
counts=''
mx=max(sum(s['species']==g for s in k['sources']) for g in ('dog','cat','lion','method'))
for g in ('dog','cat','lion','method'):
    c=sum(s['species']==g for s in k['sources']); counts+=f'<div class="barrow"><div><strong>{groups[g]}</strong><span>{num(c)} {"مصادر" if 3<=c<=10 else "مصدر"}</span></div><meter min="0" max="{mx}" value="{c}" aria-label="عدد مصادر {groups[g]}">{c}</meter></div>'
protocols=''
for p in k['protocols']:
    sessions='' if p['planned_sessions'] is None else f'<p><b>{num(p["completed_sessions"])}</b> من أصل {num(p["planned_sessions"])} (عدد الجلسات المنفذة)</p>'
    protocols+=f'<div class="protocol"><h3>{groups[p["species"]]}</h3><div>{e(p["status"])}</div>{sessions}<div class="muted">الأساس: {cites(p["sources"])}</div></div>'
vc=k.get('visual_coding') or {}; r1=vc.get('round1') or {}; agree=''
if r1:
    cats=['HT','LK','NC','UV']; cf=r1.get('confusion') or {}
    head=''.join(f'<th scope="col"><bdi>{c}</bdi></th>' for c in cats)
    body=''.join('<tr><th scope="row"><bdi>'+a+'</bdi></th>'+''.join(f'<td>{num((cf.get(a) or {}).get(b,0))}</td>' for b in cats)+'</tr>' for a in cats)
    agree=(f'<h3>اتفاق مرمّزين على مقطع <bdi>V02</bdi></h3>'
      f'<p>سبعون نافذة، مدة كل واحدة 0.2 ثانية. اتفاق تام <b>{num(r1["agreement"])} من {num(r1["windows"])}</b> = <bdi>{r1["percent"]}%</bdi>. '
      f'كابا كوهين <bdi><b>{r1["kappa4"]}</b></bdi> على خمسة رموز، و<bdi>{r1["kappa3"]}</bdi> على أربعة رموز بعد استبعاد نوافذ <bdi>UV</bdi>.</p>'
      f'<table class="matrix"><caption>مصفوفة الالتباس: الصفوف ترميز المرمّز الأول، والأعمدة ترميز المرمّز الثاني.</caption><thead><tr><th></th>{head}</tr></thead><tbody>{body}</tbody></table>'
      f'<p>الخلاف يتركّز في الحد بين <bdi>HT</bdi> و<bdi>LK</bdi>، والمرمّز الثاني لم يستخدم <bdi>UV</bdi> إطلاقًا. لذلك هذا اتفاق ضعيف، ولا يُبنى عليه وصف سلوكي. '
      f'<a href="lion-v02-agreement.md">التقرير الكامل ومصفوفة الالتباس</a>.</p>')

LIMITS='<section id="limits" class="block">\n<p class="eyebrow">الحدود</p>\n<h2>حدود الطريقة: ما لم يُقَس ولماذا</h2>\n<p>الترميز المرئي بمعلم على جسم المستفيد <strong>غير قابل للقياس على المواد الحرة المتاحة</strong>، لسببين موثقين بأرقامهما من جولة ٨ نوافذ على مقطع مرخّص بدقته الأصلية (<bdi>1280×720</bdi>):</p>\n<ol>\n<li><strong>جسم المستفيد خارج التركيز.</strong> انحراف التباين المحلي عند معلم الفراء (باتش <bdi>32</bdi>) تراوح بين <bdi>6.4</bdi> و<bdi>13.8</bdi> مستوى رمادي، و<b>٧ من ٨</b> نوافذ تحت الأرضية المعلنة (<bdi>9</bdi>/<bdi>10</bdi>). النسيج غير موجود في المادة، لا أن العتبة مبالغ فيها.</li>\n<li><strong>الحركة تُلتبس المطابقة.</strong> إزاحة طرف الخطم بلغت <bdi>50</bdi> بكسل في <bdi>200</bdi> مللي ثانية، أي نحو <bdi>4%</bdi> من عرض الكادر بين إطارين متتاليين؛ وارتفع خطأ الذهاب-والعودة إلى <bdi>42</bdi>–<bdi>201</bdi> بكسل عند توسيع مدى البحث إلى النسبة الصحيحة، أي أن المتتبِّع يثبت على مواضع خاطئة.</li>\n</ol>\n<h3>مواصفات المادة التي تلزم</h3>\n<ul>\n<li>الحيوانان في <strong>نفس مستوى التركيز</strong>.</li>\n<li>حافة أو نسيج واضح عند باتش <bdi>32</bdi> بكسل.</li>\n<li>حركة أقل من <bdi>25</bdi> بكسل بين إطارين متتاليين.</li>\n</ul>\n<h3>قاعدتان مستخرجتان من التجربة</h3>\n<ul>\n<li><strong>حجم الباتش ثابت <bdi>32</bdi>/<bdi>40</bdi> بكسل.</strong> الذي يتغيّر مع عرض الكادر هو <strong>مدى البحث والعتبة</strong> فقط، لأنهما نسبتان من العرض. تكبير الباتش بنسبة الدقة أنهى الذرى إلى <bdi>0.31</bdi>–<bdi>0.72</bdi>.</li>\n<li><strong>المعلم على حدّ عالي التباين، لا على سطح ناعم.</strong> معلم على سطح اللسان أعطى انحراف تباين <bdi>3.9</bdi>–<bdi>13.9</bdi>؛ ونقله إلى حدّ الشفة أعطى <bdi>33.4</bdi>–<bdi>51.9</bdi> على النوافذ نفسها.</li>\n</ul>\n<p class="muted">هذه الحدود تخص الترميز المرئي وحده. الأرقام المنشورة للاتفاق بين مرمّزين تبقى كما هي بحدودها، ولا تُقرأ على أنها قياس سلوكي.</p>\n</section>'
r3=vc.get('round3') or {}; round3=''
if r3:
    L=r3.get('limits') or []; R=r3.get('rejected_routes') or []; c=r3.get('clip') or {}; sw=r3.get('sweep') or {}
    limits=''.join(f'<li><strong>{e(x["title"])}:</strong> {e(x["text"])}</li>' for x in L)
    routes=''.join(f'<li><strong>{e(x["route"])}</strong> — {e(x["why"])}. <span class="muted">الدليل: {e(x["evidence"])}</span></li>' for x in R)
    round3=(f'<div class="agree round3"><h3>الجولة الثالثة: مقطع جديد و{num(r3["windows"])} نافذة، ومفيش رقم اتفاق</h3>'
      f'<p>جرّبنا جولة على مقطع ثالث مرخّص (<a href="{e(c["url"],quote=True)}"><bdi>Pixabay</bdi></a> · <bdi>{e(c["author"])}</bdi> · <bdi>{e(c["license"])}</bdi>)، '
      f'<bdi>{e(c["size"])}</bdi> · <bdi>{num(c["fps"])}</bdi> إطار/ثانية · <bdi>{c["seconds"]}</bdi> ثانية، مقصوص إلى <bdi>{e(c["frames"])}</bdi>. '
      f'قسّمنا المقطع إلى {num(r3["windows"])} نافذة مدتها <bdi>0.2</bdi> ثانية، ونفّذنا مسح قياس على <bdi>{num(sw.get("positions_per_window",0))}</bdi> موضعًا في كل نافذة: '
      f'{num(sw.get("rows",0))} صف، منها {num(sw.get("measured",0))} قياسًا عدّى بوابات الذروة والهامش والذهاب-والعودة.</p>'
      f'<p><b>النتيجة: مفيش جدول ترميز مختوم، وبالتالي مفيش كابا جديدة.</b> السبب إن معلمًا موثوقًا على طرف الخطم وآخر على فراء المستفيد لم يتوضع لكل نافذة، '
      f'والرقم المنشور يفضل <b>{num(37)} من {num(70)}</b> = <bdi>52.9%</bdi> وكابا <bdi>0.12</bdi>/<bdi>0.13</bdi> على الجولة الأولى بحدودها.</p>'
      f'<h4>ثلاث طرق آلية جُرّبت ورُفضت</h4><ul>{routes}</ul>'
      f'<h4>حدود الطريقة</h4><ul>{limits}</ul>'
      f'<p><b>اللي جاي:</b> {e(r3["next"])}</p></div>')


sg=k.get('signals') or {}; sigblock=''
if sg:
    lv={'a':'أ · دراسة محكّمة','b':'ب · وصف ارتباطي','c':'ج · تعريف سلوكي','d':'د · فرضية'}
    def rows(lst):
        out=''
        for x in lst:
            out+=(f'<tr><td data-label="الإشارة"><strong>{e(x["signal"])}</strong></td><td data-label="النوع">{groups[x["species"]]}</td><td data-label="ما تقوله الدراسة">{e(x["claim"])}</td>'
                  f'<td data-label="المصدر"><a href="#{e(x["source"])}"><bdi>{e(x["source"])}</bdi></a></td><td data-label="درجة الدليل" class="lvl lv{x["level"]}">{lv[x["level"]]}</td>'
                  f'<td data-label="حدّ الدليل" class="muted">{e(x["limit"])}</td></tr>')
        return out
    vis=rows(sg['visual']); snd=rows(sg['sounds'])
    sv=''.join(f'<tr><td data-label="ما تحقّق">{e(x["claim"])}</td><td data-label="المصدر"><a href="#{e(x["source"])}"><bdi>{e(x["source"])}</bdi></a></td><td data-label="درجة الدليل" class="lvl lv{x["level"]}">{lv[x["level"]]}</td><td data-label="حدّ الدليل" class="muted">{e(x["limit"])}</td></tr>' for x in sg['sentences']['verified'])
    op=''.join(f'<li>{e(x)}</li>' for x in sg['sentences']['open'])
    dg=''.join(f'<li>{e(x)}</li>' for x in sg['practical']['dog'])
    ct=''.join(f'<li>{e(x)}</li>' for x in sg['practical']['cat'])
    sigblock=(f'<section id="signals" class="block"><p class="eyebrow">الإشارات والأصوات</p><h2>الإشارات والأصوات ومعانيها</h2>'
      f'<p>{e(sg["intro"])}</p>'
      f'<h3>إشارات بصرية</h3><div class="tablewrap"><table class="sig"><thead><tr><th scope="col">الإشارة</th><th scope="col">النوع</th><th scope="col">ما تقوله الدراسة</th><th scope="col">المصدر</th><th scope="col">درجة الدليل</th><th scope="col">حدّ الدليل</th></tr></thead><tbody>{vis}</tbody></table></div>'
      f'<h3>أصوات</h3><div class="tablewrap"><table class="sig"><thead><tr><th scope="col">الصوت</th><th scope="col">النوع</th><th scope="col">ما تقوله الدراسة</th><th scope="col">المصدر</th><th scope="col">درجة الدليل</th><th scope="col">حدّ الدليل</th></tr></thead><tbody>{snd}</tbody></table></div>'
      f'<h3>تكوين جمل — طبقتان مفصولتان</h3>'
      f'<h4>الطبقة (أ): ما تحقّق فعلًا</h4><div class="tablewrap"><table class="sig"><thead><tr><th scope="col">ما تحقّق</th><th scope="col">المصدر</th><th scope="col">درجة الدليل</th><th scope="col">حدّ الدليل</th></tr></thead><tbody>{sv}</tbody></table></div>'
      f'<p class="muted">أقصى ما تدعمه هذه الطبقة: عنصران (اسم + فعل) عند كلب واحد بعد تدريب طويل، وإشارات مرجعية، ومعالجة منفصلة للكلمة والنبرة. لا أكثر.</p>'
      f'<h4>الطبقة (ب): مفتوح للبحث</h4><ul>{op}</ul>'
      f'<h3>إزاي تستخدمها</h3>'
      f'<div class="panels"><article class="panel"><h3>الكلب</h3><ul>{dg}</ul></article><article class="panel"><h3>القطة</h3><ul>{ct}</ul></article></div>'
      f'<p class="muted">القواعد دي للتعامل اليومي، مش ترجمة. كل بند مبني على درجة الدليل المكتوبة فوقه، واللي مالوش مصدر اتشال.</p></section>')

page='''<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>إشارات الحيوان | سجل الأدلة والاختبارات</title><meta name="description" content="سجل بحثي عربي عن تواصل الكلاب والقطط والأسود، يوثق الدراسات وبروتوكولات الاختبار وما لم يثبت بعد."><meta name="color-scheme" content="light"><link rel="stylesheet" href="style.css"><style>.matrix{width:100%;border-collapse:collapse;margin-block:10px 12px;font-size:.95rem}.matrix caption{text-align:start;color:var(--muted);font-size:.91rem;padding-block-end:6px}.matrix th,.matrix td{border:1px solid var(--line);padding:6px 8px;text-align:center}.matrix thead th{background:var(--soft);color:var(--green)}.matrix tbody th{background:var(--soft)}.tablewrap{overflow-x:auto;margin-block:10px}.sig{width:100%;border-collapse:collapse;font-size:.93rem;min-width:720px}.sig th,.sig td{border:1px solid var(--line);padding:7px 9px;text-align:start;vertical-align:top}.sig thead th{background:var(--soft);color:var(--green)}.sig td.lvl{white-space:nowrap;font-weight:600}.lv-a{color:#146c43}.lv-b{color:#7a5c00}.lv-c{color:#4a4a4a}.lv-d{color:#8a3b3b}@media (max-width:640px){.sig{min-width:0;display:block}.sig thead{display:none}.sig tbody,.sig tr,.sig td{display:block;width:auto}.sig tr{border:1px solid var(--line);border-radius:10px;margin-block:10px;padding:6px}.sig td{border:0;padding:4px 6px}.sig td::before{content:attr(data-label);display:block;font-size:.78rem;color:var(--muted);font-weight:600}}.round3 h4{margin-block:12px 4px;color:var(--green)}.round3 ul{padding-inline-start:18px}.round3 li{margin-block:5px}</style></head><body><a class="skip" href="#content">انتقل إلى المحتوى</a><header class="mast wrap"><span class="brand"><span aria-hidden="true" class="mark">⌁</span> إشارات الحيوان</span><nav aria-label="أقسام الصفحة"><a href="#map">الخريطة</a><a href="#progress">التقدم</a><a href="#evidence">الأدلة</a><a href="#signals">الإشارات</a><a href="#media">الوسائط</a><a href="#tests">الاختبارات</a></nav></header><main class="wrap" id="content">
<section class="hero"><div class="intro"><p class="eyebrow">دفتر بحث سلوكي · {ASOF}</p><h1>ما الذي تقوله<br>إشارات الحيوان؟</h1><p class="lede">من ومض القطة إلى زئير الأسد: نرصد الإشارة، نقيس الرد، ونفصل ما تتيحه الأدلة عما لم يثبت بعد.</p><div class="actions"><a class="button" href="#evidence">اقرأ الأدلة</a><a href="knowledge.json">بيانات السجل <bdi>JSON</bdi></a></div></div><aside class="summary"><div class="eyebrow">جاهزية العمل الموثّق</div><div class="metric">{PCT}<span>٪</span></div><p>{D} من {N} مراحل عمل مكتملة.</p><p>هذا مقياس إنجاز للمشروع، وليس نسبة لفهم لغة الحيوانات.</p><a href="#criteria">كيف تُحسب النسبة؟</a></aside></section>
<section class="notice"><strong>حالة الدليل</strong><p>نتائج الدراسات المنشورة موثّقة أدناه. لم ينفّذ المشروع أي تجربة بعد. رصد الأسود يقتصر على الأدبيات والمواد المسجلة؛ لا اقتراب ولا تشغيل أصوات قربها.</p></section>
<section id="map" class="block"><p class="eyebrow">مسار البحث</p><h2>خريطة الإشارات</h2><div class="mapbox"><img src="map.svg" alt="خريطة: للكلاب إشارة اليد والنباح، وللقطط الومض والمواء، وللأسود الزئير وحك الرأس. نجمع الدليل ونقيس الاستجابة ونحدد حدود الاستنتاج."><div class="maptext"><h3>إشارة، ثم استجابة، ثم دليل</h3><ol><li><b>حدّد الإشارة:</b> ابدأ بسلوك يمكن رؤيته أو سماعه وتوقيت بدايته.</li><li><b>قِس ما حدث:</b> حدّد الرد مسبقًا وقارنه بضابط حيث يمكن تنفيذ ذلك بأمان.</li><li><b>اضبط الاستنتاج:</b> فرّق بين ما استجاب له الحيوان وما نستطيع قوله عن معنى الإشارة.</li></ol><a href="map.svg">افتح الخريطة بصيغة <bdi>SVG</bdi></a></div></div></section>
<section id="progress" class="block"><p class="eyebrow">القياس</p><h2>تقدم المشروع</h2><div class="panels"><article class="panel"><h3>المراحل بحسب المسار</h3>{ROWS}<p class="muted">مراحل مكتملة من إجمالي مراحل كل مسار.</p></article><article class="panel"><h3>المصادر العلمية بحسب المسار</h3>{COUNTS}<p class="muted">{SOURCECOUNT} هو إجمالي عدد المصادر المنشورة. طول الأعمدة يقارن أعداد المصادر، ولا يمثل هدفًا أو نسبة اكتمال. لا تُحتسب تسجيلات الرصد ضمنها.</p></article></div><details id="criteria"><summary>طريقة الحساب وسجل المراحل</summary><p>المراحل المكتملة ÷ المراحل المخططة، بأوزان متساوية، إلى أقرب نسبة مئوية. القائمة أدناه مطابقة لحقول <bdi>milestones</bdi> في <a href="knowledge.json">ملف البيانات</a>. لا نعطي تقديرًا لنسبة فهم الحيوان.</p><ul>{ALLROWS}</ul></details></section>
<section id="evidence" class="block"><p class="eyebrow">المراجع</p><h2>ما تدعمه الأدلة</h2><div class="sources">{SOURCES}</div></section>
{SIGNALS}
{LIMITS}
<section id="media" class="block"><p class="eyebrow">اسمع وشاهد</p><h2>وسائط التوثيق والاختبار</h2><h3>مواد توثيق، لا تُستخدم كمثيرات للحيوانات</h3><p><a href="media/attribution.md">إسناد الوسائط وشروط إعادة الاستخدام</a></p><p>هذه أمثلة يمكن سماعها أو مشاهدتها لتعرّف الإشارة. الصوت وحده لا يحدد معناها. شغّل التسجيلات للاستماع البشري بعيدًا عن الحيوانات.</p><div class="sources">{MEDIA}</div>
<details><summary>ماذا رصدنا من المصادر المسجلة؟</summary><ul>{OBS}</ul><p><a href="lion-audio.json">بيانات تحليل الصوت</a> · <a href="analyze_lion.py">كود إعادة التحليل</a></p></details>
<article class="source cue-card"><span class="tag">مادة اختبار · القطط فقط</span><h3>بطاقة الومض البطيء للشخص المسؤول</h3><img src="media/cat-cue-card.svg" alt="وجه محايد، ثم إغماض بطيء، ثم عودة إلى المحايد"><p><b>الدليل:</b> في الدراسة المنشورة، أعقب الومض البطيء تضييق عين أو نصف إغماض بمعدل أعلى في ظروف الاختبار. <a href="#C01">الدراسة C01</a>.</p><p><b>الرد المحتمل غير المختبَر هنا:</b> يتوقع البروتوكول أن تضيّق القطة عينيها أو تُغمضهما جزئيًا أكثر بعد ومض الإنسان مقارنة بالوجه المحايد. لا نعد ذلك رسالة ثقة ثابتة.</p><p>البطاقة للإنسان، وليست للتشغيل أو العرض على القطة. طبّق الإشارة طوعًا دون تحديق أو ملاحقة؛ وجّه الاختبار حسب <a href="protocols.md">خطوات التجربة وضابطها</a>.</p></article></section>
<section id="tests" class="block"><p class="eyebrow">منهج التحقق</p><h2>ما اختُبر وما لم يُختبر</h2><div class="protocols">{PROTOCOLS}</div><div class="agree">{AGREE}</div>{ROUND3}<p><a href="protocols.md">خطوات البروتوكول ونموذج التسجيل</a> · <a href="trial-recording.md">بطاقة تسجيل جلسة</a> · <a href="lion-visual-codebook.md">مسودة ترميز رصد الأسود</a> · <a href="lion-v02-first-pass.md">الترميز الأولي لمقطع <bdi>V02</bdi></a> · <a href="lion-v02-agreement.md">اتفاق مرمّزين على <bdi>V02</bdi></a></p><details><summary>أسئلة مفتوحة ومصادر مطلوبة</summary><ul>{QUESTIONS}</ul></details></section>
<section class="block"><p class="eyebrow">السجل التراكمي</p><h2>دورات البحث</h2><ol class="timeline">{CYCLES}</ol><p><a href="knowledge.md">قاعدة المعرفة المقروءة</a> <span class="muted">·</span> <a href="knowledge.json">سجل البيانات</a></p></section></main><footer class="wrap">إشارات الحيوان · دفتر بحث سلوكي</footer></body></html>'''
for key,x in {'ASOF':date_label(k['as_of']),'PCT':num(pct),'D':num(d),'N':num(n),'ROWS':rows,'COUNTS':counts,'SOURCECOUNT':num(len(k['sources'])),'ALLROWS':allrows,'SOURCES':sources,'MEDIA':media,'OBS':obs,'PROTOCOLS':protocols,'QUESTIONS':questions,'CYCLES':cycles,'AGREE':agree,'ROUND3':round3,'SIGNALS':sigblock,'LIMITS':LIMITS}.items(): page=page.replace('{'+key+'}',str(x))
Path('index.html').write_text(page+'\n<!-- deploy-tag: kappa-label-fix-2026-12-13T21:28Z -->\n')
