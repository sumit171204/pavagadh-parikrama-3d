import * as THREE from 'three';
import { STOPS, getStopWorldPos } from './data.js';
import { detailTexture } from './textures.js';
import { bearing, trailR, trailPoint, trailGap, PADS, SUMMIT, CLIMB_PATH, nearPath } from './layout.js';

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
const lerp = THREE.MathUtils.lerp;

export const LAKES = [[316, -70, 22], [262, -55, 17], [30, -60, 15], [190, -90, 20]]
  .map(([b, off, size]) => ({ ...trailPoint(bearing(b), off), size }));

const stops = STOPS.filter((s) => s.id !== 'vagheshwari-finish').map((s) => ({ ...s, ...getStopWorldPos(s) }));
const stopR = (s) => (s.type === 'night' ? 22 : 13);
// side paths from the trail to temples that stand away from it
export const SPURS = stops.filter((s) => !s.isSummit && Math.abs(s.off) > 24)
  .map((s) => [{ ...trailPoint(s.angle), h: 0.15 }, { x: s.x, z: s.z, h: 0.15 }]);

/** True where nature must not grow. */
export function reserved(x, z, pad = 0) {
  return trailGap(x, z) < 7 + pad
    || nearPath(CLIMB_PATH, x, z).d < 7 + pad
    || SPURS.some((p) => nearPath(p, x, z).d < 4 + pad)
    || PADS.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + pad)
    || LAKES.some((l) => Math.hypot(x - l.x, z - l.z) < l.size + 2 + pad)
    || stops.some((s) => !s.isSummit && Math.hypot(x - s.x, z - s.z) < stopR(s) + pad);
}

// Mountain cross-section: [distance from centre, height]
const PROFILE = [[0, 100], [40, 96], [62, 84], [95, 74], [120, 64], [170, 46], [215, 36], [262, 31], [300, 18], [345, 6], [380, 0]];
function profile(d) {
  for (let i = 1; i < PROFILE.length; i++) {
    const [d1, h1] = PROFILE[i], [d0, h0] = PROFILE[i - 1];
    if (d <= d1) return h0 + (h1 - h0) * ((d - d0) / (d1 - d0));
  }
  return 0;
}

export function getTerrainHeight(x, z) {
  const d = Math.hypot(x, z), a = Math.atan2(z, x);
  let h = profile(d * (1 + (fbm(a * 4 + 9, d * 0.012) - 0.5) * 0.38)); // spurs and gullies
  const rugged = smooth(20, 60, d) * (1 - smooth(290, 360, d));
  h += (Math.abs(noise(x * 0.04, z * 0.04) - 0.5) * 2 - 0.45) * 13 * rugged + (fbm(x * 0.12, z * 0.12) - 0.5) * 3 * rugged;
  const R = trailR(a);
  h += smooth(R + 60, R + 190, d) * (4 + fbm(x * 0.012, z * 0.012) * 30);
  h += (fbm(x * 0.05, z * 0.05) - 0.5) * 1.2;

  h = lerp(0.15, h, smooth(6, 16, Math.abs(d - R)));
  for (const p of SPURS) { const n = nearPath(p, x, z); h = lerp(0.15, h, smooth(4, 11, n.d)); }
  for (const s of stops) {
    if (s.isSummit) continue;
    h = lerp(0.15, h, smooth(stopR(s), stopR(s) + 8, Math.hypot(x - s.x, z - s.z)));
  }
  for (const l of LAKES) h = lerp(-1.6, h, smooth(l.size * 0.75, l.size + 4, Math.hypot(x - l.x, z - l.z)));
  const c = nearPath(CLIMB_PATH, x, z);
  h = lerp(c.h, h, smooth(5, 14, c.d));
  for (const p of PADS) {
    const dp = Math.hypot(x - p.x, z - p.z), edge = p === SUMMIT ? 8 : 11;
    if (dp < p.r + edge) {
      // stairs cut into a terrace keep their own slope
      const k = smooth(p.r, p.r + edge, dp), onStair = c.d < 6 && dp > p.r - 4;
      h = onStair ? c.h : lerp(p.h, h, k);
    }
  }
  return h;
}

export function buildTerrain(scene, high) {
  const seg = high ? 520 : 320;
  const geo = new THREE.PlaneGeometry(1400, 1400, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, getTerrainHeight(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals();
  const n = geo.attributes.normal;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color(), c2 = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const v = fbm(x * 0.07, z * 0.07);
    c.set('#4f6b2c').lerp(c2.set('#8d8a43'), smooth(0.35, 0.75, v));
    c.lerp(c2.set('#355223'), smooth(8, 30, y) * 0.6);
    const rock = smooth(0.12, 0.34, 1 - n.getY(i));
    c.lerp(c2.set('#8a6a50').offsetHSL(0, 0, (noise(y * 0.35, v * 3) - 0.5) * 0.2), rock);
    let dirt = trailGap(x, z);
    dirt = Math.min(dirt, nearPath(CLIMB_PATH, x, z).d + 1);
    for (const s of SPURS) dirt = Math.min(dirt, nearPath(s, x, z).d + 2);
    c.lerp(c2.set('#b18a5c'), 1 - smooth(3.5, 6.5, dirt + (v - 0.5) * 3));
    if (PADS.some((q) => Math.hypot(x - q.x, z - q.z) < q.r)) c.lerp(c2.set('#c2a883'), 0.85);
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
