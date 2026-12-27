import * as THREE from 'three';

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, rx = 1, ry = 1) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// Seamless grain used to break up the flat terrain colours
export function detailTexture() {
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#b4b4b4'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * 512, y = Math.random() * 512;
    const r = Math.random() < 0.03 ? 6 + Math.random() * 14 : 1 + Math.random() * 3;
    const v = 90 + Math.random() * 165;
    g.fillStyle = `rgba(${v},${v},${v},${0.15 + Math.random() * 0.35})`;
    for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) {
      g.beginPath(); g.arc(x + ox, y + oy, r, 0, 7); g.fill();
    }
  }
  const t = tex(c); t.colorSpace = THREE.NoColorSpace; return t;
}

export function stoneTexture(base = '#d9c3a0', rx = 2, ry = 2) {
  const [c, g] = canvas(256, 256);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    const off = (y / 32) % 2 ? 32 : 0;
    for (let x = -off; x < 256; x += 64) {
      g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,240,215' : '90,60,35'},${Math.random() * 0.13})`;
      g.fillRect(x, y, 64, 32);
      g.strokeStyle = 'rgba(70,45,25,.45)'; g.lineWidth = 2; g.strokeRect(x, y, 64, 32);
    }
    // carved bead row
    if (y % 128 === 0) for (let x = 4; x < 256; x += 12) {
      g.fillStyle = 'rgba(80,52,28,.5)'; g.beginPath(); g.arc(x, y + 6, 3.5, 0, 7); g.fill();
    }
  }
  for (let i = 0; i < 3500; i++) {
    g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,245,225' : '60,40,25'},${Math.random() * 0.2})`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  return tex(c, rx, ry);
}

// A spray of leaves with transparent background, used on tree canopy cards
export function leafTexture() {
  const [c, g] = canvas(256, 256);
  for (let i = 0; i < 230; i++) {
    const a = Math.random() * 7, r = Math.sqrt(Math.random()) * 108;
    g.save(); g.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); g.rotate(Math.random() * 7);
    g.fillStyle = `hsl(${82 + Math.random() * 38},${42 + Math.random() * 25}%,${20 + Math.random() * 24}%)`;
    g.beginPath(); g.ellipse(0, 0, 15, 7, 0, 0, 7); g.fill(); g.restore();
  }
  return tex(c);
}

export function grassTexture() {
  const [c, g] = canvas(128, 128);
  for (let i = 0; i < 34; i++) {
    const x = 12 + Math.random() * 104, tip = x + (Math.random() - 0.5) * 46, h = 50 + Math.random() * 76;
    g.fillStyle = `hsl(${58 + Math.random() * 42},${40 + Math.random() * 20}%,${28 + Math.random() * 28}%)`;
    g.beginPath(); g.moveTo(x - 3, 128); g.quadraticCurveTo(x, 128 - h * 0.6, tip, 128 - h); g.lineTo(x + 3, 128); g.fill();
  }
  return tex(c);
}

export function softDot(color = '255,220,150') {
  const [c, g] = canvas(64, 64);
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, `rgba(${color},1)`); gr.addColorStop(1, `rgba(${color},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return tex(c);
}

// Painted idol used inside the 3D sanctum and as the offline darshan picture
export function idolCanvas(kind) {
  const [c, g] = canvas(512, 640);
  const bg = g.createRadialGradient(256, 290, 30, 256, 320, 420);
  bg.addColorStop(0, '#ffcf55'); bg.addColorStop(0.45, '#a5270d'); bg.addColorStop(1, '#2a0703');
  g.fillStyle = bg; g.fillRect(0, 0, 512, 640);
  g.strokeStyle = 'rgba(255,215,90,.5)'; g.lineWidth = 5;
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    g.beginPath(); g.moveTo(256 + Math.cos(a) * 185, 290 + Math.sin(a) * 185);
    g.lineTo(256 + Math.cos(a) * 240, 290 + Math.sin(a) * 240); g.stroke();
  }
  const oval = (x, y, rx, ry, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  const crown = (x, y, w) => {
    g.fillStyle = '#ffc928'; g.beginPath(); g.moveTo(x - w, y);
    [[-w * 1.05, -w * 0.7], [-w * 0.55, -w * 0.45], [-w * 0.3, -w * 1.05], [0, -w * 0.7], [0, -w * 1.45],
     [0, -w * 0.7], [w * 0.3, -w * 1.05], [w * 0.55, -w * 0.45], [w * 1.05, -w * 0.7], [w, 0]]
      .forEach(([a, b]) => g.lineTo(x + a, y + b));
    g.fill(); oval(x, y - w * 0.28, w * 0.13, w * 0.17, '#c4102a');
  };
  const face = (x, y, s, skin) => {
    oval(x, y, 100 * s, 118 * s, skin); crown(x, y - 82 * s, 105 * s);
    for (const d of [-1, 1]) {
      oval(x + d * 42 * s, y - 8 * s, 30 * s, 17 * s, '#fff');
      oval(x + d * 40 * s, y - 8 * s, 12 * s, 14 * s, '#140805');
      oval(x + d * 98 * s, y + 35 * s, 13 * s, 24 * s, '#ffd447');
      g.strokeStyle = '#1a0a05'; g.lineWidth = 6 * s;
      g.beginPath(); g.moveTo(x + d * 10 * s, y - 30 * s); g.quadraticCurveTo(x + d * 45 * s, y - 52 * s, x + d * 80 * s, y - 26 * s); g.stroke();
    }
    oval(x, y - 50 * s, 7 * s, 20 * s, '#ffd447');
    oval(x + 17 * s, y + 30 * s, 6 * s, 6 * s, '#ffe680');
    oval(x, y + 62 * s, 30 * s, 9 * s, '#8c0018');
  };
  if (kind === 'shiva') {
    oval(256, 505, 190, 52, '#3b3b42'); oval(256, 488, 150, 36, '#55555e');
    g.fillStyle = '#17171c'; g.beginPath(); g.moveTo(178, 480); g.lineTo(178, 265);
    g.arc(256, 265, 78, Math.PI, 0); g.lineTo(334, 480); g.fill();
    g.fillStyle = '#f4efe4'; for (const y of [265, 292, 319]) g.fillRect(190, y, 132, 11);
    oval(256, 298, 10, 24, '#d51c0c');
  } else if (kind === 'hanuman') {
    g.fillStyle = '#e4570f'; g.beginPath(); g.moveTo(130, 560); g.quadraticCurveTo(256, 270, 382, 560); g.fill();
    face(256, 270, 0.9, '#f06a12'); oval(256, 320, 55, 40, '#f59a55'); oval(256, 335, 26, 7, '#8c0018');
    g.strokeStyle = '#ffc928'; g.lineWidth = 16; g.beginPath(); g.moveTo(410, 560); g.lineTo(410, 330); g.stroke();
    oval(410, 300, 42, 48, '#ffc928');
  } else {
    g.fillStyle = '#c4102a'; g.beginPath(); g.moveTo(70, 590); g.quadraticCurveTo(100, 250, 256, 190);
    g.quadraticCurveTo(412, 250, 442, 590); g.fill();
    face(256, 315, 1.12, '#d9311a');
  }
  for (let i = 0; i <= 34; i++) {
    const t = i / 34, x = 90 + 332 * t, y = 440 + Math.sin(t * Math.PI) * 145;
    oval(x, y, 15, 15, i % 2 ? '#ff9800' : '#ffd21f'); oval(x, y, 6, 6, '#e8590c');
  }
  return c;
}
export function idolTexture(kind) { const t = tex(idolCanvas(kind)); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; }
