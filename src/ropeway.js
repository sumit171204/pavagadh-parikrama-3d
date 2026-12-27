// Udan Khatola: two stations, towers, twin cables, moving cabins, and a ride for the player.
import * as THREE from 'three';
import { Builder, box, cyl, std } from './geo.js';
import { getTerrainHeight } from './terrain.js';
import { STATION_LOW, STATION_UP } from './layout.js';

function signTexture(text) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = '#8e1b1b'; g.fillRect(0, 0, 512, 96);
  g.fillStyle = '#ffe9a8'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 256, 50, 490);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildRopeway(scene) {
  const A = new THREE.Vector3(STATION_LOW.x, STATION_LOW.h, STATION_LOW.z), B = new THREE.Vector3(STATION_UP.x, STATION_UP.h, STATION_UP.z);
  const dir = new THREE.Vector3(B.x - A.x, 0, B.z - A.z).normalize(), side = new THREE.Vector3(-dir.z, 0, dir.x);
  const yaw = Math.atan2(dir.x, dir.z), CABLE = 8, GAP = 3;
  const metal = std('#5c646c', { metalness: 0.7, roughness: 0.4 }), concrete = std('#b9b2a6'), roof = std('#c0392b'), yellow = std('#f1c40f');

  // cable support points: stations plus towers that always clear the ground
  const pts = [A.clone().setY(A.y + CABLE)];
  const towers = 6;
  for (let i = 1; i < towers; i++) {
    const p = A.clone().lerp(B, i / towers);
    p.y = Math.max(p.y + CABLE, getTerrainHeight(p.x, p.z) + 14);
    pts.push(p);
  }
  pts.push(B.clone().setY(B.y + CABLE));

  const b = new Builder();
  pts.slice(1, -1).forEach((p) => {
    const g = getTerrainHeight(p.x, p.z), h = p.y - g + 1.5;
    for (const d of [-1, 1]) b.add(cyl(0.25, 0.55, h, 8), metal, p.x + side.x * d * 1.2, g + h / 2 - 0.5, p.z + side.z * d * 1.2);
    b.add(box(GAP * 2 + 1.5, 0.5, 0.6), metal, p.x, p.y + 0.6, p.z, 0, yaw);
  });
  scene.add(b.build(false));

  const curves = [-1, 1].map((d) => {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => p.clone().addScaledVector(side, d * GAP)), false, 'catmullrom', 0.1);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(c, 160, 0.09, 5), std('#1c1c1c')));
    return c;
  });

  for (const [at, facingUp, name] of [[A, 1, 'UDAN KHATOLA • માંચી · Machi'], [B, -1, 'UDAN KHATOLA • ઉપલું સ્ટેશન · Upper']]) {
    const g = new THREE.Group(), s = new Builder();
    s.add(box(14, 0.5, 13), concrete, 0, 0.1, 0); // boarding platform
    for (const x of [-6.5, 6.5]) for (const z of [-6, 0, 6]) s.add(cyl(0.22, 0.25, 10, 8), metal, x, 5, z);
    s.add(box(15.5, 0.35, 14.5), roof, 0, 10.2, 0);
    s.add(box(13, 0.7, 11), concrete, 0, 10.7, 0);
    for (const x of [-GAP, GAP]) s.add(cyl(1.3, 1.3, 0.3, 20), yellow, x, CABLE + 0.1, -4); // bull wheels
    for (const x of [-6.4, 6.4]) for (let z = -5.5; z <= 5.5; z += 1.4) s.add(cyl(0.06, 0.06, 1.1, 6), metal, x, 0.85, z); // queue rail
    for (const x of [-6.4, 6.4]) s.add(box(0.1, 0.1, 11.5), metal, x, 1.4, 0);
    s.add(box(3.2, 2.8, 2.6), std('#f4ead5'), 9, 1.4, 3); s.add(box(3.6, 0.3, 3), roof, 9, 2.95, 3); // ticket window
    s.add(box(1.6, 0.9, 0.1), std('#222222'), 9, 1.7, 1.66);
    g.add(s.build());
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(13, 2.4), new THREE.MeshBasicMaterial({ map: signTexture(name), side: THREE.DoubleSide }));
    sign.position.set(0, 9, -7.3 * facingUp);
    sign.rotation.y = facingUp > 0 ? Math.PI : 0;
    g.add(sign);
    g.position.copy(at); g.rotation.y = yaw; scene.add(g);
  }

  function cabin(color) {
    const c = new Builder(), paint = std(color, { roughness: 0.3, metalness: 0.3 });
    c.add(cyl(0.09, 0.09, 2, 6), metal, 0, -1, 0);
    c.add(box(2.6, 0.25, 2.6), paint, 0, -2.1, 0);
    c.add(box(2.7, 1, 2.7), paint, 0, -4.05, 0);
    for (const x of [-1.28, 1.28]) for (const z of [-1.28, 1.28]) c.add(box(0.14, 1.5, 0.14), paint, x, -2.9, z);
    c.add(box(2.5, 1.4, 2.5), std('#9fd8ef', { transparent: true, opacity: 0.22, roughness: 0.05 }), 0, -2.85, 0);
    const o = c.build(false); scene.add(o); return o;
  }
  const cars = [];
  for (let i = 0; i < 10; i++) cars.push({ o: cabin(['#e8590c', '#f1c40f', '#c0392b'][i % 3]), t: (i % 5) / 5, lane: i < 5 ? 0 : 1 });
  const mine = cabin('#2e7d32'); mine.visible = false;
  let ride = null;

  return {
    stations: [{ x: A.x, z: A.z, up: true }, { x: B.x, z: B.z, up: false }],
    get riding() { return !!ride; },
    board(up) { ride = { up, t: 0 }; mine.visible = true; },
    /** Returns the rider's position while riding, or the landing spot once arrived. */
    update(dt) {
      for (const c of cars) {
        c.t = (c.t + dt * 0.022) % 1;
        curves[c.lane].getPointAt(c.lane ? 1 - c.t : c.t, c.o.position);
        c.o.rotation.y = yaw;
      }
      for (const c of cars) c.o.visible = !ride || c.o.position.distanceTo(mine.position) > 16;
      if (!ride) return null;
      ride.t = Math.min(1, ride.t + dt / 32);
      const u = ride.up ? ride.t : 1 - ride.t, curve = curves[ride.up ? 0 : 1];
      curve.getPointAt(u, mine.position); mine.rotation.y = yaw;
      const out = { pos: mine.position, dir: dir.clone().multiplyScalar(ride.up ? 1 : -1), progress: ride.t, done: false };
      if (ride.t >= 1) {
        const at = ride.up ? B : A;
        out.done = true; out.land = { x: at.x + side.x * 9, z: at.z + side.z * 9 };
        ride = null; mine.visible = false;
      }
      return out;
    }
  };
}
