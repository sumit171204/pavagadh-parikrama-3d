import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Collects many small parts and merges them per material — keeps phones fast
export class Builder {
  constructor() { this.parts = new Map(); }
  add(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat).push(g);
    return this;
  }
  build(shadow = true) {
    const group = new THREE.Group();
    for (const [mat, list] of this.parts) {
      const m = new THREE.Mesh(mergeGeometries(list), mat);
      m.castShadow = shadow && !mat.transparent; m.receiveShadow = true;
      group.add(m);
    }
    return group;
  }
}
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (a, b, h, s = 12) => new THREE.CylinderGeometry(a, b, h, s);
export const ball = (r, s = 14) => new THREE.SphereGeometry(r, s, Math.max(6, s - 4));
export const lathe = (pts, s = 12) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), s);
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
