import * as THREE from 'three';
import { Builder, box, cyl, ball, lathe, std } from './geo.js';
import { stoneTexture, idolTexture } from './textures.js';

let M;
function materials() {
  if (M) return M;
  M = {
    stone: std('#ffffff', { map: stoneTexture('#dcc4a0') }),
    dark: std('#ffffff', { map: stoneTexture('#a98a69', 3, 1) }),
    red: std('#ffffff', { map: stoneTexture('#b9432a') }),
    saffron: std('#ffffff', { map: stoneTexture('#d8862c') }),
    gold: std('#ffc53d', { metalness: 0.95, roughness: 0.24 }),
    brass: std('#c9962f', { metalness: 0.9, roughness: 0.35 }),
    marigold: std('#ff9a0a', { emissive: '#5a2500' }),
    leaf: std('#2f7d32'),
    flame: std('#ffd27a', { emissive: '#ff7a00', emissiveIntensity: 4 }),
    inner: std('#2a0d06')
  };
  return M;
}

export function kalash(b, x, y, z, s) {
  b.add(lathe([[0, 0], [0.45, 0.02], [0.3, 0.18], [0.62, 0.55], [0.55, 0.85], [0.2, 1], [0.34, 1.14], [0.12, 1.3], [0.16, 1.55], [0, 1.85]]), materials().gold, x, y, z, 0, 0, 0, s);
}

// Curvilinear Nagara shikhara: stacked, rotated square courses crowned by amalaka + kalash
function shikhara(b, x, y, z, w, h, mat) {
  const n = 14, step = h / n;
  for (let i = 0; i < n; i++) {
    const t = i / n, s = w * (1 - Math.pow(t, 1.9) * 0.72);
    b.add(box(s, step * 0.82, s), mat, x, y + step * i + step * 0.41, z);
    b.add(box(s * 0.76, step * 0.8, s * 0.76), mat, x, y + step * i + step * 0.4, z, 0, Math.PI / 4);
    b.add(box(s * 1.06, step * 0.18, s * 1.06), materials().dark, x, y + step * i + step * 0.9, z);
  }
  const top = y + h;
  b.add(cyl(w * 0.14, w * 0.17, w * 0.1), materials().stone, x, top + w * 0.03, z);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    b.add(ball(w * 0.065, 8), materials().saffron, x + Math.cos(a) * w * 0.2, top + w * 0.11, z + Math.sin(a) * w * 0.2, 0, 0, 0, 1, 0.8, 1);
  }
  b.add(cyl(w * 0.2, w * 0.2, w * 0.09), materials().saffron, x, top + w * 0.11, z);
  kalash(b, x, top + w * 0.16, z, w * 0.2);
  return top + w * 0.5;
}

function pillar(b, x, z, y0, h) {
  const m = materials();
  b.add(box(0.85, 0.35, 0.85), m.dark, x, y0 + 0.17, z);
  b.add(lathe([[0.36, 0], [0.38, 0.12], [0.26, 0.22], [0.27, 0.45], [0.33, 0.52], [0.23, 0.6], [0.22, 0.82], [0.3, 0.86], [0.21, 0.9], [0.34, 1]], 10), m.stone, x, y0 + 0.3, z, 0, 0, 0, 1, h - 0.75, 1);
  b.add(box(0.75, 0.2, 0.75), m.dark, x, y0 + h - 0.35, z);
  b.add(box(1.15, 0.22, 0.5), m.stone, x, y0 + h - 0.14, z);
}

export function diya(b, x, y, z, s = 1) {
  b.add(lathe([[0, 0], [0.1, 0.02], [0.2, 0.12], [0.17, 0.14]], 8), materials().brass, x, y, z, 0, 0, 0, s);
  b.add(cyl(0, 0.055, 0.22, 6), materials().flame, x, y + 0.23 * s, z, 0, 0, 0, s);
}

export function createBell(s = 1) {
  const m = materials(), pivot = new THREE.Group(), b = new Builder();
  b.add(cyl(0.025, 0.025, 0.8, 6), m.brass, 0, -0.4, 0);
  b.add(lathe([[0.5, -1.62], [0.44, -1.55], [0.34, -1.4], [0.29, -1.05], [0.2, -0.88], [0, -0.82]], 18), m.gold);
  b.add(lathe([[0.45, -1.62], [0.28, -1.38], [0.22, -1.02], [0, -0.92]], 18), m.brass);
  b.add(ball(0.1, 8), m.brass, 0, -1.65, 0);
  pivot.add(b.build(false));
  pivot.scale.setScalar(s);
  return pivot;
}

// Saffron dhwaja that ripples in the wind
export function createFlag(w, h) {
  const geo = new THREE.PlaneGeometry(w, h, 12, 4);
  geo.translate(w / 2, 0, 0);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (1 - (p.getX(i) / w) * 0.85));
  geo.userData.base = p.array.slice();
  const mesh = new THREE.Mesh(geo, std('#ff5a00', { side: THREE.DoubleSide, emissive: '#4a1500' }));
  mesh.userData.w = w;
  return mesh;
}
export function waveFlag(f, t) {
  const p = f.geometry.attributes.position, base = f.geometry.userData.base, w = f.userData.w;
  for (let i = 0; i < p.count; i++) {
    const x = base[i * 3];
    p.setZ(i, Math.sin(x * 3.2 - t * 6) * 0.22 * (x / w));
  }
  p.needsUpdate = true;
  f.geometry.computeVertexNormals();
}

/** Temple faces +Z. `s` scales the whole shrine. */
export function createTemple({ idol, s = 1, grand = false }) {
  const m = materials(), b = new Builder(), g = new THREE.Group();
  const body = grand ? m.red : m.stone, spire = grand ? m.red : m.saffron;
  b.add(box(12.2, grand ? 12 : 4, 13), m.dark, 0, -(grand ? 6 : 2) + 0.1, 0);
  // moulded plinth
  b.add(box(12.2, 0.45, 13), m.dark, 0, 0.22, 0);
  b.add(box(11.4, 0.25, 12.2), m.stone, 0, 0.57, 0);
  b.add(box(10.2, 0.8, 10.8), body, 0, 1.1, 0);
  b.add(box(10.8, 0.15, 11.4), m.stone, 0, 1.57, 0);
  for (let i = 0; i < 5; i++) b.add(box(3.8, 0.33 * (i + 1), 0.5), m.stone, 0, 0.165 * (i + 1), 7.75 - i * 0.55);
  for (const x of [-2.15, 2.15]) b.add(box(0.45, 1.4, 2.8), m.dark, x, 0.75, 6.4);

  // sanctum: three walls + door frame, open toward the devotee
  b.add(box(6, 4.4, 0.5), body, 0, 3.85, -3.8);
  for (const x of [-2.75, 2.75]) {
    b.add(box(0.5, 4.4, 4.8), body, x, 3.85, -1.4);
    b.add(box(1.7, 4.4, 0.45), body, x * 0.77, 3.85, 1);
    b.add(box(0.28, 3.5, 0.3), m.gold, x * 0.5, 3.4, 1.25);
    for (const z of [-3, -1.2, 0.3]) b.add(box(0.35, 2.4, 0.9), m.dark, x * 1.09, 3.6, z);
    for (const z of [-3, -1.2, 0.3]) b.add(cyl(0, 0.55, 0.8, 4), m.stone, x * 1.1, 5.2, z, 0, Math.PI / 4);
  }
  b.add(box(3.1, 0.3, 0.3), m.gold, 0, 5.2, 1.25);
  b.add(box(2.6, 0.85, 0.45), body, 0, 5.62, 1);
  b.add(box(5.4, 4.3, 0.1), m.inner, 0, 3.8, -3.5);
  b.add(box(6.6, 0.5, 6.2), m.dark, 0, 6.25, -1.4);

  // marigold toran + mango leaves over the door
  for (let i = 0; i <= 22; i++) {
    const t = i / 22, x = -1.45 + 2.9 * t, y = 5.0 - Math.sin(t * Math.PI * 3) ** 2 * 0.28;
    b.add(ball(0.13, 7), m.marigold, x, y, 1.45);
    if (i % 2) b.add(cyl(0.11, 0, 0.42, 4), m.leaf, x, y - 0.3, 1.45, 0, 0, 0, 1, 1, 0.3);
  }

  // open mandap
  for (const x of [-3.9, -1.75, 1.75, 3.9]) for (const z of [2.4, 4.7]) pillar(b, x, z, 1.65, 4.4);
  b.add(box(9, 0.3, 3.6), m.stone, 0, 6.17, 3.55);
  b.add(box(9.5, 0.14, 4.1), m.dark, 0, 6.38, 3.55);
  // tiered pyramidal roof (samvarana)
  for (let i = 0; i < 6; i++) {
    const k = 1 - i * 0.15;
    b.add(box(7.6 * k, 0.3, 3.8 * k), i % 2 ? m.stone : spire, 0, 6.6 + i * 0.32, 3.4);
    for (let x = -3; x <= 3; x += 1.5) b.add(cyl(0, 0.2, 0.34, 4), m.stone, x * k, 6.9 + i * 0.32, 3.4 + 1.75 * k);
  }
  kalash(b, 0, 8.5, 3.4, 0.55);

  // main spire with subsidiary spires
  const h = grand ? 9 : 7;
  const top = shikhara(b, 0, 6.45, -1.5, 5.2, h, spire);
  for (const [x, z] of [[-2.5, -1.5], [2.5, -1.5], [0, -3.9], [0, 0.6]]) shikhara(b, x, 6.45, z, 1.7, h * 0.45, m.stone);

  for (const x of [-4.6, 4.6]) {
    // deepmala lamp towers
    b.add(cyl(0.2, 0.36, 3.2, 8), m.dark, x, 3.2, 5.6);
    for (let i = 0; i < 4; i++) {
      const y = 2.3 + i * 0.7;
      b.add(cyl(0.6 - i * 0.08, 0.6 - i * 0.08, 0.08), m.stone, x, y, 5.6);
      for (let k = 0; k < 6; k++) diya(b, x + Math.cos(k) * (0.5 - i * 0.08), y + 0.06, 5.6 + Math.sin(k) * (0.5 - i * 0.08), 0.55);
    }
  }
  for (const x of [-1.1, -0.55, 0.55, 1.1]) diya(b, x, 1.65, 1.6);
  if (idol === 'shiva') { // Nandi facing the Shivling
    b.add(ball(0.6), m.dark, 0, 2.25, 3.6, 0, 0, 0, 0.9, 0.85, 1.35);
    b.add(ball(0.34), m.dark, 0, 2.85, 2.95, 0, 0, 0, 0.9, 1, 1.1);
    for (const x of [-0.2, 0.2]) b.add(cyl(0, 0.07, 0.3, 6), m.brass, x, 3.2, 2.95, 0, 0, -x);
  }
  // pedestal
  b.add(box(2.6, 0.8, 1), m.brass, 0, 2.05, -2.5);
  g.add(b.build());

  const img = idolTexture(idol);
  const murti = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.75), new THREE.MeshBasicMaterial({ map: img, color: '#dddddd' }));
  murti.position.set(0, 3.85, -2.3);
  g.add(murti);

  const bell = createBell(grand ? 1.15 : 0.95);
  bell.position.set(0, 6.02, 3.55);
  g.add(bell);

  const pole = new THREE.Mesh(cyl(0.07, 0.09, 4, 6), m.gold);
  pole.position.set(0, top + 1.6, -1.5);
  const flag = createFlag(grand ? 5 : 3.2, grand ? 2 : 1.4);
  flag.position.set(0, top + 2.8, -1.5);
  g.add(pole, flag);

  g.scale.setScalar(s);
  return { group: g, bell, flags: [flag], lightAt: new THREE.Vector3(0, 4.6, 2.4) };
}
