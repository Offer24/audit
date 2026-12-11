import * as THREE from './three.module.min.js';
/* Villa Sukoon — furniture builders (all procedural geometry) */

function rbox(THREE, w, h, d, r = 0.04, seg = 2) {
  const s = new THREE.Shape();
  const hw = w / 2, hh = h / 2;
  const w2 = hw - r, h2 = hh - r;
  s.moveTo(-w2, -hh);
  s.lineTo(w2, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -h2);
  s.lineTo(hw, h2);
  s.quadraticCurveTo(hw, hh, w2, hh);
  s.lineTo(-w2, hh);
  s.quadraticCurveTo(-hw, hh, -hw, h2);
  s.lineTo(-hw, -h2);
  s.quadraticCurveTo(-hw, -hh, -w2, -hh);
  const depth = Math.max(0.01, d - 2 * r);
  const g = new THREE.ExtrudeGeometry(s, {
    depth, bevelEnabled: true, bevelSize: r, bevelThickness: r,
    bevelSegments: seg, curveSegments: seg + 2, steps: 1
  });
  g.translate(0, 0, -depth / 2);
  g.computeVertexNormals();
  return g;
}

function mesh(THREE, geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function tag(group, id) {
  group.traverse((o) => { if (o.isMesh) o.userData.product = id; });
  return group;
}

/* ---------------- living room ---------------- */

function sofa(THREE, M) {
  const g = new THREE.Group();
  const L = 2.7, D = 0.98;
  g.add(mesh(THREE, rbox(THREE, L, 0.36, D, 0.07), M.fabric, 0, 0.33, 0));
  for (let i = -1; i <= 1; i++) {
    const c = mesh(THREE, rbox(THREE, 0.84, 0.2, 0.88, 0.08), M.fabric, i * 0.87, 0.58, 0.02);
    g.add(c);
    const bc = mesh(THREE, rbox(THREE, 0.82, 0.5, 0.2, 0.08), M.fabric, i * 0.87, 0.85, -0.36);
    bc.rotation.x = -0.1;
    g.add(bc);
  }
  g.add(mesh(THREE, rbox(THREE, L, 0.62, 0.24, 0.08), M.fabric, 0, 0.72, -0.44));
  for (const s of [-1, 1]) {
    g.add(mesh(THREE, rbox(THREE, 0.2, 0.52, D, 0.08), M.fabric, s * (L / 2 - 0.1), 0.58, 0));
  }
  const legGeo = new THREE.CylinderGeometry(0.03, 0.024, 0.2, 10);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    g.add(mesh(THREE, legGeo, M.walnut, x * (L / 2 - 0.16), 0.1, z * (D / 2 - 0.14)));
  }
  // throw cushions + a folded throw
  const p1 = mesh(THREE, rbox(THREE, 0.42, 0.42, 0.14, 0.07), M.fabricDeep, -0.62, 0.75, -0.2);
  p1.rotation.set(0.25, 0.2, 0.18); g.add(p1);
  const p2 = mesh(THREE, rbox(THREE, 0.4, 0.4, 0.14, 0.07), M.linen, 0.68, 0.74, -0.18);
  p2.rotation.set(0.22, -0.25, -0.14); g.add(p2);
  const throwB = mesh(THREE, rbox(THREE, 0.5, 0.1, 0.9, 0.05), M.fabricDeep, 1.05, 0.7, 0.02);
  throwB.rotation.z = 0.03; g.add(throwB);
  return tag(g, 'sofa');
}

function armchair(THREE, M) {
  const g = new THREE.Group();
  g.add(mesh(THREE, rbox(THREE, 0.68, 0.18, 0.66, 0.07), M.leather, 0, 0.42, 0.02));
  const back = mesh(THREE, rbox(THREE, 0.68, 0.72, 0.17, 0.08), M.leather, 0, 0.72, -0.28);
  back.rotation.x = -0.16;
  g.add(back);
  for (const s of [-1, 1]) {
    const a = mesh(THREE, rbox(THREE, 0.11, 0.17, 0.62, 0.05), M.leather, s * 0.35, 0.62, 0);
    g.add(a);
    const post = mesh(THREE, new THREE.CylinderGeometry(0.026, 0.026, 0.42, 8), M.walnut, s * 0.35, 0.4, 0.24);
    post.rotation.x = 0.12;
    g.add(post);
  }
  const legGeo = new THREE.CylinderGeometry(0.028, 0.02, 0.34, 8);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const l = mesh(THREE, legGeo, M.walnut, x * 0.28, 0.17, z * 0.26);
    l.rotation.z = x * 0.06; l.rotation.x = z * 0.05;
    g.add(l);
  }
  return tag(g, 'armchair');
}

function coffeeTable(THREE, M) {
  const g = new THREE.Group();
  g.add(mesh(THREE, new THREE.CylinderGeometry(0.62, 0.62, 0.09, 40), M.marble, 0, 0.38, 0));
  g.add(mesh(THREE, new THREE.CylinderGeometry(0.42, 0.3, 0.34, 32), M.marble, 0, 0.17, 0));
  // books + bowl
  g.add(mesh(THREE, new THREE.BoxGeometry(0.34, 0.05, 0.26), M.fabricDeep, -0.16, 0.45, 0.06));
  g.add(mesh(THREE, new THREE.BoxGeometry(0.3, 0.04, 0.23), M.ivory, -0.15, 0.49, 0.05));
  const bowl = mesh(THREE, new THREE.SphereGeometry(0.11, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.ceramic, 0.2, 0.43, -0.06);
  bowl.rotation.x = Math.PI;
  g.add(bowl);
  return tag(g, 'coffee-table');
}

function rug(THREE, M) {
  const g = new THREE.Group();
  const p = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.7), M.rug);
  p.rotation.x = -Math.PI / 2;
  p.position.y = 0.012;
  p.receiveShadow = true;
  g.add(p);
  return tag(g, 'rug');
}

function tvWall(THREE, M) {
  const g = new THREE.Group();
  // stone feature wall behind the screen
  g.add(mesh(THREE, new THREE.BoxGeometry(4.7, 4.62, 0.07), M.limestone, 0, 2.31, -0.02));
  // low console
  g.add(mesh(THREE, new THREE.BoxGeometry(2.8, 0.42, 0.44), M.walnut, 0, 0.21, 0.12));
  g.add(mesh(THREE, new THREE.BoxGeometry(2.84, 0.03, 0.46), M.marble, 0, 0.43, 0.12));
  // screen
  const frame = mesh(THREE, new THREE.BoxGeometry(1.94, 1.12, 0.05), M.darkMetal, 0, 1.72, 0);
  g.add(frame);
  g.add(mesh(THREE, new THREE.BoxGeometry(1.9, 1.08, 0.012), M.screen, 0, 1.72, 0.035));
  // decorative vase
  g.add(mesh(THREE, new THREE.CylinderGeometry(0.09, 0.13, 0.3, 18), M.ceramic, 1.0, 0.6, 0.12));
  g.add(mesh(THREE, new THREE.BoxGeometry(0.42, 0.06, 0.3), M.fabricDeep, -0.9, 0.47, 0.12));
  g.add(mesh(THREE, new THREE.BoxGeometry(0.36, 0.05, 0.26), M.ivory, -0.9, 0.52, 0.12));
  return tag(g, 'tv');
}

function floorLamp(THREE, M) {
  const g = new THREE.Group();
  g.add(mesh(THREE, new THREE.CylinderGeometry(0.19, 0.21, 0.035, 28), M.brass, 0, 0.018, 0));
  g.add(mesh(THREE, new THREE.CylinderGeometry(0.022, 0.022, 1.9, 12), M.brass, 0, 0.95, 0));
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.88, 0),
    new THREE.Vector3(0.12, 2.12, 0.06),
    new THREE.Vector3(0.44, 2.16, 0.2),
    new THREE.Vector3(0.66, 2.02, 0.3)
  ]);
  g.add(mesh(THREE, new THREE.TubeGeometry(curve, 24, 0.02, 8, false), M.brass, 0, 0, 0));
  const shade = mesh(THREE, new THREE.CylinderGeometry(0.17, 0.21, 0.24, 28, 1, false), M.emissiveSoft, 0.66, 1.92, 0.3);
  shade.material = M.emissiveSoft;
  g.add(shade);
  return tag(g, 'lamp');
}

/* ---------------- dining / kitchen ---------------- */

function diningSet(THREE, M) {
  const g = new THREE.Group();
  g.add(mesh(THREE, new THREE.BoxGeometry(2.5, 0.075, 1.02), M.oak, 0, 0.74, 0));
  g.add(mesh(THREE, new THREE.BoxGeometry(2.3, 0.1, 0.9), M.oak, 0, 0.68, 0));
  const legGeo = new THREE.CylinderGeometry(0.045, 0.032, 0.72, 12);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    g.add(mesh(THREE, legGeo, M.oak, x * 1.06, 0.36, z * 0.38));
  }
  const chair = (x, z, rot) => {
    const c = new THREE.Group();
    // seat with a slim frame under it
    c.add(mesh(THREE, rbox(THREE, 0.47, 0.07, 0.46, 0.03), M.linen, 0, 0.45, 0));
    c.add(mesh(THREE, new THREE.BoxGeometry(0.44, 0.03, 0.43), M.oak, 0, 0.41, 0));
    // backrest: separate panel with a gap, slight recline
    const b = mesh(THREE, rbox(THREE, 0.42, 0.38, 0.055, 0.025), M.linen, 0, 0.655, -0.21);
    b.rotation.x = -0.10;
    c.add(b);
    c.add(mesh(THREE, new THREE.BoxGeometry(0.045, 0.44, 0.045), M.oak, -0.19, 0.56, -0.19));
    c.add(mesh(THREE, new THREE.BoxGeometry(0.045, 0.44, 0.045), M.oak, 0.19, 0.56, -0.19));
    const lg = new THREE.CylinderGeometry(0.017, 0.011, 0.43, 8);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const l = mesh(THREE, lg, M.oak, sx * 0.19, 0.215, sz * 0.19);
      l.rotation.z = sx * 0.05; l.rotation.x = sz * 0.04;
      c.add(l);
    }
    c.position.set(x, 0, z);
    c.rotation.y = rot;
    return c;
  };
  g.add(chair(-0.62, 0.82, Math.PI), chair(0.62, 0.82, Math.PI));
  g.add(chair(-0.62, -0.82, 0), chair(0.62, -0.82, 0));
  g.add(chair(-1.5, 0, Math.PI / 2), chair(1.5, 0, -Math.PI / 2));
  // table styling
  g.add(mesh(THREE, new THREE.CylinderGeometry(0.11, 0.075, 0.26, 20), M.ceramic, 0, 0.88, 0));
  for (let i = 0; i < 5; i++) {
    const st = mesh(THREE, new THREE.CylinderGeometry(0.006, 0.004, 0.42, 4), M.foliage, 0, 1.16, 0);
    st.rotation.z = (i - 2) * 0.12; st.rotation.x = (i % 2 ? 1 : -1) * 0.08;
    g.add(st);
    const leaf = mesh(THREE, new THREE.SphereGeometry(0.035, 8, 6), M.foliageLight, (i - 2) * 0.05, 1.36 + (i % 3) * 0.03, (i % 2 ? 0.03 : -0.03));
    leaf.scale.set(1, 1.6, 1);
    g.add(leaf);
  }
  return tag(g, 'dining');
}

function chandelier(THREE, M) {
  const g = new THREE.Group();
  g.add(mesh(THREE, new THREE.CylinderGeometry(0.022, 0.022, 1.5, 10).rotateZ(Math.PI / 2), M.brass, 0, 0, 0));
  for (const x of [-0.6, 0.6]) {
    g.add(mesh(THREE, new THREE.CylinderGeometry(0.008, 0.008, 0.62, 6), M.brass, x, 0.31, 0));
  }
  for (let i = -2; i <= 2; i++) {
    const s = mesh(THREE, new THREE.SphereGeometry(0.115, 20, 14), M.emissiveWarm, i * 0.34, -0.16, 0);
    g.add(s);
  }
  return tag(g, 'chandelier');
}

function kitchenIsland(THREE, M) {
  const g = new THREE.Group();
  g.add(mesh(THREE, new THREE.BoxGeometry(3.0, 0.06, 1.12), M.marble, 0, 0.92, 0));
  for (const s of [-1, 1]) {
    g.add(mesh(THREE, new THREE.BoxGeometry(0.06, 0.92, 1.12), M.marble, s * 1.47, 0.46, 0));
  }
  g.add(mesh(THREE, new THREE.BoxGeometry(2.86, 0.86, 1.0), M.walnut, 0, 0.45, 0));
  // drawer lines
  for (let i = -1; i <= 1; i++) {
    g.add(mesh(THREE, new THREE.BoxGeometry(0.9, 0.02, 0.02), M.darkMetal, i * 0.95, 0.3, 0.51));
  }
  // sink + tap
  g.add(mesh(THREE, new THREE.BoxGeometry(0.6, 0.02, 0.4), M.darkMetal, -0.7, 0.95, 0));
  g.add(mesh(THREE, new THREE.CylinderGeometry(0.016, 0.016, 0.34, 10), M.brass, -0.7, 1.11, -0.14));
  g.add(mesh(THREE, new THREE.TorusGeometry(0.09, 0.014, 8, 16, Math.PI), M.brass, -0.7, 1.28, -0.14));
  // bowls
  g.add(mesh(THREE, new THREE.CylinderGeometry(0.14, 0.1, 0.08, 20), M.ceramic, 0.5, 0.99, 0.1));
  // stools
  for (let i = -1; i <= 1; i++) {
    const st = new THREE.Group();
    st.add(mesh(THREE, new THREE.CylinderGeometry(0.19, 0.19, 0.07, 20), M.leather, 0, 0.66, 0));
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.6;
      const l = mesh(THREE, new THREE.CylinderGeometry(0.015, 0.015, 0.66, 6), M.darkMetal, Math.cos(a) * 0.13, 0.33, Math.sin(a) * 0.13);
      l.rotation.z = -Math.cos(a) * 0.1;
      l.rotation.x = Math.sin(a) * 0.1;
      st.add(l);
    }
    st.position.set(i * 0.95, 0, 0.95);
    g.add(st);
  }
  return tag(g, 'kitchen');
}

/* ---------------- bedroom ---------------- */

function bed(THREE, M) {
  const g = new THREE.Group();
  g.add(mesh(THREE, new THREE.BoxGeometry(2.0, 0.32, 2.12), M.ivory, 0, 0.17, 0));
  g.add(mesh(THREE, rbox(THREE, 1.92, 0.26, 2.02, 0.06), M.linen, 0, 0.44, 0));
  // duvet with a folded top edge and a soft overhang
  g.add(mesh(THREE, rbox(THREE, 2.16, 0.2, 1.72, 0.08), M.linen, 0, 0.6, 0.22));
  g.add(mesh(THREE, rbox(THREE, 2.18, 0.1, 0.46, 0.05), M.ivory, 0, 0.72, -0.42));
  g.add(mesh(THREE, rbox(THREE, 2.1, 0.34, 0.12, 0.04), M.linen, 0, 0.44, 1.04));
  g.add(mesh(THREE, rbox(THREE, 0.12, 0.36, 1.7, 0.04), M.linen, -1.02, 0.42, 0.24));
  g.add(mesh(THREE, rbox(THREE, 0.12, 0.36, 1.7, 0.04), M.linen, 1.02, 0.42, 0.24));
  g.add(mesh(THREE, rbox(THREE, 2.04, 0.08, 0.3, 0.03), M.fabricDeep, 0, 0.73, 0.12));
  for (const s of [-1, 1]) {
    const p = mesh(THREE, rbox(THREE, 0.62, 0.17, 0.42, 0.07), M.ivory, s * 0.44, 0.62, -0.78);
    p.rotation.x = 0.12;
    g.add(p);
  }
  // bolster across the foot of the pillows
  const bol = mesh(THREE, new THREE.CylinderGeometry(0.13, 0.13, 1.5, 18), M.linen, 0, 0.73, -0.5);
  bol.rotation.z = Math.PI / 2;
  g.add(bol);
  // headboard with horizontal grain
  const hbMat = M.oak.clone();
  hbMat.map = M.oak.map.clone();
  hbMat.map.wrapS = hbMat.map.wrapT = THREE.RepeatWrapping;
  hbMat.map.repeat.set(1.6, 1);
  hbMat.map.needsUpdate = true;
  hbMat.color.setHex(0xa98a63);
  g.add(mesh(THREE, new THREE.BoxGeometry(2.12, 1.24, 0.12), hbMat, 0, 0.8, -1.1));
  // side table
  g.add(mesh(THREE, new THREE.CylinderGeometry(0.24, 0.24, 0.04, 24), M.walnut, 1.32, 0.5, -0.72));
  g.add(mesh(THREE, new THREE.CylinderGeometry(0.03, 0.03, 0.5, 10), M.walnut, 1.32, 0.25, -0.72));
  return tag(g, 'bed');
}

function wardrobe(THREE, M) {
  const g = new THREE.Group();
  g.add(mesh(THREE, new THREE.BoxGeometry(2.4, 2.5, 0.62), M.walnut, 0, 1.25, 0));
  // fluted doors
  const flute = new THREE.BoxGeometry(0.055, 2.36, 0.035);
  const inst = new THREE.InstancedMesh(flute, M.walnut, 40);
  inst.castShadow = true; inst.receiveShadow = true;
  const m4 = new THREE.Matrix4();
  let n = 0;
  for (const door of [-1, 1]) {
    for (let i = 0; i < 20; i++) {
      const x = door * 0.03 + door * (0.06 + i * 0.056);
      m4.makeTranslation(x, 1.25, 0.32);
      inst.setMatrixAt(n++, m4);
    }
  }
  inst.instanceMatrix.needsUpdate = true;
  inst.userData.product = 'wardrobe';
  g.add(inst);
  for (const s of [-1, 1]) {
    g.add(mesh(THREE, new THREE.CylinderGeometry(0.012, 0.012, 0.5, 8), M.brass, s * 0.06, 1.25, 0.35));
  }
  return tag(g, 'wardrobe');
}

function artwork(THREE, M, w = 1.9, h = 1.3) {
  const g = new THREE.Group();
  g.add(mesh(THREE, new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.05), M.oak, 0, 0, 0));
  g.add(mesh(THREE, new THREE.PlaneGeometry(w, h), M.art, 0, 0, 0.032));
  return tag(g, 'art');
}

/* ---------------- decor (non-product) ---------------- */

function oliveTree(THREE, M, scale = 1) {
  const g = new THREE.Group();
  g.add(mesh(THREE, new THREE.CylinderGeometry(0.24, 0.3, 0.5, 20), M.ceramic, 0, 0.25, 0));
  const trunk = mesh(THREE, new THREE.CylinderGeometry(0.05, 0.08, 1.0, 8), M.trunk, 0, 0.9, 0);
  trunk.rotation.z = 0.06;
  g.add(trunk);
  const R = (i) => Math.sin(i * 12.9898) * 0.5;
  for (let i = 0; i < 16; i++) {
    const r = 0.15 + Math.abs(R(i)) * 0.14;
    const f = mesh(THREE, new THREE.IcosahedronGeometry(r, 1), i % 3 === 0 ? M.foliageLight : M.foliage,
      R(i + 3) * 0.62, 1.22 + Math.abs(R(i + 1)) * 0.95, R(i + 5) * 0.52);
    f.rotation.set(i, i * 2, i * 0.6);
    f.scale.set(1, 0.82, 1);
    g.add(f);
  }
  g.scale.setScalar(scale);
  return g;
}

function vase(THREE, M, h = 0.42) {
  const g = new THREE.Group();
  g.add(mesh(THREE, new THREE.CylinderGeometry(0.1, 0.14, h, 20), M.ceramic, 0, h / 2, 0));
  for (let i = 0; i < 5; i++) {
    const s = mesh(THREE, new THREE.CylinderGeometry(0.006, 0.004, 0.5, 4), M.foliage, 0, h + 0.24, 0);
    s.rotation.z = (i - 2) * 0.14;
    s.rotation.x = (i % 2) * 0.1;
    g.add(s);
  }
  return g;
}

function curtain(THREE, M, w, h) {
  const g = new THREE.Group();
  const geo = new THREE.PlaneGeometry(w, h, 24, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setZ(i, Math.sin(x * 9.5) * 0.045);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xefe7d8, roughness: 1, side: THREE.DoubleSide }));
  m.position.y = h / 2;
  g.add(m);
  return g;
}

export function buildFurniture(THREE, M) {
  return { sofa, armchair, coffeeTable, rug, tvWall, floorLamp, diningSet, chandelier, kitchenIsland, bed, wardrobe, artwork, oliveTree, vase, curtain };
}
