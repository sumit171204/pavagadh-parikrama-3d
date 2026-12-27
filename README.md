# 🛕 Pavagadh Parikrama 3D

[![License: MIT](https://img.shields.io/badge/License-MIT-amber.svg)](LICENSE)
[![Three.js](https://img.shields.io/badge/Three.js-r160-black.svg)](https://threejs.org/)
[![Zero Build](https://img.shields.io/badge/Build-Zero%20Config-brightgreen.svg)](#quick-start)
[![PRs Welcome](https://img.shields.io/badge/PRs-Welcome-orange.svg)](CONTRIBUTING.md)

An open-source, interactive **3D pilgrimage simulator** of the sacred **Pavagadh Parikrama** in Gujarat, India — built with **Three.js** and vanilla ES modules. Zero build step, mobile-ready, and runs in any modern browser.

> **Jay Maa Mahakali!** Walk the clockwise **Day 1 & Day 2** route around Pavagadh Hill, visit authentic temples and seva camps, experience **aarti & darshan** with a draggable thali, and manage stamina, hydration, and dynamic weather/time of day.

---

## ✨ Features

- **Authentic Clockwise Route:** Follows real Day 1 & Day 2 Pavagadh Parikrama temples, camps, and landmarks.
- **Interactive Darshan & Aarti:** Ring the temple bell (`Space` or tap), drag the **aarti thali in 7 circles**, and view real temple photos (`assets/darshan/` → Wikimedia Commons → painted fallback).
- **Dynamic World:** Passing day/night cycle, rain (`R`), photo mode (`P`), procedural terrain, water normals, and nature/temple elements.
- **Play Anywhere (Desktop + Mobile):** Keyboard (`WASD` + mouse drag) and touch joystick support out of the box.
- **Zero Build Step:** `three.js r160` is vendored locally in `vendor/` — clone and run in 10 seconds with no `npm install`.

---

## 🚀 Quick Start

> Opening `index.html` directly won't work due to ES module CORS rules. Run any static server from this folder:

```bash
# Python 3
python3 -m http.server 8080

# or Windows PowerShell
python -m http.server 8080

# or Node.js
npx serve .
```

Then open **`http://localhost:8080`**.

- **Play on your phone (same Wi-Fi):** Open `http://<your-computer-ip>:8080`.
- **Deploy in 1 click:** Upload or connect this repo to **GitHub Pages**, **Vercel**, or **Netlify** (no build command needed, publish directory is `.`).

---

## New in this update

- Winding route about three times longer, temples on side paths, km stones
- Rideable ropeway (Machi to upper station), stepped climbing route, two-level summit
- Evening-only garba with synthesized music (or your own `assets/audio/garba.mp3`)
- Visible drinking and eating; animated cows, dogs, sheep, horses (see `assets/models/CREDITS.txt`)

## 🎮 Controls

| Action | Desktop | Mobile |
| :--- | :--- | :--- |
| Walk | `W` `A` `S` `D` / Arrows | Virtual Joystick |
| Look Around | Drag mouse | Drag screen |
| Interact / Darshan | `E` | Tap Interact |
| Route Guide (Stops) | `G` | Stops button |
| Jump to Next Stop | `N` | Next button |
| Advance Time | `T` | Time button |
| Toggle Rain | `R` | Rain button |
| Photo Mode | `P` | Photo button |
| Toggle Camera | `V` | Cam button |
| Ring Bell (in Darshan) | `Space` | Tap bell |
| Perform Aarti | Drag thali in 7 circles | Drag thali in 7 circles |

---

## 🗂️ Architecture

```text
pavagadh-v3/
├── index.html          # App shell & HUD layout
├── styles.css          # Responsive desktop & mobile styling
├── assets/
│   ├── darshan/        # Local temple & murti photos (highest priority)
│   └── tex/            # Water normals & textures
├── vendor/three/       # Bundled three.js r160 (MIT)
└── src/
    ├── main.js         # Entry point, loop, input, HUD & state
    ├── data.js         # Parikrama stops, route & metadata
    ├── world.js        # World assembly & coordination
    ├── terrain.js      # Heightfield & Pavagadh hill geometry
    ├── temples.js      # Procedural temple architecture
    ├── people.js       # Player & pilgrim NPCs
    ├── nature.js       # Trees, rocks & foliage
    ├── env.js          # Sky, lighting, day/night & weather
    ├── geo.js          # Shared geometry helpers
    ├── textures.js     # Procedural texture generators
    ├── darshan.js      # Interactive darshan, bell & thali aarti
    └── audio.js        # Procedural Web Audio ambience & SFX
```

---

## 🤝 Contributing & Roadmap

We are actively looking for **3D artists, web developers, musicians, and local Pavagadh/Gujarat storytellers** to help make this simulator iconic!

**Great first contributions:**
- 🏛️ **Blender / `.glb` Temple Models** — Replace procedural temples with detailed Nagara/Solanki architecture
- 📸 **Real Darshan Photos** — Add properly credited local photos to `assets/darshan/`
- 🎶 **Audio & Ambience** — Authentic bhajans, Dayro clips, wind/bird recordings, and temple bells
- 🌍 **Localization** — Add **Gujarati (ગુજરાતી)** and **Hindi (हिन्दी)** UI & pilgrim dialogues
- 🚶 **Realistic Crowds & Camps** — Better animations, seva camp details, and night-stay experiences
- ⚡ **Performance** — LODs, instancing, and smoother low-end mobile FPS

Read [CONTRIBUTING.md](CONTRIBUTING.md) and our [Code of Conduct](CODE_OF_CONDUCT.md) before opening a PR.

---

## 📜 License

Licensed under the [MIT License](LICENSE). `three.js` (r160) is bundled in `vendor/three/` under its own MIT license.
