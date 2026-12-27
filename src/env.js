import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { softDot } from './textures.js';

const C = (h) => new THREE.Color(h);
export function createEnvironment(scene, renderer, camera, high) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  scene.fog = new THREE.FogExp2(0xbfd3dd, 0.0032);
  scene.background = C('#0b1022');

  const sky = new Sky(); sky.scale.setScalar(4000);
  const u = sky.material.uniforms;
  u.turbidity.value = 6; u.rayleigh.value = 1.8; u.mieCoefficient.value = 0.006; u.mieDirectionalG.value = 0.85;
  scene.add(sky);

  const hemi = new THREE.HemisphereLight(0xdcecff, 0x5a4a30, 1);
  const sun = new THREE.DirectionalLight(0xfff1cc, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(high ? 2048 : 1024);
  const d = high ? 60 : 40;
  Object.assign(sun.shadow.camera, { left: -d, right: d, top: d, bottom: -d, near: 1, far: 400 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.06;
  scene.add(hemi, sun, sun.target);

  const points = (n, fill, mat) => {
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set(fill(), i * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    const p = new THREE.Points(g, mat); p.frustumCulled = false; scene.add(p); return p;
  };
  const stars = points(1400, () => {
    const t = Math.random() * 7, ph = Math.acos(Math.random() * 0.95);
    return [520 * Math.sin(ph) * Math.cos(t), 520 * Math.cos(ph), 520 * Math.sin(ph) * Math.sin(t)];
  }, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, transparent: true, fog: false }));
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('235,240,255'), fog: false, transparent: true }));
  moon.scale.setScalar(46); scene.add(moon);
  const flies = points(high ? 220 : 90, () => [(Math.random() - 0.5) * 60, 0.4 + Math.random() * 3, (Math.random() - 0.5) * 60],
    new THREE.PointsMaterial({ map: softDot('220,255,120'), size: 0.18, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const rainN = high ? 3500 : 1400;
  const rain = points(rainN, () => [(Math.random() - 0.5) * 70, Math.random() * 30, (Math.random() - 0.5) * 70],
    new THREE.PointsMaterial({ color: '#c8d8e8', size: 0.12, transparent: true, opacity: 0.7, depthWrite: false }));
  rain.visible = false;

  const pmrem = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene(), envSky = new Sky();
  envSky.scale.setScalar(1000); envScene.add(envSky);
  envSky.material.uniforms = sky.material.uniforms;
  let envTarget = null, envHour = -99;

  let composer = null;
  if (high) {
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 }));
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.35, 0.5, 0.92));
    composer.addPass(new OutputPass());
  }

  const dir = new THREE.Vector3(), state = { rain: false, night: 0 };
  function update(hours, player, t, dt) {
    const a = ((hours - 6) / 12) * Math.PI;
    dir.set(Math.cos(a), Math.sin(a) * 0.92, 0.38).normalize();
    const day = THREE.MathUtils.smoothstep(dir.y, -0.08, 0.3);
    const warm = Math.max(0, 1 - Math.abs(dir.y - 0.1) / 0.3);
    const wet = state.rain ? 1 : 0;
    state.night = 1 - day;
    u.sunPosition.value.copy(dir);
    sky.visible = dir.y > -0.12;
    u.turbidity.value = 4 + warm * 6 + wet * 14;
    u.rayleigh.value = 1.4 + warm * 1.6;
    renderer.toneMappingExposure = (0.5 + (1 - day) * 0.8 + warm * 0.08 - wet * 0.1) * (1 - (high ? 0.34 : 0.16) * THREE.MathUtils.smoothstep(dir.y, 0.35, 0.85)); // keep midday from washing out

    const up = dir.y > 0;
    const lightDir = up ? dir : new THREE.Vector3(-0.4, 0.8, 0.3).normalize();
    sun.target.position.copy(player);
    sun.position.copy(player).addScaledVector(lightDir, 160);
    sun.color.copy(C('#fff0d0')).lerp(C('#ff9a4a'), warm);
    if (!up) sun.color.set('#8fa8e8');
    sun.intensity = (up ? 0.3 + day * 3.6 : 0.7) * (1 - wet * 0.6);
    hemi.intensity = 0.55 + day * 0.9;
    hemi.color.copy(C('#4a5c99')).lerp(C('#dcecff'), day);
    scene.fog.color.copy(C('#111a33')).lerp(C('#b9d0de'), day).lerp(C('#e8a06a'), warm * 0.65).lerp(C('#8c98a0'), wet * day);
    const mist = Math.max(0, 1 - Math.abs(hours - 6.3) / 2);
    scene.fog.density = 0.0014 + mist * 0.0022 + wet * 0.004;

    stars.material.opacity = (1 - day) * (1 - wet); stars.position.copy(player);
    moon.material.opacity = (1 - day) * (1 - wet * 0.8); moon.position.copy(player).add(new THREE.Vector3(-180, 240, -300));
    flies.material.opacity = (1 - day) * (1 - wet);
    flies.position.set(player.x + Math.sin(t * 0.3) * 2, player.y + Math.sin(t * 0.8) * 0.4, player.z + Math.cos(t * 0.23) * 2);
    rain.visible = state.rain;
    if (state.rain) {
      rain.position.set(player.x, player.y, player.z);
      const p = rain.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) { let y = p.getY(i) - 26 * dt; if (y < 0) y += 30; p.setY(i, y); }
      p.needsUpdate = true;
    }
    // image-based light follows the sky, refreshed only when the hour has moved
    if (Math.abs(hours - envHour) > 0.4) {
      envHour = hours;
      const next = pmrem.fromScene(envScene, 0, 1, 2000);
      envTarget?.dispose(); envTarget = next;
      scene.environment = day > 0.05 ? next.texture : null;
    }
  }
  return {
    update, state,
    render: () => (composer ? composer.render() : renderer.render(scene, camera)),
    resize: () => composer?.setSize(innerWidth, innerHeight)
  };
}
