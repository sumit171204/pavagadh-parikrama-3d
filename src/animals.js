// Animated CC0 animals (see assets/models/CREDITS.txt) that wander around a home spot.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { getTerrainHeight, reserved } from './terrain.js';
import { trailPoint, MACHI, CLIMB } from './layout.js';

const KINDS = { Cow: { height: 2, speed: 0.9 }, Pug: { height: 0.75, speed: 1.6 }, Sheep: { height: 1.1, speed: 0.8 }, Horse: { height: 2.2, speed: 1.2 } };

export function buildAnimals(scene, high) {
  const list = [], loader = new GLTFLoader();
  const homes = (n, offs, shift) => Array.from({ length: n }, (_, i) => trailPoint((i / n) * Math.PI * 2 + shift, offs[i % offs.length]));
  const plan = {
    Cow: homes(high ? 18 : 10, [11, -12], 0.15),
    Pug: homes(8, [-9, 10], 0.5).concat({ x: MACHI.x + 8, z: MACHI.z + 14 }),
    Sheep: homes(4, [24], 1.2).flatMap((p) => [p, { x: p.x + 3, z: p.z + 2 }, { x: p.x - 2, z: p.z + 3 }]),
    Horse: [-14, -19].map((d) => trailPoint(CLIMB + d * 0.0024, 16))
  };
  for (const [name, spots] of Object.entries(plan)) {
    loader.load(`assets/models/${name}.gltf`, (gltf) => {
      const size = new THREE.Box3().setFromObject(gltf.scene).getSize(new THREE.Vector3());
      const scale = KINDS[name].height / size.y;
      gltf.scene.traverse((m) => { if (m.isMesh) { m.castShadow = high; m.frustumCulled = false; } });
      for (const home of spots) {
        const o = clone(gltf.scene);
        o.scale.setScalar(scale);
        o.position.set(home.x, getTerrainHeight(home.x, home.z), home.z);
        o.rotation.y = Math.random() * 7;
        scene.add(o);
        const mixer = new THREE.AnimationMixer(o);
        const clip = (n) => mixer.clipAction(THREE.AnimationClip.findByName(gltf.animations, n));
        const a = { o, mixer, home, speed: KINDS[name].speed, idle: clip('Idle'), walk: clip('WalkSlow'), walking: false, timer: Math.random() * 4 };
        a.idle.play();
        list.push(a);
      }
    });
  }
  return {
    update(dt, player) {
      for (const a of list) {
        const near = a.o.position.distanceToSquared(player) < 120 * 120;
        a.o.visible = near;
        if (!near) continue;
        a.timer -= dt;
        if (a.timer < 0) {
          a.walking = !a.walking;
          a.timer = 3 + Math.random() * 6;
          const [from, to] = a.walking ? [a.idle, a.walk] : [a.walk, a.idle];
          from.fadeOut(0.4); to.reset().fadeIn(0.4).play();
          if (a.walking) {
            const far = Math.hypot(a.o.position.x - a.home.x, a.o.position.z - a.home.z) > 6;
            a.o.rotation.y = far ? Math.atan2(a.home.x - a.o.position.x, a.home.z - a.o.position.z) : Math.random() * 7;
          }
        }
        if (a.walking) {
          const x = a.o.position.x + Math.sin(a.o.rotation.y) * a.speed * dt, z = a.o.position.z + Math.cos(a.o.rotation.y) * a.speed * dt;
          a.o.position.set(x, getTerrainHeight(x, z), z);
        }
        a.mixer.update(dt);
      }
    }
  };
}
