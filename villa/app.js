/* Villa Sukoon — engine, controls and interface */

import { VILLA, PRODUCTS, CURRENCY } from './data.js';

/* three.js and the scene builders load lazily so the front of the villa paints
   first; the 3D bundle is fetched in the background and is normally ready
   before anyone reaches the door. */
let THREE = null, buildMaterials = null, buildVilla = null, sceneLoad = null;
function loadScene() {
  if (!sceneLoad) {
    sceneLoad = Promise.all([
      import('./three.module.min.js?v=34'),
      import('./materials.js?v=34'),
      import('./villa.js?v=34')
    ]).then(([t, m, v]) => {
      THREE = t; buildMaterials = m.buildMaterials; buildVilla = v.buildVilla;
      return true;
    }).catch((err) => { sceneLoad = null; throw err; });
  }
  return sceneLoad;
}

const $ = (id) => document.getElementById(id);
const WA_NUMBER = '201026638047';
// door position as fractions of the hero image (measured on the 1672x941 original)
const DOOR = { x: 764 / 1672, y: 262 / 941, w: 158 / 1672, h: 334 / 941 };

const state = {
  lang: 'ar',
  entered: false,
  cardOpen: null,
  ready: false,
  loadMs: 0,
  fps: 60
};

/* ------------------------------------------------------------------ */
/* i18n                                                                */
/* ------------------------------------------------------------------ */
function applyLang(lang) {
  state.lang = lang;
  const html = document.documentElement;
  html.lang = lang;
  html.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.body.classList.toggle('lang-en', lang === 'en');
  const dict = VILLA[lang];
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (dict[key] != null) el.textContent = dict[key];
  });
  document.querySelectorAll('[data-i18n-ph]').forEach((el) => {
    const key = el.getAttribute('data-i18n-ph');
    if (dict[key] != null) el.setAttribute('placeholder', dict[key]);
  });
  document.querySelectorAll('.lang-btn').forEach((b) => { b.textContent = lang === 'ar' ? 'EN' : 'ع'; });
  document.title = lang === 'ar'
    ? 'فيلا السكون — جولة داخلية ثلاثية الأبعاد'
    : 'Villa Sukoon — a walk-through in 3D';
  if (state.cardOpen) renderCard(state.cardOpen, true);
  buildRoomNav();
}

/* ------------------------------------------------------------------ */
/* loader                                                              */
/* ------------------------------------------------------------------ */
const loadStart = performance.now();
function setProgress(p, label) {
  const bar = $('loaderBar');
  if (bar) bar.style.transform = `scaleX(${p})`;
  const pct = $('loaderPct');
  if (pct) pct.textContent = Math.round(p * 100) + '%';
  if (label) $('loaderLabel').textContent = label;
}

/* ------------------------------------------------------------------ */
/* exterior                                                            */
/* ------------------------------------------------------------------ */
function initExterior() {
  const wrap = $('heroWrap');
  const img = $('heroImg');
  const spot = $('doorHotspot');

  const placeDoor = () => {
    const cw = wrap.clientWidth, ch = wrap.clientHeight;
    const iw = img.naturalWidth || 1672, ih = img.naturalHeight || 941;
    const s = Math.max(cw / iw, ch / ih);
    const offX = (cw - iw * s) / 2, offY = (ch - ih * s) / 2;
    const dx = offX + DOOR.x * iw * s, dy = offY + DOOR.y * ih * s;
    const dw = DOOR.w * iw * s, dh = DOOR.h * ih * s;
    spot.style.left = dx + 'px';
    spot.style.top = dy + 'px';
    spot.style.width = dw + 'px';
    spot.style.height = dh + 'px';
    wrap.style.transformOrigin = `${dx + dw / 2}px ${dy + dh / 2}px`;
  };

  if (img.complete) placeDoor();
  img.addEventListener('load', placeDoor);
  window.addEventListener('resize', placeDoor);

  // subtle parallax
  let px = 0, py = 0, tx = 0, ty = 0;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce && !matchMedia('(pointer: coarse)').matches) {
    window.addEventListener('pointermove', (e) => {
      tx = (e.clientX / window.innerWidth - 0.5) * -18;
      ty = (e.clientY / window.innerHeight - 0.5) * -12;
    });
    const loop = () => {
      px += (tx - px) * 0.06; py += (ty - py) * 0.06;
      wrap.style.setProperty('--px', px.toFixed(2) + 'px');
      wrap.style.setProperty('--py', py.toFixed(2) + 'px');
      requestAnimationFrame(loop);
    };
    loop();
  }
}

function enterVilla() {
  if (state.entered) return;
  state.entered = true;
  if (renderer) {
    pos.set(0, 1.62, 5.35);
    yaw = targetYaw = Math.PI; pitch = targetPitch = 0;
    villa.doorLeaf.rotation.y = 0;
    intro = { active: !reduceMotion, t: 0 };
    flight = null;
  }
  const wrap = $('heroWrap');
  document.body.classList.add('zooming');
  $('flash').classList.add('on');
  setTimeout(async () => {
    $('exterior').classList.add('gone');
    await startInterior();
    requestAnimationFrame(() => {
      $('interior').classList.add('on');
      setTimeout(() => { $('flash').classList.remove('on'); }, 260);
      setTimeout(() => $('toast').classList.add('on'), 5000);
      setTimeout(() => $('toast').classList.remove('on'), 10500);
      setTimeout(() => $('controlsHint').classList.add('fade'), 9000);
    });
  }, 780);
}

/* ------------------------------------------------------------------ */
/* interior                                                            */
/* ------------------------------------------------------------------ */
let renderer, camera, villa, clock;
let yaw = Math.PI, pitch = 0, targetYaw = Math.PI, targetPitch = 0;
let pos = null, vel = null;
let intro = { active: true, t: 0 };
let pickables = [];
let hovered = null;
let hotspots = [];
const keys = {};
const isMobile = matchMedia('(pointer: coarse)').matches;
const forceLow = new URLSearchParams(location.search).has('low');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const ROOMS = [
  { key: 'hall', ar: 'المدخل', en: 'Entrance', x: 0, z: 6.5, look: [0, 3.4] },
  { key: 'living', ar: 'المعيشة', en: 'Living', x: 1.4, z: 6.0, look: [-3.6, 2.2] },
  { key: 'dining', ar: 'السفرة', en: 'Dining', x: 7.0, z: 2.2, look: [8, 4.6] },
  { key: 'kitchen', ar: 'المطبخ', en: 'Kitchen', x: 7.6, z: -0.6, look: [8, -3.2] },
  { key: 'bedroom', ar: 'غرفة النوم', en: 'Bedroom', x: -7.4, z: 6.3, look: [-8, 5.0] }
];

async function initInterior() {
  const initStart = performance.now();
  await loadScene();
  const mark = (m) => console.log('[t]', m, Math.round(performance.now() - initStart));
  mark('start');
  const canvas = $('scene');
  renderer = new THREE.WebGLRenderer({
    canvas, antialias: !isMobile, powerPreference: 'high-performance', alpha: false
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.6 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = !isMobile && !forceLow;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  mark('renderer');
  const M = buildMaterials(isMobile || forceLow ? 'low' : 'high');
  mark('materials');
  villa = buildVilla(THREE, M, { mobile: isMobile || forceLow });
  mark('villa');

  // environment from the sky gradient
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envRT = pmrem.fromEquirectangular(M.skyTexture);
  villa.scene.environment = envRT.texture;
  pmrem.dispose();
  mark('pmrem');

  camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.06, 400);
  camera.rotation.order = 'YXZ';
  pos = new THREE.Vector3(0, 1.62, 5.35);
  vel = new THREE.Vector3();
  raycaster = new THREE.Raycaster();
  ndc = new THREE.Vector2();
  camera.position.copy(pos);

  clock = new THREE.Clock();
  mark('camera');

  // hotspot sprites
  const dotTex = makeDotTexture();
  villa.hotspots.forEach((h) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: dotTex, transparent: true, depthWrite: false, depthTest: true,
      blending: THREE.AdditiveBlending, opacity: 0.95
    }));
    sp.position.copy(h.pos);
    sp.scale.setScalar(0.19);
    sp.userData.base = 0.19;
    sp.userData.id = h.id;
    villa.scene.add(sp);
    hotspots.push(sp);
    if (h.obj) {
      h.obj.traverse((o) => { if (o.isMesh) pickables.push(o); });
    }
  });

  window.addEventListener('resize', onResize);
  bindControls();
  buildRoomNav();

  // intro: door opens, then the view turns into the house
  villa.doorLeaf.rotation.y = 0;
  intro = { active: !reduceMotion, t: 0 };
  if (reduceMotion) {
    yaw = targetYaw = 0; pitch = targetPitch = 0;
    villa.doorLeaf.rotation.y = 1.32;
  }

  mark('sprites');
  state.ready = true;
  state.loadMs = Math.round(performance.now() - loadStart);
  state.initMs = Math.round(performance.now() - initStart);
  window.__villa = {
    state,
    get fps() { return state.fps; },
    dbg: () => ({ yaw: +yaw.toFixed(2), pitch: +pitch.toFixed(2), intro: intro.active, t: +intro.t.toFixed(2), pos: [+pos.x.toFixed(2), +pos.z.toFixed(2)] }),
    set: (x, z, y, p = 0) => {
      intro.active = false; flight = null;
      pos.set(x, 1.62, z);
      yaw = targetYaw = y; pitch = targetPitch = p;
      camera.position.set(x, 1.62, z);
      camera.rotation.set(p, y, 0);
    },
    open: (id) => openCard(id),
    close: () => closeCard()
  };
  animate();
}

function makeDotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 30, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,240,220,0)');
  g.addColorStop(0.42, 'rgba(255,240,214,0.08)');
  g.addColorStop(0.62, 'rgba(255,242,218,0.8)');
  g.addColorStop(0.78, 'rgba(255,214,160,0.14)');
  g.addColorStop(1, 'rgba(255,214,160,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(64, 64, 64, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,246,228,0.9)';
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(64, 64, 47, 0, Math.PI * 2); ctx.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function onResize() {
  if (!renderer) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight, false);
}

/* ------------------------------------------------------------------ */
/* controls                                                            */
/* ------------------------------------------------------------------ */
let dragging = false, dragMoved = 0, lastX = 0, lastY = 0;
let joy = { active: false, id: null, cx: 0, cy: 0, dx: 0, dy: 0 };

function bindControls() {
  const canvas = $('scene');

  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    skipIntro();
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });

  canvas.addEventListener('pointerdown', (e) => {
    if (state.cardOpen) { closeCard(); return; }
    if (e.pointerType === 'touch' && e.clientX < window.innerWidth * 0.45) {
      joy.active = true; joy.id = e.pointerId; joy.cx = e.clientX; joy.cy = e.clientY;
      joy.dx = 0; joy.dy = 0;
      showJoystick(true, e.clientX, e.clientY);
      return;
    }
    dragging = true; dragMoved = 0; lastX = e.clientX; lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
    skipIntro();
  });

  canvas.addEventListener('pointermove', (e) => {
    if (joy.active && e.pointerId === joy.id) {
      const dx = e.clientX - joy.cx, dy = e.clientY - joy.cy;
      const max = 52;
      const len = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, len / max);
      joy.dx = (dx / len) * k; joy.dy = (dy / len) * k;
      moveJoystick(joy.cx + (dx / len) * Math.min(len, max), joy.cy + (dy / len) * Math.min(len, max));
      return;
    }
    if (!dragging) { if (e.pointerType === 'mouse') hoverAt(e.clientX, e.clientY); return; }
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    dragMoved += Math.abs(dx) + Math.abs(dy);
    targetYaw -= dx * 0.0032;
    targetPitch = clamp(targetPitch - dy * 0.0028, -1.15, 1.05);
  });

  const end = (e) => {
    if (joy.active && e.pointerId === joy.id) {
      joy.active = false; joy.dx = 0; joy.dy = 0;
      showJoystick(false);
      return;
    }
    if (!dragging) return;
    dragging = false;
    if (dragMoved < 9) pickAt(e.clientX, e.clientY);
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerleave', () => { dragging = false; });

  $('cardClose').addEventListener('click', closeCard);
  $('exitBtn').addEventListener('click', () => {
    $('interior').classList.remove('on');
    $('exterior').classList.remove('gone');
    document.body.classList.remove('zooming');
    setTimeout(() => { state.entered = false; }, 700);
  });
  document.querySelectorAll('.lang-btn').forEach((b) => {
    b.addEventListener('click', () => applyLang(state.lang === 'ar' ? 'en' : 'ar'));
  });
  window.addEventListener('keydown', (e) => { if (e.code === 'Escape') closeCard(); });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
}

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

function showJoystick(on, x, y) {
  const el = $('joy');
  el.classList.toggle('on', on);
  if (on) { el.style.left = x + 'px'; el.style.top = y + 'px'; }
  moveJoystick(x, y);
}
function moveJoystick(x, y) {
  const k = $('joyKnob');
  if (k) { k.style.transform = `translate(${x - joy.cx}px, ${y - joy.cy}px)`; }
}

function skipIntro() {
  if (!intro.active) return;
  intro.active = false;
  intro.t = 0;
  if (villa) villa.doorLeaf.rotation.y = 1.32;
  yaw = targetYaw = 0;
  pitch = targetPitch = 0;
  if (pos) pos.set(0, 1.62, 4.95);
}

/* ------------------------------------------------------------------ */
/* picking                                                             */
/* ------------------------------------------------------------------ */
let raycaster = null;
let ndc = null;

function pickAt(cx, cy) {
  if (!camera || !raycaster) return;
  ndc.x = (cx / window.innerWidth) * 2 - 1;
  ndc.y = -(cy / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(ndc, camera);
  raycaster.far = 26;
  const hits = raycaster.intersectObjects(pickables, false);
  if (hits.length) {
    const id = hits[0].object.userData.product;
    if (id) openCard(id);
  }
}

function hoverAt(cx, cy) {
  if (!camera || !raycaster || intro.active) return;
  ndc.x = (cx / window.innerWidth) * 2 - 1;
  ndc.y = -(cy / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(ndc, camera);
  raycaster.far = 26;
  const hits = raycaster.intersectObjects(pickables, false);
  const id = hits.length ? hits[0].object.userData.product : null;
  const tip = $('tooltip');
  if (id) {
    document.body.classList.add('pickable');
    if (hovered !== id) {
      hovered = id;
      const p = PRODUCTS.find((x) => x.id === id);
      tip.textContent = p ? p[state.lang].name : '';
    }
    tip.style.transform = `translate(${cx}px, ${cy}px)`;
    tip.classList.add('on');
  } else {
    document.body.classList.remove('pickable');
    hovered = null;
    tip.classList.remove('on');
  }
}

/* ------------------------------------------------------------------ */
/* product card                                                        */
/* ------------------------------------------------------------------ */
function money(v) {
  return new Intl.NumberFormat(state.lang === 'ar' ? 'ar-EG' : 'en-US').format(v) + ' ' + CURRENCY[state.lang];
}

function openCard(id, keep) {
  const p = PRODUCTS.find((x) => x.id === id);
  if (!p) return;
  state.cardOpen = id;
  renderCard(id);
  $('card').classList.add('on');
  document.body.classList.add('card-open');
}
function closeCard() {
  state.cardOpen = null;
  $('card').classList.remove('on');
  document.body.classList.remove('card-open');
}
function renderCard(id) {
  const p = PRODUCTS.find((x) => x.id === id);
  if (!p) return;
  const d = p[state.lang];
  const img = $('cardImg');
  if (img.getAttribute('src') !== p.img) {
    img.setAttribute('src', p.img);
    img.alt = d.name;
  }
  $('cardName').textContent = d.name;
  $('cardCat').textContent = d.cat;
  $('cardDesc').textContent = d.desc;
  $('cardPrice').textContent = money(p.price);
  $('cardSpecs').innerHTML = d.specs.map((s) => `<li>${s}</li>`).join('');
  const msg = state.lang === 'ar'
    ? `مرحبًا، شاهدت «${d.name}» في فيلا السكون (السعر التقديري ${money(p.price)}). عايز أعرف تفاصيل أكتر.`
    : `Hello, I saw the "${d.name}" at Villa Sukoon (guide price ${money(p.price)}). I'd like to know more.`;
  $('cardWa').href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
  $('cardWa').setAttribute('aria-label', state.lang === 'ar' ? 'اسأل عن هذه القطعة على واتساب' : 'Ask about this piece on WhatsApp');
}

/* ------------------------------------------------------------------ */
/* room nav                                                            */
/* ------------------------------------------------------------------ */
function buildRoomNav() {
  const nav = $('roomNav');
  if (!nav) return;
  nav.innerHTML = '';
  ROOMS.forEach((r) => {
    const b = document.createElement('button');
    b.className = 'room-pill';
    b.textContent = r[state.lang];
    b.addEventListener('click', () => flyTo(r));
    nav.appendChild(b);
  });
}

let flight = null;
function flyTo(r) {
  skipIntro();
  const from = { x: pos.x, z: pos.z, yaw, pitch };
  const dx = r.look[0] - r.x, dz = r.look[1] - r.z;
  const toYaw = Math.atan2(-dx, -dz);
  flight = { t: 0, from, to: { x: r.x, z: r.z, yaw: toYaw, pitch: -0.04 }, dur: 1.15 };
  closeCard();
}

/* ------------------------------------------------------------------ */
/* loop                                                                */
/* ------------------------------------------------------------------ */
let fpsAcc = 0, fpsCount = 0, lastAdjust = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (!state.entered) return;
  const t = clock.elapsedTime;

  // intro timeline
  if (intro.active) {
    intro.t += dt;
    const dOpen = clamp(intro.t / 1.3, 0, 1);
    villa.doorLeaf.rotation.y = easeOutCubic(dOpen) * 1.32;
    if (intro.t > 1.45) {
      const k = clamp((intro.t - 1.45) / 1.75, 0, 1);
      yaw = targetYaw = Math.PI * (1 - easeInOutCubic(k));
      if (k >= 1) { intro.active = false; }
    }
    pos.set(0, 1.62, 5.35 - clamp((intro.t - 1.0) / 2.2, 0, 1) * 0.4);
  }

  // flight
  if (flight) {
    flight.t += dt;
    const k = clamp(flight.t / flight.dur, 0, 1);
    const e = easeInOutCubic(k);
    pos.x = lerp(flight.from.x, flight.to.x, e);
    pos.z = lerp(flight.from.z, flight.to.z, e);
    yaw = lerpAngle(flight.from.yaw, flight.to.yaw, e);
    pitch = lerp(flight.from.pitch, flight.to.pitch, e);
    targetYaw = yaw; targetPitch = pitch;
    if (k >= 1) flight = null;
  } else if (!intro.active) {
    // look
    yaw += (targetYaw - yaw) * (1 - Math.exp(-16 * dt));
    pitch += (targetPitch - pitch) * (1 - Math.exp(-16 * dt));

    // move
    const speed = (keys['ShiftLeft'] || keys['ShiftRight'] ? 4.4 : 2.5);
    let ix = 0, iz = 0;
    if (keys['KeyW'] || keys['ArrowUp']) iz += 1;
    if (keys['KeyS'] || keys['ArrowDown']) iz -= 1;
    if (keys['KeyA'] || keys['ArrowLeft']) ix -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) ix += 1;
    if (joy.active) { ix += joy.dx; iz -= joy.dy; }
    const len = Math.hypot(ix, iz);
    if (len > 1) { ix /= len; iz /= len; }
    const fwd = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const want = new THREE.Vector3()
      .addScaledVector(fwd, iz * speed)
      .addScaledVector(right, ix * speed);
    vel.lerp(want, 1 - Math.exp(-11 * dt));
    pos.x += vel.x * dt;
    pos.z += vel.z * dt;
    resolveCollisions(pos);
    // head bob
    const bob = Math.min(1, vel.length() / 2.4) * Math.sin(t * 9.2) * 0.014;
    camera.position.set(pos.x, 1.62 + bob, pos.z);
  } else {
    camera.position.copy(pos);
  }

  camera.rotation.set(pitch, yaw, 0);

  // hotspots
  const vh = renderer.domElement.clientHeight || window.innerHeight || 800;
  const worldPerPx = (2 * Math.tan((camera.fov * Math.PI) / 360)) / vh;
  for (const sp of hotspots) {
    const d = camera.position.distanceTo(sp.position);
    const px = d < 2.5 ? 15 : 13;            // constant on screen, a touch larger up close
    sp.scale.setScalar(worldPerPx * d * px);
    const pulse = 0.9 + Math.sin(t * 1.7 + sp.position.x) * 0.1;
    sp.material.opacity = d > 18 || d < 0.5 ? 0 : 0.6 * pulse * (d < 6 ? 1 : 0.85);
  }

  if (villa.animated) for (const fn of villa.animated) fn(t);

  renderer.render(villa.scene, camera);

  // adaptive quality
  fpsAcc += 1 / Math.max(dt, 0.0001); fpsCount++;
  if (fpsCount >= 45) {
    state.fps = Math.round(fpsAcc / fpsCount);
    fpsAcc = 0; fpsCount = 0;
    if (state.fps < 42 && performance.now() - lastAdjust > 4000) {
      lastAdjust = performance.now();
      const pr = renderer.getPixelRatio();
      if (pr > 1.1) renderer.setPixelRatio(Math.max(1, pr - 0.35));
      else if (renderer.shadowMap.enabled) { renderer.shadowMap.enabled = false; }
    }
  }
}

function resolveCollisions(p) {
  const r = 0.34;
  for (const c of villa.colliders) {
    const px = clamp(p.x, Math.min(c.ax, c.bx), Math.max(c.ax, c.bx));
    const pz = clamp(p.z, Math.min(c.az, c.bz), Math.max(c.az, c.bz));
    const dx = p.x - px, dz = p.z - pz;
    const dist = Math.hypot(dx, dz);
    if (dist < r && dist > 0.0001) {
      p.x += (dx / dist) * (r - dist);
      p.z += (dz / dist) * (r - dist);
    } else if (dist <= 0.0001) {
      p.x += r * 0.5;
    }
  }
  for (const o of villa.obstacles) {
    const nx = clamp(p.x, o.x1, o.x2), nz = clamp(p.z, o.z1, o.z2);
    const dx = p.x - nx, dz = p.z - nz;
    const dist = Math.hypot(dx, dz);
    if (dist < r && dist > 0.0001) {
      p.x += (dx / dist) * (r - dist);
      p.z += (dz / dist) * (r - dist);
    }
  }
  const b = villa.bounds;
  p.x = clamp(p.x, b.x1, b.x2);
  p.z = clamp(p.z, b.z1, b.z2);
}

function lerp(a, b, k) { return a + (b - a) * k; }
function lerpAngle(a, b, k) {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
}
function easeOutCubic(k) { return 1 - Math.pow(1 - k, 3); }
function easeInOutCubic(k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }

/* ------------------------------------------------------------------ */
/* boot                                                                */
/* ------------------------------------------------------------------ */
let starting = null;
function startInterior() {
  if (renderer) return Promise.resolve();
  if (starting) return starting;
  $('prep').classList.add('on');
  starting = initInterior().then(() => {
    $('prep').classList.remove('on');
  }).catch((err) => {
    console.error(err);
    window.__err = String((err && err.stack) || err);
    $('prep').classList.remove('on');
    $('interior').classList.add('failed');
  });
  return starting;
}

function boot() {
  window.__state = state;
  applyLang('ar');
  initExterior();
  $('enterBtn').addEventListener('click', enterVilla);
  $('doorHotspot').addEventListener('click', enterVilla);
  setProgress(0.35);
  const img = $('heroImg');
  const done = () => {
    setProgress(1);
    setTimeout(() => $('loader').classList.add('done'), 260);
  };
  if (img.complete && img.naturalWidth) done();
  else {
    img.addEventListener('load', done);
    img.addEventListener('error', done);
    setTimeout(done, 6000);
  }
  const warm = () => { loadScene().catch(() => {}); };
  if ('requestIdleCallback' in window) requestIdleCallback(warm, { timeout: 2200 });
  else setTimeout(warm, 1600);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
