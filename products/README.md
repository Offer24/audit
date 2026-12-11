# صفحة المنتجات (products)

صفحة واحدة بالعربي (RTL) بتجمع المنتجات الرقمية من متجر Beacons، وكل كارت بيفتح صفحة المنتج على المنصة. البيع والدفع على Beacons، الصفحة بتعرض وتوصّل بس.

اللينك: https://offer24.github.io/audit/products/

## الملفات

| ملف | وظيفته |
| --- | --- |
| `data.json` | مصدر الحقيقة: كل منتج (id، الاسم، القسم، السعر، اللينك، الصورة، متاح ولا لأ) |
| `index.html` | **متولّد** من `data.json` بـ`build.mjs`. متعدّلوش بإيدك |
| `build.mjs` | يبني `index.html` من `data.json` |
| `sync.mjs` | يزامن مع Beacons ويعمل كوميت واحد بالتغييرات |
| `img/<id>.jpg` | صورة كل منتج (اسم الملف = id المنتج) |

## إضافة منتج جديد

**الطريقة الآمنة (اللي بيعملها السكربت):** شغّل sync بلقطة من المتجر، وهو هيضيف الجديد لوحده.

```bash
node sync.mjs --snapshot live.json --token-file /path/to/token
```

`live.json` شكله كده:

```json
[{"id":"<beacons-product-uuid>","name":"...","price":"5","url":"https://shop.beacons.ai/creatives/<uuid>","image":"https://cdn.../image.jpg"}]
```

**لو عايز تضيف بإيدك:** ضيف سطر في `data.json` (بنفس شكل المنتجات اللي فوق، و`"available": true`)، حط الصورة في `img/<id>.jpg`، وبعدين:

```bash
node build.mjs
node sync.mjs --deploy --token-file /path/to/token
```

## قواعد ثابتة

1. **ممنوع حذف منتج من الصفحة.** لو منتج اختفى من المتجر، `sync.mjs` بيعلّمه `"available": false` وبيفضل ظاهر بشارة «مش متاح حاليًا». الحذف محتاج موافقة أحمد.
2. **مفيش كوميت لو مفيش تغيير.** السكربت بيقارن الأول وبس.
3. **قفل واحد للكل.** السكربت بياخد قفل على `refs/heads/sync-lock` على الريبو نفسه. لو وكيل تاني شغال، هتلاقي `{"skipped":"locked"}` وخلاص. القفل بيتمسح أوتوماتيك بعد 15 دقيقة لو صاحبه وقع.
4. **الصور ملفات على الريبو** (`img/`)، مش base64 جوه الصفحة، عشان الصفحة تفضل صغيرة.
5. **مفيش اختراع.** أي منتج لازم يكون موجود فعلاً على المتجر وقت المزامنة.

## التوكن

التوكن المقيّد على `Offer24/audit` (Contents read/write) موجود في خزنة الأسرار باسم «GitHub token Offer24 audit (rotated)». استخرجه لملف 0600:

```bash
tools vault write-file --name "GitHub token Offer24 audit (rotated)" --key password --return-channel telegram
```

وامسح الملف بعد ما تخلص.

## ملاحظة عن Beacons

Beacons بيرفض الطلبات المباشرة من السيرفر (403)، فالسكربت مش بيقدر يجيب اللقطة بنفسه في الغالب. الطريقة الشغالة: افتح `https://beacons.ai/creatives` في متصفح، استخرج المنتجات (id، الاسم، السعر، لينك الصورة)، احفظها `live.json`، وبعدين شغّل `--snapshot`.

آخر مزامنة: 2026-12-12
