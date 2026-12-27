import * as THREE from 'three';
import { STOPS, TRAIL_RADIUS, getStopWorldPos } from './data.js';
import { detailTexture } from './textures.js';

const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  let fx = x - ix, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}
export const fbm = (x, z) => noise(x, z) * 0.55 + noise(x * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, z * 4.3) * 0.15;
const smooth = (a, b, v) => { const t = THREE.MathUtils.clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const bearing = (deg) => ((deg - 90) * Math.PI) / 180; // compass bearing from the summit to scene angle
export const STAIR_ANGLE = STOPS.find((s) => s.isSummit).angle;
export const ROPE_ANGLE = bearing(66);
export const LAKES = [
  { a: bearing(316), r: TRAIL_RADIUS - 28, size: 12 },
  { a: bearing(262), r: TRAIL_RADIUS - 23, size: 10 },
  { a: bearing(88), r: TRAIL_RADIUS - 19, size: 9 }
].map((l) => ({ ...l, x: Math.cos(l.a) * l.r, z: Math.sin(l.a) * l.r }));
const stops = STOPS.filter((s) => s.id !== 'vagheshwari-finish').map((s) => ({ ...s, ...getStopWorldPos(s) }));
const summit = stops.find((s) => s.isSummit);

// Hill cross-section: [distance from centre, height] — gentle forest, Machi plateau, then cliffs
const PROFILE = [[0, 50], [14, 45], [24, 37], [34, 34], [50, 31], [60, 18], [78, 15], [100, 6], [122, 0]];
function profile(d) {
  for (let i = 1; i < PROFILE.length; i++) {
    const [d1, h1] = PROFILE[i], [d0, h0] = PROFILE[i - 1];
    if (d <= d1) return h0 + (h1 - h0) * ((d - d0) / (d1 - d0));
  }
  return 0;
}
const angleGap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

export function getTerrainHeight(x, z) {
  const d = Math.hypot(x, z), a = Math.atan2(z, x);
  const path = smooth(0.06, 0.22, Math.min(angleGap(a, STAIR_ANGLE), angleGap(a, ROPE_ANGLE))); // 0 on the climbing routes
  let h = profile(d * (1 + (fbm(a * 5 + 9, d * 0.02) - 0.5) * 0.3 * path));
  const rugged = smooth(8, 30, d) * (1 - smooth(95, 125, d));
  h += (Math.abs(noise(x * 0.09, z * 0.09) - 0.5) * 2 - 0.45) * 7 * rugged * path + (fbm(x * 0.2, z * 0.2) - 0.5) * 1.6 * rugged * path;

  const ds = Math.hypot(x - summit.x, z - summit.z);
  h = THREE.MathUtils.lerp(33.5, h, smooth(13, 23, ds));

  h += smooth(172, 250, d) * (3 + fbm(x * 0.02, z * 0.02) * 16);
  h += (fbm(x * 0.05, z * 0.05) - 0.5) * 1.2;

  h = THREE.MathUtils.lerp(0.15, h, smooth(6, 14, Math.abs(d - TRAIL_RADIUS)));
  for (const s of stops) {
    if (s.isSummit) continue;
    const R = s.type === 'night' ? 22 : 13;
    h = THREE.MathUtils.lerp(0.15, h, smooth(R, R + 6, Math.hypot(x - s.x, z - s.z)));
  }
  for (const l of LAKES) h = THREE.MathUtils.lerp(-1.6, h, smooth(l.size * 0.75, l.size + 3, Math.hypot(x - l.x, z - l.z)));
  return h;
}

export function buildTerrain(scene, high) {
  const seg = high ? 300 : 180;
  const geo = new THREE.PlaneGeometry(560, 560, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, getTerrainHeight(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals();
  const n = geo.attributes.normal;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color(), c2 = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const d = Math.hypot(x, z), v = fbm(x * 0.07, z * 0.07);
    c.set('#4f6b2c').lerp(c2.set('#8d8a43'), smooth(0.35, 0.75, v));
    c.lerp(c2.set('#355223'), smooth(8, 18, y) * 0.6);
    const rock = smooth(0.12, 0.34, 1 - n.getY(i));
    c.lerp(c2.set('#8a6a50').offsetHSL(0, 0, (noise(y * 0.7, v * 3) - 0.5) * 0.18), rock);
    const trail = 1 - smooth(3.5, 6.5, Math.abs(d - TRAIL_RADIUS) + (v - 0.5) * 3);
    c.lerp(c2.set('#b18a5c'), trail);
    c.toArray(col, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const detail = detailTexture();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 });
  // World-space triplanar grain, so cliffs don't look stretched
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uDetail = { value: detail };
    sh.vertexShader = 'varying vec3 vW; varying vec3 vN;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vW = position; vN = normal;');
    sh.fragmentShader = 'uniform sampler2D uDetail; varying vec3 vW; varying vec3 vN;\n' + sh.fragmentShader.replace('#include <color_fragment>',
      `#include <color_fragment>
       vec3 w = abs(normalize(vN)); w = pow(w, vec3(4.0)); w /= (w.x + w.y + w.z);
       float near = texture2D(uDetail, vW.yz*0.11).r*w.x + texture2D(uDetail, vW.xz*0.11).r*w.y + texture2D(uDetail, vW.xy*0.11).r*w.z;
       float far  = texture2D(uDetail, vW.yz*0.017).r*w.x + texture2D(uDetail, vW.xz*0.017).r*w.y + texture2D(uDetail, vW.xy*0.017).r*w.z;
       diffuseColor.rgb *= (0.35 + near*0.95) * (0.55 + far*0.65);`);
  };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = high;
  scene.add(mesh);
}
