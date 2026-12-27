import * as THREE from 'three';
import { Builder, box, cyl, ball, lathe, std } from './geo.js';

const cache = new Map();
const mat = (c, o) => { const k = c + JSON.stringify(o || {}); if (!cache.has(k)) cache.set(k, std(c, o)); return cache.get(k); };
const limb = (r0, r1, len) => { const g = lathe([[0, -len], [r1, -len + 0.02], [r0, -0.04], [r0 * 0.8, 0.02], [0, 0.04]], 8); return g; };

/** Jointed villager: hips, knees, shoulders and elbows all move. */
export function createPilgrimCharacter(o = {}) {
  const { kurtaColor = '#ff7700', bottomColor = '#f2e9dc', skinColor = '#ba7c55', shawlColor = null,
    turbanColor = null, hasStick = false, hasFlag = false, hasPack = false, isWoman = false } = o;
  const skin = mat(skinColor, { roughness: 0.6 }), top = mat(kurtaColor), bot = mat(bottomColor),
    hair = mat('#15100d'), shoe = mat('#3b281e'), gold = mat('#e0ae32', { metalness: 0.8, roughness: 0.3 });
  const root = new THREE.Group(), bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.92;
  root.add(bodyPivot);
  const part = (parent, fn) => { const b = new Builder(); fn(b); parent.add(b.build()); };

  const legs = [-0.11, 0.11].map((x) => {
    const hip = new THREE.Group(), knee = new THREE.Group();
    hip.position.x = x; knee.position.y = -0.43;
    part(hip, (b) => b.add(limb(0.105, 0.072, 0.44), isWoman ? skin : bot));
    part(knee, (b) => {
      b.add(limb(0.072, 0.048, 0.43), isWoman ? skin : bot);
      b.add(ball(0.075, 8), shoe, 0, -0.45, 0.055, 0, 0, 0, 0.9, 0.6, 1.7);
    });
    hip.add(knee); bodyPivot.add(hip);
    return [hip, knee];
  });

  part(bodyPivot, (b) => {
    b.add(lathe([[0.19, -0.02], [0.17, 0.16], [0.21, 0.4], [0.23, 0.5], [0.16, 0.58], [0.06, 0.62]], 14), top, 0, 0, 0, 0, 0, 0, 1, 1, 0.68);
    if (isWoman) { // ghagra + pallu
      b.add(lathe([[0.38, -0.82], [0.32, -0.5], [0.22, -0.12], [0.17, 0.05]], 18), bot);
      b.add(cyl(0.385, 0.39, 0.07, 18), gold, 0, -0.78, 0);
    } else b.add(lathe([[0.25, -0.36], [0.22, -0.12], [0.19, 0.02]], 14), top, 0, 0, 0, 0, 0, 0, 1, 1, 0.75);
    b.add(cyl(0.058, 0.065, 0.11, 8), skin, 0, 0.65, 0);
    b.add(ball(0.135, 18), skin, 0, 0.82, 0, 0, 0, 0, 0.93, 1.1, 0.98);
    b.add(ball(0.025, 8), skin, 0, 0.805, 0.132, 0, 0, 0, 0.8, 1.3, 1);
    for (const x of [-0.047, 0.047]) {
      b.add(ball(0.017, 8), mat('#140d0a', { roughness: 0.3 }), x, 0.845, 0.121);
      b.add(box(0.055, 0.012, 0.012), hair, x, 0.878, 0.124);
      b.add(ball(0.028, 6), skin, x * 2.75, 0.82, 0);
      if (isWoman) b.add(ball(0.018, 6), gold, x * 2.8, 0.775, 0);
    }
    b.add(box(0.06, 0.013, 0.012), mat('#7a2a22'), 0, 0.752, 0.122);
    b.add(box(0.018, 0.05, 0.01), mat('#d8210a'), 0, 0.91, 0.124);
    if (turbanColor !== null) {
      const t = mat(turbanColor);
      for (let i = 0; i < 3; i++) b.add(new THREE.TorusGeometry(0.115 - i * 0.012, 0.038, 8, 18), t, 0, 0.93 + i * 0.038, -0.005, Math.PI / 2 - 0.1, 0, i * 0.12);
      b.add(ball(0.1, 12), t, 0, 1.0, -0.01, 0, 0, 0, 1, 0.65, 1);
    } else {
      b.add(new THREE.SphereGeometry(0.142, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), hair, 0, 0.84, -0.008, -0.35);
      if (isWoman) {
        b.add(ball(0.075, 10), hair, 0, 0.8, -0.14);
        b.add(new THREE.SphereGeometry(0.162, 16, 10, Math.PI * 0.9, Math.PI * 1.2, 0, Math.PI * 0.62), bot, 0, 0.85, -0.012);
        b.add(box(0.34, 0.75, 0.03), bot, 0, 0.36, -0.17, 0.08);
      } else b.add(box(0.075, 0.018, 0.02), hair, 0, 0.775, 0.127);
    }
    if (shawlColor !== null) b.add(box(0.1, 0.72, 0.31), mat(shawlColor), 0, 0.26, 0.005, 0, 0, 0.62);
    if (hasPack) {
      b.add(ball(0.2, 12), mat('#6d4c2f'), 0, 0.28, -0.24, 0, 0, 0, 1, 1.2, 0.75);
      for (const x of [-0.13, 0.13]) b.add(box(0.035, 0.45, 0.02), mat('#4a3320'), x, 0.34, 0.152);
    }
  });

  const arms = [-1, 1].map((d) => {
    const sh = new THREE.Group(), el = new THREE.Group();
    sh.position.set(d * 0.25, 0.5, 0); sh.rotation.z = d * 0.08; el.position.y = -0.29;
    part(sh, (b) => b.add(limb(0.068, 0.047, 0.3), top));
    part(el, (b) => {
      b.add(limb(0.046, 0.033, 0.27), skin);
      b.add(ball(0.045, 8), skin, 0, -0.3, 0, 0, 0, 0, 0.75, 1.15, 0.55);
      if (isWoman) b.add(cyl(0.042, 0.042, 0.05, 8), gold, 0, -0.22, 0);
    });
    sh.add(el); bodyPivot.add(sh);
    return [sh, el];
  });

  let flagMesh = null;
  if (hasStick) part(arms[1][1], (b) => b.add(cyl(0.02, 0.026, 1.55, 6), mat('#7b5230'), 0, -0.1, 0.06));
  if (hasFlag) {
    part(arms[0][1], (b) => b.add(cyl(0.018, 0.022, 2.1, 6), mat('#6b4423'), 0, 0.5, 0.02));
    flagMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.36, 8, 2), mat('#ff5a00', { side: THREE.DoubleSide }));
    flagMesh.position.set(0.3, 1.36, 0.02);
    arms[0][1].add(flagMesh);
  }
  return { root, bodyPivot, skirt: isWoman, leftLeg: legs[0][0], leftKnee: legs[0][1], rightLeg: legs[1][0], rightKnee: legs[1][1],
    leftArm: arms[0][0], leftElbow: arms[0][1], rightArm: arms[1][0], rightElbow: arms[1][1], flagMesh };
}

export function walkPose(c, phase, amt) {
  const s = Math.sin(phase), k = c.skirt ? 0.42 : 1, n = c.skirt ? 0.3 : 1; // shorter steps, so legs stay inside a long skirt
  c.leftLeg.rotation.x = -s * 0.55 * amt * k;
  c.rightLeg.rotation.x = s * 0.55 * amt * k;
  c.leftKnee.rotation.x = Math.max(0, Math.sin(phase + 1.6)) * 0.9 * amt * n;
  c.rightKnee.rotation.x = Math.max(0, Math.sin(phase + 1.6 + Math.PI)) * 0.9 * amt * n;
  c.leftArm.rotation.x = s * 0.45 * amt;
  c.rightArm.rotation.x = -s * 0.3 * amt;
  c.leftElbow.rotation.x = -0.15 - 0.25 * amt;
  c.rightElbow.rotation.x = -0.25 - 0.2 * amt;
}
