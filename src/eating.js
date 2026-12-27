// The pilgrim actually holds the cup, glass or plate and brings it to the mouth.
import * as THREE from 'three';
import { Builder, box, cyl, ball, std } from './geo.js';

function prop(kind) {
  const b = new Builder(), steel = std('#cfd6de', { metalness: 0.85, roughness: 0.25 });
  if (kind === 'water') { b.add(cyl(0.065, 0.05, 0.16, 14), steel, 0, 0, 0); b.add(cyl(0.058, 0.058, 0.005, 14), std('#6fb8dd'), 0, 0.078, 0); }
  else if (kind === 'chai') { b.add(cyl(0.055, 0.035, 0.11, 12), std('#a9552f'), 0, 0, 0); b.add(cyl(0.048, 0.048, 0.005, 12), std('#b07a45'), 0, 0.054, 0); }
  else if (kind === 'chhas') { b.add(cyl(0.065, 0.05, 0.18, 14), steel, 0, 0, 0); b.add(cyl(0.058, 0.058, 0.005, 14), std('#f7f5ea'), 0, 0.088, 0); }
  else {
    b.add(cyl(0.2, 0.17, 0.03, 20), steel, 0, 0, 0);
    b.add(ball(0.06, 8), std('#e3b04b'), 0.06, 0.04, 0.02); b.add(ball(0.055, 8), std('#f5efdc'), -0.06, 0.035, 0.03);
    for (const z of [-0.08, -0.04]) b.add(box(0.11, 0.012, 0.09), std('#c8924a'), 0, 0.025, z);
  }
  return b.build(false);
}

export const MEALS = { water: 'water', ors: 'water', chai: 'chai', chhas: 'chhas', bhojan: 'food', dinner: 'food', prasad: 'food' };

export function createEating(scene, char, sound) {
  let s = null;
  return {
    get active() { return !!s; },
    start(kind, gain, done) {
      const item = prop(kind);
      scene.add(item);
      s = { kind, item, t: 0, last: -1, gain, done, dur: kind === 'food' ? 7 : 5.5 };
    },
    /** Call after walkPose: overrides the right arm and head tilt. */
    update(dt) {
      if (!s) return;
      s.t += dt;
      const period = 1.6, k = (s.t % period) / period, up = Math.sin(Math.min(1, k * 1.25) * Math.PI) ** 0.6; // hand travels to mouth and back
      const food = s.kind === 'food';
      char.rightArm.rotation.set(-0.45 - up * 0.75, 0, food ? 0.1 : -0.12 * up);
      char.rightElbow.rotation.x = -1.1 - up * 1.15;
      char.bodyPivot.rotation.x = food ? 0.08 * (1 - up) : -0.06 * up;
      char.root.updateMatrixWorld(true);
      const hand = char.rightElbow.localToWorld(new THREE.Vector3(0, -0.33, 0.03));
      if (food) { // plate stays in the left hand, right hand carries the bite
        char.leftArm.rotation.set(-0.5, 0, 0.12); char.leftElbow.rotation.x = -1.2;
        char.root.updateMatrixWorld(true);
        s.item.position.copy(char.leftElbow.localToWorld(new THREE.Vector3(0.08, -0.34, 0.02)));
      } else {
        s.item.position.copy(hand);
        s.item.rotation.set(0, char.root.rotation.y, 0);
        s.item.rotateX(-up * 0.9);
      }
      const n = Math.floor((s.t - period * 0.4) / period);
      if (n > s.last) { s.last = n; food ? sound.playMunch() : sound.playGulp(); }
      s.gain(dt / s.dur);
      if (s.t >= s.dur) {
        scene.remove(s.item);
        char.bodyPivot.rotation.x = 0;
        char.leftArm.rotation.z = -0.08; char.rightArm.rotation.z = 0.08;
        const done = s.done; s = null; done();
      }
    }
  };
}
