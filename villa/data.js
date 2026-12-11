/* Villa Sukoon — product catalogue (bilingual) */

export const VILLA = {
  ar: {
    name: 'فيلا السكون',
    kicker: 'على حافة الماء · ٢٠٢٦',
    sub: '٤٨٠ مترًا مربعًا من الهدوء، خمس غرف، ومسبح بطول ١٨ مترًا. كل قطعة داخل الفيلا اختيرت واحدة واحدة — اضغط عليها لتعرف قصتها.',
    cta: 'ادخل الفيلا',
    hint: 'أو اضغط على الباب',
    doorLabel: 'ادخل'
  },
  en: {
    name: 'Villa Sukoon',
    kicker: 'On the water · 2026',
    sub: '480 square metres of quiet, five bedrooms, an eighteen-metre pool. Every piece inside was chosen one by one — press any of them to hear its story.',
    cta: 'Enter the villa',
    hint: 'or press the front door',
    doorLabel: 'Enter'
  }
};

export const CURRENCY = { ar: 'ج.م', en: 'EGP' };

export const PRODUCTS = [
  {
    id: 'sofa',
    img: 'assets/p-sofa.webp',
    price: 96000,
    ar: {
      name: 'أريكة «سُحُب»',
      cat: 'غرفة المعيشة',
      desc: 'أريكة ثلاثية بقماش بوكليه بلون الرمل، بقاعدة من خشب الجوز وأرجل نحيفة ترفعها عن الأرض. مقاعدها العميقة من الإسفنج البارد الذي لا يهبط مع الوقت، والوسائد من ريش مزدوج الكثافة.',
      specs: ['٢٦٠ × ٩٥ × ٧٢ سم', 'قماش بوكليه · خشب جوز', 'صناعة يد · ضمان ٥ سنوات']
    },
    en: {
      name: 'Suhub Sofa',
      cat: 'Living room',
      desc: 'A three-seater in sand bouclé on a walnut frame, lifted on slim tapered legs. Deep cold-foam seats that will not sag, cushions in double-density feather.',
      specs: ['260 × 95 × 72 cm', 'Bouclé · solid walnut', 'Handmade · 5-year warranty']
    }
  },
  {
    id: 'armchair',
    img: 'assets/p-armchair.webp',
    price: 42000,
    ar: {
      name: 'كرسي «زيتون»',
      cat: 'غرفة المعيشة',
      desc: 'كرسي استرخاء بجلد طبيعي بلون الزيتون، وإطار جوز منحوت يدويًا. مسند الظهر مائل بزاوية مريحة للقراءة، والجلد يزداد جمالًا مع الاستخدام.',
      specs: ['٨٢ × ٨٨ × ٩٠ سم', 'جلد طبيعي مدبوغ نباتيًا', 'إطار خشب جوز صلب']
    },
    en: {
      name: 'Zaytoun Armchair',
      cat: 'Living room',
      desc: 'A lounge chair in olive vegetable-tanned leather on a hand-carved walnut frame. The back is pitched for reading, and the leather only gets better with use.',
      specs: ['82 × 88 × 90 cm', 'Vegetable-tanned leather', 'Solid walnut frame']
    }
  },
  {
    id: 'coffee-table',
    img: 'assets/p-coffee-table.webp',
    price: 28500,
    ar: {
      name: 'طاولة قهوة ترافرتين',
      cat: 'غرفة المعيشة',
      desc: 'طاولة دائرية من حجر الترافرتين بسمك ٨ سم، بقاعدة منحوتة من نفس الكتلة. الحجر مصقول بدرجة مطفيّة تحفظ ملمسه الطبيعي.',
      specs: ['قطر ١٢٠ سم · ارتفاع ٣٤ سم', 'ترافرتين إيطالي طبيعي', 'قطعة واحدة من الحجر']
    },
    en: {
      name: 'Travertine Coffee Table',
      cat: 'Living room',
      desc: 'A round table in 8 cm travertine, its base carved from the same block. Honed to a matte finish that keeps the stone’s natural touch.',
      specs: ['Ø 120 cm · 34 cm high', 'Natural Italian travertine', 'Cut from one block']
    }
  },
  {
    id: 'rug',
    img: 'assets/p-rug.webp',
    price: 34000,
    ar: {
      name: 'سجادة صوف منسوجة يدويًا',
      cat: 'غرفة المعيشة',
      desc: 'سجادة من الصوف الطبيعي بلون العاج، بنقشة هندسية هادئة نسجتها ورشة عائلية على مدى أربعة أشهر. كثافة عالية تجعلها ناعمة تحت القدم وباردة في الصيف.',
      specs: ['٣٤٠ × ٢٤٠ سم', 'صوف طبيعي ١٠٠٪', 'نسج يدوي · ١٢٠٠ عقدة/دسم²']
    },
    en: {
      name: 'Hand-knotted Wool Rug',
      cat: 'Living room',
      desc: 'Ivory wool with a quiet geometric field, woven over four months by a family workshop. Dense enough to feel soft underfoot and cool in summer.',
      specs: ['340 × 240 cm', '100% natural wool', 'Hand-knotted · 1200 knots/dm²']
    }
  },
  {
    id: 'tv',
    img: 'assets/p-tv.webp',
    price: 145000,
    ar: {
      name: 'شاشة ٨٥ بوصة',
      cat: 'غرفة المعيشة',
      desc: 'شاشة QLED بإطار معدني رقيق ٣ مم، مثبتة داخل جدار الجبس بدون أي كابلات ظاهرة. الصوت يخرج من مكبرات مخفية في الجدار خلفها.',
      specs: ['٨٥ بوصة · 4K 120Hz', 'تركيب مدمج في الجدار', 'مكبرات صوت مخفية 5.1']
    },
    en: {
      name: '85" QLED Screen',
      cat: 'Living room',
      desc: 'A QLED panel with a 3 mm metal frame, set flush into the plaster wall with no cable in sight. Sound comes from speakers hidden in the wall behind it.',
      specs: ['85" · 4K 120Hz', 'Flush wall installation', 'Hidden 5.1 speakers']
    }
  },
  {
    id: 'lamp',
    img: 'assets/p-lamp.webp',
    price: 12800,
    ar: {
      name: 'أباجورة نحاس مقوّسة',
      cat: 'إضاءة',
      desc: 'أباجورة أرضية بذراع نحاسي مقوّس يدويًا وغطاء من الكتان الطبيعي. الضوء دافئ وموزّع بهدوء، ومفتاحها لمسي بثلاث درجات.',
      specs: ['ارتفاع ٢٠٥ سم', 'نحاس مصقول + كتان', 'إضاءة ٣ درجات · LED دافئ']
    },
    en: {
      name: 'Brass Arc Floor Lamp',
      cat: 'Lighting',
      desc: 'A hand-formed brass arc with a natural linen shade. The light is warm and evenly spread, with a three-step touch dimmer.',
      specs: ['205 cm high', 'Polished brass + linen', '3-step dimming · warm LED']
    }
  },
  {
    id: 'dining',
    img: 'assets/p-dining.webp',
    price: 118000,
    ar: {
      name: 'طاولة طعام بلوط + ٦ كراسي',
      cat: 'غرفة السفرة',
      desc: 'طاولة من بلوط صلب بقطعة واحدة بطول ٢٤٠ سم، مع ستة كراسي منجّدة بقماش كتان. الطاولة تُطوى من طرفيها لتصبح ١٨٠ سم عند الحاجة.',
      specs: ['٢٤٠ × ١٠٠ سم (تُطوى إلى ١٨٠)', 'بلوط صلب · كتان طبيعي', '٦ كراسي منجّدة']
    },
    en: {
      name: 'Oak Dining Table + 6 Chairs',
      cat: 'Dining room',
      desc: 'A 240 cm table in solid oak with a single-plank look, and six chairs upholstered in natural linen. Both ends fold in to bring it down to 180 cm.',
      specs: ['240 × 100 cm (folds to 180)', 'Solid oak · natural linen', 'Six upholstered chairs']
    }
  },
  {
    id: 'chandelier',
    img: 'assets/p-chandelier.webp',
    price: 36000,
    ar: {
      name: 'ثريا نحاس كرويّة',
      cat: 'إضاءة',
      desc: 'ثريا خطية من النحاس المصقول بخمس كرات من الزجاج المطفي. كل كرة تُضاء على حدة، ويمكن ضبط شدتها لتتناسب مع العشاء أو العمل.',
      specs: ['طول ١٤٠ سم', 'نحاس + زجاج مطفي', '٥ مصادر ضوء قابلة للتعتيم']
    },
    en: {
      name: 'Brass Globe Chandelier',
      cat: 'Lighting',
      desc: 'A linear brass fixture with five opal glass globes. Each globe lights separately, and dimming shifts it from dinner to desk.',
      specs: ['140 cm span', 'Brass + opal glass', '5 dimmable light sources']
    }
  },
  {
    id: 'kitchen',
    img: 'assets/p-kitchen.webp',
    price: 175000,
    ar: {
      name: 'جزيرة مطبخ رخام',
      cat: 'المطبخ',
      desc: 'جزيرة من كتلة رخام واحدة بشلالين على الجانبين، بسماكة ٦ سم. تحتها أدراج خشبية بإغلاق هادئ، وخلفها ثلاثة مقاعد جلدية.',
      specs: ['٣٠٠ × ١١٠ × ٩٢ سم', 'رخام كتلة واحدة ٦ سم', 'أدراج بإغلاق صامت']
    },
    en: {
      name: 'Marble Kitchen Island',
      cat: 'Kitchen',
      desc: 'One block of marble with waterfall edges on both sides, 6 cm thick. Silent-close drawers below, three leather stools behind.',
      specs: ['300 × 110 × 92 cm', 'Single-block marble, 6 cm', 'Soft-close drawers']
    }
  },
  {
    id: 'bed',
    img: 'assets/p-bed.webp',
    price: 88000,
    ar: {
      name: 'سرير كينج «مهد»',
      cat: 'غرفة النوم',
      desc: 'سرير كينج بلوح رأس من خشب الجوز بارتفاع ١٢٠ سم، ومفروشات من الكتان المغسول بلون العاج. القاعدة مبطّنة بالكتان لتُخفي أي صوت.',
      specs: ['١٨٠ × ٢٠٠ سم', 'لوح رأس جوز · كتان مغسول', 'قاعدة مبطّنة صامتة']
    },
    en: {
      name: 'Mahd King Bed',
      cat: 'Bedroom',
      desc: 'A king bed with a 120 cm walnut headboard and washed linen in ivory. The base is wrapped in linen, so it never knocks.',
      specs: ['180 × 200 cm', 'Walnut headboard · washed linen', 'Upholstered silent base']
    }
  },
  {
    id: 'wardrobe',
    img: 'assets/p-wardrobe.webp',
    price: 74000,
    ar: {
      name: 'خزانة «مُوشّحة»',
      cat: 'غرفة النوم',
      desc: 'خزانة من الجوز بأبواب مُوشّحة ومقابض نحاسية، مبنية على مقاس الجدار حتى السقف. الداخل مقسّم بالإضاءة والأدراج، والأبواب تُغلق بلمسة واحدة.',
      specs: ['٢٤٠ × ٢٦٠ × ٦٥ سم', 'جوز · نحاس', 'إضاءة داخلية + أدراج']
    },
    en: {
      name: 'Muwashsha Wardrobe',
      cat: 'Bedroom',
      desc: 'A walnut wardrobe with fluted doors and brass pulls, built wall to ceiling. Lit inside and fully divided, with doors that close at a touch.',
      specs: ['240 × 260 × 65 cm', 'Walnut · brass', 'Interior lighting + drawers']
    }
  },
  {
    id: 'art',
    img: 'assets/p-art.webp',
    price: 22000,
    ar: {
      name: 'لوحة «أرض»',
      cat: 'فن',
      desc: 'لوحة تجريدية بألوان الطين والرمل، بأحبار معدنية على قماش كتان، في إطار بلوط رقيق. نسخة أصلية موقّعة من الفنان، قطعة واحدة فقط.',
      specs: ['١٨٠ × ١٢٠ سم', 'أحبار معدنية على كتان', 'أصلية وموقّعة']
    },
    en: {
      name: 'Earth, No. 1',
      cat: 'Art',
      desc: 'An abstract in clay and sand tones, mineral pigment on linen, in a thin oak frame. A signed original — the only one.',
      specs: ['180 × 120 cm', 'Mineral pigment on linen', 'Signed original']
    }
  }
];
