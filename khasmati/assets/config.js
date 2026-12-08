/* config.js — إعدادات التشغيل
   البحث في الويب: يشتغل تلقائيًا أول ما تحط المفاتيح هنا.
   google: محرك بحث مخصّص (Programmable Search Engine) + مفتاح API من Google Cloud
           (فعّل Custom Search API على المشروع، والخطة المجانية 100 طلب في اليوم).
   brave : بديل، مفتاح من Brave Search API. المتصفح بيحجب استدعاءه مباشرة (CORS)،
           فلو هتستخدمه لازم تمرره عبر وسيط (proxy) وتحط رابطه في endpoint.
   provider: 'google' أو 'brave'. لو المفاتيح فاضية، التبويب يفضل مقفول برسالة صريحة.
*/
window.KH_SITE = "خصوماتي";
window.KH_DOMAIN = "khasmati.com";
window.KH_CSE = {
  cx: '96acd028ad70e4f5c',
  enabled: true,
  hl: 'ar',
  // جوجل أوقفت "البحث في الويب بالكامل" للمحركات الجديدة (إيقاف نهائي 1 يناير 2027)،
  // فالمحرك مقيّد بقائمة مواقع المتاجر (حد 50 نطاقًا) — نفس قائمة KH_WEB_SEARCH.sites.
  sites: ["noon.com","amazon-sa.com","namshi.com","shein.com","extra.com","jarir.com","aliexpress.com","iherb.com","vogacloset.com","centrepoint.com","homebox.com","lulu.com","carrefour.com","othaim.com","danube.com","tamimi.com","saco.com","ace.com","ikea.com","hm.com","zara.com","ounass.com","faces.com","sephora.com","nice-one.com","bath-body-works.com","adidas.com","nike.com","puma.com","sun-sand-sports.com","american-eagle.com","gap.com","mumzworld.com","toys-r-us.com","booking.com","agoda.com","almosafer.com","flyin.com","talabat.com","hungerstation.com","jahez.com","careem.com","nana.com","ninja.com","decathlon.com","crocs.com","skechers.com","samsung.com","xiaomi.com","huawei.com"]
};
window.KH_WEB_SEARCH = {
  provider: 'google',
  google: { cx: '', key: '' },
  brave: { key: '', endpoint: '' },
  maxResults: 10,
  // النطاقات المسموح بها داخل محرك البحث المخصّص (حد الخطة المجانية 50)
  sites: ["noon.com","amazon-sa.com","namshi.com","shein.com","extra.com","jarir.com","aliexpress.com","iherb.com","vogacloset.com","centrepoint.com","homebox.com","lulu.com","carrefour.com","othaim.com","danube.com","tamimi.com","saco.com","ace.com","ikea.com","hm.com","zara.com","ounass.com","faces.com","sephora.com","nice-one.com","bath-body-works.com","adidas.com","nike.com","puma.com","sun-sand-sports.com","american-eagle.com","gap.com","mumzworld.com","toys-r-us.com","booking.com","agoda.com","almosafer.com","flyin.com","talabat.com","hungerstation.com","jahez.com","careem.com","nana.com","ninja.com","decathlon.com","crocs.com","skechers.com","samsung.com","xiaomi.com","huawei.com"]
};
