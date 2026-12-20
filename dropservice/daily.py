#!/usr/bin/env python3
"""daily.py — دورة «قناص الدروب سيرفيس» اليومية.

  python3 daily.py fetch  --dir /tmp/ds4        # يسحب أرقام المقدمين الحاليين + فرص جديدة
  python3 daily.py merge  --dir /tmp/ds4 --fiverr /tmp/fiverr4.json --date 2026-12-19 --human "١٩ ديسمبر ٢٠٢٦ — ١٢:٥٠ م (توقيت القاهرة)"

بيقرأ:  <dir>/old_data.json (data.json المنشور) + <dir>/niches.json (الفرص الجديدة)
بيكتب: <dir>/refresh.json · <dir>/new.json · <dir>/publish/dropservice/data.json + img/
"""
import json, re, sys, os, io, statistics, math, time, urllib.request, urllib.parse, argparse
from PIL import Image

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
DAYS = {"يوم واحد":1,"يوم":1,"يومين":2,"ثلاثة أيام":3,"ثلاث أيام":3,"أربعة أيام":4,"خمسة أيام":5,"ستة أيام":6,"عشرة أيام":10,"أسبوع":7,"أسبوعين":14,"أسبوعان":14,"شهر":30}

def get(u):
    r = urllib.request.Request(u, headers={"User-Agent": UA})
    return urllib.request.urlopen(r, timeout=25).read().decode("utf-8", "ignore")

def days(s):
    if not s: return None
    s = s.strip()
    if s in DAYS: return DAYS[s]
    for k, v in DAYS.items():
        if s.startswith(k): return v
    m = re.search(r"(\d+)", s)
    return int(m.group(1)) if m else None

def ld_product(h):
    for m in re.finditer(r"<script[^>]*application/ld\+json[^>]*>(.*?)</script>", h, re.S):
        try: d = json.loads(m.group(1))
        except Exception: continue
        if d.get("@type") == "Product": return d
    return None

def service(url):
    h = get(url)
    ld = ld_product(h)
    if not ld: return None
    off = ld.get("offers", {}) or {}; ag = ld.get("aggregateRating") or {}
    deliv = re.search(r"التسليم خلال\s*([^<]{1,30})", h)
    return dict(title=ld.get("name"), url=ld.get("url"), img=ld.get("image"),
        price=float(off["price"]) if off.get("price") else None,
        rating=float(ag["ratingValue"]) if ag.get("ratingValue") else None,
        reviews=int(ag["reviewCount"]) if ag.get("reviewCount") else 0,
        seller=(off.get("seller") or {}).get("name"), seller_url=(off.get("seller") or {}).get("url"),
        delivery=deliv.group(1).strip() if deliv else None,
        desc=re.sub(r"\s+", " ", (ld.get("description") or "")).strip()[:600])

def cards(h):
    out = []
    for b in re.findall(r'<li class="service-card".*?</li>', h, re.S):
        href = re.search(r'class="service-card-media" href="([^"]+)"', b)
        title = re.search(r'class="service-card-title"><a href="[^"]+">([^<]+)</a>', b)
        seller = re.search(r'class="service-card-seller" href="([^"]+)"><span><bdi>([^<]+)</bdi></span><span class="level-marks" style="--level: (\d)"', b)
        price = re.search(r'class="price"><small>تبدأ من</small><b>\$([\d\.,]+)</b>', b)
        rating = re.search(r'class="rating">.*?<b>([\d\.]+)</b><span class="rating-count">\((\d+)\)', b, re.S)
        if not (href and title and price): continue
        out.append(dict(url="https://khamsat.com" + href.group(1), title=title.group(1).strip(),
            seller=seller.group(2).strip() if seller else None,
            seller_url="https://khamsat.com" + seller.group(1) if seller else None,
            level=int(seller.group(3)) if seller else None,
            price=float(price.group(1).replace(",", "")),
            rating=float(rating.group(1)) if rating else None,
            reviews=int(rating.group(2)) if rating else 0))
    return out

def pick(cs, n=4):
    cred = [x for x in cs if (x["rating"] or 0) >= 4.5 and x["reviews"] >= 3]
    cred.sort(key=lambda x: (-x["reviews"], x["price"]))
    chosen = cred[:n-1]
    if cred:
        ch = min(cred, key=lambda x: x["price"])
        if ch["url"] not in [x["url"] for x in chosen]: chosen.append(ch)
    for x in cred:
        if len(chosen) >= n: break
        if x["url"] not in [x["url"] for x in chosen]: chosen.append(x)
    return chosen[:n]

def mode_fetch(d, niches):
    old = json.load(open(os.path.join(d, "old_data.json")))
    ref = {}
    skip = os.path.exists(os.path.join(d, "refresh.json")) and "--again" not in sys.argv
    for o in old["opportunities"]:
        if skip: continue
        rows = []
        for p in o["providers"]:
            try: r = service(p["url"])
            except Exception as e: print("ERR", o["id"], e); r = None
            if r: rows.append(r)
            time.sleep(0.1)
        ref[o["id"]] = rows
        print("refresh", o["id"], len(rows))
    json.dump(ref, open(os.path.join(d, "refresh.json"), "w"), ensure_ascii=False)
    new = {}
    for nid, n in niches.items():
        cs = cards(get("https://khamsat.com/" + n["kh"]))
        rows = []
        for x in pick(cs):
            try: r = service(x["url"])
            except Exception as e: print("ERR", nid, e); r = None
            if r: r["level"] = x["level"]; rows.append(r)
            time.sleep(0.15)
        new[nid] = rows
        print("new", nid, len(cs), "->", [(r["price"], r["reviews"], r["delivery"]) for r in rows])
    json.dump(new, open(os.path.join(d, "new.json"), "w"), ensure_ascii=False)

def mode_merge(d, niches, fiverr_path, date, human):
    old = json.load(open(os.path.join(d, "old_data.json")))
    ref = json.load(open(os.path.join(d, "refresh.json")))
    new = json.load(open(os.path.join(d, "new.json")))
    fv = {x["query"]: x for x in json.load(open(fiverr_path))}
    KWMAP = niches.get("_kw", {}); FKWMAP = niches.get("_fkw", {})
    niches = {k: v for k, v in niches.items() if not k.startswith("_")}
    KW = dict(KWMAP)
    for nid, n in niches.items(): KW[nid] = n["kw"]
    mq = []
    for p in [1, 2, 3, 4]:
        h = get(f"https://mostaql.com/projects?page={p}")
        for m in re.finditer(r'<tr class="project-row">(.*?)</tr>', h, re.S):
            b = m.group(1)
            t = re.search(r'<h2 class="mrg--bt-reset">\s*<a href="([^"]+)"[^>]*>([^<]+)</a>', b)
            o = re.search(r"(\d+)\s*عرض", b)
            br = re.search(r'project__brief[^>]*>(.*?)</div>', b, re.S)
            txt = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", br.group(1))) if br else ""
            if t: mq.append(dict(title=t.group(2).strip(), url=t.group(1), offers=int(o.group(1)) if o else 0, brief=txt[:400]))
    print("mostaql", len(mq))

    def demand(kw):
        hits = [r for r in mq if any(k.lower() in (r["title"] + " " + r["brief"]).lower() for k in kw)]
        return dict(reviews=0, mostaql=len(hits),
            examples=[dict(t=h["title"], u=h["url"], offers=h["offers"]) for h in sorted(hits, key=lambda r: -r["offers"])[:2]])

    def market(nid, query, fkw):
        q = fv[query]
        rel = [g for g in q["gigs"] if any(k in g["t"].lower() for k in fkw)]
        if len(rel) < 3: rel = q["gigs"]
        gs = sorted(rel, key=lambda g: -(g.get("rc") or 0))[:5]
        return dict(platform="Fiverr", query=query, results=q["results"], matched=len(rel),
            url="https://www.fiverr.com/search/gigs?query=" + urllib.parse.quote(query),
            gigs=[dict(title=g["t"], seller=g["s"], level=g["lvl"], price=g["p"], rating=g["r"], reviews=g["rc"],
                       days=(g.get("pkg") or {}).get("dur"), country=g["ctry"], url="https://www.fiverr.com" + g["u"]) for g in gs])

    def metrics(ps, mk):
        prices = [p["price"] for p in ps if p.get("price")]
        cred = [p["price"] for p in ps if (p.get("rating") or 0) >= 4.5 and (p.get("reviews") or 0) >= 3]
        cost_cred = min(cred or prices)
        mp = [g["price"] for g in mk["gigs"]]
        med = round(statistics.median(mp), 2)
        margin = round(med / cost_cred, 1)
        dem = sum(p.get("reviews") or 0 for p in ps) + sum(g.get("reviews") or 0 for g in mk["gigs"])
        dls = [p["days"] for p in ps if p.get("days")]
        medl = round(statistics.median(dls), 1) if dls else None
        m = min(1, math.log10(max(margin, 1)) / math.log10(20))
        dd = min(1, math.log10(max(dem, 1)) / math.log10(5000))
        sp = min(1, max(0, (10 - (medl or 10)) / 9))
        return dict(cost_min=min(prices), cost_med=round(statistics.median(prices), 2), cost_cred=cost_cred,
            market_med=med, market_min=min(mp), market_max=max(mp), margin=margin, med_delivery=medl,
            suggested=int(round(med / 5.0) * 5), score=round(100 * (0.40 * m + 0.40 * dd + 0.20 * sp)))

    for o in old["opportunities"]:
        if not o.get("kw"): o["kw"] = KWMAP.get(o["id"], [])
        if not o.get("fkw"): o["fkw"] = FKWMAP.get(o["id"], [])
        rows = ref.get(o["id"], [])
        for p, r in zip(o["providers"], rows):
            if r.get("price"): p["price"] = r["price"]
            if r.get("rating"): p["rating"] = r["rating"]
            p["reviews"] = r.get("reviews", p.get("reviews"))
            if r.get("delivery"): p["delivery"] = r["delivery"]; p["days"] = days(r["delivery"])
            if r.get("seller"): p["seller"] = r["seller"]
        o["market"] = market(o["id"], o["market"]["query"], o["fkw"])
        o["metrics"] = metrics(o["providers"], o["market"])
        dd = demand(o["kw"])
        dd["reviews"] = sum(p.get("reviews") or 0 for p in o["providers"]) + sum(g.get("reviews") or 0 for g in o["market"]["gigs"])
        o["demand"] = dd

    imgdir = os.path.join(d, "publish/dropservice/img")
    os.makedirs(imgdir, exist_ok=True)
    def grab(url, name):
        p = os.path.join(imgdir, name + ".jpg")
        try:
            raw = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=25).read()
            im = Image.open(io.BytesIO(raw)).convert("RGB")
            w = 520; h2 = int(im.height * w / im.width)
            im.resize((w, h2), Image.LANCZOS).save(p, "JPEG", quality=78, optimize=True)
            return "img/" + name + ".jpg"
        except Exception as e:
            print("img fail", name, e); return ""

    existing = {o["id"] for o in old["opportunities"]}
    for nid, n in niches.items():
        if nid in existing:
            print("skip existing niche", nid); continue
        rows = new.get(nid, [])
        ps = [dict(title=r["title"], seller=r["seller"], seller_url=r["seller_url"], level=r.get("level"),
                   price=r["price"], rating=r["rating"], reviews=r["reviews"], delivery=r["delivery"],
                   days=days(r["delivery"]), url=r["url"], desc=(r.get("desc") or "")[:260]) for r in rows]
        hero = grab(rows[0]["img"], nid) if rows and rows[0].get("img") else ""
        mk = market(nid, n["fv"], n["fkw"]); mt = metrics(ps, mk); dd = demand(n["kw"])
        dd["reviews"] = sum(p.get("reviews") or 0 for p in ps) + sum(g.get("reviews") or 0 for g in mk["gigs"])
        old["opportunities"].append(dict(id=nid, cat=n["cat"], label=n["label"], scope=n["scope"], why=n["why"],
            buyer=n["buyer"], video=n["video"], hero=hero, providers=ps, market=mk,
            khamsat=dict(url="https://khamsat.com/" + n["kh"], cat=n["kh"]), demand=dd, metrics=mt,
            kw=n["kw"], fkw=n["fkw"]))
        print("NEW", nid, mt["cost_cred"], mt["market_med"], mt["margin"], mt["score"])

    old["updated"] = date; old["updated_human"] = human
    old["opportunities"].sort(key=lambda o: -o["metrics"]["score"])
    json.dump(old, open(os.path.join(d, "publish/dropservice/data.json"), "w"), ensure_ascii=False, indent=1)
    print("total", len(old["opportunities"]), "providers", sum(len(o["providers"]) for o in old["opportunities"]),
          "gigs", sum(len(o["market"]["gigs"]) for o in old["opportunities"]))

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("mode", choices=["fetch", "merge"])
    ap.add_argument("--dir", required=True)
    ap.add_argument("--fiverr")
    ap.add_argument("--date", default="")
    ap.add_argument("--human", default="")
    a = ap.parse_args()
    niches = json.load(open(os.path.join(a.dir, "niches.json")))
    if a.mode == "fetch": niches = {k: v for k, v in niches.items() if not k.startswith("_")}
    if a.mode == "fetch": mode_fetch(a.dir, niches)
    else: mode_merge(a.dir, niches, a.fiverr, a.date, a.human)
