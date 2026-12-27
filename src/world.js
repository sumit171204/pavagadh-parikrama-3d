import * as THREE from 'three';
import { Water } from 'three/addons/objects/Water.js';
import { STOPS, TRAIL_RADIUS, getStopWorldPos } from './data.js';
import { buildTerrain, getTerrainHeight, LAKES, STAIR_ANGLE, ROPE_ANGLE } from './terrain.js';
import { buildNature } from './nature.js';
import { createTemple, createFlag, waveFlag, diya, kalash } from './temples.js';
import { createPilgrimCharacter, walkPose } from './people.js';
import { Builder, box, cyl, ball, lathe, std } from './geo.js';
import { stoneTexture, softDot } from './textures.js';

export { getTerrainHeight, createPilgrimCharacter, walkPose };

export const IDOL = {
  'vagheshwari-start': 'devi', 'taplalav-hanuman': 'hanuman', 'chhatardivav-shiv': 'shiva', 'kot-kali': 'devi',
  'siddhnath-shiv': 'shiva', 'kedareshwar-shiv': 'shiva', 'gupteshwar-shiv': 'shiva', 'khuneshwar-shiv': 'shiva', 'mahakali-summit': 'devi', 'vagheshwari-finish': 'devi'
};
const templeScale = (s) => (s.isSummit ? 1.45 : 1);
/** Unit vector pointing out of the shrine's front door. The summit shrine faces its stairway. */
export function facing(stop) {
  const d = stop.isSummit ? 1 : -1;
  return { x: Math.cos(stop.angle) * d, z: Math.sin(stop.angle) * d };
}
const temples = STOPS.filter((s) => s.type === 'temple' && s.id !== 'vagheshwari-finish')
  .map((s) => ({ s, ...getStopWorldPos(s), f: facing(s), k: templeScale(s), y: getTerrainHeight(getStopWorldPos(s).x, getStopWorldPos(s).z) }));

function local(t, x, z) {
  const dx = x - t.x, dz = z - t.z;
  return { fwd: (dx * t.f.x + dz * t.f.z) / t.k, side: (dx * t.f.z - dz * t.f.x) / t.k };
}
export function getWalkHeight(x, z) {
  let y = getTerrainHeight(x, z);
  for (const t of temples) {
    const { fwd, side } = local(t, x, z), a = Math.abs(side);
    if (Math.abs(fwd) <= 5.6 && a <= 5.3) y = Math.max(y, t.y + 1.65 * t.k);
    else if (fwd > 5.4 && fwd < 8 && a <= 2) y = Math.max(y, t.y + Math.min(1, (8 - fwd) / 2.4) * 1.65 * t.k);
  }
  return y;
}
/** Keeps the walker out of sanctum walls and pillars. */
export function collide(x, z) {
  for (const t of temples) {
    let { fwd, side } = local(t, x, z);
    if (fwd > -4.6 && fwd < 1.5 && Math.abs(side) < 3.4) {
      const pushF = fwd > -1.5 ? 1.5 - fwd : -4.6 - fwd, pushS = Math.sign(side || 1) * 3.4 - side;
      if (Math.abs(pushF) < Math.abs(pushS)) fwd += pushF; else side += pushS;
      x = t.x + (fwd * t.f.x + side * t.f.z) * t.k; z = t.z + (fwd * t.f.z - side * t.f.x) * t.k;
    }
  }
  return { x, z };
}

const COLORS = ['#e65100', '#f7f2e8', '#e8a838', '#9b2c2c', '#d81b60', '#2e7d32', '#1565c0', '#8e24aa', '#f4511e', '#00897b'];
const SKINS = ['#c6865c', '#b8764c', '#a8643e', '#d1946b'];
const villager = (i, extra = {}) => {
  const isWoman = i % 3 === 0;
  return createPilgrimCharacter({
    kurtaColor: COLORS[i % COLORS.length], bottomColor: isWoman ? COLORS[(i + 3) % COLORS.length] : '#efe6d6',
    skinColor: SKINS[i % 4], isWoman, turbanColor: !isWoman && i % 4 < 2 ? COLORS[(i * 3) % COLORS.length] : null,
    shawlColor: !isWoman && i % 5 === 0 ? '#ff6b00' : null, ...extra
  });
};

export function buildWorld(scene, high) {
  const flags = [], pilgrims = [], devotees = [], animals = [], lights = [], stopObjs = new Map(), updates = [];
  buildTerrain(scene, high);
  const nature = buildNature(scene, high);
  const stone = std('#ffffff', { map: stoneTexture('#b59c7e', 2, 1) });
  const wood = std('#6e4a2c'), steel = std('#cfd6de', { metalness: 0.85, roughness: 0.25 });

  // ---- lakes ----
  const normals = new THREE.TextureLoader().load('assets/tex/waternormals.jpg', (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; });
  normals.wrapS = normals.wrapT = THREE.RepeatWrapping;
  const waters = [];
  for (const l of LAKES) {
    const geo = new THREE.CircleGeometry(l.size + 1, 48);
    let w;
    if (high) {
      w = new Water(geo, { textureWidth: 512, textureHeight: 512, waterNormals: normals, sunDirection: new THREE.Vector3(0.5, 0.8, 0.2),
        sunColor: 0xffffff, waterColor: 0x123c3a, distortionScale: 1.6, fog: true });
      w.material.uniforms.size.value = 4;
      waters.push(w);
    } else {
      w = new THREE.Mesh(geo, std('#2b6f7d', { roughness: 0.08, metalness: 0.3, normalMap: normals, normalScale: new THREE.Vector2(0.4, 0.4) }));
    }
    w.rotation.x = -Math.PI / 2; w.position.set(l.x, -0.35, l.z);
    scene.add(w);
    const b = new Builder(); // stone ghat steps
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      for (let k = 0; k < 2; k++) b.add(box(0.7, 0.45, (l.size + 1.2) * 0.165), stone, l.x + Math.cos(a) * (l.size + 0.9 + k * 0.65), -0.3 + k * 0.28, l.z + Math.sin(a) * (l.size + 0.9 + k * 0.65), 0, -a, 0);
    }
    scene.add(b.build(false));
  }

  // ---- summit stairway with railings ----
  {
    const b = new Builder(), c = Math.cos(STAIR_ANGLE), s = Math.sin(STAIR_ANGLE);
    let prev = null;
    for (let r = TRAIL_RADIUS - 7; r > 57; r -= 0.7) {
      const y = getTerrainHeight(c * r, s * r);
      b.add(box(1.1, 3.4, 4.4), stone, c * r, y - 1.6, s * r, 0, -STAIR_ANGLE);
      for (const side of [-2.4, 2.4]) {
        const x = c * r - s * side, z = s * r + c * side;
        if (Math.round(r * 10) % 21 < 7) b.add(cyl(0.07, 0.07, 1.2, 6), steel, x, y + 0.6, z);
        if (prev) b.add(cyl(0.045, 0.045, Math.hypot(0.7, y - prev), 5), steel, x + c * 0.35, (y + prev) / 2 + 1.15, z + s * 0.35, 0, -STAIR_ANGLE, -Math.atan2(0.7, y - prev));
      }
      prev = y;
    }
    scene.add(b.build(false));
  }

  // ---- ropeway ----
  const metal = std('#5c646c', { metalness: 0.7, roughness: 0.4 });
  const points = [];
  {
    const b = new Builder();
    for (let i = 0; i < 6; i++) {
      const r = THREE.MathUtils.lerp(TRAIL_RADIUS - 14, 40, i / 5), x = Math.cos(ROPE_ANGLE) * r, z = Math.sin(ROPE_ANGLE) * r;
      const y = getTerrainHeight(x, z);
      for (const d of [-0.7, 0.7]) b.add(cyl(0.16, 0.24, 9.6, 6), metal, x + d * 0.8, y + 4.6, z - d * 0.6, d * 0.08, 0, d * 0.1);
      b.add(box(4, 0.4, 0.4), metal, x, y + 9.3, z, 0, -ROPE_ANGLE);
      points.push(new THREE.Vector3(x, y + 9.3, z));
    }
    scene.add(b.build(false));
  }
  const ropeCurve = new THREE.CatmullRomCurve3(points);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(ropeCurve, 80, 0.07, 5), std('#1c1c1c')));
  const cars = [0, 0.33, 0.66].map((t, i) => {
    const b = new Builder(), paint = std(['#e8590c', '#f1c40f', '#c0392b'][i], { roughness: 0.3, metalness: 0.3 });
    b.add(cyl(0.07, 0.07, 1.4, 6), metal, 0, -0.7, 0);
    b.add(cyl(1.2, 1.35, 0.3, 8), paint, 0, -1.5, 0);
    b.add(cyl(1.25, 1.1, 0.8, 8), paint, 0, -2.95, 0);
    b.add(cyl(1.15, 1.15, 1, 8), std('#8fd3f4', { transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0.5 }), 0, -2.1, 0);
    const car = b.build(); scene.add(car);
    return { car, t, dir: 1 };
  });

  // ---- camps ----
  function camp() {
    const g = new THREE.Group(), b = new Builder();
    const cloth = ['#ff8f00', '#f8f4ea', '#2e7d32'].map((c) => std(c, { side: THREE.DoubleSide }));
    for (let i = 0; i < 12; i++) for (const d of [-1, 1]) {
      b.add(box(1.04, 0.08, 4.5), cloth[i % 3], -5.72 + i * 1.04, 4.45, d * 2.15, d * 0.22);
      b.add(cyl(0.52, 0, 0.55, 3), cloth[i % 3], -5.72 + i * 1.04, 3.7, d * 4.35, 0, 0, 0, 1, 1, 0.1);
    }
    for (const x of [-5.9, 0, 5.9]) for (const z of [-4.1, 4.1]) b.add(cyl(0.11, 0.13, 4, 8), wood, x, 2, z);
    b.add(box(8, 1, 1.4), std('#c62828'), 0, 0.5, 1.6); b.add(box(8.3, 0.1, 1.7), wood, 0, 1.05, 1.6);
    const clay = std('#a94f2d', { roughness: 0.95 });
    for (let i = 0; i < 3; i++) b.add(lathe([[0, 0], [0.3, 0.04], [0.46, 0.35], [0.36, 0.62], [0.16, 0.72], [0.2, 0.84]]), clay, -3.4 + i * 1.05, 1.1, 1.6);
    for (let i = 0; i < 3; i++) { b.add(cyl(0.45, 0.38, 0.6), steel, 0.4 + i * 1.2, 1.4, 1.6); b.add(cyl(0.47, 0.47, 0.07), steel, 0.4 + i * 1.2, 1.74, 1.6); }
    for (let i = 0; i < 8; i++) b.add(cyl(0.09, 0.07, 0.2, 8), steel, -3 + i * 0.3, 1.2, 2.15);
    for (const x of [-2.8, 2.8]) b.add(box(4.2, 0.05, 2), std('#9c3b23'), x, 0.04, -2);
    for (let i = 0; i < 6; i++) b.add(ball(0.4, 8), std('#d9c28f'), -5 + (i % 3) * 0.7, 0.3 + Math.floor(i / 3) * 0.45, -3.4, 0, 0, 0, 1, 0.7, 1);
    for (let i = -5; i <= 5; i++) b.add(ball(0.09, 6), std('#fff3c4', { emissive: '#ffc54d', emissiveIntensity: 3 }), i * 1.1, 3.75 - Math.cos(i * 0.9) * 0.15, 4.2);
    g.add(b.build());
    [-2.2, 2.2].forEach((x, i) => { const v = villager(i + 4); v.root.position.set(x, 0, 0.3); g.add(v.root); devotees.push({ c: v, mode: 'idle' }); });
    return { group: g, lightAt: new THREE.Vector3(0, 3.4, 0.5), flags: [] };
  }

  const fire = [];
  function nightCamp() {
    const g = new THREE.Group(), b = new Builder();
    const white = std('#f2ead9', { side: THREE.DoubleSide }), saffron = std('#f57c00', { side: THREE.DoubleSide }), dark = std('#1c120d'), logs = std('#3e2a20');
    for (let i = 0; i < 14; i++) b.add(ball(0.3, 7), stone, Math.cos(i * 0.449) * 1.35, 0.15, Math.sin(i * 0.449) * 1.35);
    for (let i = 0; i < 6; i++) b.add(cyl(0.12, 0.15, 1.9, 6), logs, 0, 0.35, 0, Math.PI / 2 - 0.25, (i * Math.PI) / 3, 0);
    for (let i = 0; i < 11; i++) {
      if (i === 5) continue; // stage side
      const a = Math.PI / 2 + ((i + 1) / 12) * Math.PI * 2, r = 16 + (i % 2) * 2.5, x = Math.cos(a) * r, z = Math.sin(a) * r, yaw = Math.atan2(-x, -z);
      const m = i % 2 ? saffron : white;
      b.add(cyl(2.6, 2.8, 1.5, 8), m, x, 0.75, z);
      b.add(cyl(0.1, 2.9, 2.4, 8), i % 2 ? white : saffron, x, 2.7, z);
      b.add(box(1.1, 1.4, 0.1), dark, x + Math.sin(yaw) * 2.7, 0.7, z + Math.cos(yaw) * 2.7, 0, yaw);
      kalash(b, x, 3.8, z, 0.35);
    }
    b.add(box(11, 1, 5), std('#6b2c1a'), 0, 0.5, -19);
    b.add(box(11, 4.6, 0.3), std('#8e2424', { emissive: '#2a0808' }), 0, 3.3, -21.5);
    b.add(box(11.6, 0.3, 5.8), saffron, 0, 5.75, -19);
    for (const x of [-5.3, 5.3]) b.add(cyl(0.15, 0.15, 4.8, 8), wood, x, 3.2, -16.7);
    for (let x = -5; x <= 5; x += 0.5) b.add(ball(0.11, 6), std('#ff9a0a', { emissive: '#8a3b00' }), x, 5.4 - Math.abs(Math.sin(x * 1.2)) * 0.45, -16.2);
    for (let i = -2; i <= 2; i++) diya(b, i * 1.6, 1, -16.9, 1.3);
    // dhol and harmonium for the dayro
    b.add(cyl(0.45, 0.45, 1.1, 14), std('#a63d1e'), -3, 1.5, -18, 0, 0, Math.PI / 2);
    b.add(box(1.1, 0.5, 0.6), wood, 2.5, 1.25, -18);
    g.add(b.build());
    [-3, -0.5, 2.5].forEach((x, i) => { const v = villager(i * 2 + 1, { turbanColor: '#c62828' }); v.root.position.set(x, 1, -19); g.add(v.root); devotees.push({ c: v, mode: 'sing', p: i }); });

    const sprite = softDot('255,150,40');
    for (let i = 0; i < 26; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sprite, blending: THREE.AdditiveBlending, depthWrite: false, color: i % 3 ? '#ff7a18' : '#ffd06a' }));
      g.add(s); fire.push({ s, p: i / 26, x: (Math.random() - 0.5) * 1.1, z: (Math.random() - 0.5) * 1.1 });
    }
    // garba circle
    for (let i = 0; i < 14; i++) {
      const v = villager(i + 1);
      g.add(v.root); devotees.push({ c: v, mode: 'garba', a: (i / 14) * Math.PI * 2 });
    }
    return { group: g, lightAt: new THREE.Vector3(0, 3, 0), flags: [] };
  }

  for (const stop of STOPS) {
    if (stop.id === 'vagheshwari-finish') continue;
    const { x, z } = getStopWorldPos(stop), f = facing(stop);
    const o = stop.type === 'temple' ? createTemple({ idol: IDOL[stop.id], s: templeScale(stop), grand: !!stop.isSummit })
      : stop.type === 'night' ? nightCamp() : camp();
    o.group.position.set(x, getTerrainHeight(x, z), z);
    o.group.rotation.y = Math.atan2(f.x, f.z);
    scene.add(o.group);
    o.group.updateMatrixWorld(true);
    lights.push(o.group.localToWorld(o.lightAt.clone()));
    flags.push(...o.flags);
    stopObjs.set(stop.id, o);
  }
  stopObjs.set('vagheshwari-finish', stopObjs.get('vagheshwari-start'));

  // ---- roadside stalls and dhwaja posts along the trail ----
  {
    const b = new Builder(), coconut = std('#8d6e47'), chunri = std('#d50032'), flower = std('#ff9a0a');
    for (let i = 0; i < 10; i++) {
      const a = i * 0.628 + 0.31, r = TRAIL_RADIUS - 7.5, x = Math.cos(a) * r, z = Math.sin(a) * r, yaw = Math.atan2(Math.cos(a), Math.sin(a));
      const s = new Builder();
      s.add(box(3.4, 0.9, 1.3), wood, 0, 0.45, 0);
      for (const px of [-1.7, 1.7]) for (const pz of [-0.8, 0.8]) s.add(cyl(0.06, 0.06, 2.7, 6), wood, px, 1.35, pz);
      for (let k = 0; k < 8; k++) s.add(box(0.47, 0.07, 2.2), k % 2 ? chunri : std('#fff3d6'), -1.65 + k * 0.47, 2.75, 0, 0.15);
      for (let k = 0; k < 9; k++) s.add(ball(0.17, 8), k < 5 ? coconut : flower, -1.35 + k * 0.33, 1.06, 0.2);
      for (let k = 0; k < 7; k++) s.add(box(0.16, 1, 0.04), k % 2 ? chunri : flower, -1.4 + k * 0.45, 2.1, 0.85);
      const g = s.build(); g.position.set(x, getTerrainHeight(x, z), z); g.rotation.y = yaw; scene.add(g);
    }
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2 + 0.05, r = TRAIL_RADIUS + 6.3, x = Math.cos(a) * r, z = Math.sin(a) * r, y = getTerrainHeight(x, z);
      if (STOPS.some((s) => { const p = getStopWorldPos(s); return Math.hypot(x - p.x, z - p.z) < 16; })) continue;
      b.add(cyl(0.06, 0.08, 4, 6), wood, x, y + 2, z);
      const f = createFlag(1.6, 0.85); f.position.set(x, y + 3.5, z); scene.add(f); flags.push(f);
    }
    scene.add(b.build());
  }

  // ---- walking sangh ----
  const count = high ? 46 : 24;
  for (let i = 0; i < count; i++) {
    const c = villager(i, { hasStick: i % 4 === 1, hasFlag: i % 6 === 2, hasPack: i % 3 === 1 });
    scene.add(c.root);
    const group = Math.floor(i / 4);
    pilgrims.push({ mesh: c.root, char: c, angle: (group / Math.ceil(count / 4)) * Math.PI * 2 + (i % 4) * 0.011,
      speed: 0.008 + (group % 3) * 0.0015, radiusOffset: ((i % 4) - 1.5) * 1.3, phase: i });
  }

  // ---- cows, monkeys, peacocks ----
  function animal(kind) {
    const b = new Builder(), legs = [];
    const coat = std({ cow: '#e8ded0', monkey: '#9b8a74', peacock: '#0b5fa5' }[kind]), dk = std('#2b211b');
    if (kind === 'cow') {
      b.add(ball(0.55), coat, 0, 1.05, 0, 0, 0, 0, 0.9, 1, 1.7); b.add(ball(0.28), coat, 0, 1.6, 0.35);
      b.add(ball(0.3), coat, 0, 1.45, 1.05, 0.4, 0, 0, 0.8, 0.8, 1.25); b.add(ball(0.17), dk, 0, 1.3, 1.35);
      for (const x of [-0.2, 0.2]) b.add(cyl(0, 0.06, 0.35, 6), dk, x, 1.78, 0.95, 0, 0, -x * 2);
      for (const x of [-0.3, 0.3]) for (const z of [-0.6, 0.6]) b.add(cyl(0.11, 0.07, 0.8, 8), coat, x, 0.4, z);
    } else if (kind === 'monkey') {
      b.add(ball(0.24), coat, 0, 0.45, 0, -0.5, 0, 0, 1, 1.3, 1); b.add(ball(0.16), coat, 0, 0.86, 0.1); b.add(ball(0.1), dk, 0, 0.84, 0.21);
      b.add(new THREE.TorusGeometry(0.34, 0.04, 6, 16, 4), coat, 0, 0.45, -0.45, 0, Math.PI / 2, 0);
      for (const x of [-0.17, 0.17]) b.add(cyl(0.06, 0.04, 0.45, 6), coat, x, 0.22, 0.2, -0.3);
    } else {
      b.add(ball(0.28), coat, 0, 0.7, 0, 0, 0, 0, 0.8, 0.9, 1.5); b.add(cyl(0.06, 0.11, 0.55, 8), coat, 0, 1.05, 0.33, 0.3);
      b.add(ball(0.1), coat, 0, 1.35, 0.43); b.add(cyl(0, 0.035, 0.18, 5), std('#d9b36c'), 0, 1.33, 0.56, Math.PI / 2);
      b.add(ball(0.5), std('#11703f'), 0, 0.55, -0.9, -0.25, 0, 0, 0.5, 0.22, 1.9);
      for (let i = 0; i < 9; i++) b.add(ball(0.07, 6), std('#c8a415'), ((i % 3) - 1) * 0.14, 0.68 - i * 0.035, -0.6 - i * 0.13);
      for (const x of [-0.08, 0.08]) b.add(cyl(0.025, 0.025, 0.5, 5), dk, x, 0.25, 0);
    }
    return b.build();
  }
  [['cow', 8], ['monkey', 14], ['peacock', 8]].forEach(([kind, n]) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + n, r = kind === 'monkey' && i % 2 ? TRAIL_RADIUS - 9 : TRAIL_RADIUS + 9.5;
      const x = Math.cos(a) * r, z = Math.sin(a) * r, o = animal(kind);
      o.position.set(x, getTerrainHeight(x, z), z); o.rotation.y = Math.random() * 7; scene.add(o);
      animals.push({ o, kind, y: o.position.y, yaw: o.rotation.y, p: Math.random() * 7 });
    }
  });

  // ---- birds ----
  const wing = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, -0.3), new THREE.Vector3(1.4, 0, 0), new THREE.Vector3(0, 0, 0.3)]);
  const birdMat = new THREE.MeshBasicMaterial({ color: '#2b2630', side: THREE.DoubleSide });
  const birds = Array.from({ length: 24 }, (_, i) => {
    const g = new THREE.Group(), l = new THREE.Mesh(wing, birdMat), r = new THREE.Mesh(wing, birdMat);
    r.scale.x = -1; g.add(l, r); scene.add(g);
    return { g, l, r, a: i * 0.13 + (i % 3) * 2, rad: 55 + (i % 7) * 4, h: 62 + (i % 5) * 3 };
  });

  updates.push((t, dt, player) => {
    nature.update(t);
    waters.forEach((w) => { w.material.uniforms.time.value += dt * 0.5; });
    normals.offset.set(t * 0.012, t * 0.008);
    flags.forEach((f) => { if (f.getWorldPosition(tmp).distanceToSquared(player) < 130 * 130) waveFlag(f, t + tmp.x); });
    cars.forEach((c) => {
      c.t += dt * 0.025 * c.dir;
      if (c.t > 0.99) c.dir = -1; if (c.t < 0.01) c.dir = 1;
      ropeCurve.getPointAt(THREE.MathUtils.clamp(c.t, 0, 1), c.car.position);
    });
    fire.forEach((f) => {
      const k = (t * 0.9 + f.p) % 1;
      f.s.position.set(f.x * (1 - k), 0.4 + k * 3, f.z * (1 - k));
      f.s.scale.setScalar(1.5 * (1 - k) + 0.15); f.s.material.opacity = 1 - k * 0.8;
    });
    devotees.forEach((d) => {
      const c = d.c;
      if (d.mode === 'idle') c.bodyPivot.rotation.y = Math.sin(t * 0.5 + c.root.position.x) * 0.3;
      else if (d.mode === 'sing') {
        c.rightArm.rotation.x = -0.9 + Math.sin(t * 6 + d.p) * 0.3; c.rightElbow.rotation.x = -1;
        c.bodyPivot.rotation.z = Math.sin(t * 3 + d.p) * 0.07;
      } else {
        const a = d.a + t * 0.22, clap = Math.abs(Math.sin(t * 3.4));
        c.root.position.set(Math.cos(a) * 6.5, Math.abs(Math.sin(t * 3.4)) * 0.14, Math.sin(a) * 6.5);
        c.root.rotation.y = -a + Math.sin(t * 1.7) * 0.9;
        walkPose(c, t * 6.8, 0.45);
        for (const [arm, el, s] of [[c.leftArm, c.leftElbow, 1], [c.rightArm, c.rightElbow, -1]]) {
          arm.rotation.set(-1.25, 0, s * (0.15 + clap * 0.55)); el.rotation.x = -0.7;
        }
      }
    });
    animals.forEach((a) => {
      if (a.kind === 'monkey') a.o.position.y = a.y + Math.max(0, Math.sin(t * 1.3 + a.p) - 0.8) * 3;
      else a.o.rotation.y = a.yaw + Math.sin(t * 0.25 + a.p) * 0.5;
    });
    birds.forEach((b, i) => {
      const a = b.a + t * 0.09;
      b.g.position.set(Math.cos(a) * b.rad, b.h + Math.sin(t + i) * 2, Math.sin(a) * b.rad);
      b.g.rotation.y = -a;
      b.l.rotation.z = Math.sin(t * 7 + i) * 0.55; b.r.rotation.z = -b.l.rotation.z;
    });
  });

  const tmp = new THREE.Vector3();
  return { pilgrims, stopObjs, lights, update: (t, dt, player) => updates.forEach((u) => u(t, dt, player)) };
}
