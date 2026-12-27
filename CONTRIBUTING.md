# Contributing to Pavagadh Parikrama 3D

Thank you for helping preserve and share the **Pavagadh Parikrama** experience in 3D! Every contribution — code, 3D models, photos, audio, translations, or bug reports — is welcome.

## Getting Started

1. **Fork & clone** the repository.
2. **Run locally** (no build step or `npm install` needed):
   ```bash
   python3 -m http.server 8080
   ```
   Open `http://localhost:8080` in your browser.
3. **Create a branch** for your change:
   ```bash
   git checkout -b feat/your-feature-name
   ```

## How to Contribute

### Adding or Updating Stops / Temples
- Edit `src/data.js` to add or refine stop descriptions, coordinates, or route order.
- Update `src/temples.js` for architectural improvements.
- Keep walking paths, stone stairs, and temple entrances clear of trees/rocks.

### Adding Local Darshan Photos
- Place photos in `assets/darshan/` (see `assets/darshan/README.txt`).
- **Only submit photos you own or that are properly licensed** (e.g., CC0 / CC-BY / public domain) and credit the photographer in your PR.

### Adding Blender / `.glb` 3D Assets
- Keep `.glb` files optimized (low/medium poly, compressed textures) so mobile users can load quickly.
- Place models under `assets/models/` and note polygon count & texture size in your PR.

### Coding Guidelines
- Keep it **vanilla ES modules** (no heavy bundler required).
- Test on **both desktop (keyboard + mouse) and mobile viewport** before opening a PR.
- Keep changes focused and small — one feature or fix per pull request.
- Check the browser console for any errors or warnings.

## Submitting a Pull Request

1. Push your branch to your fork.
2. Open a Pull Request describing **what changed**, **why**, and include a **screenshot or short clip** for visual updates.
3. We'll review and merge as soon as possible. Jay Maa Mahakali! 🙏
