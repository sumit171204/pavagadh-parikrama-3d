import { idolCanvas } from './textures.js';

// Public-domain Ravi Varma era artwork on Wikimedia Commons (loaded by the player's browser)
const commons = (name) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(name)}?width=800`;
const ART = {
  ambika: ['Ambika from Ravi Varma press.jpg', 'Mahishasura-mardini.jpg'],
  kali: ['Kali by Raja Ravi Varma.jpg', 'Ravi Varma Press Kali.jpg', 'Raja Ravi Varma - Kali.jpg'],
  shiva: ['An Oleograph of Shiva, Parvati and Nandi by Raja Ravi Varma.jpg', 'Siva-parvati-by-raja-ravi-varma.jpg', 'Shiva Parvati Ganesha.jpg'],
  hanuman: ["Hanuman fetches the herb-bearing mountain, in a print from the Ravi Varma Press, 1910's.jpg", 'HANUMAN LIFTS HILL.jpg']
};
const SHRINE = {
  'vagheshwari-start': ['ambika', 'devi', 'જય વાઘેશ્વરી માતાજી', 'ૐ દું દુર્ગાયૈ નમઃ'],
  'vagheshwari-finish': ['ambika', 'devi', 'જય વાઘેશ્વરી માતાજી', 'ૐ દું દુર્ગાયૈ નમઃ'],
  'taplalav-hanuman': ['hanuman', 'hanuman', 'જય શ્રી હનુમાન', 'ૐ હં હનુમતે નમઃ'],
  'chhatardivav-shiv': ['shiva', 'shiva', 'હર હર મહાદેવ', 'ૐ નમઃ શિવાય'],
  'siddhnath-shiv': ['shiva', 'shiva', 'જય સિદ્ધનાથ મહાદેવ', 'ૐ નમઃ શિવાય'],
  'kedareshwar-shiv': ['shiva', 'shiva', 'જય કેદારેશ્વર મહાદેવ', 'ૐ નમઃ શિવાય'],
  'gupteshwar-shiv': ['shiva', 'shiva', 'જય ગુપ્તેશ્વર મહાદેવ', 'ૐ નમઃ શિવાય'],
  'khuneshwar-shiv': ['shiva', 'shiva', 'જય ખૂણેશ્વર મહાદેવ', 'ૐ નમઃ શિવાય'],
  'kot-kali': ['kali', 'devi', 'જય મહાકાળી મા', 'ૐ ક્રીં કાલિકાયૈ નમઃ'],
  'mahakali-summit': ['kali', 'devi', 'જય મહાકાળી મા', 'ૐ ઐં હ્રીં ક્લીં ચામુંડાયૈ વિચ્ચે']
};
const $ = (id) => document.getElementById(id);

export function createDarshan(sound, hooks) {
  const root = $('darshan'), img = $('d-img'), bell = $('d-bell'), thali = $('d-thali'), stage = $('d-stage');
  let stop = null, angle = 0, velocity = 0, turn = 0, lastAngle = null, circles = 0, loadId = 0;

  function load(id) {
    const [art, idol] = SHRINE[id], mine = ++loadId;
    const queue = [[`assets/darshan/${id}.jpg`, 'તમારો ફોટો · your photo'], ...ART[art].map((n) => [commons(n), `Wikimedia Commons · ${n}`])];
    // painted murti shows at once, artwork replaces it when it arrives
    img.src = idolCanvas(idol).toDataURL('image/jpeg', 0.9);
    $('d-credit').textContent = 'Painted murti';
    const next = () => {
      const item = queue.shift();
      if (!item) return;
      const probe = new Image();
      probe.onload = () => { if (mine === loadId) { img.src = probe.src; $('d-credit').textContent = item[1]; } };
      probe.onerror = next;
      probe.src = item[0];
    };
    next();
  }

  function open(s) {
    stop = s; circles = 0; turn = 0; lastAngle = null;
    load(s.id);
    $('d-title').textContent = SHRINE[s.id][2];
    $('d-mantra').textContent = SHRINE[s.id][3];
    $('d-status').textContent = 'ઘંટ વગાડો · Tap the bell';
    thali.classList.add('hidden');
    root.classList.remove('hidden');
  }
  function close() { root.classList.add('hidden'); hooks.onClose(); }

  function ring() {
    velocity += velocity >= 0 ? 260 : -260;
    sound.playBell();
    hooks.onBell(stop);
    hooks.reward(stop, 'bell', 15);
  }

  function shower(chars, n = 46) {
    for (let i = 0; i < n; i++) {
      const f = document.createElement('span');
      f.className = 'petal';
      f.textContent = chars[i % chars.length];
      f.style.left = `${Math.random() * 100}%`;
      f.style.animationDelay = `${Math.random() * 1.2}s`;
      f.style.fontSize = `${14 + Math.random() * 18}px`;
      stage.appendChild(f);
      setTimeout(() => f.remove(), 4800);
    }
  }

  function moveThali(x, y) {
    const r = stage.getBoundingClientRect();
    thali.style.left = `${x - r.left}px`; thali.style.top = `${y - r.top}px`;
    const a = Math.atan2(y - (r.top + r.height / 2), x - (r.left + r.width / 2));
    if (lastAngle !== null) turn += Math.atan2(Math.sin(a - lastAngle), Math.cos(a - lastAngle));
    lastAngle = a;
    if (Math.abs(turn) > Math.PI * 2) {
      turn = 0; circles++;
      sound.playBell(0.45);
      $('d-status').textContent = circles < 7 ? `આરતી ${circles}/7` : 'આરતી સંપૂર્ણ 🙏 Aarti complete';
      if (circles === 7) { shower(['🌺', '🌼', '🌸']); sound.playShankh(); hooks.reward(stop, 'aarti', 100); }
    }
  }
  let dragging = false;
  stage.addEventListener('pointerdown', (e) => {
    if (thali.classList.contains('hidden')) return;
    dragging = true; lastAngle = null; stage.setPointerCapture(e.pointerId); moveThali(e.clientX, e.clientY);
  });
  stage.addEventListener('pointermove', (e) => dragging && moveThali(e.clientX, e.clientY));
  stage.addEventListener('pointerup', () => (dragging = false));

  bell.addEventListener('pointerdown', (e) => { e.stopPropagation(); ring(); });
  $('d-flower').onclick = () => { shower(['🌺', '🌼', '🌸', '🏵️']); sound.playChime(); hooks.reward(stop, 'flower', 20); $('d-status').textContent = 'પુષ્પ અર્પણ · Flowers offered'; };
  $('d-offer').onclick = () => { shower(['🥥', '🔴'], 14); sound.playChime(); hooks.reward(stop, 'offer', 30); $('d-status').textContent = 'શ્રીફળ અને ચૂંદડી અર્પણ · Coconut and chunri offered'; };
  $('d-aarti').onclick = () => {
    thali.classList.remove('hidden'); thali.style.left = '50%'; thali.style.top = '80%';
    circles = 0; turn = 0;
    $('d-status').textContent = 'થાળીને ગોળ ફેરવો · Drag the thali in circles (7)';
  };
  $('d-shankh').onclick = () => { sound.playShankh(); hooks.reward(stop, 'shankh', 10); };
  $('d-close').onclick = close;

  return {
    has: (id) => id in SHRINE,
    open, close, ring,
    get isOpen() { return !root.classList.contains('hidden'); },
    update(dt) {
      velocity += (-angle * 60 - velocity * 1.6) * dt;
      angle += velocity * dt;
      if (this.isOpen) bell.style.transform = `translateX(-50%) rotate(${angle}deg)`;
    }
  };
}
