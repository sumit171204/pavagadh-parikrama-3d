import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { STOPS, TRAIL_RADIUS, getStopWorldPos } from './data.js';
import { getTerrainHeight, LAKES, STAIR_ANGLE, ROPE_ANGLE, noise } from './terrain.js';
import { leafTexture, grassTexture } from './textures.js';
import { std } from './geo.js';

const stops = STOPS.map((s) => ({ ...s, ...getStopWorldPos(s) }));
export function blocked(x, z, pad = 0) {
  const r = Math.hypot(x, z), a = Math.atan2(z, x);
  const gap = (b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) * r;
  if (Math.abs(r - TRAIL_RADIUS) < 7 + pad) return true;
  if (r < TRAIL_RADIUS && (gap(STAIR_ANGLE) < 5 + pad || gap(ROPE_ANGLE) < 5 + pad)) return true;
  if (LAKES.some((l) => Math.hypot(x - l.x, z - l.z) < l.size + 2 + pad)) return true;
  return stops.some((s) => Math.hypot(x - s.x, z - s.z) < (s.type === 'night' ? 22 : 13) + pad);
}

const windUniform = { value: 0 };
function swaying(mat, strength) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = windUniform;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
       vec4 wp = instanceMatrix * vec4(position,1.0);
       float bend = max(position.y, 0.0) * ${strength.toFixed(3)};
       transformed.x += sin(uTime*1.7 + wp.x*0.3 + wp.z*0.2) * bend;
       transformed.z += cos(uTime*1.3 + wp.z*0.3) * bend;`);
  };
  return mat;
}

function canopy(cards, spread, height, size) {
  const list = [];
  for (let i = 0; i < cards; i++) {
    const g = new THREE.PlaneGeometry(size, size);
    g.rotateX((Math.random() - 0.5) * 2.2); g.rotateY(Math.random() * 7); g.rotateZ((Math.random() - 0.5));
    const a = Math.random() * 7, r = Math.sqrt(Math.random()) * spread;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, y = height + (Math.random() - 0.4) * spread * 0.9;
    g.translate(x, y, z);
    // normals point outward from the crown, giving soft volumetric shading
    const n = new THREE.Vector3(x, y - height + spread * 0.6, z).normalize();
    const nr = g.attributes.normal;
    for (let k = 0; k < nr.count; k++) nr.setXYZ(k, n.x, n.y, n.z);
    list.push(g);
  }
  return mergeGeometries(list);
}

function trunk() {
  const list = [new THREE.CylinderGeometry(0.2, 0.42, 3.6, 8).translate(0, 1.8, 0)];
  for (let i = 0; i < 4; i++) {
    const g = new THREE.CylinderGeometry(0.06, 0.16, 2.2, 5).translate(0, 1.1, 0);
    g.rotateZ(0.8); g.rotateY((i / 4) * Math.PI * 2); g.translate(0, 2.5, 0);
    list.push(g);
  }
  return mergeGeometries(list);
}

function scatter(count, pick) {
  const out = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  for (let tries = 0; out.length < count && tries < count * 8; tries++) {
    const p = pick();
    if (!p) continue;
    q.setFromAxisAngle(up, Math.random() * 7);
    out.push(m.compose(new THREE.Vector3(p.x, p.y, p.z), q, new THREE.Vector3(p.s, p.s * p.h, p.s)).clone());
  }
  return out;
}
function instanced(scene, geo, mat, list, shadow) {
  const mesh = new THREE.InstancedMesh(geo, mat, list.length);
  list.forEach((m, i) => mesh.setMatrixAt(i, m));
  mesh.castShadow = shadow; mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  scene.add(mesh);
  return mesh;
}
const ring = (r0, r1) => {
  const a = Math.random() * Math.PI * 2, r = r0 + Math.random() * (r1 - r0);
  return [Math.cos(a) * r, Math.sin(a) * r];
};

export function buildNature(scene, high) {
  const leaf = leafTexture();
  const trunkGeo = trunk(), crowns = [canopy(high ? 70 : 36, 2.5, 4.6, 2.1), canopy(high ? 55 : 28, 1.8, 5.2, 1.9)];
  const bark = std('#5a3f2b', { roughness: 1 });
  const leafMats = ['#ffffff', '#cfe0a8'].map((c) =>
    swaying(new THREE.MeshStandardMaterial({ map: leaf, color: c, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85 }), 0.012));
  leafMats.forEach((lm, v) => {
    const list = scatter(high ? 420 : 210, () => {
      const [x, z] = Math.random() < 0.55 ? ring(60, 132) : ring(154, 250);
      if (blocked(x, z, 4)) return null;
      return { x, y: getTerrainHeight(x, z) - 0.3, z, s: 0.65 + Math.random() * 0.75, h: 0.85 + Math.random() * 0.4 };
    });
    instanced(scene, trunkGeo, bark, list, high);
    instanced(scene, crowns[v], leafMats[v], list, high);
  });

  const blade = new THREE.PlaneGeometry(1.1, 0.8).translate(0, 0.38, 0);
  const tuft = mergeGeometries([blade, blade.clone().rotateY(Math.PI / 3), blade.clone().rotateY(-Math.PI / 3)]);
  const nr = tuft.attributes.normal;
  for (let i = 0; i < nr.count; i++) nr.setXYZ(i, 0, 1, 0);
  const grass = swaying(new THREE.MeshStandardMaterial({ map: grassTexture(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 }), 0.14);
  instanced(scene, tuft, grass, scatter(high ? 16000 : 5000, () => {
    const [x, z] = Math.random() < 0.7 ? ring(125, 175) : ring(55, 125);
    if (Math.abs(Math.hypot(x, z) - TRAIL_RADIUS) < 6 || LAKES.some((l) => Math.hypot(x - l.x, z - l.z) < l.size + 1)) return null;
    if (noise(x * 0.12, z * 0.12) < 0.4) return null;
    if (stops.some((st) => Math.hypot(x - st.x, z - st.z) < (st.type === 'night' ? 19 : 9))) return null;
    return { x, y: getTerrainHeight(x, z) - 0.05, z, s: 0.6 + Math.random() * 0.8, h: 0.7 + Math.random() * 0.7 };
  }), false);

  const rockGeo = new THREE.DodecahedronGeometry(1, 1);
  const p = rockGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 0.7 + noise(p.getX(i) * 2.3 + p.getZ(i), p.getY(i) * 2.3) * 0.7;
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.7, p.getZ(i) * k);
  }
  rockGeo.computeVertexNormals();
  instanced(scene, rockGeo, std('#86705c', { roughness: 0.95, flatShading: true }), scatter(high ? 380 : 180, () => {
    const [x, z] = ring(28, 200);
    if (blocked(x, z, 1)) return null;
    return { x, y: getTerrainHeight(x, z), z, s: 0.5 + Math.random() ** 3 * 2.8, h: 0.8 + Math.random() * 0.7 };
  }), high);

  return { update: (t) => { windUniform.value = t; } };
}
