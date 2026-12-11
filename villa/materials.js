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
  ctx.fillStyle = '#e6ddcc'; ctx.fillRect(0, 0, size, size);
  const R = rnd(23);
  ctx.strokeStyle = 'rgba(150,132,108,0.55)';
  ctx.lineWidth = 3;
  // border
  ctx.strokeRect(size * 0.055, size * 0.055, size * 0.89, size * 0.89);
  ctx.lineWidth = 1.6;
  ctx.strokeRect(size * 0.09, size * 0.09, size * 0.82, size * 0.82);
  // diamond field
  ctx.lineWidth = 1.1;
  const n = 7, step = size * 0.82 / n;
  for (let i = -n; i <= n; i++) {
    ctx.beginPath();
    ctx.moveTo(size * 0.09 + i * step, size * 0.09);
    ctx.lineTo(size * 0.09 + i * step + size * 0.82, size * 0.91);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(size * 0.09 + i * step, size * 0.91);
    ctx.lineTo(size * 0.09 + i * step + size * 0.82, size * 0.09);
    ctx.stroke();
  }
  // fibre noise
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = `rgba(${180 + R() * 40},${168 + R() * 40},${146 + R() * 40},0.16)`;
    ctx.fillRect(R() * size, R() * size, 2, 2);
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
  const rows = 7, rh = size / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 3 + Math.floor(R() * 2);
    const cw = size / cols;
    const off = (r % 2) * cw * 0.5;
    for (let i = -1; i <= cols; i++) {
      const x = i * cw + off, y = r * rh;
      const tone = 200 + R() * 34;
      ctx.fillStyle = `rgb(${tone},${tone - 8},${tone - 22})`;
      ctx.fillRect(x + 1.5, y + 1.5, cw - 3, rh - 3);
      // stone grain
      for (let g = 0; g < 60; g++) {
        ctx.globalAlpha = 0.03 + R() * 0.07;
        ctx.fillStyle = R() > 0.5 ? '#8d8172' : '#efe8dc';
        ctx.fillRect(x + R() * cw, y + R() * rh, 2 + R() * 26, 1 + R() * 3);
      }
      ctx.globalAlpha = 1;
    }
    // joint
    ctx.fillStyle = 'rgba(120,110,98,0.55)';
    ctx.fillRect(0, r * rh, size, 2.2);
  }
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

  const floorMap = tex(woodCanvas({ size: S, planks: 6, base: '#b9905f', dark: '#7b5634', seed: 7 }), { repeat: [5, 5] });
  const floorRough = tex(woodCanvas({ size: 256, planks: 6, base: '#8a8a8a', dark: '#5a5a5a', seed: 8 }), { repeat: [5, 5], srgb: false });

  const walnutMap = tex(woodCanvas({ size: 512, planks: 3, base: '#5c3d29', dark: '#31200f', seed: 19 }), { repeat: [1, 1] });
  const oakMap = tex(woodCanvas({ size: 512, planks: 4, base: '#c19a68', dark: '#8b6238', seed: 31 }), { repeat: [1, 1] });

  const marbleMap = tex(marbleCanvas({ size: S }), { repeat: [1, 1] });
  const plasterMap = tex(noiseCanvas({ size: 512, base: '#e8e0d2', amp: 7, seed: 13 }), { repeat: [2, 2] });
  const plasterBump = tex(bumpCanvas({ size: 256, seed: 17, coarse: 0.35 }), { repeat: [3, 3], srgb: false });
  const fabricBump = tex(bumpCanvas({ size: 256, seed: 29, coarse: 0.8 }), { repeat: [6, 6], srgb: false });
  const rugMap = tex(rugCanvas({ size: 512 }), { repeat: [1, 1] });
  const artMap = tex(artCanvas(), { repeat: [1, 1] });
  const limestoneMap = tex(limestoneCanvas({ size: S }), { repeat: [2, 1] });
  const skyTex = tex(skyCanvas(), { repeat: [1, 1] });
  skyTex.mapping = THREE.EquirectangularReflectionMapping;
  skyTex.wrapS = THREE.RepeatWrapping;

  const M = {
    floor: new THREE.MeshStandardMaterial({ map: floorMap, roughnessMap: floorRough, roughness: 0.62, metalness: 0.02, envMapIntensity: 0.5 }),
    wall: new THREE.MeshStandardMaterial({ map: plasterMap, bumpMap: plasterBump, bumpScale: 0.045, roughness: 0.95, metalness: 0, color: 0xf2e9da }),
    limestone: new THREE.MeshStandardMaterial({ map: limestoneMap, roughness: 0.88, metalness: 0.02, envMapIntensity: 0.5 }),
    ceiling: new THREE.MeshStandardMaterial({ color: 0xe7e0d3, roughness: 0.98, metalness: 0 }),
    walnut: new THREE.MeshStandardMaterial({ map: walnutMap, roughness: 0.5, metalness: 0.03 }),
    oak: new THREE.MeshStandardMaterial({ map: oakMap, roughness: 0.55, metalness: 0.02 }),
    marble: new THREE.MeshStandardMaterial({ map: marbleMap, roughness: 0.28, metalness: 0.02, envMapIntensity: 0.8 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xc9a15b, roughness: 0.28, metalness: 1.0, envMapIntensity: 1.1 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: 0x2a2724, roughness: 0.4, metalness: 0.8 }),
    fabric: new THREE.MeshStandardMaterial({ color: 0xc9b79e, roughness: 0.96, metalness: 0, bumpMap: fabricBump, bumpScale: 0.012 }),
    fabricDeep: new THREE.MeshStandardMaterial({ color: 0x8d7c67, roughness: 0.95, bumpMap: fabricBump, bumpScale: 0.012 }),
    linen: new THREE.MeshStandardMaterial({ color: 0xdfd5c4, roughness: 0.94, bumpMap: fabricBump, bumpScale: 0.01 }),
    ivory: new THREE.MeshStandardMaterial({ color: 0xf0e9dc, roughness: 0.9 }),
    leather: new THREE.MeshStandardMaterial({ color: 0x4c5137, roughness: 0.55, metalness: 0.05 }),
    rug: new THREE.MeshStandardMaterial({ map: rugMap, roughness: 0.95, metalness: 0 }),
    art: new THREE.MeshStandardMaterial({ map: artMap, roughness: 0.8 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xdfeaf0, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.14,
      envMapIntensity: 1.4, side: THREE.DoubleSide, depthWrite: false
    }),
    glassDark: new THREE.MeshPhysicalMaterial({ color: 0x0d1a1c, roughness: 0.12, metalness: 0.2, transparent: true, opacity: 0.55, envMapIntensity: 1.2 }),
    water: new THREE.MeshStandardMaterial({ color: 0x16323a, roughness: 0.08, metalness: 0.55, envMapIntensity: 1.4 }),
    stone: new THREE.MeshStandardMaterial({ color: 0xbfb3a1, roughness: 0.85, metalness: 0 }),
    darkStone: new THREE.MeshStandardMaterial({ color: 0x4a443d, roughness: 0.9 }),
    foliage: new THREE.MeshStandardMaterial({ color: 0x3f5236, roughness: 0.9, flatShading: true }),
    foliageLight: new THREE.MeshStandardMaterial({ color: 0x59704a, roughness: 0.9, flatShading: true }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x5a4633, roughness: 0.9 }),
    ceramic: new THREE.MeshStandardMaterial({ color: 0xd8cbb6, roughness: 0.6 }),
    emissiveWarm: new THREE.MeshStandardMaterial({ color: 0xfff0d4, emissive: 0xffb86b, emissiveIntensity: 1.6, roughness: 0.6 }),
    emissiveSoft: new THREE.MeshStandardMaterial({ color: 0xfff4e0, emissive: 0xffc98a, emissiveIntensity: 0.9, roughness: 0.9 }),
    screen: new THREE.MeshStandardMaterial({ color: 0x08080a, roughness: 0.08, metalness: 0.4, envMapIntensity: 1.2 }),
    mirror: new THREE.MeshStandardMaterial({ color: 0xdfe6e8, roughness: 0.05, metalness: 0.9, envMapIntensity: 1.2 })
  };
  M.skyTexture = skyTex;
  return M;
}
