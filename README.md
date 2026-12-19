# DORI – Threads of Winter

A 3D WebGL narrative adventure game built with TypeScript and Three.js, celebrating India's winter festivals across multiple chapters — from Uttarayan in Old Ahmedabad to Lohri in Punjab, Pongal in Tamil Nadu, Magh Bihu in Assam, Magh Mela in Prayagraj, and the Republic Day finale.

## Requirements & Dependencies

No local package installation (`npm install`) is required to run the game:

- **Pre-built bundle:** `dist/bundle.js` is already compiled and loaded directly by `index.html`.
- **Runtime libraries (via CDN import map in `index.html`):**
  - `three` `0.186.1` (`https://cdn.jsdelivr.net/npm/three@0.186.1/...`)
  - `@dimforge/rapier3d-compat` `0.21.0` (listed in import map; runtime physics in `src/systems/physics.ts` uses custom AABB/ramp/ladder collision)
  - Optional touch gamepad script (`https://www.gstatic.com/pillowfort/touch-gamepad/v1.js`)
- **Internet connection:** Needed when opening the game so the browser can fetch Three.js from jsDelivr CDN.
- **Local HTTP server:** Required because ES modules (`<script type="module">`) and `.glb`/audio assets cannot be loaded over `file://`. Python 3 (recommended) or Node.js works out of the box.

> **Note:** The `scripts/` folder contains offline asset-generation scripts (`build_models.py` and `build_punjab_models.py` for Blender `bpy`, and `gen_sfx.py` for NumPy). Their generated outputs are already committed under `assets/` and are not needed to play the game.

## How to Run

Open a terminal in the project folder and run **one** of the following commands:

### Option 1: Python (recommended — already installed on this machine)

```powershell
python -m http.server 8000
```

Then open **http://localhost:8000** in your browser.

### Option 2: Node.js (`npx serve`)

```powershell
npx serve .
```

Then open the local URL printed in the terminal (typically **http://localhost:3000**).

To stop the server, press `Ctrl + C` in the terminal.

## Controls

| Action | Key / Input |
| --- | --- |
| Move | `W` `A` `S` `D` or Arrow Keys |
| Run | `Shift` |
| Jump | `Space` |
| Interact / Advance Dialogue | `E` (also `Space` / `Enter` during dialogue) |
| Camera Orbit | Click & drag mouse (or pointer lock) |
| Memory Book & Quilt | `Q` |
| Pause / Close Modal | `Esc` |
| Gamepad | Left stick move, right stick camera, A jump, X interact, RB run |

## Chapters

1. **Chapter 1: A Sky Full of Dreams** — Uttarayan • Old Ahmedabad, Gujarat
2. **Interlude: Ba's House** — Memory Box & Winter Quilt
3. **Chapter 2: The Warmth of Lohri** — Lohri • Punjab Village
4. **Chapter 3: The Harvest of Gratitude** — Pongal • Tamil Nadu
5. **Chapter 4: The Feast of Togetherness** — Magh Bihu • Assam
6. **Chapter 5: The Quiet Promise** — Magh Mela • Prayagraj, UP
7. **Final Chapter: One Thread, One India** — Republic Day • 26 January

## Project Structure

```text
├── index.html          # Entry point, UI overlays, styles, and ESM import map
├── dist/bundle.js      # Pre-built game bundle loaded by index.html
├── src/
│   ├── main.ts         # Game loop, renderer, input, camera, save handling
│   ├── types.ts        # Shared types, chapter list, patch definitions, save schema
│   ├── chapters/       # Chapter scenes and progression logic
│   └── systems/        # Assets, audio, folk music, physics, player, UI, crowds, collectibles
├── assets/
│   ├── models/         # .glb 3D models (player, villager, kite, bird, dhol, charpai, etc.)
│   ├── textures/       # Environment textures
│   ├── audio/          # Music (.mp3) and SFX (.wav)
│   └── fonts/          # Spectral-Bold and VarelaRound fonts
├── scripts/            # Offline Blender/Python asset generators
└── LICENSES.txt        # Third-party and asset license notices
```
