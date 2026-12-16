import json, os, re, sys, urllib.parse, urllib.request, concurrent.futures as cf

UA = {'User-Agent': 'Mozilla/5.0 (compatible; QannasBooks/1.0)'}
OUT = sys.argv[4] if len(sys.argv) > 4 else '/tmp/ia'
SEEDF = sys.argv[3] if len(sys.argv) > 3 else '/tmp/seed.tsv'
os.makedirs(OUT, exist_ok=True)

BAD = ['شرح', 'مختصر', 'فوائد', 'ترجمة معاني', 'تهذيب', 'حاشية', 'تعليقات', 'ملخص', 'اقرا اونلاين', 'اقرأ اونلاين', 'pdf اقرا', 'مذكرة', 'منهج', 'أسئلة', 'اسئله']
BADCREATOR = ['yedali', 'lightofislam', '.com', 'pdf', 'archive', 'unknown']

def txt(v):
    if isinstance(v, list):
        return ', '.join(str(x) for x in v)
    return '' if v is None else str(v)

def norm(s):
    s = txt(s)
    s = re.sub(r'[\u064B-\u0652\u0670\u0640]', '', s)
    s = s.replace('أ', 'ا').replace('إ', 'ا').replace('آ', 'ا').replace('ى', 'ي').replace('ة', 'ه')
    s = re.sub(r'[^\w\s]', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()

def strip_lead(s):
    s = re.sub(r'^\s*\d{2,}\s*[-_–]?\s*', '', s)
    s = re.sub(r'^\s*كتاب\s+', '', s)
    return s.strip()

def get(url, timeout=20):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()

def search(title):
    q = 'title:(%s) AND mediatype:(texts)' % title
    url = ('https://archive.org/advancedsearch.php?q=' + urllib.parse.quote(q) +
           '&fl%5B%5D=identifier&fl%5B%5D=title&fl%5B%5D=creator&fl%5B%5D=year&fl%5B%5D=downloads'
           '&fl%5B%5D=language&fl%5B%5D=subject&rows=25&page=1&output=json')
    return json.loads(get(url))['response']['docs']

def meta(ident):
    return json.loads(get('https://archive.org/metadata/' + urllib.parse.quote(ident)))

def score_item(seed_t, seed_a, d):
    it = norm(strip_lead(txt(d.get('title'))))
    st = norm(seed_t)
    if not it or not st:
        return -1
    if it == st:
        sc = 220
    elif it.startswith(st):
        sc = 140
    elif st in it:
        sc = 60
    else:
        return -1
    extra = it.replace(st, '')
    for b in BAD:
        if norm(b) in it and norm(b) not in st:
            sc -= 130
    if len(extra) > 45:
        sc -= 60
    cr = d.get('creator')
    cr = cr if isinstance(cr, str) else ' '.join(cr or [])
    if seed_a and norm(seed_a) and norm(seed_a) in norm(cr):
        sc += 60
    low = norm(cr).lower()
    if any(b in low for b in BADCREATOR):
        sc -= 70
    lang = str(d.get('language') or '').lower()
    if 'arabic' in lang or 'ara' in lang or 'urdu' in lang:
        sc += 10
    sc += min(int(d.get('downloads', 0) or 0), 3000) / 300.0
    return sc

def process(row):
    idx, title, author, cat = row
    res = {'idx': idx, 'title': title, 'author': author, 'category': cat}
    try:
        docs = search(title)
    except Exception as e:
        res['error'] = 'search:' + str(e)[:50]
        return res
    scored = sorted(((score_item(title, author, d), d) for d in docs), key=lambda x: -x[0])
    scored = [(s, d) for s, d in scored if s >= 100][:4]
    res['n_docs'] = len(docs)
    res['n_cand'] = len(scored)
    for sc, c in scored:
        ident = c['identifier']
        try:
            m = meta(ident)
        except Exception:
            continue
        files = m.get('files') or []
        pdfs = [f for f in files if str(f.get('name', '')).lower().endswith('.pdf') and int(f.get('size', 0) or 0) > 200000]
        if not pdfs:
            continue
        pdf = max(pdfs, key=lambda f: int(f.get('size', 0) or 0))
        size = int(pdf.get('size', 0) or 0)
        if size > 400 * 1024 * 1024 and sc < 200:
            continue
        md = m.get('metadata') or {}
        def s1(k):
            v = md.get(k)
            if isinstance(v, list):
                return ', '.join(v)
            return v
        res.update({
            'identifier': ident, 'score': round(sc, 1),
            'item_title': s1('title') or c.get('title'),
            'item_creator': s1('creator'),
            'year': s1('year') or s1('date'),
            'language': s1('language'),
            'subject': s1('subject'),
            'licenseurl': s1('licenseurl'),
            'rights': s1('rights') or s1('possible-copyright-status'),
            'pdf_name': pdf.get('name'), 'pdf_size': size,
            'imagecount': md.get('imagecount'),
            'desc': (s1('description') or '')[:500],
            'item_downloads': c.get('downloads'),
            'ok': True,
        })
        return res
    res['ok'] = False
    res['error'] = 'no_confident_match'
    return res

def main():
    rows = []
    for i, line in enumerate(open(SEEDF, encoding='utf-8')):
        p = line.rstrip('\n').split('\t')
        if len(p) >= 3:
            rows.append((i, p[0], p[1], p[2]))
    a, b = int(sys.argv[1]), int(sys.argv[2])
    chunk = rows[a:b]
    with cf.ThreadPoolExecutor(max_workers=6) as ex:
        for r in ex.map(process, chunk):
            open(os.path.join(OUT, '%03d.json' % r['idx']), 'w', encoding='utf-8').write(json.dumps(r, ensure_ascii=False))
    ok = fail = 0
    for r in chunk:
        d = json.load(open(os.path.join(OUT, '%03d.json' % r[0]), encoding='utf-8'))
        if d.get('ok'):
            ok += 1
            print('%02d OK %3d %-34s -> %-30s | %s | %s | %dMB' % (d['idx'], d.get('score', 0), d['title'][:32], (d.get('item_title') or '')[:28], (d.get('item_creator') or '')[:16], (d.get('year') or '')[:8], d.get('pdf_size', 0)//1048576))
        else:
            fail += 1
            print('%02d -- %-34s %s (docs=%s cand=%s)' % (d['idx'], d['title'][:32], d.get('error'), d.get('n_docs'), d.get('n_cand')))
    print('chunk %d-%d ok=%d fail=%d' % (a, b, ok, fail))

main()
