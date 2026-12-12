#!/usr/bin/env python3
"""يعيد بناء data/sites.json و assets/data.js لمشروع OX من الكتالوج المرجعي (Supabase REST).

الاستخدام:
    python3 build_data.py            # يسحب البيانات الحالية من المصدر
    python3 build_data.py --offline all_raw.json   # يبني من ملف محفوظ مسبقًا
"""
import json, math, os, sys, urllib.request

API = "https://awfdoejmckcgsxshjavl.supabase.co/rest/v1/sites_discovery"
KEY = "sb_publishable_2NplOaCz_nl0umdYUmsndg_H6NLCiDb"
HERE = os.path.dirname(os.path.abspath(__file__))


def fetch_all():
    rows, step = [], 500
    for i in range(0, 20000, step):
        req = urllib.request.Request(
            API + "?select=*&order=id.asc",
            headers={"apikey": KEY, "Authorization": "Bearer " + KEY,
                     "Range": f"{i}-{i + step - 1}"},
        )
        with urllib.request.urlopen(req, timeout=60) as r:
            chunk = json.load(r)
        if not chunk:
            break
        rows += chunk
        if len(chunk) < step:
            break
    return rows


def strength(r):
    t = r.get("organic_traffic") or 0
    g = r.get("gcc_percent") or 0
    tn = min(1.0, math.log10(1 + t) / 5.0)          # ترافيك: مقياس لوغاريتمي حتى 100 ألف زيارة
    conf = min(1.0, math.log10(1 + t) / 3.0)        # ثقة البيانات: كاملة عند 1000 زيارة
    return min(100, round(100 * (0.65 * tn + 0.35 * g * conf)))


def tier(s):
    return "قوي" if s >= 70 else "متوسط" if s >= 45 else "اقتصادي" if s >= 25 else "ضعيف"


def main():
    if len(sys.argv) > 2 and sys.argv[1] == "--offline":
        rows = json.load(open(sys.argv[2], encoding="utf8"))
    else:
        rows = fetch_all()

    seen = {}
    for r in rows:
        d = (r.get("domain") or "").strip().lower()
        if d and d not in seen:
            seen[d] = r
    rows = list(seen.values())

    out = []
    for r in rows:
        s = strength(r)
        out.append({
            "id": r["external_id"].replace("G8-", "OX-"),
            "name": r.get("name") or "",
            "domain": r["domain"],
            "category": r.get("category") or "غير مصنف",
            "country": r.get("top_country") or "لا توجد بيانات",
            "cc": r.get("top_country_code") or "",
            "countryPct": round((r.get("top_country_percent") or 0) * 100, 1),
            "gccPct": round((r.get("gcc_percent") or 0) * 100, 1),
            "traffic": r.get("organic_traffic") or 0,
            "price": r.get("customer_price"),
            "onRequest": bool(r.get("price_on_request")),
            "strength": s,
            "tier": tier(s),
        })
    out.sort(key=lambda x: (x["price"] is None, x["price"] or 0))

    priced = [x for x in out if x["price"] is not None]
    data = {
        "meta": {
            "brand": "أحمد عاشور",
            "project": "OX",
            "tagline": "خبير السيو وتنمية المواقع والتسويق الإلكتروني",
            "source": "https://g8-guestposts.pages.dev/",
            "generated": "2026-12-12",
            "total": len(out),
            "priced": len(priced),
            "onRequest": sum(1 for x in out if x["onRequest"]),
            "categories": sorted({x["category"] for x in out}),
            "countries": sorted({x["country"] for x in out}),
            "priceMin": min(x["price"] for x in priced),
            "priceMax": max(x["price"] for x in priced),
            "trafficMax": max(x["traffic"] for x in out),
            "strengthNote": "مؤشر تقديري 0-100: 65% من الترافيك (مقياس لوغاريتمي حتى 100 ألف زيارة شهريًا) + 35% من نسبة زيارات الخليج موزونة بثقة البيانات (1000 زيارة+ = ثقة كاملة). ليس DR ولا DA.",
            "rate": {"egpPerUsd": 54.46,
                     "note": "1 دولار = 54.46 جنيه (البنك المركزي المصري، سعر البيع 30 نوفمبر 2026)"},
        },
        "sites": out,
    }

    with open(os.path.join(HERE, "data", "sites.json"), "w", encoding="utf8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    with open(os.path.join(HERE, "assets", "data.js"), "w", encoding="utf8") as f:
        f.write("window.OX_DATA=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")

    print("total", len(out), "| priced", len(priced), "| on-request", data["meta"]["onRequest"])


if __name__ == "__main__":
    main()
