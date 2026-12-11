/* ============================================================
   ريلز — vertical video feed (vanilla JS, no build step)
   البيانات: data/videos.json  +  data/links.txt (إضافة سريعة)
   ============================================================ */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const el = (tag, cls, html) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  };

  /* ---------------- storage ---------------- */
  const LS = {
    favs: 'reels.favs.v1',
    folders: 'reels.folders.v1',
    snaps: 'reels.snaps.v1',
    pos: 'reels.pos.v1',
    muted: 'reels.muted.v1',
    last: 'reels.last.v1',
    enrich: 'reels.enrich.v1'
  };
  const store = {
    get(k, d) {
      try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); }
      catch { return d; }
    },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };

  let favs = new Set(store.get(LS.favs, []));
  let folders = store.get(LS.folders, []);          // [{id,name,items:[key]}]
  let snaps = store.get(LS.snaps, {});              // {key:{u,t,a,c}}
  let positions = store.get(LS.pos, {});            // {ctxKey:index}
  let enrichCache = store.get(LS.enrich, {});       // {key:{t,a}}
  const saveFavs = () => store.set(LS.favs, [...favs]);
  const saveFolders = () => store.set(LS.folders, folders);
  const saveSnaps = () => store.set(LS.snaps, snaps);
  const savePos = () => store.set(LS.pos, positions);

  /* ---------------- icons ---------------- */
  const I = {
    heart: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 20.2s-7.3-4.4-9.2-8.6C1.4 8 3.1 4.7 6.4 4.2c2-.3 3.9.8 4.9 2.5.5.9.7 1.5.7 1.5s.2-.6.7-1.5c1-1.7 2.9-2.8 4.9-2.5 3.3.5 5 3.8 3.6 7.4-1.9 4.2-9.2 8.6-9.2 8.6Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    bookmark: '<svg viewBox="0 0 24 24" fill="none"><path d="M6.5 4h11a1 1 0 0 1 1 1v15l-6.5-3.8L5.5 20V5a1 1 0 0 1 1-1Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 15V4m0 0L8 8m4-4 4 4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 13v5.5a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 18.5V13" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    external: '<svg viewBox="0 0 24 24" fill="none"><path d="M14 4h6v6M20 4l-8.5 8.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 14.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h4.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none"><path d="m5 13 4.5 4.5L19 7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    folder: '<svg viewBox="0 0 24 24" fill="none"><path d="M3.5 7.5A1.5 1.5 0 0 1 5 6h4l1.6 2H19a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5v-10Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    dots: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="5.5" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="18.5" r="1.6" fill="currentColor"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none"><path d="m7 7 10 10M17 7 7 17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5-11-6.5Z"/></svg>'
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
  function iconFor(c) {
    const svg = CAT_ICONS[c.icon] || CAT_ICONS.sparkle;
    return '<span class="cat-ico">' + svg + '</span>';
  }

  /* ---------------- sources ---------------- */
  const SOURCES = {
    youtube: {
      label: 'YouTube',
      watch: id => `https://www.youtube.com/shorts/${id}`,
      thumb: id => `https://i.ytimg.com/vi/${id}/oar2.jpg`,
      thumb2: id => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      api: true
    },
    tiktok: {
      label: 'TikTok',
      watch: id => `https://www.tiktok.com/@i/video/${id}`,
      embed: id => `https://www.tiktok.com/embed/v2/${id}`,
      thumb: () => '',
      api: false
    },
    instagram: {
      label: 'Instagram',
      watch: id => `https://www.instagram.com/reel/${id}/`,
      embed: id => `https://www.instagram.com/reel/${id}/embed/`,
      thumb: () => '',
      api: false
    },
    pinterest: {
      label: 'Pinterest',
      watch: id => `https://www.pinterest.com/pin/${id}/`,
      embed: id => `https://assets.pinterest.com/ext/embed.html?id=${id}`,
      thumb: () => '',
      api: false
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

  const keyOf = it => `${it.source}:${it.id}`;

  /* ---------------- state ---------------- */
  const state = {
    view: 'home',
    muted: store.get(LS.muted, true),
    paused: false,
    activeIdx: -1,
    ctx: null,
    data: { categories: [], items: [] },
    byKey: new Map(),
    libTab: 'favs',
    folderOpen: null,
    query: ''
  };
  const ytPlayers = new Map();   // idx -> player
  const ytPromises = new Map();  // idx -> promise
  let feedObs = null;
  let progressTimer = null;
  let lastSaveT = 0;

  /* ---------------- YouTube API ---------------- */
  let ytApiPromise = null;
  let ytApiBroken = false;
  function loadYT() {
    if (ytApiPromise) return ytApiPromise;
    ytApiPromise = new Promise(resolve => {
      if (window.YT && window.YT.Player) return resolve(window.YT);
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { if (typeof prev === 'function') prev(); resolve(window.YT); };
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.async = true;
      document.head.appendChild(s);
    });
    return ytApiPromise;
  }

  /* ---------------- toast ---------------- */
  let toastTimer = null;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2100);
  }

  /* ---------------- data ---------------- */
  function normItem(raw, catId) {
    const p = parseVideo(raw.u || raw.url || raw);
    if (!p) return null;
    return {
      source: p.source,
      id: p.id,
      url: SOURCES[p.source].watch(p.id),
      title: (raw.t || raw.title || '').trim(),
      author: (raw.a || raw.author || '').trim(),
      cat: catId || raw.c || raw.cat || '',
      vertical: !/watch\?v=|youtu\.be/.test(String(raw.u || raw.url || raw))
    };
  }

  async function loadData() {
    let json = null;
    try {
      const res = await fetch('videos.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      json = await res.json();
    } catch (err) {
      console.warn('videos.json', err);
    }
    const cats = Array.isArray(json && json.categories) ? json.categories.slice() : [];
    const items = [];
    const seen = new Set();
    const push = (raw, catId) => {
      const it = normItem(raw, catId);
      if (!it) return;
      const k = keyOf(it);
      if (seen.has(k)) return;
      seen.add(k);
      items.push(it);
    };

    if (json && Array.isArray(json.items)) json.items.forEach(raw => push(raw, raw.c));

    // quick-add links file
    try {
      const res = await fetch('links.txt', { cache: 'no-store' });
      if (res.ok) {
        const txt = await res.text();
        let n = 0;
        txt.split(/\r?\n/).forEach(line => {
          const s = line.trim();
          if (!s || s.startsWith('#')) return;
          let cat = 'misc', url = s;
          if (s.includes('|')) {
            const parts = s.split('|');
            cat = parts[0].trim().toLowerCase().replace(/\s+/g, '-') || 'misc';
            url = parts.slice(1).join('|').trim();
          }
          if (!cats.some(c => c.id === cat)) {
            cats.push({ id: cat, name: cat === 'misc' ? 'متنوع' : cat, emoji: '✨', hue: 268 });
          }
          push({ u: url, c: cat }, cat);
          n++;
        });
        if (n) console.info('links.txt: ' + n + ' links');
      }
    } catch (e) { /* optional file */ }

    state.data = { categories: cats, items, updated: json && json.updated };
    state.byKey = new Map(items.map(it => [keyOf(it), it]));
  }

  function itemsOf(catId) { return state.data.items.filter(it => it.cat === catId); }

  function catOf(id) {
    return state.data.categories.find(c => c.id === id) || { id, name: id, emoji: '✨', hue: 268 };
  }

  function resolveSaved(key) {
    return state.byKey.get(key) || (snaps[key] ? normItem(snaps[key], snaps[key].c) : null);
  }

  function snapshot(it) {
    snaps[keyOf(it)] = { u: it.url, t: it.title, a: it.author, c: it.cat };
    saveSnaps();
  }

  /* ---------------- home ---------------- */
  function renderHome() {
    const grid = $('#cat-grid');
    grid.innerHTML = '';
    const cats = state.data.categories;
    $('#cat-count').textContent = cats.length + ' مجال · ' + state.data.items.length + ' فيديو';
    if (!cats.length) {
      grid.innerHTML = '<p class="empty"><strong>مفيش بيانات</strong>اتأكد إن ملف data/videos.json موجود ومقروء.</p>';
    }
    cats.forEach(c => {
      const n = itemsOf(c.id).length;
      const card = el('button', 'cat-card');
      card.style.setProperty('--h', String(c.hue == null ? 268 : c.hue));
      card.innerHTML = `
        ${iconFor(c)}
        <span>
          <span class="cat-name">${escapeHtml(c.name || c.id)}</span>
          <span class="cat-meta">${n ? n + ' فيديو' : 'لسه فاضي'}</span>
        </span>`;
      card.addEventListener('click', () => openCategory(c.id));
      grid.appendChild(card);
    });

    renderResume();
    const stamp = state.data.updated ? 'آخر تحديث للكتالوج: ' + state.data.updated : '';
    $('#data-stamp').textContent = stamp;
  }

  function renderResume() {
    const slot = $('#resume-slot');
    slot.innerHTML = '';
    const last = store.get(LS.last, null);
    if (!last || !last.key) return;
    const idx = positions[last.key] || 0;
    let items = null;
    if (last.kind === 'cat') items = itemsOf(last.cat);
    else if (last.kind === 'favs') items = [...favs].map(resolveSaved).filter(Boolean);
    else if (last.kind === 'folder') {
      const f = folders.find(x => x.id === last.folder);
      if (f) items = f.items.map(resolveSaved).filter(Boolean);
    }
    if (!items || !items.length) return;
    const it = items[Math.min(idx, items.length - 1)];
    const b = el('button', 'resume');
    const thumb = thumbOf(it);
    b.innerHTML = `
      ${thumb ? `<img class="resume-thumb" src="${thumb}" alt="">` : ''}
      <span class="resume-txt">
        <small>كمّل من حيث ما وقفت</small>
        <strong>${escapeHtml(last.name || '')}</strong>
      </span>
      <span class="resume-go">افتح</span>`;
    b.addEventListener('click', () => {
      if (last.kind === 'cat') openCategory(last.cat, idx);
      else if (last.kind === 'favs') openCollection('favs', 'المفضلة', items, idx);
      else if (last.kind === 'folder') openCollection('folder:' + last.folder, last.name, items, idx);
    });
    slot.appendChild(b);
  }

  function thumbOf(it) {
    const src = SOURCES[it.source];
    return src && src.thumb ? src.thumb(it.id) : '';
  }

  /* ---------------- search ---------------- */
  function runSearch(q) {
    state.query = q.trim();
    const res = $('#search-results');
    const catsHead = $('#cats-head');
    const grid = $('#cat-grid');
    if (!state.query) {
      res.hidden = true; catsHead.hidden = false; grid.hidden = false;
      $('#resume-slot').hidden = false;
      $('#search-clear').hidden = true;
      return;
    }
    $('#search-clear').hidden = false;
    res.hidden = false; catsHead.hidden = true; grid.hidden = true;
    $('#resume-slot').hidden = true;

    const needle = state.query.toLowerCase();
    const catHits = state.data.categories.filter(c =>
      (c.name || '').toLowerCase().includes(needle) || c.id.includes(needle));
    const hits = state.data.items.filter(it =>
      (it.title || '').toLowerCase().includes(needle) ||
      (it.author || '').toLowerCase().includes(needle) ||
      catOf(it.cat).name.toLowerCase().includes(needle));

    $('#sr-title').textContent = catHits.length ? 'مجالات و فيديوهات' : 'فيديوهات';
    $('#sr-count').textContent = hits.length + ' نتيجة';

    const gridEl = $('#sr-grid');
    gridEl.innerHTML = '';
    catHits.forEach(c => {
      const card = el('button', 'cat-card');
      card.style.setProperty('--h', String(c.hue == null ? 268 : c.hue));
      card.innerHTML = `${iconFor(c)}
        <span><span class="cat-name">${escapeHtml(c.name)}</span>
        <span class="cat-meta">${itemsOf(c.id).length} فيديو</span></span>`;
      card.addEventListener('click', () => openCategory(c.id));
      gridEl.appendChild(card);
    });
    hits.slice(0, 60).forEach(it => gridEl.appendChild(tileFor(it, () => {
      const list = hits;
      openCollection('search:' + needle, 'نتايج: ' + state.query, list, list.indexOf(it));
    })));
    $('#sr-empty').hidden = hits.length + catHits.length > 0;
  }

  function tileFor(it, onClick, onDelete) {
    const t = el('button', 'tile');
    const thumb = thumbOf(it);
    const src = SOURCES[it.source];
    t.innerHTML = `
      ${thumb ? `<img src="${thumb}" alt="" loading="lazy">` : ''}
      <span class="tile-scrim"></span>
      <span class="tile-badge">${src ? src.label : 'فيديو'}</span>
      <span class="tile-txt">
        <strong dir="auto">${escapeHtml(it.title || catOf(it.cat).name)}</strong>
        <span dir="auto">${escapeHtml(it.author || catOf(it.cat).name)}</span>
      </span>`;
    t.addEventListener('click', onClick);
    if (onDelete) {
      const d = el('span', 'tile-del', I.x);
      d.setAttribute('role', 'button');
      d.setAttribute('aria-label', 'حذف');
      d.addEventListener('click', e => { e.stopPropagation(); onDelete(); });
      t.appendChild(d);
    }
    return t;
  }

  /* ---------------- views ---------------- */
  function showView(name) {
    state.view = name;
    $$('.view').forEach(v => v.classList.toggle('is-active', v.id === 'view-' + name));
    if (name !== 'feed') stopFeed();
    if (name === 'library') renderLibrary();
    if (name === 'home') { renderResume(); }
  }

  /* ---------------- feed ---------------- */
  function openCategory(catId, startIdx) {
    const c = catOf(catId);
    const items = itemsOf(catId);
    if (!items.length) {
      openCollection('cat:' + catId, c.name, [], 0, catId);
      return;
    }
    openCollection('cat:' + catId, c.name, items, startIdx || 0, catId);
  }

  function openCollection(key, name, items, startIdx, catId) {
    state.ctx = { key, name, items: items.slice(), catId: catId || null };
    state.activeIdx = -1;
    state.paused = false;
    buildFeed();
    showView('feed');
    const idx = Math.max(0, Math.min(startIdx || 0, items.length - 1));
    $('#feed-title').textContent = name;
    $('#feed-pos').textContent = items.length ? (idx + 1) + ' / ' + items.length : '0 / 0';
    $('#feed-empty').hidden = items.length > 0;
    const kind = key.split(':')[0];
    store.set(LS.last, { key, kind, cat: catId || null, folder: kind === 'folder' ? key.slice(7) : null, name });
    requestAnimationFrame(() => {
      const slides = $$('.slide', $('#feed'));
      if (slides[idx]) {
        $('#feed').scrollTop = slides[idx].offsetTop;
        activate(idx);
      }
    });
  }

  function buildFeed() {
    stopFeed();
    const feed = $('#feed');
    feed.innerHTML = '';
    const items = state.ctx ? state.ctx.items : [];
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
  }

  function buildSlide(it, i) {
    const s = el('article', 'slide');
    s.dataset.i = String(i);
    const thumb = thumbOf(it);
    const cat = catOf(it.cat);
    const src = SOURCES[it.source] || { label: 'فيديو' };
    if (it.vertical === false) s.classList.add('is-horizontal');
    s.innerHTML = `
      ${thumb ? `<div class="slide-bg" style="background-image:url('${thumb}')"></div>` : ''}
      <div class="stage">
        ${thumb ? `<img class="poster" src="${thumb}" alt="" ${i > 1 ? 'loading="lazy"' : ''} data-fallback="${SOURCES[it.source] && SOURCES[it.source].thumb2 ? SOURCES[it.source].thumb2(it.id) : ''}">` : ''}
        <div class="frame"></div>
        <div class="scrim-t"></div>
        <div class="scrim-b"></div>
        <div class="tap-zone" role="button" tabindex="-1" aria-label="تشغيل أو إيقاف"></div>
        <div class="rail">
          <button class="rail-btn act-fav" aria-label="المفضلة" aria-pressed="false">${I.heart}<span class="lbl">حفظ</span></button>
          <button class="rail-btn act-save" aria-label="حفظ في مجلد">${I.bookmark}<span class="lbl">مجلد</span></button>
          <button class="rail-btn act-share" aria-label="مشاركة">${I.share}<span class="lbl">مشاركة</span></button>
          <a class="rail-btn act-open" aria-label="افتح المصدر" target="_blank" rel="noopener">${I.external}<span class="lbl">المصدر</span></a>
        </div>
        <div class="slide-meta">
          <div class="chips">
            <span class="chip cat">${escapeHtml(cat.name)}</span>
            <span class="chip">${src.label}</span>
          </div>
          <h3 class="slide-title" dir="auto">${escapeHtml(it.title || '')}</h3>
          <p class="slide-author" dir="auto">${escapeHtml(it.author ? '@' + it.author.replace(/^@/, '') : '')}</p>
        </div>
      </div>`;

    const poster = $('.poster', s);
    if (poster && poster.dataset.fallback) {
      poster.addEventListener('error', () => {
        if (poster.src !== poster.dataset.fallback) poster.src = poster.dataset.fallback;
      }, { once: true });
    }

    const favBtn = $('.act-fav', s);
    const saveBtn = $('.act-save', s);
    $('.act-open', s).href = it.url;
    const syncFav = () => {
      const on = favs.has(keyOf(it));
      favBtn.classList.toggle('is-on', on);
      favBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    };
    syncFav();

    favBtn.addEventListener('click', () => { toggleFav(it); syncFav(); });
    saveBtn.addEventListener('click', () => openSaveSheet(it, syncFav));
    $('.act-share', s).addEventListener('click', () => shareItem(it));

    // tap: play/pause, double tap: favourite
    const zone = $('.tap-zone', s);
    let lastTap = 0, tapTimer = null;
    zone.addEventListener('click', () => {
      const now = Date.now();
      if (now - lastTap < 320) {
        clearTimeout(tapTimer);
        lastTap = 0;
        if (!favs.has(keyOf(it))) toggleFav(it);
        syncFav();
        burstHeart(s);
        return;
      }
      lastTap = now;
      tapTimer = setTimeout(() => { lastTap = 0; togglePlay(s, i); }, 260);
    });

    return s;
  }

  function burstHeart(slide) {
    const b = el('div', 'heart-burst', I.heart);
    $('.stage', slide).appendChild(b);
    requestAnimationFrame(() => b.classList.add('go'));
    setTimeout(() => b.remove(), 900);
  }

  function activate(i) {
    const feed = $('#feed');
    const slides = $$('.slide', feed);
    if (state.activeIdx >= 0 && slides[state.activeIdx]) deactivate(state.activeIdx);
    state.activeIdx = i;
    state.paused = false;
    const slide = slides[i];
    if (!slide) return;
    const it = state.ctx.items[i];
    $('#feed-pos').textContent = (i + 1) + ' / ' + state.ctx.items.length;
    positions[state.ctx.key] = i;
    const now = Date.now();
    if (now - lastSaveT > 1200) { lastSaveT = now; savePos(); }
    slide.classList.remove('slide-paused');
    mountAndPlay(slide, it, i);
    sizeFrames();
    // prefetch next poster
    const next = state.ctx.items[i + 1];
    if (next) { const im = new Image(); im.src = thumbOf(next); }
    // enrich missing titles
    if (!it.title && it.source === 'youtube') enrich(it, slide);
    syncMuteUI();
  }

  function deactivate(i) {
    const slide = $$('.slide', $('#feed'))[i];
    if (!slide) return;
    const p = ytPlayers.get(i);
    if (p && p.pauseVideo) { try { p.pauseVideo(); } catch {} }
    const host = $('.frame', slide);
    if (host && !host.dataset.api) { host.innerHTML = ''; host.dataset.mounted = ''; }
    slide.classList.remove('is-playing');
  }

  function stopFeed() {
    if (progressTimer) { clearInterval(progressTimer); progressTimer = null; }
    const feed = $('#feed');
    if (feedObs) { feedObs.disconnect(); feedObs = null; }
    $$('.slide', feed).forEach((s, i) => {
      const p = ytPlayers.get(i);
      if (p && p.pauseVideo) { try { p.pauseVideo(); } catch {} }
    });
    $('#play-bar').style.width = '0%';
  }

  async function mountAndPlay(slide, it, i) {
    const host = $('.frame', slide);
    if (!host) return;
    const src = SOURCES[it.source];
    if (src && src.api) {
      await mountYT(slide, host, it, i);
      return;
    }
    if (host.dataset.mounted === '1') return;
    host.dataset.mounted = '1';
    const ifr = document.createElement('iframe');
    ifr.src = src && src.embed ? src.embed(it.id) : it.url;
    ifr.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');
    ifr.setAttribute('allowfullscreen', '');
    ifr.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    ifr.setAttribute('scrolling', 'no');
    host.appendChild(ifr);
    setTimeout(() => { slide.classList.add('is-playing'); sizeFrames(); }, 900);
    sizeFrames();
  }

  // ملء الشاشة بالمحتوى (cover) — الحساب بالبكسل على مقاس الـstage نفسه
  function sizeFrames() {
    $$('.slide', $('#feed')).forEach(slide => {
      const f = $('.frame iframe', slide);
      if (!f) return;
      const W = slide.querySelector('.stage').clientWidth || slide.clientWidth;
      const H = slide.querySelector('.stage').clientHeight || slide.clientHeight;
      if (!W || !H) return;
      const horiz = slide.classList.contains('is-horizontal');
      let w, h;
      if (horiz) { w = W; h = Math.round(W * 9 / 16); }
      else {
        const scale = Math.max(W / 9, H / 16) * 1.10;
        w = Math.round(9 * scale); h = Math.round(16 * scale);
      }
      f.style.width = w + 'px';
      f.style.height = h + 'px';
    });
  }

  async function mountYT(slide, host, it, i) {
    if (host.dataset.mounted === '1') { const p = ytPromises.get(i); if (p) tryPlay(p, i); return; }
    if (ytApiBroken) { fallbackIframe(slide, host, it); return; }
    const prom = (async () => {
      const YT = await Promise.race([
        loadYT(),
        new Promise((_, rej) => setTimeout(() => rej(new Error('yt-api-timeout')), 3500))
      ]);
      if (!YT || !YT.Player) throw new Error('no YT');
      const mount = document.createElement('div');
      mount.id = 'ytp-' + i;
      host.appendChild(mount);
      host.dataset.mounted = '1';
      host.dataset.api = '1';
      const player = new YT.Player(mount, {
        videoId: it.id,
        host: 'https://www.youtube-nocookie.com',
        playerVars: {
          autoplay: 0, mute: state.muted ? 1 : 0, controls: 0, rel: 0, playsinline: 1,
          modestbranding: 1, loop: 1, playlist: it.id, disablekb: 1, fs: 0,
          iv_load_policy: 3, cc_load_policy: 0, origin: location.origin
        },
        events: {
          onReady: ev => {
            try { ev.target.setVolume(100); } catch {}
            if (state.muted) { try { ev.target.mute(); } catch {} }
            else { try { ev.target.unMute(); } catch {} }
            if (state.activeIdx === i && !state.paused) tryPlay(ev.target, i);
          },
          onStateChange: ev => {
            if (ev.data === 1) slide.classList.add('is-playing');
            if (ev.data === 0) { try { ev.target.seekTo(0); ev.target.playVideo(); } catch {} }
          },
          onError: () => {
            slide.classList.remove('is-playing');
            const t = $('.slide-title', slide);
            if (t && !t.dataset.err) { t.dataset.err = '1'; t.textContent = 'الفيديو ده مش متاح للتشغيل المضمّن — افتحه من زر المصدر.'; }
          }
        }
      });
      ytPlayers.set(i, player);
      return player;
    })();
    ytPromises.set(i, prom);
    try { const p = await prom; tryPlay(p, i); }
    catch (e) { console.warn('yt mount failed', e); ytApiBroken = true; fallbackIframe(slide, host, it); }
  }

  // لو YouTube IFrame API اتحجب أو ما حملش، نشغّل التضمين العادي بدل ما الشاشة تفضل سودة
  function fallbackIframe(slide, host, it) {
    if (!host || host.dataset.mounted === '1') return;
    host.dataset.mounted = '1';
    host.innerHTML = '';
    const ifr = document.createElement('iframe');
    ifr.src = 'https://www.youtube.com/embed/' + it.id +
      '?autoplay=1&mute=' + (state.muted ? 1 : 0) +
      '&playsinline=1&rel=0&loop=1&playlist=' + it.id +
      '&controls=0&modestbranding=1&iv_load_policy=3&disablekb=1&fs=0';
    ifr.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture');
    ifr.setAttribute('allowfullscreen', '');
    ifr.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    host.appendChild(ifr);
    sizeFrames();
    setTimeout(() => { slide.classList.add('is-playing'); sizeFrames(); }, 1200);
  }

  function tryPlay(player, i) {
    if (!player || !player.playVideo) return;
    if (state.activeIdx !== i || state.paused) return;
    if (state.muted) { try { player.mute(); } catch {} } else { try { player.unMute(); } catch {} }
    try { player.playVideo(); } catch {}
    startProgress(player);
  }

  function startProgress(player) {
    if (progressTimer) clearInterval(progressTimer);
    progressTimer = setInterval(() => {
      const p = ytPlayers.get(state.activeIdx);
      if (!p || !p.getCurrentTime) return;
      const d = p.getDuration ? p.getDuration() : 0;
      const c = p.getCurrentTime ? p.getCurrentTime() : 0;
      if (d > 0) $('#play-bar').style.width = Math.min(100, (c / d) * 100) + '%';
    }, 350);
  }

  function togglePlay(slide, i) {
    const p = ytPlayers.get(i);
    if (p && p.getPlayerState) {
      const st = p.getPlayerState();
      if (st === 1) { try { p.pauseVideo(); } catch {}; state.paused = true; slide.classList.add('slide-paused'); }
      else { state.paused = false; slide.classList.remove('slide-paused'); tryPlay(p, i); }
      return;
    }
    // non-API sources: nothing we can control reliably, just hint
    toast('استخدم أدوات المشغّل نفسه');
  }

  function setMuted(m) {
    state.muted = m;
    store.set(LS.muted, m);
    ytPlayers.forEach((p, i) => {
      if (!p) return;
      try { m ? p.mute() : p.unMute(); } catch {}
      if (!m && i === state.activeIdx) { try { p.playVideo(); } catch {} }
    });
    syncMuteUI();
  }

  function syncMuteUI() {
    const btn = $('#btn-mute');
    btn.classList.toggle('is-on', !state.muted);
    $('.ico-muted', btn).hidden = !state.muted;
    $('.ico-sound', btn).hidden = state.muted;
    const hint = $('#unmute-hint');
    hint.hidden = !state.muted || state.view !== 'feed' || state.activeIdx < 0;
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
        enrichCache[k] = meta;
        store.set(LS.enrich, enrichCache);
      } catch { return; }
    }
    it.title = it.title || meta.t;
    it.author = it.author || meta.a;
    if (slide && slide.isConnected) {
      const t = $('.slide-title', slide); if (t) t.textContent = it.title;
      const a = $('.slide-author', slide); if (a) a.textContent = it.author ? '@' + it.author.replace(/^@/, '') : '';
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
    const k = keyOf(it);
    const body = $('#sheet-body');
    body.innerHTML = '';

    const favRow = el('button', 'sheet-item' + (favs.has(k) ? ' is-on' : ''));
    favRow.innerHTML = `<span class="si-ico">${I.heart}</span>
      <span class="si-txt"><strong>المفضلة</strong><span>حفظ سريع</span></span>
      <span class="si-check">${favs.has(k) ? I.check : ''}</span>`;
    favRow.addEventListener('click', () => {
      toggleFav(it);
      favRow.classList.toggle('is-on', favs.has(k));
      $('.si-check', favRow).innerHTML = favs.has(k) ? I.check : '';
      if (onChange) onChange();
      renderLibrary();
    });
    body.appendChild(favRow);

    if (!folders.length) {
      const p = el('p', 'empty');
      p.style.padding = '20px';
      p.textContent = 'مفيش مجلدات بعد. اعمل واحد من تحت.';
      body.appendChild(p);
    }

    folders.forEach(f => {
      const on = f.items.includes(k);
      const row = el('button', 'sheet-item' + (on ? ' is-on' : ''));
      row.innerHTML = `<span class="si-ico">${I.folder}</span>
        <span class="si-txt"><strong>${escapeHtml(f.name)}</strong><span>${f.items.length} فيديو</span></span>
        <span class="si-check">${on ? I.check : ''}</span>`;
      row.addEventListener('click', () => {
        const idx = f.items.indexOf(k);
        if (idx >= 0) f.items.splice(idx, 1);
        else { f.items.unshift(k); snapshot(it); }
        saveFolders();
        const isOn = f.items.includes(k);
        row.classList.toggle('is-on', isOn);
        $('.si-check', row).innerHTML = isOn ? I.check : '';
        $('.si-txt span', row).textContent = f.items.length + ' فيديو';
        toast(isOn ? 'اتحفظ في «' + f.name + '»' : 'اتشال من «' + f.name + '»');
        renderLibrary();
      });
      body.appendChild(row);
    });

    $('#sheet').hidden = false;
    setTimeout(() => $('#new-folder-name').focus({ preventScroll: true }), 120);
  }

  function closeSheet() { $('#sheet').hidden = true; }

  function createFolder(name, it) {
    const clean = (name || '').trim();
    if (!clean) return null;
    const f = { id: 'f' + Date.now().toString(36), name: clean.slice(0, 40), items: [] };
    if (it) { f.items.push(keyOf(it)); snapshot(it); }
    folders.unshift(f);
    saveFolders();
    renderLibrary();
    return f;
  }

  async function shareItem(it) {
    const data = { title: it.title || 'ريلز', url: it.url };
    if (navigator.share) {
      try { await navigator.share(data); return; } catch {}
    }
    try {
      await navigator.clipboard.writeText(it.url);
      toast('اللينك اتنسخ');
    } catch { toast(it.url); }
  }

  /* ---------------- library ---------------- */
  function renderLibrary() {
    $('#favs-n').textContent = favs.size;
    $('#folders-n').textContent = folders.length;
    $$('.tab').forEach(t => t.classList.toggle('is-active', t.dataset.tab === state.libTab));
    const body = $('#lib-body');
    body.innerHTML = '';

    if (state.folderOpen) { renderFolder(body, state.folderOpen); return; }
    $('#lib-sub').textContent = 'المحفوظ على جهازك';

    if (state.libTab === 'favs') {
      const items = [...favs].map(resolveSaved).filter(Boolean);
      if (!items.length) {
        body.innerHTML = '<p class="empty"><strong>المفضلة فاضية</strong>دوس على القلب في أي فيديو وهو هيتحفظ هنا.</p>';
        return;
      }
      const head = el('div', 'lib-head', `<h2>المفضلة</h2><span class="muted">${items.length} فيديو</span>`);
      body.appendChild(head);
      const grid = el('div', 'tile-grid');
      items.forEach((it, i) => grid.appendChild(tileFor(it,
        () => openCollection('favs', 'المفضلة', items, i),
        () => {
          favs.delete(keyOf(it));
          saveFavs();
          renderLibrary();
          toast('اتشال من المفضلة');
        })));
      body.appendChild(grid);
      return;
    }

    if (!folders.length) {
      body.innerHTML = '<p class="empty"><strong>مفيش مجلدات</strong>دوس + فوق واعمل مجلد زي «عربيات» أو «سفر»، وبعدها احفظ فيه أي فيديو.</p>';
      return;
    }
    const list = el('div', 'folder-list');
    folders.forEach(f => {
      const row = el('div', 'folder-row');
      const btn = el('button', 'folder-main');
      btn.innerHTML = `<span class="folder-ico">${I.folder}</span>
        <span class="folder-info"><strong>${escapeHtml(f.name)}</strong><span>${f.items.length} فيديو</span></span>`;
      btn.addEventListener('click', () => { state.folderOpen = f.id; renderLibrary(); });
      const menu = el('button', 'folder-menu', I.dots);
      menu.setAttribute('aria-label', 'خيارات المجلد');
      menu.addEventListener('click', e => {
        e.stopPropagation();
        const act = prompt('اكتب "حذف" لمسح المجلد، أو اكتب اسم جديد لإعادة التسمية:', f.name);
        if (act == null) return;
        if (act.trim() === 'حذف') {
          if (confirm('مسح مجلد «' + f.name + '»؟ الفيديوهات نفسها مش هتتمسح.')) {
            folders = folders.filter(x => x.id !== f.id);
            saveFolders(); renderLibrary(); toast('اتمسح المجلد');
          }
        } else if (act.trim()) {
          f.name = act.trim().slice(0, 40);
          saveFolders(); renderLibrary(); toast('اتغير الاسم');
        }
      });
      row.appendChild(btn);
      row.appendChild(menu);
      list.appendChild(row);
    });
    body.appendChild(list);
  }

  function renderFolder(body, id) {
    const f = folders.find(x => x.id === id);
    if (!f) { state.folderOpen = null; renderLibrary(); return; }
    $('#lib-sub').textContent = f.name;
    const head = el('div', 'lib-head');
    const back = el('button', 'icon-btn', '<svg viewBox="0 0 24 24" fill="none"><path d="M9 5l7 7-7 7" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>');
    back.setAttribute('aria-label', 'رجوع للمجلدات');
    back.addEventListener('click', () => { state.folderOpen = null; renderLibrary(); });
    head.appendChild(back);
    head.insertAdjacentHTML('beforeend', `<h2>${escapeHtml(f.name)}</h2><span class="muted">${f.items.length} فيديو</span>`);
    body.appendChild(head);

    const items = f.items.map(resolveSaved).filter(Boolean);
    if (!items.length) {
      body.insertAdjacentHTML('beforeend', '<p class="empty"><strong>المجلد فاضي</strong>افتح أي فيديو ودوس «مجلد» وحطه هنا.</p>');
      return;
    }
    const grid = el('div', 'tile-grid');
    items.forEach((it, i) => grid.appendChild(tileFor(it,
      () => openCollection('folder:' + f.id, f.name, items, i),
      () => {
        const k = keyOf(it);
        const idx = f.items.indexOf(k);
        if (idx >= 0) f.items.splice(idx, 1);
        saveFolders(); renderLibrary(); toast('اتشال من المجلد');
      })));
    body.appendChild(grid);
  }

  /* ---------------- utils ---------------- */
  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  /* ---------------- events ---------------- */
  function bind() {
    $('#btn-library').addEventListener('click', () => { state.folderOpen = null; showView('library'); });
    $('#lib-back').addEventListener('click', () => { state.folderOpen = null; showView('home'); });
    $('#feed-back').addEventListener('click', () => { showView('home'); });
    $$('[data-go-home]').forEach(b => b.addEventListener('click', () => showView('home')));
    $('#btn-mute').addEventListener('click', () => setMuted(!state.muted));
    $('#unmute-hint').addEventListener('click', () => setMuted(false));

    $('#btn-shuffle').addEventListener('click', () => {
      if (!state.ctx || !state.ctx.items.length) return;
      const items = state.ctx.items.slice();
      for (let i = items.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [items[i], items[j]] = [items[j], items[i]];
      }
      state.ctx.items = items;
      buildFeed();
      requestAnimationFrame(() => { const s = $$('.slide', $('#feed'))[0]; if (s) { $('#feed').scrollTop = 0; activate(0); } });
      toast('اتخلطت');
    });

    const search = $('#search');
    search.addEventListener('input', () => runSearch(search.value));
    $('#search-clear').addEventListener('click', () => { search.value = ''; runSearch(''); search.focus(); });

    $$('.tab').forEach(t => t.addEventListener('click', () => {
      state.libTab = t.dataset.tab; state.folderOpen = null; renderLibrary();
    }));

    $('#btn-new-folder').addEventListener('click', () => {
      const name = prompt('اسم المجلد الجديد:');
      if (name && name.trim()) { createFolder(name); toast('اتعمل المجلد'); }
    });

    $('#new-folder-add').addEventListener('click', () => {
      const inp = $('#new-folder-name');
      const f = createFolder(inp.value, sheetItem || undefined);
      if (f) {
        inp.value = '';
        toast(sheetItem ? 'اتعمل مجلد «' + f.name + '» واتحفظ فيه' : 'اتعمل مجلد «' + f.name + '»');
        if (sheetItem) openSaveSheet(sheetItem, null);
      }
    });
    $('#new-folder-name').addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); $('#new-folder-add').click(); }
    });

    $('#sheet').addEventListener('click', e => {
      if (e.target.closest('[data-sheet-close]')) closeSheet();
    });

    document.addEventListener('keydown', e => {
      if (e.target && /input|textarea/i.test(e.target.tagName)) return;
      if (state.view !== 'feed') return;
      const feed = $('#feed');
      const slides = $$('.slide', feed);
      const cur = state.activeIdx;
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 'j') {
        e.preventDefault();
        if (slides[cur + 1]) slides[cur + 1].scrollIntoView({ block: 'start' });
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'k') {
        e.preventDefault();
        if (slides[cur - 1]) slides[cur - 1].scrollIntoView({ block: 'start' });
      } else if (e.key === ' ') {
        e.preventDefault();
        if (slides[cur]) togglePlay(slides[cur], cur);
      } else if (e.key === 'm' || e.key === 'M') {
        setMuted(!state.muted);
      } else if (e.key === 'Escape') {
        showView('home');
      }
    });

    // keep the current slide aligned on resize / orientation change
    let rt = null;
    window.addEventListener('resize', () => {
      if (state.view !== 'feed') return;
      clearTimeout(rt);
      rt = setTimeout(() => {
        const slides = $$('.slide', $('#feed'));
        if (slides[state.activeIdx]) $('#feed').scrollTop = slides[state.activeIdx].offsetTop;
        sizeFrames();
      }, 180);
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        const p = ytPlayers.get(state.activeIdx);
        if (p && p.pauseVideo) { try { p.pauseVideo(); } catch {} }
      }
    });
  }

  /* ---------------- boot ---------------- */
  async function boot() {
    bind();
    await loadData();
    renderHome();
    syncMuteUI();
    setTimeout(() => $('#splash').classList.add('hide'), 260);

    const hash = (location.hash || '').replace(/^#\/?/, '');
    if (hash) {
      const m = hash.match(/^c=([\w-]+)/);
      if (m) openCategory(m[1], 0);
    }
  }

  boot();
})();
