# -*- coding: utf-8 -*-
import json, html, datetime
E=html.escape
now=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=2)))

ITEMS=[
 # id, name, type, category, desc, url, account, status, date
 ("qanas","قناص العروض — الصفحة الجديدة","page","تطبيقات","صفحة روابط العروض المتحقق منها، بتتحدّث كل دورة","https://offer24.github.io/qanas/","ahmedashour406","live","2026-12"),
 ("khutta","خطة","app","تطبيقات","جدول مذاكرة بيتوزّع لوحده على الأيام","https://khutta.nxeg.workers.dev","ahmedashour406","live","2026-11"),
 ("silsila","سلسلة","app","تطبيقات","تتبّع العادات اليومية في سلسلة واحدة","https://silsila.nxeg.workers.dev","ahmedashour406","live","2026-11"),
 ("rasm","رسم","app","تطبيقات","يحوّل أي جدول لرسم بياني عربي جاهز","https://rasm.nxeg.workers.dev","ahmedashour406","live","2026-11"),
 ("tawqit","توقيت","app","تطبيقات","مخطّط اجتماعات بالمناطق الزمنية","https://tawqit.nxeg.workers.dev","ahmedashour406","live","2026-11"),
 ("media","مستخرج الوسائط","app","تطبيقات","يحلّل أي صفحة ويجيب كل الوسائط منها","https://media-extractor.nxeg.workers.dev","ahmedashour406","live","2026-11"),
 ("atlas","أوفر أطلس — الرئيسية","page","أوديت وليدز","الصفحة الأم لمشروع الأوديت وخريطة الليدز","https://offer24.github.io/audit/","ahmedashour406","live","2026-11"),
 ("offer","أوفر أطلس — عرض الخدمة","page","أوديت وليدز","صفحة البيع والباكدجات اللي بتتبعت للعميل","https://offer24.github.io/audit/offer-atlas.html","ahmedashour406","live","2026-12"),
 ("d06","معاينات ٦ ديسمبر","report","تقارير يومية","دفعة معاينات المواقع ليوم ٦ ديسمبر","https://offer24.github.io/audit/daily-2026-12-06/","ahmedashour406","live","2026-12"),
 ("d04","معاينات ٤ ديسمبر","report","تقارير يومية","دفعة معاينات المواقع ليوم ٤ ديسمبر","https://offer24.github.io/audit/daily-2026-12-04/","ahmedashour406","live","2026-12"),
 ("d03","معاينات ٣ ديسمبر","report","تقارير يومية","دفعة معاينات المواقع ليوم ٣ ديسمبر","https://offer24.github.io/audit/daily-2026-12-03/","ahmedashour406","live","2026-12"),
 ("gulf","قواعد الخليج","site","مواقع ومتاجر","قواعد بيانات الشركات والأنشطة في الخليج، بيع واشتراكات","https://offer24.github.io/audit/gulfbase/","me2200888","live","2026-12"),
 ("ketab","كتاب PDF","site","مواقع ومتاجر","مكتبة كتب وأدوات PDF ونماذج وعقود بالعربي","https://offer24.github.io/audit/ketabpdf/","ahmedabdo3320","live","2026-12"),
 ("khasmati","خصوماتي","site","مواقع ومتاجر","كل أكواد الخصم بمصدرها وتاريخ رصدها","https://offer24.github.io/audit/khasmati","me2200888","live","2026-12"),
 ("villa","فيلا السكون","site","مواقع ومتاجر","جولة داخلية ثلاثية الأبعاد لعرض عقار","https://offer24.github.io/audit/villa/","ahmedashour406","live","2026-12"),
 ("reels","ريلز","site","مواقع ومتاجر","فييد فيديوهات عمودي زي تيك توك","https://offer24.github.io/audit/reels/index.html","me2200888","live","2026-12"),
 ("prices","أرخص — مقارنة الأسعار","site","مواقع ومتاجر","مقارنة أسعار أمازون ونون وجوميا في مصر والسعودية والإمارات، ١١٨ منتج","https://offer24.github.io/audit/prices/","ahmedashour406","live","2026-12"),
 ("beacons1","Beacons — Create With Love","store","متاجر","واجهة روابط المتجر الأول","https://beacons.ai/createwithlovebooks","ahmedashour406","live","2026-11"),
 ("beacons2","Beacons — أحمد عبدو","store","متاجر","واجهة روابط حساب أحمد عبدو","https://beacons.ai/ahmedabdo3320","ahmedabdo3320","live","2026-12"),
 ("kofi1","Ko-fi — Create With Love","store","متاجر","صفحة دعم المتجر (الدفع لسه مش مربوط)","https://ko-fi.com/createwithlove1","ahmedashour406","live","2026-11"),
 ("kofi2","Ko-fi — PixelDrift 4K","store","متاجر","صفحة دعم قناة بيكسل درفت","https://ko-fi.com/pixeldrift","prayertimessaudi","live","2026-11"),
 ("gumroad","Gumroad — Create With Love","store","متاجر","متجر المنتجات الرقمية (محتاج طريقة سحب)","https://createwithlove1.gumroad.com","ahmedashour406","live","2026-11"),
 ("teepublic","TeePublic — Mosslark","store","متاجر","تيشيرتات علامة Mosslark","https://www.teepublic.com/user/mosslark","ahmedashour406","live","2026-12"),
 ("redbubble","Redbubble — Mosslark","store","متاجر","تيشيرتات ومنتجات Mosslark","https://www.redbubble.com/people/ahmedashour406/shop","ahmedashour406","live","2026-11"),
 ("zazzle","Zazzle — Mosslark","store","متاجر","متجر Mosslark على Zazzle","https://www.zazzle.com/store/mosslark","ahmedashour406","live","2026-12"),
 ("threadless","Threadless — Mosslark","store","متاجر","متجر Mosslark على Threadless","https://mosslark.threadless.com","ahmedashour406","live","2026-12"),
]
TYPES={"page":("صفحة","#2f6fed"),"app":("تطبيق","#7a4fe0"),"site":("موقع","#1a9e5c"),"store":("متجر","#d98200"),"report":("تقرير","#5a6b8c")}
STAT={"live":("شغال","#1a9e5c"),"warn":("محتاج فحص","#d98200")}
ACCT_LABEL={"ahmedashour406":"حساب العمل ١","prayertimessaudi":"حساب ٢","me2200888":"حساب ٣",
 "reham.ash3020":"حساب ٤","se4alfgr1990":"حساب ٥","ahmedabdo3320":"حساب ٦"}
rows=[]
for i,(id_,name,typ,cat,desc,url,acct,st,dt) in enumerate(ITEMS,1):
    assert acct in ACCT_LABEL, acct
    rows.append(dict(id=id_,name=name,type=typ,cat=cat,desc=desc,url=url,acct=ACCT_LABEL[acct],st=st,dt=dt))
json.dump({"generated":now.isoformat(),"count":len(rows),"items":rows},open('/tmp/dalil/outputs.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
print("items",len(rows))
