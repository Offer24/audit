/* ============================================================
   ريلز — vertical video feed
   بيانات: videos.json + links.txt   |   مفضلة ومجلدات: localStorage
   ============================================================ */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const mk = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };

  /* ---------------- storage ---------------- */
  const LS = {
    favs: 'reels.favs.v1', folders: 'reels.folders.v1', snaps: 'reels.snaps.v1',
    pos: 'reels.pos.v1', audio: 'reels.audio.v1', last: 'reels.last.v1', enrich: 'reels.enrich.v1'
  };
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };
  let favs = new Set(store.get(LS.favs, []));
  let folders = store.get(LS.folders, []);
  let snaps = store.get(LS.snaps, {});
  let positions = store.get(LS.pos, {});
  let enrichCache = store.get(LS.enrich, {});
  const saveFavs = () => store.set(LS.favs, [...favs]);
  const saveFolders = () => store.set(LS.folders, folders);
  const saveSnaps = () => store.set(LS.snaps, snaps);
  const savePos = () => store.set(LS.pos, positions);

  /* ---------------- icons ---------------- */
  const I = {
    heart: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 20.2s-7.3-4.4-9.2-8.6C1.4 8 3.1 4.7 6.4 4.2c2-.3 3.9.8 4.9 2.5.5.9.7 1.5.7 1.5s.2-.6.7-1.5c1-1.7 2.9-2.8 4.9-2.5 3.3.5 5 3.8 3.6 7.4-1.9 4.2-9.2 8.6-9.2 8.6Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    bookmark: '<svg viewBox="0 0 24 24" fill="none"><path d="M6.8 4.2h10.4a1 1 0 0 1 1 1v14.6L12 16.2l-6.2 3.6V5.2a1 1 0 0 1 1-1Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 15.5V4.2m0 0L8.4 7.8M12 4.2l3.6 3.6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.5 13.2v5.2a1.4 1.4 0 0 0 1.4 1.4h10.2a1.4 1.4 0 0 0 1.4-1.4v-5.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    external: '<svg viewBox="0 0 24 24" fill="none"><path d="M14 4.2h5.8V10M19.8 4.2l-8.4 8.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 14v4.4a1.4 1.4 0 0 1-1.4 1.4H5.6a1.4 1.4 0 0 1-1.4-1.4V7.4A1.4 1.4 0 0 1 5.6 6H10" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none"><path d="m5 13 4.5 4.5L19 7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    folder: '<svg viewBox="0 0 24 24" fill="none"><path d="M3.8 7.6A1.6 1.6 0 0 1 5.4 6h3.9l1.6 2.1H18.6A1.6 1.6 0 0 1 20.2 9.7v7.7a1.6 1.6 0 0 1-1.6 1.6H5.4a1.6 1.6 0 0 1-1.6-1.6V7.6Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    dots: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="5.6" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="12" cy="18.4" r="1.5" fill="currentColor"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none"><path d="m7 7 10 10M17 7 7 17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
  };
  const CAT_ICONS = {
    car: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13.5 4.6 9a2 2 0 0 1 1.9-1.3h11a2 2 0 0 1 1.9 1.3L21 13.5"/><path d="M3 13.5h18V17a1 1 0 0 1-1 1h-1.6a1 1 0 0 1-1-1v-.6H7.6v.6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-3.5Z"/><path d="M6.4 15.4h1.2M16.4 15.4h1.2"/></svg>',
    leaf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19C5 11 11 6 19 6c0 8-5 14-13 14"/><path d="M5 19c2.8-4.6 5.8-6.8 9.5-8.6"/></svg>',
    plane: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 4 3 11l6.8 2.2L12 20l9-16Z"/><path d="M9.8 13.2 21 4"/></svg>',
    bowl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 11.5h17a8.5 8.5 0 0 1-17 0Z"/><path d="M9 8.2c0-1.4 1-2.3 2-2.8M13.2 8.2c0-1.4 1-2.3 2-2.8"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M13 3 6.5 14H11l-1 7 7.5-11H13l1-7Z"/></svg>',
    sofa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12V9a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v3"/><path d="M3 12.6a1.8 1.8 0 0 1 3.6 0V15h10.8v-2.4a1.8 1.8 0 0 1 3.6 0V18H3v-5.4Z"/><path d="M6 18v2M18 18v2"/></svg>',
    paw: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="8" cy="9" rx="1.7" ry="2.2"/><ellipse cx="12" cy="7.4" rx="1.7" ry="2.3"/><ellipse cx="16" cy="9" rx="1.7" ry="2.2"/><path d="M12 11.8c2.7 0 4.4 1.8 4.4 3.4S14.7 19 12 19s-4.4-2.2-4.4-3.8 1.7-3.4 4.4-3.4Z"/></svg>',
    ball: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.2"/><path d="m12 7.8 3.1 2.2-1.2 3.6h-3.8L9 10l3-2.2Z"/></svg>',
    gamepad: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="9" rx="4.5"/><path d="M8 11v3M6.5 12.5h3M15.6 12h.01M17.4 13.6h.01"/></svg>',
    shirt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3.8 4.6 6 3.5 10l3 1v8.2h11V11l3-1-1.1-4L15 3.8a3.2 3.2 0 0 1-6 0Z"/></svg>',
    sparkle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4.5 13.9 9l4.6 1.9-4.6 1.9L12 17.4l-1.9-4.6L5.5 10.9 10.1 9 12 4.5Z"/></svg>'
  };
  const iconFor = c => '<span class="cat-ico">' + (CAT_ICONS[c.icon] || CAT_ICONS.sparkle) + '</span>';

  /* ---------------- sources ---------------- */
  const SOURCES = {
    youtube: {
      label: 'YouTube',
      watch: id => 'https://www.youtube.com/shorts/' + id,
      thumb: id => 'https://i.ytimg.com/vi/' + id + '/oar2.jpg',
      thumb2: id => 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg',
      api: true
    },
    tiktok: {
      label: 'TikTok', watch: id => 'https://www.tiktok.com/@i/video/' + id,
      embed: id => 'https://www.tiktok.com/embed/v2/' + id, api: false
    },
    instagram: {
      label: 'Instagram', watch: id => 'https://www.instagram.com/reel/' + id + '/',
      embed: id => 'https://www.instagram.com/reel/' + id + '/embed/', api: false
    },
    pinterest: {
      label: 'Pinterest', watch: id => 'https://www.pinterest.com/pin/' + id + '/',
      embed: id => 'https://assets.pinterest.com/ext/embed.html?id=' + id, api: false
    }
  };

  function parseVideo(url) {
    if (!url) return null;
    const u = String(url).trim();
    let m;
    if ((m = u.match(/(?:youtube\.com\/(?:shorts|embed|live|v)\/|youtu\.be\/)([A-Za-z0-9_-]{11})/)) ||
        (m = u.match(/[?&]v=([A-Za-z0-9_-]{11})/))) return { source: 'youtube', id: m[1] };
    if ((m = u.match(/tiktok\.com\/(?:@[^/]+\/)?(?:video|embed\/v2|v)\/(\d{6,})/))) return { source: 'tiktok', id: m[1] };
    if ((m = u.match(/instagram\.com\/(?:reel|reels|p|tv)\/([A-Za-z0-9_-]+)/))) return { source: 'instagram', id: m[1] };
    if ((m = u.match(/pinterest\.[a-z.]+\/pin\/(\d+)/))) return { source: 'pinterest', id: m[1] };
    return null;
  }
  const keyOf = it => it.source + ':' + it.id;

  /* ---------------- state ---------------- */
  const state = { view: 'home', activeIdx: -1, paused: false, ctx: null, data: { categories: [], items: [] }, byKey: new Map(), libTab: 'favs', folderOpen: null, query: '' };
  let audioOn = store.get(LS.audio, false);
  const ytPlayers = new Map();
  const ytMounts = new Map();
  let ytApiBroken = false;
  let apiAttempts = 0;
  let feedObs = null, progressTimer = null, lastSaveT = 0;
  const IS_MOBILE = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth < 820;
  const START_QUALITY = IS_MOBILE ? 'small' : 'medium';   // نبدأ خفيف، يوتيوب يطلّع لوحده لو النت ساعد
  let feedOpenAt = 0, firstFrameAt = 0;

  /* ---------------- YouTube API ---------------- */
  let ytApiPromise = null;
  const qs = new URLSearchParams(location.search);
  let failApi = Math.max(0, parseInt(qs.get('failapi') || '0', 10) || 0);   // فحص فقط: عدد مرات فشل الـAPI المصطنع
  const FAIL_PLAIN = qs.get('failplain') === '1';
  const NO_WARM = qs.get('warm') === '0';        // فحص: قارن من غير pre-warm
  const CUE_NEXT = qs.get('cue') !== '0';        // فحص: ?cue=0 يقارن قبل/بعد
  if (FAIL_PLAIN) failApi = 99;                            // فحص فقط: تعطيل الإطار المباشر كمان

  function injectApi() {
    return new Promise((resolve, reject) => {
      if (window.YT && window.YT.Player) return resolve(window.YT);
      if (failApi > 0) { failApi--; return setTimeout(() => reject(new Error('api fail (simulated)')), 250); }
      let done = false;
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (typeof prev === 'function') { try { prev(); } catch (e) {} }
        if (done) return;
        done = true;
        if (window.YT && window.YT.Player) resolve(window.YT);
        else reject(new Error('api ready without YT.Player'));
      };
      const sc = document.createElement('script');
      // أول محاولة من غير كاسر كاش عشان المتصفح يخزّن السكربت؛ المحاولات اللي بعدها بطلب جديد
      sc.src = 'https://www.youtube.com/iframe_api' + (apiAttempts++ ? '?cb=' + Date.now() : '');
      sc.async = true;
      sc.onerror = () => { if (done) return; done = true; reject(new Error('api script error')); };
      document.head.appendChild(sc);
      setTimeout(() => {
        if (done) return;
        if (window.YT && window.YT.Player) { done = true; return resolve(window.YT); }
        done = true;
        try { sc.remove(); } catch (e) {}
        reject(new Error('api script timeout'));
      }, 5000);
    });
  }

  // الـpromise مبيتخزّنش غير لما ينجح: أي فشل بيتمسح عشان المحاولة الجاية تحمّل من جديد
  function loadYT() {
    if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
    if (ytApiPromise) return ytApiPromise;
    ytApiPromise = injectApi()
      .then(YT => { if (!YT || !YT.Player) throw new Error('no api'); return YT; })
      .catch(err => { ytApiPromise = null; throw err; });
    return ytApiPromise;
  }

  /* ---------------- toast ---------------- */
  let toastT = null;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2000);
  }

  /* ---------------- data ---------------- */
  function normItem(raw, catId) {
    const p = parseVideo(raw.u || raw.url || raw);
    if (!p) return null;
    return {
      source: p.source, id: p.id, url: SOURCES[p.source].watch(p.id),
      title: (raw.t || raw.title || '').trim(), author: (raw.a || raw.author || '').trim(),
      cat: catId || raw.c || raw.cat || '',
      date: (raw.d || raw.date || '').slice(0, 10),
      vertical: !/watch\?v=|youtu\.be\//.test(String(raw.u || raw.url || ''))
    };
  }

  async function loadData() {
    let json = null;
    try {
      // الطلب بيبدأ من الهيد (window.__vp) عشان ينزل بالتوازي مع app.js نفسه
      json = window.__vp ? await window.__vp : await (await fetch('videos.json')).json();
    } catch (e) { console.warn('videos.json', e); }
    const cats = Array.isArray(json && json.categories) ? json.categories.slice() : [];
    const items = [], seen = new Set();
    const push = (raw, catId) => {
      const it = normItem(raw, catId); if (!it) return;
      const k = keyOf(it); if (seen.has(k)) return;
      seen.add(k); items.push(it);
    };
    if (json && Array.isArray(json.items)) json.items.forEach(r => push(r, r.c));
    try {
      const res = await fetch('links.txt');
      if (res.ok) {
        (await res.text()).split(/\r?\n/).forEach(line => {
          const s = line.trim(); if (!s || s.startsWith('#')) return;
          let cat = 'misc', url = s;
          if (s.includes('|')) { const p = s.split('|'); cat = p[0].trim().toLowerCase().replace(/\s+/g, '-') || 'misc'; url = p.slice(1).join('|').trim(); }
          if (!cats.some(c => c.id === cat)) cats.push({ id: cat, name: cat === 'misc' ? 'متنوع' : cat, icon: 'sparkle', hue: 268 });
          push({ u: url, c: cat }, cat);
        });
      }
    } catch (e) { /* optional */ }
    state.data = { categories: cats, items, updated: json && json.updated };
    state.byKey = new Map(items.map(it => [keyOf(it), it]));
  }

  const itemsOf = catId => state.data.items.filter(it => it.cat === catId);
  /* ترتيب يومي متغيّر: نفس اليوم = نفس الترتيب، ويوم جديد = ترتيب مختلف */
  const dayKey = () => new Date().toISOString().slice(0, 10);
  function seededShuffle(arr, seedStr) {
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) { h ^= seedStr.charCodeAt(i); h = Math.imul(h, 16777619); }
    const rnd = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; };
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const dailyItems = catId => seededShuffle(itemsOf(catId), catId + '|' + dayKey());
  const isNew = it => {
    if (!it.date) return false;
    const days = (Date.now() - Date.parse(it.date + 'T00:00:00Z')) / 864e5;
    return days >= 0 && days <= 7;
  };
  const newCount = catId => itemsOf(catId).filter(isNew).length;
  const recentItems = n => state.data.items.filter(it => it.date)
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, n || 18);
  const catOf = id => state.data.categories.find(c => c.id === id) || { id, name: id, icon: 'sparkle', hue: 268 };
  const resolveSaved = key => state.byKey.get(key) || (snaps[key] ? normItem(snaps[key], snaps[key].c) : null);
  function snapshot(it) { snaps[keyOf(it)] = { u: it.url, t: it.title, a: it.author, c: it.cat }; saveSnaps(); }
  const thumbOf = it => (SOURCES[it.source] && SOURCES[it.source].thumb) ? SOURCES[it.source].thumb(it.id) : '';
  // غلاف القسم: صورة يوتيوب العادية (متوفرة لكل فيديو) مش القصّة العمودية
  const coverOf = it => it.source === 'youtube' ? 'https://i.ytimg.com/vi/' + it.id + '/hqdefault.jpg' : thumbOf(it);
  // مصغّرات صغيرة للريل: oar2.jpg بتطلع ١٠٨٠×١٩٢٠ (~٢٧٠KB) للصورة، والكارت صغير فأكبر من اللازم
  const railThumbOf = it => it.source === 'youtube' ? 'https://i.ytimg.com/vi/' + it.id + '/mqdefault.jpg' : thumbOf(it);

  /* ---------------- views ---------------- */
  function showView(name) {
    state.view = name;
    $$('.view').forEach(v => v.classList.toggle('is-active', v.id === 'view-' + name));
    if (name !== 'feed') stopFeed();
    if (name === 'library') renderLibrary();
    if (name === 'home') renderResume();
    syncAudioUI();
  }

  /* ---------------- home ---------------- */
  function skeletons(n) {
    const g = $('#cat-grid'); g.innerHTML = '';
    for (let i = 0; i < n; i++) g.appendChild(mk('div', 'skel cat'));
  }

  function renderHome() {
    const grid = $('#cat-grid'); grid.innerHTML = '';
    const cats = state.data.categories;
    $('#cat-count').textContent = cats.length + ' مجال · ' + state.data.items.length + ' فيديو';
    if (!cats.length) {
      grid.innerHTML = '<p class="empty"><strong>مفيش بيانات</strong>اتأكد إن ملف videos.json موجود ومقروء.</p>';
    }
    cats.forEach(c => {
      const n = itemsOf(c.id).length;
      const card = mk('button', 'cat-card');
      card.style.setProperty('--h', String(c.hue == null ? 268 : c.hue));
      const list = dailyItems(c.id);
      const coverItem = list.find(x => coverOf(x));
      const cover = coverItem ? coverOf(coverItem) : '';
      const fresh = newCount(c.id);
      card.innerHTML = (cover ? '<span class="cover" style="background-image:url(\'' + cover + '\')"></span>' : '') +
        '<span class="cat-scrim"></span>' +
        (fresh ? '<span class="badge-new">جديد</span>' : '') +
        '<span class="cat-head">' + iconFor(c) + '<span class="cat-name">' + esc(c.name) + '</span></span>' +
        '<span class="cat-meta">' + (n ? n + ' فيديو' + (fresh ? ' · ' + fresh + ' جديد' : '') : 'لسه فاضي') + '</span>';
      card.style.setProperty('--i', String(grid.children.length));
      if (list.length) attachPreview(card, list[0]);
      card.addEventListener('click', () => openCategory(c.id));
      grid.appendChild(card);
    });
    renderResume();
    renderNewRail();
    $('#data-stamp').textContent = state.data.updated ? 'آخر تحديث للكتالوج: ' + state.data.updated : '';
  }

  /* شريط «وصل حديثًا» */
  function renderNewRail() {
    const sec = $('#new-sec'), rail = $('#new-rail');
    if (!sec || !rail) return;
    const list = recentItems(18);
    if (!list.length) { sec.hidden = true; return; }
    sec.hidden = false;
    const fresh = state.data.items.filter(isNew).length;
    const cnt = $('#new-count');
    if (cnt) cnt.textContent = fresh ? fresh + ' فيديو في آخر ٧ أيام' : 'آخر الإضافات';
    rail.innerHTML = '';
    list.forEach((it, i) => {
      const b = mk('button', 'newcard');
      b.style.setProperty('--i', String(i));
      const t = railThumbOf(it) || coverOf(it);
      const sub = it.author ? it.author : catOf(it.cat).name;
      b.innerHTML = (t ? '<span class="nc-img" style="background-image:url(\'' + t + '\')"></span>' : '') +
        (isNew(it) ? '<span class="badge-new sm">جديد</span>' : '') +
        '<span class="nc-txt"><strong dir="auto">' + (titleHtml(it.title) || esc(sub)) + '</strong>' +
        '<small>' + esc(sub) + '</small></span>';
      attachPreview(b, it);
      b.addEventListener('click', () => {
        const items = dailyItems(it.cat);
        const idx = Math.max(0, items.findIndex(x => keyOf(x) === keyOf(it)));
        openCollection('cat:' + it.cat, catOf(it.cat).name, items, idx, it.cat);
      });
      rail.appendChild(b);
    });
  }

  /* معاينة حركية من الغلاف نفسه: زوم/بان بطيء + طبقة تدرّج.
     الديسكتوب: بالهوفر. الموبايل: أول ما الكارت يبان في الشاشة.
     الفيديو الحقيقي بيفضل في شاشة الفيديو بس. */
  const previewWatcher = (typeof IntersectionObserver !== 'undefined')
    ? new IntersectionObserver(entries => {
        entries.forEach(e => {
          if (e.isIntersecting && e.intersectionRatio > 0.65) e.target.classList.add('previewing');
          else e.target.classList.remove('previewing');
        });
      }, { threshold: [0, 0.65, 0.9] })
    : null;

  function attachPreview(el, it) {
    if (!it) return;
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') el.classList.add('previewing'); });
    el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') el.classList.remove('previewing'); });
    if (previewWatcher) previewWatcher.observe(el);
  }

  function renderResume() {
    const slot = $('#resume-slot'); slot.innerHTML = '';
    const last = store.get(LS.last, null);
    if (!last || !last.key) return;
    let items = null;
    if (last.kind === 'cat') items = itemsOf(last.cat);
    else if (last.kind === 'favs') items = [...favs].map(resolveSaved).filter(Boolean);
    else if (last.kind === 'folder') { const f = folders.find(x => x.id === last.folder); if (f) items = f.items.map(resolveSaved).filter(Boolean); }
    if (!items || !items.length) return;
    const idx = Math.min(positions[last.key] || 0, items.length - 1);
    const it = items[idx], thumb = thumbOf(it);
    const b = mk('button', 'resume');
    b.innerHTML = (thumb ? '<img src="' + thumb + '" alt="">' : '') +
      '<span class="resume-txt"><small>كمّل من حيث ما وقفت</small><strong>' + esc(last.name || '') + '</strong></span><span class="resume-go">افتح</span>';
    b.addEventListener('click', () => {
      if (last.kind === 'cat') openCategory(last.cat, idx);
      else if (last.kind === 'favs') openCollection('favs', 'المفضلة', items, idx);
      else if (last.kind === 'folder') openCollection('folder:' + last.folder, last.name, items, idx);
    });
    slot.appendChild(b);
  }

  /* ---------------- search ---------------- */
  function runSearch(q) {
    state.query = q.trim();
    const box = $('#search-results');
    if (!state.query) {
      box.hidden = true; $('#cats-head').hidden = false; $('#cat-grid').hidden = false;
      $('#resume-slot').hidden = false; $('#search-clear').hidden = true; return;
    }
    $('#search-clear').hidden = false;
    box.hidden = false; $('#cats-head').hidden = true; $('#cat-grid').hidden = true; $('#resume-slot').hidden = true;
    const needle = state.query.toLowerCase();
    const catHits = state.data.categories.filter(c => (c.name || '').toLowerCase().includes(needle) || c.id.includes(needle));
    const hits = state.data.items.filter(it =>
      (it.title || '').toLowerCase().includes(needle) ||
      (it.author || '').toLowerCase().includes(needle) ||
      catOf(it.cat).name.toLowerCase().includes(needle));
    $('#sr-count').textContent = hits.length + ' نتيجة';
    const g = $('#sr-grid'); g.innerHTML = '';
    catHits.forEach(c => {
      const card = mk('button', 'cat-card');
      card.style.setProperty('--h', String(c.hue == null ? 268 : c.hue));
      const cit = itemsOf(c.id), ccover = cit.length ? coverOf(cit[0]) : '';
      card.innerHTML = (ccover ? '<span class="cover" style="background-image:url(\'' + ccover + '\')"></span>' : '') +
        '<span class="cat-head">' + iconFor(c) + '<span class="cat-name">' + esc(c.name) + '</span></span>' +
        '<span class="cat-meta">' + cit.length + ' فيديو</span>';
      card.addEventListener('click', () => openCategory(c.id));
      g.appendChild(card);
    });
    hits.slice(0, 60).forEach(it => g.appendChild(tileFor(it, () => openCollection('search:' + needle, 'نتايج: ' + state.query, hits, hits.indexOf(it)))));
    $('#sr-empty').hidden = hits.length + catHits.length > 0;
  }

  function tileFor(it, onClick, onDelete) {
    const t = mk('button', 'tile');
    const thumb = thumbOf(it);
    t.innerHTML = (thumb ? '<img src="' + thumb + '" alt="" loading="lazy">' : '') +
      '<span class="tile-scrim"></span><span class="tile-txt"><strong dir="auto">' + esc(it.title || catOf(it.cat).name) +
      '</strong><span dir="auto">' + esc(it.author || catOf(it.cat).name) + '</span></span>';
    t.addEventListener('click', onClick);
    if (onDelete) {
      const d = mk('span', 'tile-del', I.x);
      d.setAttribute('role', 'button'); d.setAttribute('aria-label', 'حذف');
      d.addEventListener('click', e => { e.stopPropagation(); onDelete(); });
      t.appendChild(d);
    }
    return t;
  }

  /* ---------------- feed ---------------- */
  function openCategory(catId, startIdx) {
    const c = catOf(catId);
    openCollection('cat:' + catId, c.name, dailyItems(catId), startIdx || 0, catId);
  }

  function openCollection(key, name, items, startIdx, catId) {
    feedOpenAt = performance.now(); firstFrameAt = 0;
    try { loadYT().catch(() => {}); } catch (e) {}   // نحمّل الـAPI بدري بالتوازي مع بناء الفيد
    state.ctx = { key, name, items: items.slice(), catId: catId || null };
    state.activeIdx = -1; state.paused = false;
    buildFeed();
    showView('feed');
    const idx = Math.max(0, Math.min(startIdx || 0, Math.max(0, items.length - 1)));
    $('#feed-name').textContent = name;
    $('#feed-pos').textContent = items.length ? (idx + 1) + ' / ' + items.length : '0 / 0';
    const kind = key.split(':')[0];
    store.set(LS.last, { key, kind, cat: catId || null, folder: kind === 'folder' ? key.slice(7) : null, name });
    requestAnimationFrame(() => {
      const slides = $$('.slide', $('#feed'));
      if (slides[idx]) { $('#feed').scrollTop = slides[idx].offsetTop; activate(idx); }
    });
  }

  function buildFeed() {
    stopFeed();
    const feed = $('#feed'); feed.innerHTML = '';
    const items = state.ctx ? state.ctx.items : [];
    if (!items.length) {
      feed.innerHTML = '<div class="slide"><div class="stage" style="display:grid;place-items:center;text-align:center;padding:24px">' +
        '<div><p class="dim" style="margin-bottom:12px">مفيش فيديوهات في المجال ده لسه.</p>' +
        '<button class="btn primary" id="go-home">ارجع للمجالات</button></div></div></div>';
      const b = $('#go-home'); if (b) b.addEventListener('click', () => showView('home'));
      return;
    }
    items.forEach((it, i) => feed.appendChild(buildSlide(it, i)));
    feedObs = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting && en.intersectionRatio > 0.55) {
          const i = Number(en.target.dataset.i);
          if (i !== state.activeIdx) activate(i);
        }
      });
    }, { root: feed, threshold: [0.2, 0.56, 0.9] });
    $$('.slide', feed).forEach(s => feedObs.observe(s));
    wireFeedSwipe();
  }

  function buildSlide(it, i) {
    const s = mk('article', 'slide');
    s.dataset.i = String(i);
    if (it.vertical === false) s.classList.add('is-horizontal');
    const thumb = thumbOf(it), cat = catOf(it.cat), src = SOURCES[it.source] || { label: 'فيديو' };
    s.innerHTML =
      (thumb ? '<div class="slide-bg" style="background-image:url(\'' + thumb + '\')"></div>' : '') +
      '<div class="stage">' +
        '<div class="frame"></div>' +
        (thumb ? '<img class="poster" src="' + thumb + '" alt=""' + (i > 1 ? ' loading="lazy"' : '') + '>' : '') +
        '<div class="slide-loading"></div>' +
        '<div class="scrim-t"></div><div class="scrim-b"></div>' +
        '<div class="tap" role="button" tabindex="-1" aria-label="تشغيل أو إيقاف"></div>' +
        '<div class="pause-glyph" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M9 6.4v11.2L18.5 12 9 6.4Z" fill="currentColor"/></svg></div>' +
        '<div class="rail">' +
          '<button class="rail-btn act-fav" aria-label="إعجاب" aria-pressed="false">' + I.heart + '<span class="lbl">إعجاب</span></button>' +
          '<button class="rail-btn act-save" aria-label="حفظ">' + I.bookmark + '<span class="lbl">حفظ</span></button>' +
          '<button class="rail-btn act-share" aria-label="مشاركة">' + I.share + '<span class="lbl">مشاركة</span></button>' +
          '<a class="rail-btn act-open" aria-label="افتح المصدر" target="_blank" rel="noopener">' + I.external + '<span class="lbl">المصدر</span></a>' +
        '</div>' +
        '<div class="meta">' +
          '<div class="chips"><span class="chip cat">' + esc(cat.name) + '</span>' + (it.source === 'youtube' ? '' : '<span class="chip">' + esc(src.label) + '</span>') + '</div>' +
          '<h3 dir="auto">' + esc(it.title || '') + '</h3>' +
          '<p class="author" dir="auto">' + esc(it.author ? '@' + it.author.replace(/^@/, '') : '') + '</p>' +
        '</div>' +
      '</div>';

    const poster = $('.poster', s);
    if (poster && SOURCES[it.source] && SOURCES[it.source].thumb2) {
      const chain = [SOURCES[it.source].thumb2(it.id), 'https://i.ytimg.com/vi/' + it.id + '/maxresdefault.jpg',
                     'https://i.ytimg.com/vi/' + it.id + '/hqdefault.jpg'];
      let ci = 0;
      poster.addEventListener('error', () => {
        if (ci >= chain.length) return;
        const f = chain[ci++];
        if (poster.src !== f) poster.src = f;
      });
    }

    const favBtn = $('.act-fav', s);
    const syncFav = () => {
      const on = favs.has(keyOf(it));
      favBtn.classList.toggle('on', on);
      favBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    };
    syncFav();
    favBtn.addEventListener('click', () => { toggleFav(it); syncFav(); });
    $('.act-save', s).addEventListener('click', () => openSaveSheet(it, syncFav));
    $('.act-share', s).addEventListener('click', () => shareItem(it));
    $('.act-open', s).href = it.url;

    const tap = $('.tap', s);
    let lastTap = 0, timer = null;
    tap.addEventListener('click', () => {
      const now = Date.now();
      if (now - lastTap < 320) {
        clearTimeout(timer); lastTap = 0;
        if (!favs.has(keyOf(it))) toggleFav(it);
        syncFav(); burst(s); return;
      }
      lastTap = now;
      timer = setTimeout(() => { lastTap = 0; togglePlay(s, i); }, 250);
    });
    return s;
  }

  function burst(slide) {
    const b = mk('div', 'heart-burst', I.heart);
    b.style.cssText = 'position:absolute;top:50%;left:50%;transform:translate(-50%,-50%) scale(.5);z-index:8;width:96px;height:96px;color:#ff2d6f;pointer-events:none;transition:transform .35s cubic-bezier(.2,.9,.2,1),opacity .5s ease';
    b.firstChild.style.cssText = 'width:100%;height:100%;fill:currentColor';
    $('.stage', slide).appendChild(b);
    requestAnimationFrame(() => { b.style.transform = 'translate(-50%,-50%) scale(1.1)'; b.style.opacity = '0'; });
    setTimeout(() => b.remove(), 600);
  }

  /* سحب أفقي بين الفيديوهات (يمين/شمال) مع انتقال ناعم */
  function wireFeedSwipe() {
    const feed = $('#feed');
    if (!feed || feed.dataset.swipe === '1') return;
    feed.dataset.swipe = '1';
    let sx = null, sy = null, moved = false;
    feed.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      sx = e.clientX; sy = e.clientY; moved = false;
    }, { passive: true });
    feed.addEventListener('pointermove', e => {
      if (sx == null) return;
      if (Math.abs(e.clientX - sx) > 12 || Math.abs(e.clientY - sy) > 12) moved = true;
    }, { passive: true });
    feed.addEventListener('pointerup', e => {
      if (sx == null) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      sx = null; sy = null;
      if (!moved) return;
      if (Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      step(dx < 0 ? 1 : -1);
    }, { passive: true });
    feed.addEventListener('pointercancel', () => { sx = null; sy = null; });
  }

  function step(dir) {
    const slides = $$('.slide', $('#feed'));
    const target = state.activeIdx + dir;
    if (!slides[target]) return;
    const s = slides[target];
    s.classList.remove('swipe-next', 'swipe-prev');
    void s.offsetWidth;
    s.classList.add(dir > 0 ? 'swipe-next' : 'swipe-prev');
    setTimeout(() => s.classList.remove('swipe-next', 'swipe-prev'), 460);
    $('#feed').scrollTop = s.offsetTop;
    activate(target);
  }

  // تحميل مشغّل العنصر اللي بعده في الخلفية (مكسوت وواقف) عشان أول إطار يبقى أسرع
  const CONN = navigator.connection || navigator.mozConnection || {};
  const SAVE_DATA = !!CONN.saveData || /(^|-)2g$/.test(String(CONN.effectiveType || ''));
  function warmAhead(i) {
    if (NO_WARM || SAVE_DATA) return;
    const items = state.ctx && state.ctx.items;
    if (!items) return;
    const slides = $$('.slide', $('#feed'));
    for (let k = 1; k <= 1; k++) {
      const j = i + k, it = items[j], sl = slides[j];
      if (!it || !sl) break;
      const src = SOURCES[it.source];
      if (!src || !src.api) continue;
      const host = $('.frame', sl);
      if (!host || host.dataset.mounted === '1') continue;
      mountYT(sl, host, it, j, 'https://www.youtube.com').then(p => {
        ytPlayers.set(j, p);
        layout(sl);
        try { p.mute(); } catch (e) {}
        if (CUE_NEXT) {
          // تحميل مسبق حقيقي: نشغّله مكسوت لجزء من الثانية ووقف، فيبقى الفيديو متحمّل ومفكوك
          try {
            p.mute(); p.playVideo();
            setTimeout(() => { try { p.pauseVideo(); } catch (e) {} }, 900);
          } catch (e) {}
        }
      }).catch(() => {});
    }
  }

  function activate(i) {
    const slides = $$('.slide', $('#feed'));
    if (state.activeIdx >= 0 && slides[state.activeIdx]) deactivate(state.activeIdx);
    state.activeIdx = i; state.paused = false;
    const slide = slides[i];
    if (!slide) return;
    const it = state.ctx.items[i];
    $('#feed-pos').textContent = (i + 1) + ' / ' + state.ctx.items.length;
    positions[state.ctx.key] = i;
    const now = Date.now();
    if (now - lastSaveT > 1200) { lastSaveT = now; savePos(); }
    layout(slide);
    mount(slide, it, i);
    warmAhead(i);
    setTimeout(() => { if (!slide.classList.contains('is-ready')) slide.classList.add('is-waiting'); }, 300);
    const next = state.ctx.items[i + 1];
    // تسخين الفيديو اللي بعده بصورة صغيرة: oar2.jpg بتطلع ~270KB وبتاكل من عرض النت
    // وقت تشغيل الفيديو الحالي. الغلاف الكبير بيتحمّل وقت ما الشريحة تتفعّل.
    if (next) { const im = new Image(); im.src = railThumbOf(next); try { im.fetchPriority = 'low'; } catch (e) {} }
    if (!it.title && it.source === 'youtube') enrich(it, slide);
    syncAudioUI();
    syncPlayUI();
  }

  function deactivate(i) {
    const slide = $$('.slide', $('#feed'))[i];
    if (!slide) return;
    const p = ytPlayers.get(i);
    if (p && p.pauseVideo) { try { p.pauseVideo(); } catch {} }
    const host = $('.frame', slide);
    if (host && host.dataset.api !== '1') { host.innerHTML = ''; host.dataset.mounted = ''; }
    slide.classList.remove('is-playing');
    const ld = $('.slide-loading', slide); if (ld) ld.hidden = true;
  }

  function stopFeed() {
    if (progressTimer) { clearInterval(progressTimer); progressTimer = null; }
    if (feedObs) { feedObs.disconnect(); feedObs = null; }
    $$('.slide', $('#feed')).forEach((s, i) => { const p = ytPlayers.get(i); if (p && p.pauseVideo) { try { p.pauseVideo(); } catch {} } });
    const prog = $('#prog'); if (prog) prog.style.width = '0%';
  }

  /* ---------------- sizing: عرض الفيديو = عرض الشاشة ---------------- */
  function layout(slide) {
    if (!slide) return;
    const st = $('.stage', slide);
    if (!st) return;
    const W = st.clientWidth || window.innerWidth;
    const H = st.clientHeight || window.innerHeight;
    const horiz = slide.classList.contains('is-horizontal');
    let w = W, h;
    if (horiz) h = Math.min(H, Math.round(W * 9 / 16));
    else h = Math.round(W * 16 / 9);
    const frame = $('.frame', slide);
    if (frame) { frame.style.width = w + 'px'; frame.style.height = h + 'px'; }
    // نكبّر الإطار رأسياً شوية ونقصّه، عشان شريط يوتيوب (العنوان فوق والعلامة تحت) يطلع برة الحاوية
    // المشغّل بنسبة 9:16 أكبر من الحاوية شوية، فشرايط يوتيوب العلوية والسفلية تقع برّه القص
    const ifrs = frame ? frame.querySelectorAll('iframe') : [];
    const zoom = horiz ? 1 : 1.1;
    const w2 = Math.round(w * zoom), h2 = Math.round(h * zoom);
    ifrs.forEach(ifr => {
      ifr.style.width = w2 + 'px';
      ifr.style.height = h2 + 'px';
      ifr.style.left = Math.round((w - w2) / 2) + 'px';
      ifr.style.top = Math.round((h - h2) / 2) + 'px';
      ifr.style.pointerEvents = 'none';
    });
    const poster = $('.poster', slide);
    // طبقة البافر: بتفضل فوق المشغّل طول ما الحالة مش 1 (unstarted / buffering / cued)
    let veil = $('.bufveil', slide);
    if (!veil) {
      veil = document.createElement('div');
      veil.className = 'bufveil';
      veil.setAttribute('aria-hidden', 'true');
      veil.innerHTML = '<span class="bufspin"></span>';
      const stg = $('.stage', slide) || slide;
      stg.appendChild(veil);
      const sp = document.createElement('div');
      sp.className = 'waitspin';
      sp.setAttribute('aria-hidden', 'true');
      stg.appendChild(sp);
      const pv = $('.poster', slide);
      let bg = '';
      if (pv) bg = pv.currentSrc || pv.getAttribute('src') || '';
      if (!bg && pv) bg = (getComputedStyle(pv).backgroundImage || '').replace(/^url\(["']?|["']?\)$/g, '');
      if (bg && bg !== 'none') veil.style.backgroundImage = 'url("' + bg + '")';
    }
    if (poster) { poster.style.width = w + 'px'; poster.style.height = h + 'px'; }
  }
  function layoutAll() { $$('.slide', $('#feed')).forEach(layout); }

  /* ---------------- mounting ---------------- */
  const wait = ms => new Promise(r => setTimeout(r, ms));

  function resetHost(host, i) {
    if (!host) return;
    const p = ytPlayers.get(i);
    if (p && p.destroy) { try { p.destroy(); } catch (e) {} }
    ytPlayers.delete(i);
    try { host.innerHTML = ''; } catch (e) {}
    host.dataset.mounted = '';
    host.dataset.api = '';
  }

  async function mount(slide, it, i) {
    const host = $('.frame', slide);
    if (!host) return;
    if (host.dataset.mounted === '1') { const p = ytPlayers.get(i); if (p) tryPlay(p, i); return; }
    const src = SOURCES[it.source];
    if (src && src.api) {
      const HOSTS = ['https://www.youtube.com', 'https://www.youtube-nocookie.com', 'https://www.youtube.com'];
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const player = await mountYT(slide, host, it, i, HOSTS[attempt - 1]);
          ytPlayers.set(i, player);
          layout(slide);
          tryPlay(player, i);
          return;
        } catch (e) {
          console.warn('YT mount attempt ' + attempt + ' failed', e);
          resetHost(host, i);
          ytApiPromise = null;                 // المحاولة الجاية تحمّل الـAPI من جديد
          if (attempt < 3) await wait(1500);
        }
      }
      // الثلاث محاولات خلصت: الزائر مش هيضغط retry، فبنركّب الإطار المباشر
      // (نفس سلوك ما قبل v30) عشان الفيديو يشتغل حتى لو الـAPI ما اشتغلتش
      console.warn('YT api unavailable after 3 attempts -> plain embed');
      plainMount(slide, host, it, i, 4500);
      return;
    }
    plainMount(slide, host, it, i);
  }

  function showRetry(slide, it, i) {
    // الغلاف لازم يرجع تحت الرسالة، وإلا الزائر يشوف شاشة سودة
    slide.classList.remove('is-playing', 'is-ready', 'is-buffering', 'is-waiting');
    const old = $('.slide-retry', slide);
    if (old) old.remove();
    const watch = (SOURCES[it.source] && SOURCES[it.source].watch) ? SOURCES[it.source].watch(it.id) : it.url;
    const box = mk('div', 'slide-retry',
      '<p>المشغّل ماردّش. الغلاف تحت، جرّب تاني.</p>' +
      '<div class="retry-actions">' +
        '<button type="button" class="retry-btn">إعادة المحاولة</button>' +
        '<a class="retry-btn go-src" href="' + watch + '" target="_blank" rel="noopener">شغّل على يوتيوب</a>' +
      '</div>');
    $('.stage', slide).appendChild(box);
    $('.retry-btn', box).addEventListener('click', () => {
      box.remove();
      const host = $('.frame', slide);
      resetHost(host, i);          // يمسح الـiframe والمشغّل القديم بالكامل
      ytApiPromise = null;         // وتحميل API جديد من الصفر
      mount(slide, it, i);
    });
  }

  function plainMount(slide, host, it, i, holdMs) {
    if (host.dataset.mounted === '1') return;
    if (FAIL_PLAIN) { showRetry(slide, it, i); return; }
    host.dataset.mounted = '1';
    host.innerHTML = '';
    const src = SOURCES[it.source] || {};
    const ifr = document.createElement('iframe');
    if (it.source === 'youtube') {
      ifr.src = 'https://www.youtube.com/embed/' + it.id +
        '?autoplay=1&mute=' + (audioOn ? 0 : 1) + '&playsinline=1&rel=0&loop=1&playlist=' + it.id +
        '&controls=0&modestbranding=1&iv_load_policy=3&disablekb=1&fs=0&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
    } else if (it.source === 'tiktok') {
      ifr.src = 'https://www.tiktok.com/player/v1/' + it.id +
        '?autoplay=1&muted=' + (audioOn ? 0 : 1) + '&loop=1&music_info=0&description=0&rel=0';
    } else {
      ifr.src = src.embed ? src.embed(it.id) : it.url;
    }
    ifr.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');
    ifr.setAttribute('allowfullscreen', '');
    ifr.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    ifr.dataset.plain = '1';
    host.appendChild(ifr);
    layout(slide);
    const hold = holdMs || (it.source === 'youtube' ? 1100 : 500);
    let readyOnce = false, loaded = false;
    const markReady = () => { if (readyOnce) return; readyOnce = true; slide.classList.add('is-ready'); slide.classList.remove('is-waiting'); };
    ifr.addEventListener('load', () => { loaded = true; setTimeout(markReady, hold); });
    setTimeout(() => {
      if (it.source !== 'youtube') slide.classList.add('is-playing');   // يوتيوب: الحالة بتيجي من المشغّل نفسه
      const ld = $('.slide-loading', slide); if (ld) ld.hidden = true;
      if (audioOn) { post(ifr, 'unMute'); post(ifr, 'setVolume', [100]); }
    }, 1400);
    if (it.source === 'youtube') {
      holdMs = 1e9;                             // الغلاف يفضل لحد ما نشوف playerState=1
      setBuf(slide, true);
      const onMsg = ev => {
        if (!ev.source || ev.source !== ifr.contentWindow) return;
        let d = ev.data;
        try { d = typeof d === 'string' ? JSON.parse(d) : d; } catch (e) { return; }
        if (!d || d.event !== 'infoDelivery' || !d.info) return;
        const st = d.info.playerState;
        if (st === 1) {
          slide.classList.add('is-playing');
          if ((d.info.currentTime || 0) > 0.1) { setBuf(slide, false); markReady(); if (!firstFrameAt) firstFrameAt = performance.now(); }
        }
        else if (st === 2) { slide.classList.remove('is-playing'); setBuf(slide, false); }
        else if (st === 3 || st === 0 || st === 5 || st === -1) { if (!state.paused) setBuf(slide, true); }
      };
      window.addEventListener('message', onMsg);
      const ping = setInterval(() => {
        try { ifr.contentWindow.postMessage('{"event":"listening","channel":"widget"}', '*'); } catch (e) {}
      }, 700);
      setTimeout(() => { clearInterval(ping); window.removeEventListener('message', onMsg); setBuf(slide, false); markReady(); }, 14000);
    }
    setTimeout(() => { if (!loaded) { resetHost(host, i); showRetry(slide, it, i); } }, 8000);
  }

  function setBuf(slide, on) { if (slide) slide.classList.toggle('is-buffering', !!on); }

  function mountYT(slide, host, it, i, ytHost) {
    let created = null;
    const boot = new Promise((resolve, reject) => {
      loadYT().then(YT => {
        if (!YT || !YT.Player) return reject(new Error('no api'));
        const mountEl = document.createElement('div');
        host.appendChild(mountEl);
        host.dataset.mounted = '1';
        host.dataset.api = '1';
        const player = new YT.Player(mountEl, {
          videoId: it.id,
          host: ytHost || 'https://www.youtube.com',
          playerVars: {
            autoplay: 0, mute: audioOn ? 0 : 1, controls: 0, rel: 0, playsinline: 1, vq: START_QUALITY,
            modestbranding: 1, loop: 1, playlist: it.id, disablekb: 1, fs: 0,
            iv_load_policy: 3, cc_load_policy: 0, origin: location.origin
          },
          events: {
            onReady: ev => {
              try { ev.target.setVolume(100); } catch {}
              // أول فرايم أسرع: نبدأ بجودة صغيرة ويوتيوب يرفّعها لوحده بعد كده
              try { if (ev.target.setPlaybackQuality) ev.target.setPlaybackQuality(START_QUALITY); } catch {}
              layout(slide);
              syncPlayUI();
              if (audioOn) { try { ev.target.unMute(); } catch {} } else { try { ev.target.mute(); } catch {} }
              if (state.activeIdx === i && !state.paused) tryPlay(ev.target, i);
              resolve(ev.target);
            },
            onStateChange: ev => {
              if (ev.data === 1) {
                state.playing = true;
                layout(slide);
                slide.classList.add('is-playing');
                setBuf(slide, false);
                markPlaying(slide, ev.target);
                const ld = $('.slide-loading', slide); if (ld) ld.hidden = true;
              }
              if (ev.data === 2) { state.playing = false; setBuf(slide, false); slide.classList.remove('is-playing'); }
              if (ev.data === 3 || ev.data === 0 || ev.data === 5 || ev.data === -1) {
                if (!state.paused) setBuf(slide, true);
              }
              if (ev.data === 0) {
                state.playing = false;
                slide.classList.remove('is-ready');   // الغلاف يرجع مع لفة الإعادة
                try { ev.target.seekTo(0); ev.target.playVideo(); } catch {}
              }
              if (ev.data === 3) {
                let tt = 0;
                try { tt = ev.target.getCurrentTime(); } catch (e) {}
                if (tt < 0.6) slide.classList.remove('is-ready');
              }
              syncPlayUI();
            },
            onError: () => showError(slide, it)
          }
        });
        created = player;
        // المشغّل بيعمل الـiframe فورًا: نطبّق القص عليه من غير ما نستنى onReady
        setTimeout(() => layout(slide), 60);
      }).catch(reject);
    });
    // لو الـAPI اتأخرت والمشغّل اتعمل خلاص، منقفلوش: نكمّل بيه بدل ما نعيد البناء
    const guard = new Promise((resolve, reject) => setTimeout(() => {
      if (created) return resolve(created);
      reject(new Error('yt-api-timeout'));
    }, 9000));
    return Promise.race([boot, guard]);
  }

  var playWatch = null;
  // الغلاف بيتشالش بسرعة بعد ما التشغيل يبدأ فعلاً (0.6ث) بدل 4.2ث كان الفيديو بيشتغل مخفي ورا البوستر
  const REVEAL_AT = 0.15;   // أول فرايم حقيقي (مش حدث playing بس)
  function markPlaying(slide, player) {
    let n = 0;
    const tick = () => {
      let t = 0, st = -1;
      try { t = player.getCurrentTime(); } catch (e) {}
      try { st = player.getPlayerState(); } catch (e) {}
      if (st === 1 && t >= REVEAL_AT) {
        slide.classList.add('is-ready'); slide.classList.remove('is-waiting');
        if (!firstFrameAt) firstFrameAt = performance.now();
        return;
      }
      if (n++ < 200) setTimeout(tick, 100);
    };
    tick();
  }

  function tryPlay(player, i) {
    if (!player || !player.playVideo) return;
    if (state.activeIdx !== i || state.paused) return;
    if (audioOn) { try { player.unMute(); player.setVolume(100); } catch {} } else { try { player.mute(); } catch {} }
    // لو المشغّل كان مسخّن في الخلفية ووصل لنص الفيديو، نرجّعه للبداية قبل ما نكمّل
    try {
      const ct = player.getCurrentTime ? player.getCurrentTime() : 0;
      if (ct > 0.3 && player.seekTo) player.seekTo(0);
    } catch (e) {}
    try { player.playVideo(); } catch {}
    state.playing = true;
    syncPlayUI();
    startProgress();
    // لو المتصفح منع التشغيل بالصوت: نكمّل مكتوم ونعرض زر «شغّل الصوت»
    clearTimeout(playWatch);
    playWatch = setTimeout(() => {
      let st = -1;
      try { st = player.getPlayerState(); } catch (e) {}
      if (st === 1 || state.activeIdx !== i || state.paused) return;
      audioOn = false;
      store.set(LS.audio, false);
      try { player.mute(); player.playVideo(); } catch (e) {}
      syncAudioUI();
    }, 1600);
  }

  function startProgress() {
    if (progressTimer) clearInterval(progressTimer);
    progressTimer = setInterval(() => {
      const p = ytPlayers.get(state.activeIdx);
      if (!p || !p.getCurrentTime) return;
      const d = p.getDuration ? p.getDuration() : 0;
      const c = p.getCurrentTime ? p.getCurrentTime() : 0;
      const bar = $('#prog');
      if (bar && d > 0) bar.style.width = Math.min(100, (c / d) * 100) + '%';
    }, 300);
  }

  function togglePlay(slide, i) {
    const p = ytPlayers.get(i);
    if (p && p.getPlayerState) {
      if (p.getPlayerState() === 1) {
        try { p.pauseVideo(); } catch {}
        state.paused = true; state.playing = false;
        slide.classList.remove('is-playing');
      } else {
        state.paused = false; tryPlay(p, i);
        slide.classList.add('is-playing');
      }
      syncPlayUI();
      return;
    }
    const ifr = $('.frame iframe', slide);
    if (ifr) {
      const nowPaused = !state.paused;
      state.paused = nowPaused;
      state.playing = !nowPaused;
      slide.classList.toggle('is-playing', !nowPaused);
      post(ifr, nowPaused ? 'pauseVideo' : 'playVideo');
      syncPlayUI();
    }
  }

  /* ---------------- audio ---------------- */
  function post(iframe, func, args) {
    try {
      iframe.contentWindow.postMessage(JSON.stringify({ event: 'command', func: func, args: args || [] }), '*');
    } catch (e) {}
  }

  function setAudio(on) {
    audioOn = on;
    store.set(LS.audio, on);
    ytPlayers.forEach((p, i) => {
      if (!p) return;
      try {
        if (on) { p.unMute(); p.setVolume(100); if (i === state.activeIdx && !state.paused) p.playVideo(); }
        else p.mute();
      } catch (e) {}
    });
    $$('.frame iframe').forEach(f => {
      if (f.dataset.plain !== '1') return;
      post(f, on ? 'unMute' : 'mute');
      if (on) post(f, 'setVolume', [100]);
      if (on) post(f, 'playVideo');
    });
    syncAudioUI();
  }

  function syncPlayUI() {
    const b = $('#btn-play');
    if (!b) return;
    const p = ytPlayers.get(state.activeIdx);
    let playing = !!state.playing && !state.paused;
    if (p && p.getPlayerState) { try { playing = p.getPlayerState() === 1; } catch {} }
    b.classList.toggle('paused', !playing);
    b.setAttribute('aria-pressed', playing ? 'true' : 'false');
  }

  function syncAudioUI() {
    const b = $('#btn-sound');
    if (!b) return;
    b.classList.toggle('on', audioOn);
    b.setAttribute('aria-pressed', audioOn ? 'true' : 'false');
    // الأيقونة بتتبدّل بالكلاس .on في الـCSS لأن سمة hidden مش شغالة على SVG
    b.querySelectorAll('.i-muted,.i-sound').forEach(n => n.removeAttribute('hidden'));
    const hint = $('#sound-hint');
    if (hint) hint.hidden = audioOn || state.view !== 'feed' || state.activeIdx < 0;
  }

  async function enrich(it, slide) {
    const k = keyOf(it);
    let meta = enrichCache[k];
    if (!meta) {
      try {
        const r = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(it.url));
        if (!r.ok) throw new Error('oembed ' + r.status);
        const j = await r.json();
        meta = { t: j.title || '', a: j.author_name || '' };
        enrichCache[k] = meta; store.set(LS.enrich, enrichCache);
      } catch (e) { return; }
    }
    it.title = it.title || meta.t;
    it.author = it.author || meta.a;
    if (slide && slide.isConnected) {
      const t = $('.meta h3', slide); if (t) t.textContent = it.title;
      const a = $('.meta .author', slide); if (a) a.textContent = it.author ? '@' + it.author.replace(/^@/, '') : '';
    }
  }

  /* ---------------- favourites / folders ---------------- */
  function toggleFav(it) {
    const k = keyOf(it);
    if (favs.has(k)) { favs.delete(k); toast('اتشال من المفضلة'); }
    else { favs.add(k); snapshot(it); toast('اتحفظ في المفضلة'); }
    saveFavs();
  }

  let sheetItem = null;
  function openSaveSheet(it, onChange) {
    sheetItem = it;
    const k = keyOf(it), body = $('#sheet-body');
    body.innerHTML = '';
    const favRow = mk('button', 'sheet-item' + (favs.has(k) ? ' on' : ''));
    favRow.innerHTML = '<span class="si-ico">' + I.heart + '</span><span class="si-txt"><strong>المفضلة</strong><span>حفظ سريع</span></span><span class="si-check">' + (favs.has(k) ? I.check : '') + '</span>';
    favRow.addEventListener('click', () => {
      toggleFav(it);
      favRow.classList.toggle('on', favs.has(k));
      $('.si-check', favRow).innerHTML = favs.has(k) ? I.check : '';
      if (onChange) onChange();
      renderLibrary();
    });
    body.appendChild(favRow);
    if (!folders.length) {
      const p = mk('p', 'empty'); p.style.padding = '18px'; p.textContent = 'مفيش مجلدات بعد. اعمل واحد من تحت.';
      body.appendChild(p);
    }
    folders.forEach(f => {
      const on = f.items.includes(k);
      const row = mk('button', 'sheet-item' + (on ? ' on' : ''));
      row.innerHTML = '<span class="si-ico">' + I.folder + '</span><span class="si-txt"><strong>' + esc(f.name) + '</strong><span>' + f.items.length + ' فيديو</span></span><span class="si-check">' + (on ? I.check : '') + '</span>';
      row.addEventListener('click', () => {
        const idx = f.items.indexOf(k);
        if (idx >= 0) f.items.splice(idx, 1);
        else { f.items.unshift(k); snapshot(it); }
        saveFolders();
        const isOn = f.items.includes(k);
        row.classList.toggle('on', isOn);
        $('.si-check', row).innerHTML = isOn ? I.check : '';
        $('.si-txt span', row).textContent = f.items.length + ' فيديو';
        toast(isOn ? 'اتحفظ في «' + f.name + '»' : 'اتشال من «' + f.name + '»');
        renderLibrary();
      });
      body.appendChild(row);
    });
    $('#sheet').hidden = false;
  }
  const closeSheet = () => { $('#sheet').hidden = true; };

  function createFolder(name, it) {
    const clean = (name || '').trim();
    if (!clean) return null;
    const f = { id: 'f' + Date.now().toString(36), name: clean.slice(0, 40), items: [] };
    if (it) { f.items.push(keyOf(it)); snapshot(it); }
    folders.unshift(f); saveFolders(); renderLibrary();
    return f;
  }

  async function shareItem(it) {
    if (navigator.share) { try { await navigator.share({ title: it.title || 'ريلز', url: it.url }); return; } catch {} }
    try { await navigator.clipboard.writeText(it.url); toast('اللينك اتنسخ'); } catch { toast(it.url); }
  }

  /* ---------------- library ---------------- */
  function renderLibrary() {
    $('#favs-n').textContent = favs.size;
    $('#folders-n').textContent = folders.length;
    $$('.tab').forEach(t => t.classList.toggle('is-active', t.dataset.tab === state.libTab));
    const body = $('#lib-body'); body.innerHTML = '';
    if (state.folderOpen) return renderFolder(body, state.folderOpen);
    $('#lib-title').textContent = 'مكتبتي';

    if (state.libTab === 'favs') {
      const items = [...favs].map(resolveSaved).filter(Boolean);
      if (!items.length) { body.innerHTML = '<p class="empty"><strong>المفضلة فاضية</strong>دوس على القلب في أي فيديو وهو هيتحفظ هنا.</p>'; return; }
      body.appendChild(mk('div', 'row-head', '<h2>المفضلة</h2><span class="dim">' + items.length + ' فيديو</span>'));
      const g = mk('div', 'tile-grid');
      items.forEach((it, i) => g.appendChild(tileFor(it, () => openCollection('favs', 'المفضلة', items, i), () => {
        favs.delete(keyOf(it)); saveFavs(); renderLibrary(); toast('اتشال من المفضلة');
      })));
      body.appendChild(g);
      return;
    }

    if (!folders.length) { body.innerHTML = '<p class="empty"><strong>مفيش مجلدات</strong>دوس + فوق واعمل مجلد زي «عربيات» أو «سفر»، وبعدها احفظ فيه أي فيديو.</p>'; return; }
    const list = mk('div', 'folder-list');
    folders.forEach(f => {
      const row = mk('div', 'folder-row');
      const btn = mk('button', 'folder-main');
      btn.innerHTML = '<span class="folder-ico">' + I.folder + '</span><span class="folder-info"><strong>' + esc(f.name) + '</strong><span>' + f.items.length + ' فيديو</span></span>';
      btn.addEventListener('click', () => { state.folderOpen = f.id; renderLibrary(); });
      const menu = mk('button', 'ghost-btn sm', I.dots);
      menu.setAttribute('aria-label', 'خيارات المجلد');
      menu.addEventListener('click', e => {
        e.stopPropagation();
        const act = prompt('اكتب "حذف" لمسح المجلد، أو اكتب اسم جديد لإعادة التسمية:', f.name);
        if (act == null) return;
        if (act.trim() === 'حذف') {
          if (confirm('مسح مجلد «' + f.name + '»؟ الفيديوهات نفسها مش هتتمسح.')) {
            folders = folders.filter(x => x.id !== f.id); saveFolders(); renderLibrary(); toast('اتمسح المجلد');
          }
        } else if (act.trim()) { f.name = act.trim().slice(0, 40); saveFolders(); renderLibrary(); toast('اتغير الاسم'); }
      });
      row.appendChild(btn); row.appendChild(menu);
      list.appendChild(row);
    });
    body.appendChild(list);
  }

  function renderFolder(body, id) {
    const f = folders.find(x => x.id === id);
    if (!f) { state.folderOpen = null; return renderLibrary(); }
    $('#lib-title').textContent = f.name;
    const head = mk('div', 'row-head');
    head.innerHTML = '<h2>' + esc(f.name) + '</h2><span class="dim">' + f.items.length + ' فيديو</span>';
    body.appendChild(head);
    const items = f.items.map(resolveSaved).filter(Boolean);
    if (!items.length) { body.insertAdjacentHTML('beforeend', '<p class="empty"><strong>المجلد فاضي</strong>افتح أي فيديو ودوس «مجلد» وحطه هنا.</p>'); return; }
    const g = mk('div', 'tile-grid');
    items.forEach((it, i) => g.appendChild(tileFor(it, () => openCollection('folder:' + f.id, f.name, items, i), () => {
      const idx = f.items.indexOf(keyOf(it)); if (idx >= 0) f.items.splice(idx, 1);
      saveFolders(); renderLibrary(); toast('اتشال من المجلد');
    })));
    body.appendChild(g);
  }

  /* ---------------- utils ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // عناوين يوتيوب بتوصل بفواصل معلّقة في الآخر زي " |" — بنشيلها قبل العرض
  function ttl(t) {
    return String(t || '')
      .replace(/\s*[|｜]\s*/gu, ' ')
      .replace(/\s{2,}/gu, ' ')
      .replace(/[\s\-–—·•،,:.]+$/u, '')
      .trim();
  }
  // الهاشتاجات والإيموجي بس اللي بيتكسروا في أي مكان؛ الكلام العادي بيكسر عند الكلمات
  function titleHtml(t) {
    return esc(ttl(t))
      .replace(/(^|\s)(#[^\s#]+)/gu, '$1<span class="tagx">$2</span>')
      .replace(/([\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{1F1E6}-\u{1F1FF}]+)/gu, '<span class="tagx">$1</span>');
  }

  /* ---------------- events ---------------- */
  function bind() {
    $('#btn-library').addEventListener('click', () => { state.folderOpen = null; showView('library'); });
    $('#lib-back').addEventListener('click', () => { state.folderOpen = null; showView('home'); });
    $('#feed-back').addEventListener('click', () => showView('home'));
    $('#btn-sound').addEventListener('click', () => setAudio(!audioOn));
    const playBtn = $('#btn-play');
    if (playBtn) playBtn.addEventListener('click', () => {
      const slides = $$('.slide', $('#feed'));
      togglePlay(slides[state.activeIdx], state.activeIdx);
    });
    $('#sound-hint').addEventListener('click', () => setAudio(true));

    $('#btn-shuffle').addEventListener('click', () => {
      if (!state.ctx || state.ctx.items.length < 2) return;
      const items = state.ctx.items.slice();
      for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
      state.ctx.items = items; buildFeed();
      requestAnimationFrame(() => { $('#feed').scrollTop = 0; activate(0); });
      toast('اتخلطت');
    });

    const search = $('#search');
    search.addEventListener('input', () => runSearch(search.value));
    $('#search-clear').addEventListener('click', () => { search.value = ''; runSearch(''); search.focus(); });
    $$('.tab').forEach(t => t.addEventListener('click', () => { state.libTab = t.dataset.tab; state.folderOpen = null; renderLibrary(); }));
    $('#btn-new-folder').addEventListener('click', () => {
      const name = prompt('اسم المجلد الجديد:');
      if (name && name.trim()) { createFolder(name); toast('اتعمل المجلد'); }
    });
    $('#new-folder-add').addEventListener('click', () => {
      const inp = $('#new-folder');
      const f = createFolder(inp.value, sheetItem || undefined);
      if (f) { inp.value = ''; toast('اتعمل مجلد «' + f.name + '»'); if (sheetItem) openSaveSheet(sheetItem, null); }
    });
    $('#new-folder').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#new-folder-add').click(); } });
    $('#sheet').addEventListener('click', e => { if (e.target.closest('[data-close]')) closeSheet(); });

    document.addEventListener('keydown', e => {
      if (e.target && /input|textarea/i.test(e.target.tagName)) return;
      if (state.view !== 'feed') return;
      const slides = $$('.slide', $('#feed')), cur = state.activeIdx;
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 'j') { e.preventDefault(); if (slides[cur + 1]) slides[cur + 1].scrollIntoView({ block: 'start' }); }
      else if (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'k') { e.preventDefault(); if (slides[cur - 1]) slides[cur - 1].scrollIntoView({ block: 'start' }); }
      else if (e.key === ' ') { e.preventDefault(); if (slides[cur]) togglePlay(slides[cur], cur); }
      else if (e.key === 'm' || e.key === 'M') setAudio(!audioOn);
      else if (e.key === 'Escape') showView('home');
    });

    let rt = null;
    const onResize = () => {
      clearTimeout(rt);
      rt = setTimeout(() => {
        if (state.view === 'feed') {
          const slides = $$('.slide', $('#feed'));
          layoutAll();
          if (slides[state.activeIdx]) $('#feed').scrollTop = slides[state.activeIdx].offsetTop;
        }
      }, 150);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) return;
      const p = ytPlayers.get(state.activeIdx);
      if (p && p.pauseVideo) { try { p.pauseVideo(); } catch {} }
    });
  }

  /* ---------------- boot ---------------- */
  function hideBoot() {
    if (window.__bootMs == null) window.__bootMs = Math.round(performance.now());
    const b = $('#boot');
    if (b) { b.classList.add('hide'); setTimeout(() => { b.style.display = 'none'; }, 350); }
  }

  async function boot() {
    bind();
    skeletons(6);
    syncAudioUI();
    // الشاشة السودة تتشال أول ما الهياكل ترسم، مش بعد ما الداتا توصل
    requestAnimationFrame(() => requestAnimationFrame(hideBoot));
    await loadData();
    renderHome();
    hideBoot();
    const hash = (location.hash || '').replace(/^#\/?/, '');
    const m = hash.match(/^c=([\w-]+)/);
    if (m) openCategory(m[1], 0);
  }

  // أداة فحص صغيرة (قراءة فقط) للتحقق من حالة الصوت والتخطيط
  window.__reels = () => {
    const p = ytPlayers.get(state.activeIdx);
    let muted = null;
    try { muted = p && p.isMuted ? p.isMuted() : null; } catch (e) { muted = 'err'; }
    const ifr = document.querySelector('.slide.is-playing .frame iframe');
    const fw = ifr ? Math.round(ifr.getBoundingClientRect().width) : null;
    return {
      audioOn: audioOn, active: state.activeIdx, muted: muted,
      plain: !!(ifr && ifr.dataset.plain === '1'),
      vw: window.innerWidth, vh: window.innerHeight,
      frameW: fw, scrollW: document.documentElement.scrollWidth,
      view: state.view,
      pstate: (p && p.getPlayerState) ? p.getPlayerState() : null,
      t: (p && p.getCurrentTime) ? Math.round(p.getCurrentTime() * 10) / 10 : null,
      d: (p && p.getDuration) ? Math.round(p.getDuration() * 10) / 10 : null,
      prog: (document.querySelector('#prog') || {}).style ? document.querySelector('#prog').style.width : null,
      play: (document.querySelector('#btn-play') || {}).getAttribute ? document.querySelector('#btn-play').getAttribute('aria-pressed') : null,
      firstFrameMs: firstFrameAt && feedOpenAt ? Math.round(firstFrameAt - feedOpenAt) : null,
      quality: (p && p.getPlaybackQuality) ? (function(){ try { return p.getPlaybackQuality(); } catch(e){ return null; } })() : null
    };
  };

  boot();
})();
