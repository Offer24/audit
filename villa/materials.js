import * as THREE from './three.module.min.js';
/* Villa Sukoon — procedural textures & materials (no external images) */

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function tex(canvas, { repeat = [1, 1], srgb = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = aniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

function rnd(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/* ---------- wood ---------- */
function woodCanvas({ base = '#b0885c', dark = '#7d5734', planks = 5, seed = 7, size = 1024 }) {
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const R = rnd(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  const ph = size / planks;
  for (let p = 0; p < planks; p++) {
    const y0 = p * ph;
    const tint = 0.86 + R() * 0.26;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, y0, size, ph); ctx.clip();
    ctx.fillStyle = base;
    ctx.globalAlpha = 1; ctx.fillRect(0, y0, size, ph);
    ctx.globalAlpha = 0.14 * tint;
    ctx.fillStyle = R() > 0.5 ? '#ffffff' : dark;
    ctx.fillRect(0, y0, size, ph);
    // grain
    for (let i = 0; i < 110; i++) {
      const gy = y0 + R() * ph;
      const amp = 1 + R() * 6;
      ctx.globalAlpha = 0.05 + R() * 0.16;
      ctx.strokeStyle = R() > 0.35 ? dark : '#e2c49a';
      ctx.lineWidth = 0.6 + R() * 2.2;
      ctx.beginPath();
      ctx.moveTo(-20, gy);
      for (let x = 0; x <= size + 40; x += 64) {
        ctx.quadraticCurveTo(x + 32, gy + (R() - 0.5) * amp * 4, x + 64, gy + (R() - 0.5) * amp);
      }
      ctx.stroke();
    }
    // knots
    if (R() > 0.55) {
      const kx = R() * size, ky = y0 + ph * (0.25 + R() * 0.5);
      for (let k = 6; k > 0; k--) {
        ctx.globalAlpha = 0.05 + k * 0.012;
        ctx.strokeStyle = dark; ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(kx, ky, k * 5 + R() * 3, k * 2.4 + R() * 2, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
    // seam
    ctx.globalAlpha = 0.5; ctx.fillStyle = '#3b2a1a';
    ctx.fillRect(0, y0 + ph - 1.5, size, 1.8);
    // staggered butt joints
    const joints = 1 + Math.floor(R() * 2);
    for (let j = 0; j < joints; j++) {
      const jx = R() * size;
      ctx.globalAlpha = 0.32;
      ctx.fillRect(jx, y0, 1.6, ph);
    }
    ctx.globalAlpha = 1;
  }
  return c;
}

/* ---------- marble ---------- */
function marbleCanvas({ size = 1024, base = '#efe9e0', vein = '#9c938a', seed = 3 } = {}) {
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const R = rnd(seed);
  ctx.fillStyle = base; ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 26; i++) {
    const x0 = R() * size, y0 = -40;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    let x = x0, y = y0;
    while (y < size + 60) {
      const nx = x + (R() - 0.5) * 220;
      const ny = y + 60 + R() * 130;
      ctx.quadraticCurveTo(x + (R() - 0.5) * 90, (y + ny) / 2, nx, ny);
      x = nx; y = ny;
    }
    ctx.strokeStyle = vein;
    ctx.globalAlpha = 0.06 + R() * 0.16;
    ctx.lineWidth = 0.6 + R() * 3.4;
    ctx.stroke();
    ctx.globalAlpha *= 0.35;
    ctx.lineWidth *= 3.5;
    ctx.stroke();
  }
  // soft cloudy patches
  for (let i = 0; i < 22; i++) {
    const g = ctx.createRadialGradient(R() * size, R() * size, 0, R() * size, R() * size, 120 + R() * 260);
    g.addColorStop(0, 'rgba(190,182,170,0.16)');
    g.addColorStop(1, 'rgba(190,182,170,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  }
  ctx.globalAlpha = 1;
  return c;
}

/* ---------- plaster / fabric noise ---------- */
function noiseCanvas({ size = 512, base = '#e9e2d6', amp = 10, seed = 11 } = {}) {
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const R = rnd(seed);
  const img = ctx.createImageData(size, size);
  const bc = hexToRgb(base);
  for (let i = 0; i < size * size; i++) {
    const n = (R() - 0.5) * amp * 2;
    img.data[i * 4] = clamp(bc.r + n);
    img.data[i * 4 + 1] = clamp(bc.g + n);
    img.data[i * 4 + 2] = clamp(bc.b + n);
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function bumpCanvas({ size = 256, seed = 5, coarse = 1 } = {}) {
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const R = rnd(seed);
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      // woven look: fine grid + noise
      const weave = (Math.sin(x * 1.9) * 0.5 + 0.5) * 0.25 + (Math.sin(y * 1.9) * 0.5 + 0.5) * 0.25;
      const v = 128 + ((R() - 0.5) * 60 + (weave - 0.25) * 120) * coarse;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = clamp(v);
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/* ---------- rug ---------- */
function rugCanvas({ size = 1024 } = {}) {
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const R = rnd(23);
  // warm wool base
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, '#c9b89c'); g.addColorStop(0.5, '#c1b094'); g.addColorStop(1, '#b9a88c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  // soft diagonal weave
  ctx.globalAlpha = 0.05;
  ctx.strokeStyle = '#8d7d64';
  ctx.lineWidth = 2;
  for (let i = -size; i < size * 2; i += 26) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + size, size); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // faint border, like a hand-knotted edge
  ctx.strokeStyle = 'rgba(120,104,82,0.30)';
  ctx.lineWidth = 5;
  ctx.strokeRect(size * 0.07, size * 0.07, size * 0.86, size * 0.86);
  // fibre
  for (let i = 0; i < 26000; i++) {
    const v = R();
    ctx.fillStyle = v > 0.5 ? 'rgba(233,222,203,0.16)' : 'rgba(126,110,88,0.10)';
    ctx.fillRect(R() * size, R() * size, 2, 3);
  }
  return c;
}

/* ---------- abstract artwork ---------- */
function artCanvas({ w = 900, h = 600 } = {}) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const R = rnd(41);
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#d9c7ad'); g.addColorStop(0.45, '#c2a98c'); g.addColorStop(1, '#8e7a63');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const palette = ['#b5542f', '#3f4a3a', '#e6d8c2', '#7c6a52', '#2f3a4a', '#c98d5a'];
  for (let i = 0; i < 26; i++) {
    ctx.save();
    ctx.globalAlpha = 0.1 + R() * 0.35;
    ctx.fillStyle = palette[Math.floor(R() * palette.length)];
    ctx.translate(R() * w, R() * h);
    ctx.rotate((R() - 0.5) * 0.7);
    const bw = 60 + R() * 420, bh = 14 + R() * 150;
    ctx.beginPath();
    ctx.ellipse(0, 0, bw / 2, bh / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (let i = 0; i < 40; i++) {
    ctx.save();
    ctx.globalAlpha = 0.05 + R() * 0.14;
    ctx.strokeStyle = '#2a2118';
    ctx.lineWidth = 0.7 + R() * 3;
    ctx.beginPath();
    ctx.moveTo(R() * w, R() * h);
    ctx.bezierCurveTo(R() * w, R() * h, R() * w, R() * h, R() * w, R() * h);
    ctx.stroke();
    ctx.restore();
  }
  return c;
}

/* ---------- limestone cladding ---------- */
function limestoneCanvas({ size = 1024, seed = 71 } = {}) {
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const R = rnd(seed);
  ctx.fillStyle = '#cbbfae'; ctx.fillRect(0, 0, size, size);
  const rows = 4, rh = size / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 2 + Math.floor(R() * 2);
    const cw = size / cols;
    const off = (r % 2) * cw * 0.5;
    for (let i = -1; i <= cols; i++) {
      const x = i * cw + off, y = r * rh;
      const tone = 174 + R() * 46;
      ctx.fillStyle = `rgb(${tone},${tone - 8},${tone - 22})`;
      ctx.fillRect(x + 3.5, y + 3.5, cw - 7, rh - 7);
      // stone grain
      for (let g = 0; g < 60; g++) {
        ctx.globalAlpha = 0.03 + R() * 0.07;
        ctx.fillStyle = R() > 0.5 ? '#8d8172' : '#efe8dc';
        ctx.fillRect(x + R() * cw, y + R() * rh, 2 + R() * 26, 1 + R() * 3);
      }
      // soft shadow under each block edge
      const sh = ctx.createLinearGradient(0, y + rh - 14, 0, y + rh - 3);
      sh.addColorStop(0, 'rgba(60,52,44,0)');
      sh.addColorStop(1, 'rgba(52,45,38,0.45)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = sh;
      ctx.fillRect(x + 3.5, y + rh - 14, cw - 7, 11);
      const sh2 = ctx.createLinearGradient(x + cw - 10, 0, x + cw - 3, 0);
      sh2.addColorStop(0, 'rgba(60,52,44,0)');
      sh2.addColorStop(1, 'rgba(52,45,38,0.3)');
      ctx.fillStyle = sh2;
      ctx.fillRect(x + cw - 10, y + 3.5, 7, rh - 7);
    }
    // joint
    ctx.fillStyle = 'rgba(74,67,58,0.8)';
    ctx.fillRect(0, r * rh, size, 2.2);
  }
  return c;
}

/* ---------- night view seen through the glass ---------- */
function nightViewCanvas({ w = 1024, h = 512, seed = 91 } = {}) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const R = rnd(seed);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, '#0b1526');
  g.addColorStop(0.42, '#2c3d5c');
  g.addColorStop(0.62, '#8d7462');
  g.addColorStop(0.70, '#e0a271');
  g.addColorStop(0.76, '#3a3129');
  g.addColorStop(1.0, '#15120f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // distant hills
  ctx.fillStyle = '#20241f';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.70);
  for (let x = 0; x <= w; x += 40) {
    ctx.lineTo(x, h * 0.70 - Math.sin(x * 0.006) * 14 - R() * 8);
  }
  ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
  // tree silhouettes
  for (let i = 0; i < 26; i++) {
    const x = R() * w, base = h * (0.72 + R() * 0.05), th = 30 + R() * 70;
    ctx.strokeStyle = '#14170f'; ctx.lineWidth = 3 + R() * 3;
    ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x, base - th); ctx.stroke();
    ctx.fillStyle = '#1b2116';
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.ellipse(x + (R() - 0.5) * 26, base - th + (R() - 0.5) * 26, 12 + R() * 16, 8 + R() * 12, R() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // warm garden lights
  for (let i = 0; i < 26; i++) {
    const x = R() * w, y = h * (0.74 + R() * 0.2);
    const rg = ctx.createRadialGradient(x, y, 0, x, y, 10 + R() * 16);
    rg.addColorStop(0, 'rgba(255,206,150,0.95)');
    rg.addColorStop(1, 'rgba(255,180,110,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill();
  }
  // pool glow
  const pg = ctx.createLinearGradient(0, h * 0.86, 0, h);
  pg.addColorStop(0, 'rgba(120,200,205,0.55)');
  pg.addColorStop(1, 'rgba(40,90,105,0.1)');
  ctx.fillStyle = pg;
  ctx.fillRect(w * 0.2, h * 0.86, w * 0.6, h * 0.14);
  return c;
}

/* ---------- far horizon band: jagged treeline silhouette hazed into the sky ---------- */
function horizonCanvas({ w = 2048, h = 512 } = {}) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const R = rnd(617);
  const horizonY = h * 0.72;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, '#4a5266');
  g.addColorStop(0.42, '#575f74');
  g.addColorStop(0.66, '#606880');
  g.addColorStop(0.74, '#6a7186');
  g.addColorStop(1.0, '#6a7186');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // distant town glow sitting on the horizon
  const gx = w * 0.66, gy = horizonY - h * 0.02;
  const gg = ctx.createRadialGradient(gx, gy, 0, gx, gy, w * 0.085);
  gg.addColorStop(0, 'rgba(255,198,142,0.55)');
  gg.addColorStop(0.35, 'rgba(255,176,116,0.22)');
  gg.addColorStop(1, 'rgba(255,160,100,0)');
  ctx.fillStyle = gg; ctx.fillRect(0, 0, w, h);
  // bright haze strip sitting right on the horizon, so the silhouettes stand against it
  const hz = ctx.createLinearGradient(0, horizonY - h * 0.1, 0, horizonY + h * 0.02);
  hz.addColorStop(0, 'rgba(150,160,182,0)');
  hz.addColorStop(0.6, 'rgba(170,180,200,0.45)');
  hz.addColorStop(1, 'rgba(166,176,196,0.3)');
  ctx.fillStyle = hz; ctx.fillRect(0, horizonY - h * 0.1, w, h * 0.12);
  // two staggered rows of canopies, so the top edge is broken instead of a line
  for (let pass = 0; pass < 2; pass++) {
    const back = pass === 0;
    const base = horizonY + (back ? -h * 0.012 : h * 0.012);
    const scale = back ? 0.72 : 1;
    ctx.fillStyle = back ? 'rgba(88,96,116,0.92)' : 'rgba(52,60,78,0.97)';
    let x = -40;
    while (x < w + 40) {
      const tw = (30 + R() * 58) * scale;
      const th = (34 + R() * 76) * scale;
      const cx = x + tw * 0.5;
      ctx.fillRect(cx - 1.6 * scale, base - th * 0.55, 3.2 * scale, th * 0.55 + h * 0.03);
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.ellipse(
          cx + (R() - 0.5) * tw * 0.75,
          base - th * (0.45 + R() * 0.55),
          tw * (0.26 + R() * 0.28),
          th * (0.2 + R() * 0.24),
          0, 0, Math.PI * 2
        );
        ctx.fill();
      }
      x += tw * (0.45 + R() * 0.35);
    }
    ctx.fillRect(0, base, w, h - base);
  }
  // fade the very top of the band into the sky
  ctx.globalCompositeOperation = 'destination-out';
  const f = ctx.createLinearGradient(0, 0, 0, h * 0.3);
  f.addColorStop(0, 'rgba(0,0,0,1)');
  f.addColorStop(0.55, 'rgba(0,0,0,0.35)');
  f.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = f; ctx.fillRect(0, 0, w, h * 0.3);
  ctx.globalCompositeOperation = 'source-over';
  return c;
}

/* ---------- sky (equirectangular) ---------- */
function skyCanvas({ w = 1024, h = 512 } = {}) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, '#0a1526');
  g.addColorStop(0.32, '#1d3557');
  g.addColorStop(0.47, '#6b6a86');
  g.addColorStop(0.505, '#e7a878');
  g.addColorStop(0.53, '#b8825f');
  g.addColorStop(0.62, '#3a2f28');
  g.addColorStop(1.0, '#14110f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // stars
  for (let i = 0; i < 260; i++) {
    const sx2 = Math.random() * w, sy2 = Math.random() * h * 0.34;
    const a = 0.15 + Math.random() * 0.5;
    ctx.fillStyle = `rgba(226,238,255,${a})`;
    const r = Math.random() > 0.92 ? 1.6 : 0.9;
    ctx.fillRect(sx2, sy2, r, r);
  }
  // sun glow
  const sx = w * 0.22, sy = h * 0.5;
  const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, w * 0.16);
  sg.addColorStop(0, 'rgba(255,214,164,0.95)');
  sg.addColorStop(0.25, 'rgba(255,176,116,0.55)');
  sg.addColorStop(1, 'rgba(255,150,90,0)');
  ctx.fillStyle = sg; ctx.fillRect(0, 0, w, h);
  // thin cloud bands
  const R = rnd(9);
  for (let i = 0; i < 26; i++) {
    const y = h * (0.22 + R() * 0.22);
    ctx.globalAlpha = 0.03 + R() * 0.07;
    ctx.fillStyle = '#f7d9bf';
    ctx.beginPath();
    ctx.ellipse(R() * w, y, 90 + R() * 260, 5 + R() * 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  return c;
}

function hexToRgb(hex) {
  const v = hex.replace('#', '');
  return {
    r: parseInt(v.substr(0, 2), 16),
    g: parseInt(v.substr(2, 2), 16),
    b: parseInt(v.substr(4, 2), 16)
  };
}
function clamp(v) { return v < 0 ? 0 : v > 255 ? 255 : v; }

/* ---------- build the material set ---------- */
export function buildMaterials(quality = 'high') {
  const S = quality === 'low' ? 512 : 1024;

  const floorMap = tex(woodCanvas({ size: S, planks: 6, base: '#9d7443', dark: '#5f3f22', seed: 7 }), { repeat: [5, 5] });
  const floorRough = tex(woodCanvas({ size: 256, planks: 6, base: '#8a8a8a', dark: '#5a5a5a', seed: 8 }), { repeat: [5, 5], srgb: false });

  const walnutMap = tex(woodCanvas({ size: 512, planks: 3, base: '#5c3d29', dark: '#31200f', seed: 19 }), { repeat: [1, 1] });
  const oakMap = tex(woodCanvas({ size: 512, planks: 4, base: '#c19a68', dark: '#8b6238', seed: 31 }), { repeat: [1, 1] });

  const marbleMap = tex(marbleCanvas({ size: S }), { repeat: [1, 1] });
  const plasterMap = tex(noiseCanvas({ size: 512, base: '#e8e0d2', amp: 7, seed: 13 }), { repeat: [2, 2] });
  const plasterBump = tex(bumpCanvas({ size: 256, seed: 17, coarse: 0.35 }), { repeat: [3, 3], srgb: false });
  const fabricBump = tex(bumpCanvas({ size: 256, seed: 29, coarse: 0.8 }), { repeat: [6, 6], srgb: false });
  const rugMap = tex(rugCanvas({ size: 512 }), { repeat: [1, 1] });
  const artMap = tex(artCanvas(), { repeat: [1, 1] });
  const limestoneMap = tex(limestoneCanvas({ size: S }), { repeat: [1, 1] });
  const skyTex = tex(skyCanvas(), { repeat: [1, 1] });
  const nightTex = tex(nightViewCanvas(), { repeat: [1, 1] });
  skyTex.mapping = THREE.EquirectangularReflectionMapping;
  skyTex.wrapS = THREE.RepeatWrapping;

  const M = {
    floor: new THREE.MeshStandardMaterial({ map: floorMap, roughnessMap: floorRough, roughness: 0.86, metalness: 0.0, envMapIntensity: 0.22 }),
    wall: new THREE.MeshStandardMaterial({ map: plasterMap, bumpMap: plasterBump, bumpScale: 0.05, roughness: 0.96, metalness: 0, color: 0xdccfbb }),
    limestone: new THREE.MeshStandardMaterial({ map: limestoneMap, bumpMap: limestoneMap, bumpScale: 0.09, roughness: 0.92, metalness: 0.01, envMapIntensity: 0.3, color: 0xe4d8c4 }),
    ceiling: new THREE.MeshStandardMaterial({ color: 0xe7e0d3, roughness: 0.98, metalness: 0 }),
    walnut: new THREE.MeshStandardMaterial({ map: walnutMap, roughness: 0.5, metalness: 0.03 }),
    oak: new THREE.MeshStandardMaterial({ map: oakMap, roughness: 0.78, metalness: 0.01 }),
    marble: new THREE.MeshStandardMaterial({ map: marbleMap, roughness: 0.28, metalness: 0.02, envMapIntensity: 0.8 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xc9a15b, roughness: 0.28, metalness: 1.0, envMapIntensity: 1.1 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: 0x2a2724, roughness: 0.4, metalness: 0.8 }),
    fabric: new THREE.MeshStandardMaterial({ color: 0xcfbfa8, roughness: 0.97, metalness: 0 }),
    fabricDeep: new THREE.MeshStandardMaterial({ color: 0x93816c, roughness: 0.96, metalness: 0 }),
    linen: new THREE.MeshStandardMaterial({ color: 0xdfd5c4, roughness: 0.94, bumpMap: fabricBump, bumpScale: 0.01 }),
    ivory: new THREE.MeshStandardMaterial({ color: 0xf0e9dc, roughness: 0.9 }),
    leather: new THREE.MeshStandardMaterial({ color: 0x4c5137, roughness: 0.55, metalness: 0.05 }),
    rug: new THREE.MeshStandardMaterial({ map: rugMap, roughness: 1, metalness: 0, bumpMap: fabricBump, bumpScale: 0.02, color: 0xd8cbb4 }),
    art: new THREE.MeshStandardMaterial({ map: artMap, roughness: 0.8 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xdfeaf0, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.14,
      envMapIntensity: 1.4, side: THREE.DoubleSide, depthWrite: false
    }),
    glassDark: new THREE.MeshPhysicalMaterial({ color: 0x0d1a1c, roughness: 0.12, metalness: 0.2, transparent: true, opacity: 0.55, envMapIntensity: 1.2 }),
    water: new THREE.MeshStandardMaterial({ color: 0x16323a, roughness: 0.08, metalness: 0.55, envMapIntensity: 1.4 }),
    stone: new THREE.MeshStandardMaterial({ color: 0xbfb3a1, roughness: 0.85, metalness: 0 }),
    darkStone: new THREE.MeshStandardMaterial({ color: 0x4a443d, roughness: 0.9 }),
    duskGround: new THREE.MeshStandardMaterial({ map: (() => {
      const c = makeCanvas(512, 512);
      const ctx = c.getContext('2d');
      const rg = ctx.createRadialGradient(256, 256, 20, 256, 256, 256);
      rg.addColorStop(0, '#2f3629');
      rg.addColorStop(0.05, '#3b4535');
      rg.addColorStop(0.12, '#556352');
      rg.addColorStop(0.2, '#6b7a71');
      rg.addColorStop(0.3, '#7e8a93');
      rg.addColorStop(1, '#96a0aa');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, 512, 512);
      // mottle so the ground is not one flat tone
      const R = rnd(33);
      for (let i = 0; i < 1400; i++) {
        const x = R() * 512, y = R() * 512;
        const d = Math.hypot(x - 256, y - 256) / 256;
        ctx.globalAlpha = 0.05 + R() * 0.07;
        ctx.fillStyle = R() > 0.5 ? '#6d7a6a' : '#3d4738';
        ctx.beginPath();
        ctx.ellipse(x, y, 2 + R() * (6 + d * 22), 1.5 + R() * (4 + d * 16), R() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      return tex(c, { repeat: [1, 1] });
    })(), roughness: 1, metalness: 0 }),
    horizonBand: new THREE.MeshBasicMaterial({
      map: tex(horizonCanvas(), { repeat: [1, 1] }),
      transparent: true, depthWrite: false, fog: false, side: THREE.BackSide
    }),
    foliage: new THREE.MeshStandardMaterial({ color: 0x3f5236, roughness: 0.9, flatShading: true }),
    foliageLight: new THREE.MeshStandardMaterial({ color: 0x59704a, roughness: 0.9, flatShading: true }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x5a4633, roughness: 0.9 }),
    ceramic: new THREE.MeshStandardMaterial({ color: 0xd8cbb6, roughness: 0.6 }),
    emissiveWarm: new THREE.MeshBasicMaterial({ color: 0xffdcae }),
    emissiveSoft: new THREE.MeshStandardMaterial({ color: 0xf3e3c9, emissive: 0xffbe84, emissiveIntensity: 0.18, roughness: 0.95 }),
    screen: new THREE.MeshStandardMaterial({ color: 0x08080a, roughness: 0.08, metalness: 0.4, envMapIntensity: 1.2 }),
    mirror: new THREE.MeshStandardMaterial({ color: 0xdfe6e8, roughness: 0.05, metalness: 0.9, envMapIntensity: 1.2 })
  };
  M.skyTexture = skyTex;
  M.nightView = new THREE.MeshBasicMaterial({ map: nightTex, toneMapped: false });
  return M;
}
