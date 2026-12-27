import * as THREE from 'three';
import { STOPS, TOTAL_KM, getStopWorldPos } from './data.js';
import { trailR, trailPoint, trailGap, TRAIL_LENGTH, CLIMB_PATH } from './layout.js';
import { createEating, MEALS } from './eating.js';
import { buildWorld, getTerrainHeight, getWalkHeight, createPilgrimCharacter, walkPose, collide, facing } from './world.js';
import { createEnvironment } from './env.js';
import { createDarshan } from './darshan.js';
import { SoundEngine } from './audio.js';

// ---- Scene & Renderer ----
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
const coarse = matchMedia('(pointer: coarse)').matches;
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const high = (store.get('pv-quality') || (coarse || Math.min(innerWidth, innerHeight) < 700 ? 'low' : 'high')) === 'high';

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.3, 5000);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, high ? 1.75 : 1.25));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const env = createEnvironment(scene, renderer, camera, high);

// ---- Build 3D Pavagadh World ----
const world = buildWorld(scene, high);
const sound = new SoundEngine();
// A few real lights that move to the nearest shrines, so phones stay smooth
const lamps = Array.from({ length: high ? 4 : 2 }, () => { const l = new THREE.PointLight(0xffa145, 0, 34, 1.6); scene.add(l); return l; });
const playerPos = new THREE.Vector3();

// ---- Player Pilgrim Avatar (Realistic Articulated Character) ----
const playerChar = createPilgrimCharacter({
  kurtaColor: 0xff6f00,
  bottomColor: 0xf4ede0,
  skinColor: 0xc2835e,
  shawlColor: 0xffd54f,
  turbanColor: 0xe65100,
  hasStick: true,
  hasPack: true
});
const playerGroup = playerChar.root;
scene.add(playerGroup);

// ---- Game State ----
const startStop = STOPS[0];
const state = {
  started: false,
  paused: false,
  x: Math.cos(startStop.angle) * (startStop.radius - 12),
  z: Math.sin(startStop.angle) * (startStop.radius - 12),
  yaw: Math.atan2(-facing(startStop).x, -facing(startStop).z), // facing the temple door
  pitch: 0.18,
  firstPerson: false,
  timeHours: 6.0, // 0..24
  day: 1,
  stamina: 100,
  water: 100,
  punya: 0,
  walked: 0,
  visitedStops: new Set(),
  completedActions: new Set(),
  nextStopIndex: 0,
  activeStop: null
};

const keys = {};
let isDragging = false;
let lastMouseX = 0;
let lastMouseY = 0;

// ---- UI Elements ----
const elStart = document.getElementById('start-screen');
const elHud = document.getElementById('hud');
const elDayLabel = document.getElementById('hud-day-label');
const elClock = document.getElementById('hud-clock');
const elDist = document.getElementById('hud-distance');
const elBarDist = document.getElementById('bar-distance');
const elStamina = document.getElementById('hud-stamina');
const elBarStamina = document.getElementById('bar-stamina');
const elWater = document.getElementById('hud-water');
const elBarWater = document.getElementById('bar-water');
const elPunya = document.getElementById('hud-punya');
const elStops = document.getElementById('hud-stops');
const elNextName = document.getElementById('hud-next-name');
const elNextDist = document.getElementById('hud-next-dist');
const elPrompt = document.getElementById('prompt');
const elPromptText = document.getElementById('prompt-text');
const elToast = document.getElementById('toast');
const elModal = document.getElementById('modal');
const elGuideModal = document.getElementById('guide-modal');
const elCompleteModal = document.getElementById('complete-modal');
const minimapCtx = document.getElementById('minimap').getContext('2d');

let toastTimer = null;
function showToast(msg, duration = 3200) {
  elToast.textContent = msg;
  elToast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elToast.classList.add('hidden'), duration);
}

// ---- Day / Night Cycle ----
function updateDayNight(dt) {
  if (state.started && !state.paused) {
    state.timeHours += dt / 120; // one game hour in two minutes, never while a panel or map is open
    if (state.timeHours >= 24) { state.timeHours -= 24; state.day += 1; }
  }
  const h = state.timeHours;
  elClock.textContent = `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;
  let period = 'Night';
  if (h >= 5 && h < 8) period = 'Dawn';
  else if (h >= 8 && h < 12) period = 'Morning';
  else if (h >= 12 && h < 17) period = 'Afternoon';
  else if (h >= 17 && h < 19.5) period = 'Evening Aarti';
  elDayLabel.textContent = `Day ${state.day} • ${period}`;
}

// ---- Darshan sanctum ----
const bellSwing = new Map();
function swingBell(stop) {
  const o = world.stopObjs.get(stop.id);
  if (o?.bell) bellSwing.set(o.bell, clock.elapsedTime);
}
const darshan = createDarshan(sound, {
  onBell: swingBell,
  onClose: () => { if (elModal.classList.contains('hidden')) state.paused = false; },
  reward: (stop, id, punya) => {
    const key = `${stop.id}:d-${id}`;
    if (state.completedActions.has(key)) return;
    state.completedActions.add(key);
    state.punya += punya;
    elPunya.textContent = state.punya;
    save();
  }
});

// ---- Save / resume ----
function save() {
  store.set('pv-save2', JSON.stringify({ walked: state.walked, x: state.x, z: state.z, yaw: state.yaw, timeHours: state.timeHours, day: state.day, punya: state.punya,
    nextStopIndex: state.nextStopIndex, visited: [...state.visitedStops], done: [...state.completedActions] }));
}
function restore() {
  try {
    const d = JSON.parse(store.get('pv-save2'));
    if (!d || !Number.isFinite(d.x)) return;
    const { visited, done, ...rest } = d;
    Object.assign(state, rest, { visitedStops: new Set(visited), completedActions: new Set(done) });
  } catch {}
}
restore();
setInterval(() => state.started && save(), 5000);

// Authentic fellow pilgrim dialogues for Pavagadh Parikrama
const PILGRIM_NAMES = [
  'Rameshbhai Patel (Halol)',
  'Meenaben Desai (Vadodara)',
  'Kishorebhai Rathod (Godhra)',
  'Sonalben Parmar (Ahmedabad)',
  'Bharatbhai Chauhan (Champaner)',
  'Gitaben Solanki (Anand)',
  'Dineshbhai Prajapati (Kalol)',
  'Hetalben Joshi (Surat)'
];

const PILGRIM_QUOTES = [
  '“Jay Maa Mahakali! This is my 5th Pavagadh Parikrama. Keep walking with faith, Maa gives all the strength!”',
  '“Take plenty of water at the seva camps on the way. The volunteers here are truly blessed!”',
  '“At Tajpura Narayan Dham tonight there will be warm khichdi Maha Prasad and soulful Gujarati Dayro under the stars.”',
  '“Keep the hill on your right hand all the way. The cliffs of Pavagadh look divine at sunrise!”',
  '“My feet were tired near Kot Kali Mata, but the moment I rang the bell, all fatigue vanished. Jay Mataji!”',
  '“Walk calmly and chant Jay Maa Mahakali. The 44 km feels effortless when we walk together as a sangh.”'
];

let talkingPilgrimRef = null;

function openPilgrimModal(npcObj) {
  state.paused = true;
  state.activeStop = null;
  talkingPilgrimRef = world.pilgrims[npcObj.dialogIdx] || null;
  if (talkingPilgrimRef) {
    talkingPilgrimRef.mesh.lookAt(state.x, talkingPilgrimRef.mesh.position.y, state.z);
    if (talkingPilgrimRef.char) {
      walkPose(talkingPilgrimRef.char, 0, 0);
    }
  }
  sound.playChime();

  const idx = npcObj.dialogIdx || 0;
  const name = PILGRIM_NAMES[idx % PILGRIM_NAMES.length];
  const quote = PILGRIM_QUOTES[idx % PILGRIM_QUOTES.length];
  const nextStop = STOPS[state.nextStopIndex];

  document.getElementById('modal-badge').textContent = 'Fellow Yatri • Sangh';
  document.getElementById('modal-title').textContent = name;
  document.getElementById('modal-subtitle').textContent = 'Walking the 44 km Pavagadh Parikrama';
  document.getElementById('modal-desc').textContent = quote;
  document.getElementById('btn-darshan').classList.add('hidden');

  const actionsDiv = document.getElementById('modal-actions');
  actionsDiv.innerHTML = '';

  const opts = [
    {
      label: '🙏 Chant "Jay Maa Mahakali!"',
      run: () => {
        if (!once(`chant:${idx}:${state.day}`)) return;
        state.punya += 10;
        state.stamina = Math.min(100, state.stamina + 8);
        sound.playChime();
        showToast('“Jay Maa Mahakali!” You exchange warm smiles and blessings. (+10 Punya)', 3200);
      }
    },
    {
      label: '💧 Share Water (Seva)',
      run: () => {
        if (!once(`share:${idx}:${state.day}`)) return;
        state.punya += 20;
        state.water = Math.max(5, state.water - 8);
        sound.playChime();
        showToast('You shared cool water with a fellow pilgrim! (+20 Punya)', 3200);
      }
    },
    {
      label: '🧭 Ask About Next Stop',
      run: () => {
        showToast(`“Next stop is ${nextStop.name} (${nextStop.km.toFixed(1)} km). Stay on the trail!”`, 3800);
      }
    }
  ];

  opts.forEach((o) => {
    const btn = document.createElement('button');
    btn.className = 'action-btn';
    btn.textContent = o.label;
    btn.onclick = o.run;
    actionsDiv.appendChild(btn);
  });

  elModal.classList.remove('hidden');
}

// ---- Interaction & Modals ----
function once(key) {
  if (!state.completedActions.has(key)) { state.completedActions.add(key); return true; }
  showToast('You already did this with them today. Jay Mataji!', 2200);
  return false;
}
const eating = createEating(scene, playerChar, sound);
const clamp = (v) => Math.max(0, Math.min(100, v));
function openStopModal(stop) {
  state.paused = true;
  state.activeStop = stop;
  state.visitedStops.add(stop.id);
  sound.playChime();

  document.getElementById('modal-badge').textContent = stop.badge;
  document.getElementById('modal-title').textContent = stop.name;
  document.getElementById('modal-subtitle').textContent = stop.subtitle;
  document.getElementById('modal-desc').textContent = stop.description;

  const dBtn = document.getElementById('btn-darshan');
  dBtn.classList.toggle('hidden', !darshan.has(stop.id));
  dBtn.onclick = () => darshan.open(stop);

  const actionsDiv = document.getElementById('modal-actions');
  actionsDiv.innerHTML = '';
  stop.actions.forEach((act) => {
    const btn = document.createElement('button');
    const key = `${stop.id}:${act.id}`;
    const already = state.completedActions.has(key);
    btn.className = `action-btn ${already ? 'done' : ''}`;
    btn.textContent = already ? `✓ ${act.label}` : act.label;
    btn.onclick = () => {
      if (act.advanceToDawn && state.completedActions.has(key)) return showToast('You have already rested the night here.', 2600);
      if (MEALS[act.id]) {
        const first = !state.completedActions.has(key);
        state.completedActions.add(key);
        if (first) state.punya += act.punya || 0;
        closeModal();
        state.paused = true;
        showToast(act.msg, 4200);
        eating.start(MEALS[act.id],
          (part) => { state.stamina = clamp(state.stamina + (act.stamina || 0) * part); state.water = clamp(state.water + (act.water || 0) * part); refreshStats(); },
          () => { state.paused = false; save(); });
        return;
      }
      if (act.id === 'bell' || act.id === 'aarti' || act.id === 'finish') { sound.playBell(); swingBell(stop); }
      else sound.playChime();

      if (!state.completedActions.has(key)) {
        state.completedActions.add(key);
        state.punya += act.punya || 0;
        btn.classList.add('done');
        btn.textContent = `✓ ${act.label}`;
      }
      state.stamina = Math.max(0, Math.min(100, state.stamina + (act.stamina || 0)));
      state.water = Math.max(0, Math.min(100, state.water + (act.water || 0)));

      if (act.advanceToDawn) {
        state.day = Math.max(2, state.day + 1);
        state.timeHours = 6.0;
        state.stamina = 100;
        state.water = 100;
      }

      showToast(act.msg, 3600);
      save();
      if (darshan.has(stop.id) && act.id !== 'finish' && ['bell', 'aarti', 'darshan', 'abhishek'].includes(act.id)) darshan.open(stop);

      if (act.isFinal) {
        closeModal();
        document.getElementById('sum-punya').textContent = state.punya;
        document.getElementById('sum-stops').textContent = `${state.visitedStops.size}/${STOPS.length}`;
        document.getElementById('sum-time').textContent = `Day ${state.day}`;
        document.getElementById('sum-text').textContent = 'You walked the 44 km circle with the hill on your right and came back to Vagheshwari Mata.' + (state.completedActions.has('tajpur-night-stay:sleep') ? ' You rested the night at Tajpura Narayan Dham.' : '') + ' The summit is still open: climb up for Maa Mahakali\'s darshan.';
        state.paused = true;
        elCompleteModal.classList.remove('hidden');
      }
    };
    actionsDiv.appendChild(btn);
  });

  // Advance nextStopIndex if player just visited it
  const idx = STOPS.findIndex((s) => s.id === stop.id);
  if (idx >= state.nextStopIndex && idx < STOPS.length - 1) {
    state.nextStopIndex = idx + 1;
  }

  elModal.classList.remove('hidden');
}

function closeModal() {
  state.paused = false;
  state.activeStop = null;
  talkingPilgrimRef = null;
  elModal.classList.add('hidden');
}

const anyPanelOpen = () => [elModal, elGuideModal, elCompleteModal].some((m) => !m.classList.contains('hidden'));
function openGuideModal() {
  if (world.ropeway.riding || eating.active) return;
  state.paused = true;
  const list = document.getElementById('guide-list');
  list.innerHTML = '';
  STOPS.forEach((s, i) => {
    const visited = state.visitedStops.has(s.id);
    const row = document.createElement('div');
    row.className = `guide-item ${visited ? 'visited' : ''}`;
    row.innerHTML = `
      <div>
        <b>${i + 1}. ${s.name}</b> <span style="color:#ffb84d;font-size:11px;">(${s.km.toFixed(1)} km)</span>
        <div style="font-size:11px;color:#cbb59c;">${s.badge}</div>
      </div>
      <button>${visited ? 'Revisit' : 'Go Here'}</button>
    `;
    row.querySelector('button').onclick = () => {
      teleportToStop(s);
      elGuideModal.classList.add('hidden');
      closeModal();
    };
    list.appendChild(row);
  });
  elGuideModal.classList.remove('hidden');
}

function teleportToStop(stop) {
  const pos = getStopWorldPos(stop), f = facing(stop);
  const back = stop.type === 'night' ? 13 : stop.isSummit ? 13.5 : 12;
  state.x = pos.x + f.x * back;
  state.z = pos.z + f.z * back;
  state.yaw = Math.atan2(-f.x, -f.z);
  showToast(`Arrived near ${stop.name}`);
}

// ---- Minimap Renderer ----
function drawMinimap() {
  const ctx = minimapCtx;
  const w = 180;
  const cx = w / 2;
  const cy = w / 2;
  const scale = 0.165;
  const line = (pts, color, width) => {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath();
    pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](cx + p.x * scale, cy + p.z * scale));
    ctx.stroke();
  };

  ctx.clearRect(0, 0, w, w);
  ctx.fillStyle = '#3a4a2b';
  ctx.beginPath();
  ctx.arc(cx, cy, 300 * scale, 0, Math.PI * 2);
  ctx.fill();

  line(Array.from({ length: 181 }, (_, i) => trailPoint((i / 180) * Math.PI * 2)), 'rgba(255, 190, 77, 0.7)', 2.5);
  line(CLIMB_PATH, '#e8d3a8', 1.5);
  line(world.ropeway.stations, '#ff5a5a', 1.5);

  // Stops
  STOPS.forEach((s) => {
    if (s.id === 'vagheshwari-finish') return;
    const p = getStopWorldPos(s);
    const sx = cx + p.x * scale;
    const sy = cy + p.z * scale;
    ctx.fillStyle =
      s.type === 'night' ? '#a29bfe' : s.type === 'camp' ? '#2ecc71' : '#ff9f43';
    ctx.beginPath();
    ctx.arc(sx, sy, s.isSummit ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
  });

  // Player arrow
  const px = cx + state.x * scale;
  const pz = cy + state.z * scale;
  ctx.fillStyle = '#00e5ff';
  ctx.beginPath();
  ctx.arc(px, pz, 4.5, 0, Math.PI * 2);
  ctx.fill();
}

let activePilgrim = null;

// ---- Ropeway & interaction ----
let nearStation = null;
function interact() {
  if (!state.started || state.paused) return;
  if (state.activeStop) openStopModal(state.activeStop);
  else if (nearStation) {
    world.ropeway.board(nearStation.up);
    state.paused = true;
    showToast(nearStation.up ? 'Udan Khatola: going up to Maa Mahakali' : 'Udan Khatola: going down to Machi', 4000);
  } else if (activePilgrim) openPilgrimModal(activePilgrim);
}
function refreshStats() {
  elStamina.textContent = `${Math.round(state.stamina)}%`;
  elBarStamina.style.width = `${state.stamina}%`;
  elWater.textContent = `${Math.round(state.water)}%`;
  elBarWater.style.width = `${state.water}%`;
  elPunya.textContent = state.punya;
}
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

// ---- Input Events ----
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (!state.started) return;
  if (darshan.isOpen) {
    if (e.code === 'Escape') darshan.close();
    if (e.code === 'KeyE' || e.code === 'Space') { e.preventDefault(); if (!e.repeat) darshan.ring(); }
    return;
  }
  if (e.code === 'KeyR') toggleRain();
  if (e.code === 'KeyP') takePhoto();

  if (world.ropeway.riding || eating.active) return;
  if (e.code === 'KeyE' && !state.paused) {
    interact();
  } else if (e.code === 'KeyV') {
    state.firstPerson = !state.firstPerson;
    showToast(state.firstPerson ? 'First-Person Pilgrim View' : 'Third-Person View', 1600);
  } else if (e.code === 'KeyT') {
    state.timeHours = (state.timeHours + 4) % 24;
  } else if (e.code === 'KeyG') {
    if (elGuideModal.classList.contains('hidden')) openGuideModal();
    else {
      elGuideModal.classList.add('hidden');
      state.paused = anyPanelOpen();
    }
  } else if (e.code === 'KeyN' && !state.paused) {
    teleportToStop(STOPS[state.nextStopIndex]);
  } else if (e.code === 'Escape') {
    closeModal();
    elGuideModal.classList.add('hidden');
    state.paused = false;
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

renderer.domElement.addEventListener('mousedown', (e) => {
  isDragging = true;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
});
window.addEventListener('mouseup', () => (isDragging = false));
window.addEventListener('mousemove', (e) => {
  if (!isDragging || state.paused || !state.started) return;
  const dx = e.clientX - lastMouseX;
  const dy = e.clientY - lastMouseY;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
  state.yaw -= dx * 0.0055;
  state.pitch = Math.max(-0.2, Math.min(0.65, state.pitch + dy * 0.004));
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  env.resize();
});

// ---- Button Listeners ----
document.getElementById('btn-start').onclick = () => {
  sound.init();
  sound.playBell();
  state.started = true;
  elStart.classList.add('hidden');
  elHud.classList.remove('hidden');
  showToast('Jay Maa Mahakali! Walk up to Vagheshwari Mata Mandir and tap E to interact.', 4200);
};
document.getElementById('btn-modal-close').onclick = closeModal;
document.getElementById('btn-cam').onclick = () => {
  state.firstPerson = !state.firstPerson;
};
document.getElementById('btn-time').onclick = () => {
  state.timeHours = (state.timeHours + 4) % 24;
};
document.getElementById('btn-teleport').onclick = () => {
  if (!state.paused) teleportToStop(STOPS[state.nextStopIndex]);
};
document.getElementById('btn-sound').onclick = (e) => {
  sound.init();
  const muted = sound.toggleMute();
  e.target.textContent = muted ? '🔇 Muted' : '🔊 Audio';
};
document.getElementById('btn-guide').onclick = openGuideModal;
document.getElementById('btn-guide-close').onclick = () => {
  elGuideModal.classList.add('hidden');
  state.paused = anyPanelOpen();
};
document.getElementById('btn-continue').onclick = () => { elCompleteModal.classList.add('hidden'); state.paused = false; };
function toggleRain() {
  env.state.rain = !env.state.rain;
  showToast(env.state.rain ? '🌧️ Monsoon on Pavagadh' : '☀️ Clear sky', 1800);
}
function takePhoto() {
  env.render();
  renderer.domElement.toBlob((blob) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'pavagadh-yatra.png'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
}
document.getElementById('btn-rain').onclick = toggleRain;
document.getElementById('btn-photo').onclick = takePhoto;
const qBtn = document.getElementById('btn-quality');
qBtn.textContent = high ? '✨ High' : '⚡ Fast';
qBtn.onclick = () => { save(); store.set('pv-quality', high ? 'low' : 'high'); location.reload(); };
document.getElementById('btn-restart').onclick = () => {
  state.started = false;
  store.set('pv-save2', '');
  location.reload();
};

// Tap-to-interact on the bottom prompt banner
elPrompt.onclick = interact;

// ---- Mobile Touch Controls (Virtual Joystick + Touch-Drag Look + Action Buttons) ----
let joyX = 0; // -1..1 (right)
let joyY = 0; // -1..1 (forward)
let joyTouchId = null;
let lookTouchId = null;
let lastTouchX = 0;
let lastTouchY = 0;
let mobileRun = false;

const elJoyBase = document.getElementById('joystick-base');
const elJoyKnob = document.getElementById('joystick-knob');
const elMobileRun = document.getElementById('btn-mobile-run');
const elMobileInteract = document.getElementById('btn-mobile-interact');

function updateJoystick(clientX, clientY) {
  const rect = elJoyBase.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const maxR = rect.width * 0.42;
  let dx = clientX - cx;
  let dy = clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > maxR) {
    dx = (dx / dist) * maxR;
    dy = (dy / dist) * maxR;
  }
  elJoyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  joyX = dx / maxR;
  joyY = -dy / maxR;
}

function resetJoystick() {
  joyTouchId = null;
  joyX = 0;
  joyY = 0;
  elJoyKnob.style.transform = 'translate(0px, 0px)';
}

elJoyBase.addEventListener('touchstart', (e) => {
  e.preventDefault();
  const t = e.changedTouches[0];
  joyTouchId = t.identifier;
  updateJoystick(t.clientX, t.clientY);
}, { passive: false });

elJoyBase.addEventListener('touchmove', (e) => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    if (t.identifier === joyTouchId) {
      updateJoystick(t.clientX, t.clientY);
    }
  }
}, { passive: false });

elJoyBase.addEventListener('touchend', (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === joyTouchId) resetJoystick();
  }
});
elJoyBase.addEventListener('touchcancel', resetJoystick);

// Touch-drag on 3D canvas to look around
renderer.domElement.addEventListener('touchstart', (e) => {
  if (!state.started || state.paused || lookTouchId !== null) return;
  const t = e.changedTouches[0];
  lookTouchId = t.identifier;
  lastTouchX = t.clientX;
  lastTouchY = t.clientY;
}, { passive: true });

renderer.domElement.addEventListener('touchmove', (e) => {
  if (!state.started || state.paused) return;
  for (const t of e.changedTouches) {
    if (t.identifier === lookTouchId) {
      e.preventDefault();
      const dx = t.clientX - lastTouchX;
      const dy = t.clientY - lastTouchY;
      lastTouchX = t.clientX;
      lastTouchY = t.clientY;
      state.yaw -= dx * 0.0065;
      state.pitch = Math.max(-0.2, Math.min(0.65, state.pitch + dy * 0.005));
    }
  }
}, { passive: false });

renderer.domElement.addEventListener('touchend', (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === lookTouchId) lookTouchId = null;
  }
});
renderer.domElement.addEventListener('touchcancel', () => (lookTouchId = null));

elMobileRun.onclick = () => {
  mobileRun = !mobileRun;
  elMobileRun.classList.toggle('active', mobileRun);
};

elMobileInteract.onclick = interact;

// ---- Main Animation Loop ----
const clock = new THREE.Clock();
const camPos = new THREE.Vector3(), camTarget = new THREE.Vector3();
let stride = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  const elapsed = clock.elapsedTime;

  updateDayNight(dt);
  world.update(elapsed, dt, playerGroup.position);
  darshan.update(dt);
  for (const [bell, t0] of bellSwing) {
    const age = elapsed - t0;
    bell.rotation.x = Math.sin(age * 7) * 0.6 * Math.exp(-age * 0.8);
    if (age > 6) { bell.rotation.x = 0; bellSwing.delete(bell); }
  }

  // Animate walking pilgrim NPCs with realistic arm/leg swing (stop & face player when talking!)
  world.pilgrims.forEach((p) => {
    if (p === talkingPilgrimRef) {
      p.mesh.lookAt(state.x, p.mesh.position.y, state.z);
      return;
    }
    p.angle += p.speed * dt; // clockwise: the hill stays on the right hand
    const r = trailR(p.angle) + p.radiusOffset;
    const x = Math.cos(p.angle) * r;
    const z = Math.sin(p.angle) * r;
    const y = getTerrainHeight(x, z);
    p.mesh.position.set(x, y + Math.abs(Math.sin(elapsed * 6.2 + p.phase)) * 0.04, z);
    const ahead = trailPoint(p.angle + 0.01, p.radiusOffset);
    p.mesh.rotation.y = Math.atan2(ahead.x - x, ahead.z - z);
    p.mesh.visible = p.mesh.position.distanceToSquared(playerGroup.position) < 110 * 110;
    if (p.mesh.visible) walkPose(p.char, elapsed * 6.2 + p.phase, 0.85);
  });

  // Player Movement (Keyboard + Mobile Virtual Joystick)
  let isPlayerMoving = false;
  let isPlayerRunning = false;
  if (state.started && !state.paused) {
    let moveF = joyY;
    let moveR = joyX;
    if (keys['KeyW'] || keys['ArrowUp']) moveF += 1;
    if (keys['KeyS'] || keys['ArrowDown']) moveF -= 1;
    if (keys['KeyA'] || keys['ArrowLeft']) moveR -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) moveR += 1;

    const moving = Math.abs(moveF) > 0.08 || Math.abs(moveR) > 0.08;
    const running = (keys['ShiftLeft'] || keys['ShiftRight'] || mobileRun) && state.stamina > 15;
    isPlayerMoving = moving;
    isPlayerRunning = running;
    const tired = state.stamina < 25, thirsty = state.water < 15;
    if (tired !== state.tired) { state.tired = tired; if (tired) showToast('You are tired. Stand still for a moment, or rest at a seva camp.', 3600); }
    const speed = (running ? 18 : 8) * (tired ? 0.6 : 1) * (thirsty ? 0.8 : 1);

    if (moving) {
      const len = Math.hypot(moveF, moveR);
      moveF /= len;
      moveR /= len;
      const forwardX = Math.sin(state.yaw);
      const forwardZ = Math.cos(state.yaw);
      const rightX = -Math.cos(state.yaw);
      const rightZ = Math.sin(state.yaw);

      state.x += (forwardX * moveF + rightX * moveR) * speed * dt;
      state.z += (forwardZ * moveF + rightZ * moveR) * speed * dt;

      if (trailGap(state.x, state.z) < 14) state.walked += speed * dt; // only walking the route counts
      Object.assign(state, collide(state.x, state.z));

      // Soft world boundary
      const dOrigin = Math.hypot(state.x, state.z), limit = trailR(Math.atan2(state.z, state.x)) + 90;
      if (dOrigin > limit) {
        state.x *= limit / dOrigin;
        state.z *= limit / dOrigin;
      }

      // Gentle stamina & hydration drain
      state.stamina = Math.max(10, state.stamina - (running ? 2.6 : 0.7) * (thirsty ? 2 : 1) * dt);
      state.water = Math.max(5, state.water - (running ? 1.8 : 0.7) * dt);
      sound.playFootstep(running);
    } else {
      state.stamina = Math.min(100, state.stamina + 1.5 * dt);
    }
  }

  // Ground player avatar on terrain OR temple stairs/plinth & animate walking limbs
  const py = getWalkHeight(state.x, state.z);
  const gaitAmt = isPlayerMoving ? (isPlayerRunning ? 1.25 : 1) : 0;
  stride += dt * (isPlayerRunning ? 12 : 8) * (isPlayerMoving ? 1 : 0);
  playerGroup.position.set(state.x, py + Math.abs(Math.sin(stride)) * 0.05 * gaitAmt, state.z);
  playerGroup.rotation.y = state.yaw;
  playerGroup.visible = !state.firstPerson;
  walkPose(playerChar, stride, gaitAmt);
  eating.update(dt);

  // Camera
  if (!state.started) {
    const a = elapsed * 0.05 + 1.2;
    camera.position.set(Math.cos(a) * 560, 230, Math.sin(a) * 560);
    camera.lookAt(0, 40, 0);
    camPos.copy(camera.position);
  } else if (eating.active) {
    const f = state.yaw + 0.65;
    camPos.lerp(camTarget.set(state.x + Math.sin(f) * 3.2, py + 1.9, state.z + Math.cos(f) * 3.2), 1 - Math.exp(-dt * 5));
    camera.position.copy(camPos);
    camera.lookAt(state.x, py + 1.35, state.z);
  } else if (state.firstPerson) {
    camera.position.set(state.x, py + 1.75, state.z);
    camera.lookAt(state.x + Math.sin(state.yaw) * 10, py + 1.75 - state.pitch * 6, state.z + Math.cos(state.yaw) * 10);
    camPos.copy(camera.position);
  } else {
    const dist = 7.5;
    camTarget.set(state.x - Math.sin(state.yaw) * dist, py + 2.4 + state.pitch * 7, state.z - Math.cos(state.yaw) * dist);
    camTarget.y = Math.max(camTarget.y, getTerrainHeight(camTarget.x, camTarget.z) + 1.5);
    if (camPos.distanceToSquared(camTarget) > 900) camPos.copy(camTarget);
    camPos.lerp(camTarget, 1 - Math.exp(-dt * 9));
    camera.position.copy(camPos);
    camera.lookAt(state.x, py + 1.7, state.z);
  }

  const ride = world.ropeway.update(dt);
  if (ride) {
    // ride inside the green cabin, looking ahead and down the hill
    playerGroup.visible = false;
    elPrompt.classList.add('hidden');
    camera.position.copy(ride.pos).addScaledVector(ride.dir, -0.8); camera.position.y -= 2.5;
    camera.lookAt(ride.pos.x + ride.dir.x * 30, ride.pos.y - 7, ride.pos.z + ride.dir.z * 30);
    state.x = ride.pos.x; state.z = ride.pos.z;
    if (ride.done) {
      state.x = ride.land.x; state.z = ride.land.z; state.paused = false;
      state.yaw = Math.atan2(ride.dir.x, ride.dir.z);
      showToast('Arrived. Jay Maa Mahakali!'); save();
    }
  }

  playerPos.copy(ride ? ride.pos : playerGroup.position);
  env.update(state.timeHours, playerPos, elapsed, dt);
  const near = world.lights.map((p) => [p.distanceToSquared(playerPos), p]).sort((a, b) => a[0] - b[0]);
  lamps.forEach((l, i) => { l.position.copy(near[i][1]); l.intensity = 6 + env.state.night * 34; });
  const night = STOPS.find((s) => s.type === 'night'), np = getStopWorldPos(night);
  const evening = state.timeHours >= 19 || state.timeHours < 0.5;
  world.garba.on = evening;
  sound.garba(state.started && evening && !darshan.isOpen && Math.hypot(state.x - np.x, state.z - np.z) < 60);
  world.garba.beat = sound.beat;

  // Proximity check for stops
  if (state.started && !state.paused) {
    let closest = null;
    let closestDist = Infinity;
    STOPS.forEach((s) => {
      // start and finish share one spot: offer the finish only at the end of the yatra
      const finishing = STOPS.every((q) => q.optional || q.id === 'vagheshwari-finish' || state.visitedStops.has(q.id));
      if (s.id === (finishing ? 'vagheshwari-start' : 'vagheshwari-finish')) return;
      const p = getStopWorldPos(s);
      const d = Math.hypot(state.x - p.x, state.z - p.z);
      if (d < closestDist) {
        closestDist = d;
        closest = s;
      }
    });

    nearStation = world.ropeway.stations.find((s) => Math.hypot(state.x - s.x, state.z - s.z) < 13) || null;
    if (closest && closestDist < (closest.isSummit ? 26 : 19)) {
      nearStation = null;
      state.activeStop = closest;
      activePilgrim = null;
      elPromptText.textContent = `Interact: ${closest.name}`;
      elPrompt.classList.remove('hidden');
      elMobileInteract.classList.remove('disabled');
    } else {
      state.activeStop = null;
      if (nearStation) {
        activePilgrim = null;
        elPromptText.textContent = nearStation.up ? 'Ride ropeway up' : 'Ride ropeway down';
        elPrompt.classList.remove('hidden');
        elMobileInteract.classList.remove('disabled');
      } else {
      // Check nearby walking pilgrim NPCs to talk to!
      let nearNpc = null;
      let nearNpcDist = 7.5;
      world.pilgrims.forEach((p, idx) => {
        const d = Math.hypot(state.x - p.mesh.position.x, state.z - p.mesh.position.z);
        if (d < nearNpcDist) {
          nearNpcDist = d;
          nearNpc = { ...p, dialogIdx: idx };
        }
      });
      if (nearNpc) {
        activePilgrim = nearNpc;
        elPromptText.textContent = `Talk: ${PILGRIM_NAMES[nearNpc.dialogIdx % PILGRIM_NAMES.length]}`;
        elPrompt.classList.remove('hidden');
        elMobileInteract.classList.remove('disabled');
      } else {
        activePilgrim = null;
        elPrompt.classList.add('hidden');
        elMobileInteract.classList.add('disabled');
      }
      }
    }

    // HUD updates
    const nextStop = STOPS[state.nextStopIndex];
    const nextPos = getStopWorldPos(nextStop);
    const nextD = Math.round(Math.hypot(state.x - nextPos.x, state.z - nextPos.z));
    elNextName.textContent = nextStop.name;
    elNextDist.textContent = `${nextD} m away`;

    const kmDone = Math.min(TOTAL_KM, (state.walked / TRAIL_LENGTH) * TOTAL_KM);
    elDist.textContent = `${kmDone.toFixed(1)} / ${TOTAL_KM.toFixed(1)} km`;
    elBarDist.style.width = `${(kmDone / TOTAL_KM) * 100}%`;

    elStamina.textContent = `${Math.round(state.stamina)}%`;
    elBarStamina.style.width = `${state.stamina}%`;
    elWater.textContent = `${Math.round(state.water)}%`;
    elBarWater.style.width = `${state.water}%`;
    elPunya.textContent = state.punya;
    elStops.textContent = `${state.visitedStops.size}/${STOPS.length}`;

    drawMinimap();
  }

  env.render();
}

animate();
