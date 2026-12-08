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
  sites: ["6thstreet-sa.com","aliexpress-ae.com","aliexpress-bh.com","aliexpress-kw.com","aliexpress-om.com","aliexpress-qa.com","amazon-sa.com","iherb-ae.com","iherb-bh.com","iherb-sa.com","mumzworld-ae.com","mumzworld-bh.com","mumzworld-kw.com","mumzworld-om.com","mumzworld-qa.com","mumzworld-sa.com","namshi-sa.com","noon-ae.com","noon-sa.com","shein-sa.com","extra-sa.com","jarir-sa.com","vogacloset.com"]
};
window.KH_WEB_SEARCH = {
  provider: 'google',
  google: { cx: '', key: '' },
  brave: { key: '', endpoint: '' },
  maxResults: 10,
  // النطاقات المسموح بها داخل محرك البحث المخصّص (حد الخطة المجانية 50)
  sites: ["6thstreet-sa.com","aliexpress-ae.com","aliexpress-bh.com","aliexpress-kw.com","aliexpress-om.com","aliexpress-qa.com","amazon-sa.com","iherb-ae.com","iherb-bh.com","iherb-sa.com","mumzworld-ae.com","mumzworld-bh.com","mumzworld-kw.com","mumzworld-om.com","mumzworld-qa.com","mumzworld-sa.com","namshi-sa.com","noon-ae.com","noon-sa.com","shein-sa.com","extra-sa.com","jarir-sa.com","vogacloset.com"]
};
