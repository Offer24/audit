import * as THREE from './three.module.min.js';
/* Villa Sukoon — architecture, lighting and scene assembly */

import { buildFurniture } from './furniture.js?v=48';

const WALL_T = 0.16;

export function buildVilla(THREE, M, opts = {
}) {
  let glowTex = null;
  const glow = (x, y, z, s = 0.9, o = 0.5) => {
    if (true) return;
    if (!glowTex) {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const g2 = c.getContext('2d');
      const rg = g2.createRadialGradient(64, 64, 0, 64, 64, 64);
      rg.addColorStop(0, 'rgba(255,226,180,0.85)');
      rg.addColorStop(0.35, 'rgba(255,190,120,0.32)');
      rg.addColorStop(1, 'rgba(255,170,100,0)');
      g2.fillStyle = rg; g2.fillRect(0, 0, 128, 128);
      glowTex = new THREE.CanvasTexture(c);
      glowTex.colorSpace = THREE.SRGBColorSpace;
    }
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, transparent: true, opacity: o, depthWrite: false,
      blending: THREE.AdditiveBlending, toneMapped: false
    }));
    sp.position.set(x, y, z);
    sp.scale.setScalar(s);
    add(sp);
  };


  const mobile = !!opts.mobile;
  const F = buildFurniture(THREE, M);
  const scene = new THREE.Scene();
  const colliders = [];
  const obstacles = [];
  const hotspots = [];
  const animated = [];

  /* ---------------- helpers ---------------- */
  const add = (m) => { scene.add(m); return m; };

  function box(mat, w, h, d, x, y, z, ry = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.castShadow = true; m.receiveShadow = true;
    return add(m);
  }

  function segX(x1, x2, y0, y1, z, mat) {
    if (x2 - x1 < 1e-3 || y1 - y0 < 1e-3) return;
    const m = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, y1 - y0, WALL_T), mat);
    m.position.set((x1 + x2) / 2, (y0 + y1) / 2, z);
    m.castShadow = true; m.receiveShadow = true;
    add(m);
    if (y0 < 1.2) colliders.push({ ax: x1, az: z, bx: x2, bz: z });
  }

  function segZ(z1, z2, y0, y1, x, mat) {
    if (z2 - z1 < 1e-3 || y1 - y0 < 1e-3) return;
    const m = new THREE.Mesh(new THREE.BoxGeometry(WALL_T, y1 - y0, z2 - z1), mat);
    m.position.set(x, (y0 + y1) / 2, (z1 + z2) / 2);
    m.castShadow = true; m.receiveShadow = true;
    add(m);
    if (y0 < 1.2) colliders.push({ ax: x, az: z1, bx: x, bz: z2 });
  }

  function wallX(x1, x2, z, { h = 3.4, y0 = 0, holes = [], mat = M.wall } = {}) {
    const hs = holes.slice().sort((a, b) => a.x1 - b.x1);
    let cur = x1;
    for (const o of hs) {
      if (o.x1 > cur) segX(cur, o.x1, y0, h, z, mat);
      if (o.y0 > y0) segX(o.x1, o.x2, y0, o.y0, z, mat);
      if (o.y1 < h) segX(o.x1, o.x2, o.y1, h, z, mat);
      cur = o.x2;
    }
    if (cur < x2) segX(cur, x2, y0, h, z, mat);
  }

  function wallZ(z1, z2, x, { h = 3.4, y0 = 0, holes = [], mat = M.wall } = {}) {
    const hs = holes.slice().sort((a, b) => a.z1 - b.z1);
    let cur = z1;
    for (const o of hs) {
      if (o.z1 > cur) segZ(cur, o.z1, y0, h, x, mat);
      if (o.y0 > y0) segZ(o.z1, o.z2, y0, o.y0, x, mat);
      if (o.y1 < h) segZ(o.z1, o.z2, o.y1, h, x, mat);
      cur = o.z2;
    }
    if (cur < z2) segZ(cur, z2, y0, h, x, mat);
  }

  function floorPlane(x1, x2, z1, z2, y, mat) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x2 - x1, z2 - z1), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
    m.receiveShadow = true;
    return add(m);
  }

  function ceiling(x1, x2, z1, z2, y, mat = M.ceiling) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x2 - x1, z2 - z1), mat);
    m.rotation.x = Math.PI / 2;
    m.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
    return add(m);
  }

  function glassWallX(x1, x2, z, y1, y2, mullions = true) {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(x2 - x1, y2 - y1), M.glass);
    g.position.set((x1 + x2) / 2, (y1 + y2) / 2, z);
    add(g);
    if (mullions) {
      const n = Math.max(1, Math.round((x2 - x1) / 1.55));
      for (let i = 0; i <= n; i++) {
        const x = x1 + ((x2 - x1) * i) / n;
        box(M.darkMetal, 0.05, y2 - y1, 0.07, x, (y1 + y2) / 2, z);
      }
      box(M.darkMetal, x2 - x1, 0.06, 0.07, (x1 + x2) / 2, y2, z);
      box(M.darkMetal, x2 - x1, 0.06, 0.07, (x1 + x2) / 2, y1, z);
    }
  }

  function glassWallZ(z1, z2, x, y1, y2) {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(z2 - z1, y2 - y1), M.glass);
    g.rotation.y = Math.PI / 2;
    g.position.set(x, (y1 + y2) / 2, (z1 + z2) / 2);
    add(g);
    const n = Math.max(1, Math.round((z2 - z1) / 1.55));
    for (let i = 0; i <= n; i++) {
      const z = z1 + ((z2 - z1) * i) / n;
      box(M.darkMetal, 0.07, y2 - y1, 0.05, x, (y1 + y2) / 2, z);
    }
  }

  /* ---------------- floors & ceilings ---------------- */
  floorPlane(-10, 10, -8, 8, 0, M.floor);
  // kitchen marble strip
  const marbleFloor = new THREE.Mesh(new THREE.PlaneGeometry(4, 8), M.marble);
  marbleFloor.rotation.x = -Math.PI / 2;
  marbleFloor.position.set(8, 0.006, -4);
  marbleFloor.receiveShadow = true;
  add(marbleFloor);

  ceiling(-6.2, 6.2, -0.2, 8.2, 4.62);
  ceiling(6, 10.2, -8.2, 8.2, 3.42);
  ceiling(-6.2, 6, -8.2, 0.2, 3.42);
  ceiling(-10.2, -6, 0.9, 8.2, 3.22);
  ceiling(-10.2, -6, -8.2, 1.1, 3.42);

  // bulkhead face at the ceiling step (4.62 -> 3.42) so the drop is not a floating slab
  box(M.wall, 12.44, 1.24, 0.08, 0, 4.02, 0.2);
  box(M.walnut, 12.44, 0.06, 0.12, 0, 3.42, 0.26);

  // ceiling beams in living room (warm walnut) for depth
  for (let i = 0; i < 4; i++) {
    box(M.walnut, 12, 0.14, 0.16, 0, 4.55, 0.9 + i * 2.0);
  }

  /* ---------------- exterior walls ---------------- */
  // south facade (z = 8)
  wallX(-10, -6, 8, { h: 4.62, holes: [{ x1: -9.2, x2: -6.8, y0: 0.9, y1: 2.5 }] });
  wallX(-6, 6, 8, {
    h: 4.62,
    holes: [
      { x1: -6, x2: -1.1, y0: 0.0, y1: 4.1 },
      { x1: 1.1, x2: 6, y0: 0.0, y1: 4.1 }
    ]
  });
  wallX(6, 10, 8, { h: 4.62 });
  glassWallX(-6, -1.1, 8, 0, 4.1);
  glassWallX(1.1, 6, 8, 0, 4.1);

  // east facade (x = 10)
  wallZ(-8, 8, 10, {
    h: 4.62,
    holes: [
      { z1: 1.2, z2: 6.8, y0: 0.05, y1: 3.0 },
      { z1: -6.2, z2: -2.8, y0: 1.1, y1: 2.6 }
    ]
  });
  glassWallZ(1.2, 6.8, 10, 0.05, 3.0);

  // west facade (x = -10)
  wallZ(1, 8, -10, { h: 4.62, holes: [{ z1: 3, z2: 6.6, y0: 0.5, y1: 2.7 }] });
  wallZ(-8, 1, -10, { h: 4.62 });
  glassWallZ(3, 6.6, -10, 0.5, 2.7);

  // north facade (z = -8)
  wallX(-10, 10, -8, {
    h: 4.62,
    holes: [{ x1: 6.5, x2: 9, y0: 1.4, y1: 2.6 }]
  });

  /* ---------------- interior walls ---------------- */
  // living | dining-kitchen (x = 6)
  wallZ(-8, 1.6, 6, { h: 4.62 });
  wallZ(1.6, 6.4, 6, { h: 4.62, holes: [{ z1: 1.6, z2: 6.4, y0: 0, y1: 3.05 }] });
  wallZ(6.4, 8, 6, { h: 4.62 });

  // living | gallery (z = 0)
  wallX(-6, 6, 0, { h: 4.62, holes: [{ x1: -1.5, x2: 1.5, y0: 0, y1: 3.2 }] });

  // living | bedroom (x = -6)
  wallZ(1, 8, -6, { h: 4.62, holes: [{ z1: 5.0, z2: 6.1, y0: 0, y1: 2.4 }] });
  // gallery | utility (x = -6)
  wallZ(-8, 1, -6, { h: 4.62 });
  // bedroom | utility (z = 1)
  wallX(-10, -6, 1, { h: 4.62 });

  // door reveal trim
  box(M.wall, 0.1, 2.42, 0.22, -6, 1.21, 5.55);
  box(M.wall, 0.1, 2.42, 0.22, -6, 1.21, 6.1);

  /* bedroom door, hinged open so the bed is not visible from the living room */
  const bdDoor = new THREE.Group();
  bdDoor.position.set(-6, 0, 6.1);
  const bdLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.34, 1.02), M.oak);
  bdLeaf.position.set(0, 1.19, -0.56);
  bdLeaf.castShadow = true;
  bdDoor.add(bdLeaf);
  const bdHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.16, 12), M.brass);
  bdHandle.position.set(-0.06, 1.1, -0.42);
  bdHandle.rotation.z = Math.PI / 2;
  bdDoor.add(bdHandle);
  bdDoor.rotation.y = -0.14;
  add(bdDoor);
  // casing so the doorway reads as an opening, not a panel on the wall
  box(M.wall, 0.1, 2.56, 0.13, -5.9, 1.28, 4.94);
  box(M.wall, 0.1, 2.56, 0.13, -5.9, 1.28, 6.16);
  box(M.wall, 0.1, 0.12, 1.35, -5.9, 2.5, 5.55);
  // dark reveal behind the leaf so a shadow gap reads
  box(M.darkStone, 0.03, 2.4, 1.12, -5.99, 1.2, 5.55);

  /* ---------------- pivot front door ---------------- */
  const door = new THREE.Group();
  door.position.set(-1.1, 0, 8);
  const doorLeaf = new THREE.Group();
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.0, 0.1), M.walnut);
  leaf.position.set(1.1, 1.5, 0);
  leaf.castShadow = true; leaf.receiveShadow = true;
  doorLeaf.add(leaf);
  for (let i = 0; i < 9; i++) {
    const groove = new THREE.Mesh(new THREE.BoxGeometry(0.03, 2.7, 0.02), M.darkStone);
    groove.position.set(0.35 + i * 0.19, 1.5, 0.06);
    doorLeaf.add(groove);
  }
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.1, 10), M.brass);
  handle.position.set(1.95, 1.5, 0.09);
  doorLeaf.add(handle);
  door.add(doorLeaf);
  add(door);
  // door frame
  box(M.walnut, 0.12, 3.06, 0.24, -1.16, 1.53, 8);
  box(M.walnut, 0.12, 3.06, 0.24, 1.16, 1.53, 8);
  box(M.walnut, 2.44, 0.12, 0.24, 0, 3.06, 8);

  /* ---------------- stairs in the gallery ---------------- */
  const stair = new THREE.Group();
  for (let i = 0; i < 12; i++) {
    const h = 0.2 * (i + 1);
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.34, h, 1.25), M.oak);
    s.position.set(-1.5 - i * 0.34, h / 2, -5.6);
    s.castShadow = true; s.receiveShadow = true;
    stair.add(s);
  }
  const landing = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 1.25), M.oak);
  landing.position.set(-5.3, 2.29, -5.6);
  landing.castShadow = true; landing.receiveShadow = true;
  stair.add(landing);
  // railing: slim brass posts + a continuous handrail
  for (let i = 0; i < 9; i++) {
    const st = Math.min(11, Math.round(i * 1.35));
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.95, 6), M.brass);
    post.position.set(-1.5 - st * 0.34, 0.2 * (st + 1) + 0.47, -4.98);
    stair.add(post);
  }
  // columns under the landing so the stair is carried, not floating
  for (const sx of [-5.95, -4.65]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.18, 0.12), M.wall);
    col.position.set(sx, 1.09, -5.6);
    col.castShadow = true;
    stair.add(col);
  }
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 4.6, 8), M.brass);
  rail.position.set(-3.35, 1.62, -4.98);
  rail.rotation.z = Math.PI / 2 - 0.40;
  stair.add(rail);
  add(stair);
  obstacles.push({ x1: -6, x2: -1.2, z1: -6.3, z2: -4.9 });

  /* ---------------- furniture placement ---------------- */
  function place(builder, x, z, ry = 0, y = 0) {
    const g = builder(THREE, M);
    g.position.set(x, y, z);
    g.rotation.y = ry;
    add(g);
    return g;
  }
  function anchorOf(g, yOff = 0.15) {
    const b = new THREE.Box3().setFromObject(g);
    const c = new THREE.Vector3();
    b.getCenter(c);
    return new THREE.Vector3(c.x, b.max.y + yOff, c.z);
  }
  function hotspot(id, group, yOff = 0.18, yOverride = null, xz = null) {
    const p = anchorOf(group, yOff);
    if (yOverride !== null) p.y = yOverride;
    if (xz) { p.x = xz[0]; p.z = xz[1]; }
    hotspots.push({ id, pos: p, obj: group });
  }

  const rugG = place(F.rug, -3.6, 3.1);
  const sofaG = place(F.sofa, -3.6, 4.7, Math.PI);
  hotspot('rug', rugG, 0.05);
  hotspot('sofa', sofaG, -0.22);
  sofaG.traverse((o) => { if (o.isMesh) o.receiveShadow = false; });

  const armG = place(F.armchair, -0.7, 3.2, Math.PI / 2 + 0.15);
  hotspot('armchair', armG, 0.0);

  const coffeeG = place(F.coffeeTable, -3.6, 3.0);
  hotspot('coffee-table', coffeeG, 0.06);

  const lampG = place(F.floorLamp, -5.5, 5.4, 0.5);
  glow(-5.5 + 0.62, 1.92, 5.4 + 0.3, 1.3, 0.45);
  hotspot('lamp', lampG, -0.06);

  const tvG = place(F.tvWall, -3.6, 0.22, 0);
  hotspot('tv', tvG, 0, 1.72);

  // living art + plant
  const art1 = place(F.artwork, 5.86, 3.6, -Math.PI / 2, 1.62);
  art1.scale.setScalar(0.8);
  place(F.oliveTree, 5.4, 7.3, 0, 0).scale.setScalar(0.55);
  place(F.vase, 5.0, 0.9, 0).scale.setScalar(0.9);
  place(F.oliveTree, -5.4, 0.7, 0, 0).scale.setScalar(0.58);
  obstacles.push({ x1: -5.0, x2: -2.2, z1: 4.1, z2: 5.3 });
  const curt1 = F.curtain(THREE, M, 1.7, 3.9); curt1.position.set(-3.6, 0.15, 7.8); add(curt1);
  const curt2 = F.curtain(THREE, M, 1.7, 3.9); curt2.position.set(3.6, 0.15, 7.8); add(curt2);
  const curt3 = F.curtain(THREE, M, 1.4, 3.0); curt3.position.set(9.8, 0.05, 7.8); curt3.rotation.y = Math.PI / 2; add(curt3);

  /* dining room */
  const diningG = place(F.diningSet, 8, 4.6, Math.PI / 2);
  hotspot('dining', diningG, 0, 0.96, [7.45, 3.85]);
  const chand = place(F.chandelier, 8, 4.6, 0, 3.05);
  hotspot('chandelier', chand, 0.1);
  place(F.artwork, 8.0, 7.74, Math.PI, 1.62).scale.setScalar(0.55);

  // dining: oak slat feature wall on the north side
  box(M.oak, 4.6, 3.05, 0.08, 8.0, 1.52, 7.84);
  for (let i = 0; i < 23; i++) box(M.darkStone, 0.035, 2.95, 0.02, 5.75 + i * 0.2, 1.52, 7.79);

  /* kitchen */
  const islandG = place(F.kitchenIsland, 8, -3.2, 0);
  hotspot('kitchen', islandG, 0, 1.04, [7.25, -2.65]);
  // marble splashback
  box(M.marble, 4.0, 1.35, 0.05, 8, 1.62, -7.9);
  // back counter + tall units
  box(M.walnut, 4, 0.9, 0.65, 8, 0.45, -7.55);
  box(M.marble, 4.05, 0.06, 0.68, 8, 0.93, -7.55);
  box(M.walnut, 0.7, 2.4, 0.65, 6.4, 1.2, -7.55);
  box(M.walnut, 0.7, 2.4, 0.65, 9.6, 1.2, -7.55);
  // pendants
  for (const x of [7.2, 8.8]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.9, 6), M.darkMetal);
    rod.position.set(x, 2.95, -3.2);
    add(rod);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.22, 20, 1, true), M.brass);
    shade.position.set(x, 2.42, -3.2);
    add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), M.emissiveWarm);
    bulb.position.set(x, 2.36, -3.2);
    add(bulb);
    glow(x, 2.34, -3.2, 1.0, 0.42);
  }
  obstacles.push({ x1: 6.45, x2: 9.55, z1: -3.8, z2: -2.6 });
  obstacles.push({ x1: 6, x2: 10, z1: -8, z2: -7.2 });

  /* bedroom */
  // upholstered panel behind the bed
  box(M.linen, 3.6, 2.55, 0.06, -8, 1.28, 4.02);
  for (let i = 0; i < 7; i++) box(M.fabricDeep, 0.02, 2.45, 0.02, -9.6 + i * 0.55, 1.28, 4.06);
  const bedG = place(F.bed, -8, 5.2, 0);
  hotspot('bed', bedG, 0, 0.98);
  const wardG = place(F.wardrobe, -8, 7.6, Math.PI);
  hotspot('wardrobe', wardG, 0, 2.15);
  const art2 = place(F.artwork, -9.9, 3.2, Math.PI / 2, 1.6);
  art2.scale.setScalar(0.62);
  place(F.rug, -8, 4.2).scale.set(0.85, 1, 0.8);
  place(F.vase, -6.6, 7.4, 0).scale.setScalar(0.8);
  obstacles.push({ x1: -9.1, x2: -6.9, z1: 4.1, z2: 6.3 });
  obstacles.push({ x1: -9.3, x2: -6.7, z1: 7.2, z2: 8 });

  /* gallery decor */
  place(F.oliveTree, 4.6, -2.4, 0).scale.setScalar(0.68);
  place(F.artwork, 0, -7.85, 0, 1.62).scale.setScalar(1.05);
  place(F.artwork, 2.0, -7.85, 0, 1.62).scale.setScalar(0.95);
  place(F.artwork, -2.0, -7.85, 0, 1.62).scale.setScalar(0.72);

  /* ---------------- exterior landscape ---------------- */
  const lawnTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g2 = c.getContext('2d');
    g2.fillStyle = '#2b3826'; g2.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 9000; i++) {
      const x = Math.random() * 256, y = Math.random() * 256;
      g2.fillStyle = Math.random() > 0.62 ? 'rgba(104,128,74,0.42)' : 'rgba(20,27,18,0.55)';
      g2.fillRect(x, y, 1.7, 1.7);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(16, 8);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const nightDeck = new THREE.MeshStandardMaterial({ map: lawnTex, roughness: 1, metalness: 0 });
  const poolStone = new THREE.MeshStandardMaterial({ color: 0x3d3934, roughness: 0.86, metalness: 0.01 });
  const terrace = new THREE.Mesh(new THREE.PlaneGeometry(60, 26), nightDeck);
  terrace.rotation.x = -Math.PI / 2;
  terrace.position.set(0, -0.02, 21);
  terrace.receiveShadow = true;
  add(terrace);

  // pool
  const poolDeck = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), poolStone);
  poolDeck.rotation.x = -Math.PI / 2;
  poolDeck.position.set(0, 0.01, 15);
  add(poolDeck);
  // terrace coping edge so the deck reads as designed, not cut out of the lawn
  const copingMat = new THREE.MeshStandardMaterial({ color: 0x5c564d, roughness: 0.8, metalness: 0.02 });
  const cop = (w, d, x, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), copingMat);
    m.position.set(x, 0.06, z); m.receiveShadow = true; add(m);
  };
  cop(14.4, 0.3, 0, 9.0);
  cop(14.4, 0.3, 0, 21.0);
  cop(0.3, 12.3, -7.05, 15);
  cop(0.3, 12.3, 7.05, 15);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(12, 9), M.water);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.06, 15);
  add(water);
  // pool coping
  box(M.stone, 12.6, 0.12, 0.3, 0, 0.03, 10.35);
  box(M.stone, 12.6, 0.12, 0.3, 0, 0.03, 19.65);
  box(M.stone, 0.3, 0.12, 9.3, 6.15, 0.03, 15);
  box(M.stone, 0.3, 0.12, 9.3, -6.15, 0.03, 15);

  // ---- depth layers outside every opening: near lawn -> mid treeline -> far horizon band
  const R2 = (() => { let s = 4242; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();
  const trees = [];
  for (let i = 0; i < 62; i++) {
    const a = (i / 62) * Math.PI * 2 + (R2() - 0.5) * 0.06;
    let rad = 24 + R2() * 12;
    if (Math.cos(a) > 0.2) rad += 11;        // keep the pool terrace clear
    trees.push({ a, rad, h: 4.2 + R2() * 4.6 });
  }
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2 + (R2() - 0.5) * 0.12;
    trees.push({ a, rad: 40 + R2() * 16, h: 5.0 + R2() * 5.0 });
  }
  const canopiesPer = 9;
  const canopyMesh = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.97, metalness: 0 }),
    trees.length * canopiesPer
  );
  const trunkMesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.34, 1, 1, 7),
    new THREE.MeshStandardMaterial({ color: 0x3a3128, roughness: 0.95 }),
    trees.length
  );
  const d0 = new THREE.Object3D();
  const cc = new THREE.Color();
  let ci = 0, tri = 0;
  for (const t of trees) {
    const tx = Math.cos(t.a) * t.rad, tz = Math.sin(t.a) * t.rad;
    const cr = t.h * (0.34 + R2() * 0.14);
    const cy = t.h * (0.50 + R2() * 0.07);
    d0.position.set(tx, t.h * 0.3, tz);
    d0.scale.set(0.16 + t.h * 0.012, t.h * 0.62, 0.16 + t.h * 0.012);
    d0.rotation.set(0, R2() * 3, 0);
    d0.updateMatrix();
    trunkMesh.setMatrixAt(tri++, d0.matrix);
    const tone = 0.8 + R2() * 0.5;
    for (let k = 0; k < canopiesPer; k++) {
      const ang = (k / canopiesPer) * Math.PI * 2 + R2() * 0.6;
      const rr = cr * (0.18 + R2() * 0.72);
      const br = cr * (0.40 + R2() * 0.32);
      d0.position.set(tx + Math.cos(ang) * rr, cy + (R2() - 0.45) * cr * 0.9, tz + Math.sin(ang) * rr);
      d0.scale.set(br, br * (0.78 + R2() * 0.3), br);
      d0.rotation.set(R2(), R2() * 3, R2());
      d0.updateMatrix();
      canopyMesh.setMatrixAt(ci, d0.matrix);
      cc.setHSL(0.25 + R2() * 0.05, 0.17, (0.055 + R2() * 0.045) * tone);
      canopyMesh.setColorAt(ci, cc);
      ci++;
    }
  }
  canopyMesh.instanceMatrix.needsUpdate = true;
  if (canopyMesh.instanceColor) canopyMesh.instanceColor.needsUpdate = true;
  trunkMesh.instanceMatrix.needsUpdate = true;
  canopyMesh.frustumCulled = false;
  trunkMesh.frustumCulled = false;
  add(canopyMesh);
  add(trunkMesh);

  // warm garden lights: low, scattered, tucked between the trees so they do not sit on the horizon line
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.42;
    const rad = 13 + (i % 3) * 5.5;
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), M.emissiveWarm);
    l.position.set(Math.cos(a) * rad, 0.62 + (i % 4) * 0.16, Math.sin(a) * rad);
    add(l);
  }

  // ground all around, so every window shows land and sky instead of a void
  const groundFar = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), M.duskGround);
  groundFar.rotation.x = -Math.PI / 2;
  groundFar.position.set(0, -0.06, 0);
  add(groundFar);

  // distant sea
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), M.water);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, -0.35, 120);
  add(sea);

  // far layer: horizon band with a jagged treeline, hazed into the sky
  const band = new THREE.Mesh(new THREE.CylinderGeometry(88, 88, 20, 96, 1, true), M.horizonBand);
  band.position.set(0, 4.4, 0);
  add(band);

  // sky dome
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(300, 32, 20),
    new THREE.MeshBasicMaterial({ map: M.skyTexture, side: THREE.BackSide, depthWrite: false, fog: false })
  );
  add(sky);

  // outdoor palms / shrubs (simple silhouettes)
  const shrubGeo = new THREE.IcosahedronGeometry(0.9, 0);
  for (let i = 0; i < 10; i++) {
    const a = -1 + (i / 9) * 2;
    const s = new THREE.Mesh(shrubGeo, i % 2 ? M.foliage : M.foliageLight);
    s.position.set(a * 12, 0.35, 9.2 + Math.abs(a) * 0.6);
    s.scale.set(1 + Math.abs(a), 0.8, 0.9);
    add(s);
  }
  place(F.oliveTree, -8.6, 12.4, 0, -0.02).scale.setScalar(1.3);
  place(F.oliveTree, 8.6, 12.4, 0, -0.02).scale.setScalar(1.3);
  place(F.oliveTree, 18.5, 0.5, 0, -0.02).scale.setScalar(0.7);

  /* ---------------- lighting ---------------- */
  const hemi = new THREE.HemisphereLight(0x9ab3cd, 0x4a3d31, 0.55);
  add(hemi);
  add(new THREE.AmbientLight(0x6b5c4c, 0.16));

  // low dusk sun raking in through the front glass
  const sun = new THREE.DirectionalLight(0xffb877, 1.6);
  sun.position.set(-19, 6.5, 31);
  sun.target.position.set(0, 1.4, 2);
  add(sun.target);
  if (!mobile) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const d = 44;
    sun.shadow.camera.left = -d; sun.shadow.camera.right = d;
    sun.shadow.camera.top = d; sun.shadow.camera.bottom = -d;
    sun.shadow.camera.near = 1; sun.shadow.camera.far = 80;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
  }
  add(sun);

  // ceiling downlights (emissive discs) - cheap, they read as fixtures
  const downlight = (x, z, y) => {
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.085, 14), M.emissiveWarm);
    d.rotation.x = Math.PI / 2;
    d.position.set(x, y - 0.012, z);
    add(d);
  };
  for (const x of [-4.2, -1.4, 1.4, 4.2]) for (const z of [2.2, 6.0]) downlight(x, z, 4.6);
  for (const x of [7.0, 9.0]) for (const z of [1.6, 5.6]) downlight(x, z, 3.4);
  for (const x of [7.0, 9.0]) for (const z of [-5.4, -1.4]) downlight(x, z, 3.4);
  for (const x of [-4.6, -1.2]) for (const z of [-2.4, -5.6]) downlight(x, z, 3.4);
  for (const x of [-8.6, -7.0]) downlight(x, 3.4, 3.2);

  // cove lighting washing the tall living-room walls
  const cove = (x1, x2, z, y) => {
    const fade = 0.55;
    const n = 10;
    for (let i = 0; i < n; i++) {
      const a = x1 + ((x2 - x1) * i) / n;
      const b = x1 + ((x2 - x1) * (i + 1)) / n;
      const dEnd = Math.min(a - x1, x2 - b);
      const k = Math.min(1, dEnd / fade);
      const mat = M.emissiveSoft.clone();
      mat.transparent = true;
      mat.opacity = 0.12 + 0.88 * (k * k * (3 - 2 * k));
      const m = new THREE.Mesh(new THREE.BoxGeometry(b - a, 0.02, 0.05), mat);
      m.position.set((a + b) / 2, y, z);
      add(m);
    }
  };
  cove(-5.8, 5.8, 0.22, 4.36);
  cove(-5.8, 5.8, 7.78, 4.36);

  const warm = (x, y, z, intensity, dist) => {
    const l = new THREE.PointLight(0xffbe84, intensity, dist, 2);
    l.position.set(x, y, z);
    return add(l);
  };
  warm(-2.6, 3.55, 4.2, 15, 14);
  warm(2.8, 3.55, 4.2, 13, 14);
  warm(-5.5, 1.86, 5.4, 6.5, 7);
  warm(8, 2.85, 4.6, 20, 12);
  warm(8, 2.35, -3.2, 13, 9);
  warm(-8, 2.55, 5.2, 6, 9);
  warm(-8, 2.95, 6.9, 5, 8);
  warm(-8.6, 2.95, 7.6, 3.5, 6);
  warm(0, 3.0, -4.6, 12, 13);
  warm(0, 2.7, 0.9, 7, 7);
  warm(-10.4, 3.05, 6.4, 7, 9);
  warm(-10.4, 3.0, 2.2, 5.5, 8);
  warm(-8.6, 3.05, 4.4, 4, 7);

  const bounce = new THREE.DirectionalLight(0x8fb6d8, 0.4);
  bounce.position.set(0, 3, 20);
  add(bounce);
  const fill = new THREE.DirectionalLight(0xffe0bd, 0.3);
  fill.position.set(6, 4, -6);
  add(fill);

  scene.fog = new THREE.Fog(0x6a7186, 18, 90);

  /* ---------------- dust motes ---------------- */
  const moteCount = 0;
  const moteGeo = new THREE.BufferGeometry();
  const pos = new Float32Array(moteCount * 3);
  const seeds = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 11;
    pos[i * 3 + 1] = Math.random() * 4.2 + 0.3;
    pos[i * 3 + 2] = 1 + Math.random() * 6.5;
    seeds[i] = Math.random() * Math.PI * 2;
  }
  moteGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const moteTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, 'rgba(255,236,206,1)');
    rg.addColorStop(0.45, 'rgba(255,214,160,0.45)');
    rg.addColorStop(1, 'rgba(255,214,160,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({
    map: moteTex, color: 0xffd9a8, size: 0.055, transparent: true, opacity: 0.32,
    depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
  }));
  add(motes);
  animated.push((t) => {
    const p = moteGeo.attributes.position;
    for (let i = 0; i < moteCount; i++) {
      p.setY(i, p.getY(i) + Math.sin(t * 0.35 + seeds[i]) * 0.0006);
      p.setX(i, p.getX(i) + Math.sin(t * 0.22 + seeds[i] * 1.7) * 0.0007);
    }
    p.needsUpdate = true;
  });

  return {
    scene, colliders, obstacles, hotspots, door, doorLeaf, sun, sky, motes,
    animated,
    bounds: { x1: -9.7, x2: 9.7, z1: -7.7, z2: 7.7 }
  };
}
