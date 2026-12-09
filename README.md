# Jesolo Karate — Piazza Brescia 3D

> **A personal creative-engineering experiment built entirely from a Google Pixel 6a — no laptop — using Vanilla Three.js, Google Antigravity, and Gemini during a 3-day youth karate tournament in Lido di Jesolo, Italy.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-e2323a?style=flat-square)](https://arturitu.github.io/Jesolo-test/)
[![Three.js](https://img.shields.io/badge/Three.js-0.187-000000?style=flat-square)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?style=flat-square)](https://vite.dev/)
[![Built with Antigravity & Gemini](https://img.shields.io/badge/Built%20with-Antigravity%20%26%20Gemini-226be8?style=flat-square)](#built-on-a-phone-with-antigravity--gemini)

**Play it live:** https://arturitu.github.io/Jesolo-test/

---

## What Is This?

A tactile, minimalist 3D micro-game set on a stylized architectural maquette of **Piazza Brescia** (*Palazzo del Turismo* + *The Wheel of Venice*) in **Lido di Jesolo**.

100 designer-toy chibi karatekas — **AKA (Red)** vs **AO (Blue)** — battle across the travertine plaza, green lawns, grand staircase, mosaic terrace, barrel-vaulted rooftops, and all four corner towers in a **"Domino 2v1"** territory game.

### How to Play

1. **Choose your side (`AKA` left vs `AO` right):** Pick Red or Blue in the 1v1 standoff. A big **HAJIME!** drops, the camera zooms out across Piazza Brescia, and each match opens with randomized momentum (advantage, even, or an uphill comeback).
2. **Drag & reinforce your team:** You can only grab karatekas of your chosen color. Grabbing smoothly swoops into macro zoom with 1:1 fingertip landing projection and automatic edge-panning.
3. **Trigger Domino chains:** Dropping a karateka grants a temporary **Champion reinforcement** (immune for 5.5s, 2.5× conversion weight, radial knockback + ally rescue). Outnumbered enemies (`2v1+`) get dizzy, flip to your team with a mini-confetti *tada!*, and snowball across the square.
4. **Follow the action:** Releasing any karateka locks a smooth steadycam onto their adventures across plazas and rooftops until you grab another fighter or pan manually.
5. **Victory ceremony:** Reach **100%** to stop all fights — all 100 karatekas dash into a 5 × 20 formation, perform a synchronized **front Rei bow**, turn 90° for a **side bow**, and erupt into joy jumps under a team-colored **SUPER TADA!** confetti shower.

---

## Three.js Creative-Engineering Highlights

Designed for **60 FPS on mobile GPUs** (tested on a Google Pixel 6a) with zero external 3D models and zero heavy frameworks:

- **100 GPU-Animated Karatekas in 1 Draw Call:**
  All 100 fighters share a single merged `BufferGeometry` ([`KaratekaGeometry.js`](src/experience/KaratekaGeometry.js)) rendered via one `THREE.InstancedMesh` ([`KaratekaCrowd.js`](src/experience/KaratekaCrowd.js)). Every limb rotation, torso lean, twist, pendulum grab inertia, bow, and jump is computed in the vertex shader (`onBeforeCompile`) and mirrored to a matching `customDepthMaterial` for accurate real-time shadows.
- **Spherical 4×4 Expression Sprite-Sheet Projection (0 Extra Draw Calls):**
  A single 1024×1024 RGBA sprite sheet ([`public/faces.png`](public/faces.png)) generated with **Gemini** is projected directly onto the front hemisphere of each fighter's matte sphere head inside the fragment shader using normalized local head coordinates (`atan` / `asin`), indexed per instance via a dynamic `aLook` (`vec3`) attribute.
- **16 Distinct Body Animations & Situational AI States:**
  Every expression on the 4×4 grid maps to its own GPU body pose and real gameplay trigger:

  | # | Expression | GPU Pose & Gameplay Situation |
  | :-: | :--- | :--- |
  | 1 | **Neutral** | Relaxed guard & calm patrol |
  | 2 | **Focused** | Low crouched stance in the 1v1 intro & when stalking a rival |
  | 3 | **Kiai / Strike** | Rapid front punches with torso twist |
  | 4 | **Fury / Combat** | High kicks & fierce Champion attack bursts |
  | 5 | **Shock / Surprise** | Wide-eyed gasp when lifted by your finger (with pendulum inertia) or startled by a drop |
  | 6 | **Hit / Damage** | Knockback recoil with spiral eyes on impact |
  | 7 | **Dizzy / Weak** | Wobbling stagger with X-eyes when outnumbered (`2v1+`) and about to flip |
  | 8 | **Defeated / Sad** | Brief kneel with head down right after converting |
  | 9 | **Victory / Cheer** | Arms raised in a joyful V on conversions, rescues, and the final celebration |
  | 10 | **Bow / Respect** | Smooth eased traditional *Rei* bow (front & side) during the victory ceremony |
  | 11 | **Taunt** | Cocky side-stance *"come here"* gesture at mid-range |
  | 12 | **Meditation** | Seated zen posture with slow breathing in peaceful conquered zones |
  | 13 | **Block / Defense** | Firm crossed-arm guard (*Juji-uke*) defending strikes or holding pressure |
  | 14 | **Exhausted** | Hunched over panting after draining stamina or finishing a Champion burst |
  | 15 | **Dodge / Dash** | Forward-leaning anime sprint during lateral dodges, pursuits, and forming up |
  | 16 | **Proud** | Chest-up arms-crossed pose in conquered territory |

- **$O(N)$ Spatial Hash Grid:** Fast neighbor queries for generous airy duel spacing, 1v1 target spreading (`targetedCount`), and 2v1 Domino pressure.
- **Multi-Level Analytical Surface + Direct 3D Raycasting:** Fighters duel, climb, and land anywhere — travertine plaza, green wedge lawns, grand staircase, concentric-square mosaic terrace, curved barrel vaults, flat arena roof, and all four corner towers.
- **Instanced Confetti Pool:** 720 matte confetti tiles driven by a single `InstancedMesh` for both micro conversion pops and the multi-cannon victory **SUPER TADA!**.
- **Procedural Architectural Diorama:** Built from real aerial references of Piazza Brescia — including *Palazzo del Turismo* ([`PalazzoTurismo.js`](src/experience/PalazzoTurismo.js)) and *The Wheel of Venice* with 26 gravity-leveled gondolas ([`FerrisWheel.js`](src/experience/FerrisWheel.js)).

---

## Built on a Phone with Antigravity & Gemini

This entire repository — from the initial Vite scaffold and GitHub Pages Actions pipeline to custom GLSL shaders, procedural architecture, gameplay tuning, and the 4×4 expression sprite sheet — was conceived, coded, iterated, and shipped **exclusively from a Google Pixel 6a** using **Google Antigravity** (web) and **Gemini**, with zero desktop access.

It is a personal weekend experiment exploring how far mobile-only creative engineering with AI coding agents can go.

---

## Project Structure

```text
├── public/
│   ├── favicon.svg
│   └── faces.png                 # 4x4 RGBA expression sprite sheet (Gemini)
├── src/
│   ├── main.js                   # Minimal HUD, AKA vs AO intro & HAJIME! splash
│   ├── style.css                 # Responsive mobile-first minimalist styles
│   └── experience/
│       ├── Experience.js         # Renderer, steadycam follow, macro grab & edge-pan
│       ├── Atmosphere.js         # Crisp Adriatic daylight & soft shadow setup
│       ├── JesoloDiorama.js      # Piazza Brescia plinth, lawns, pines & confetti pool
│       ├── PalazzoTurismo.js     # Procedural Palazzo del Turismo (PalaInvent)
│       ├── FerrisWheel.js        # Procedural Wheel of Venice (26 gondolas)
│       ├── KaratekaGeometry.js   # Merged chibi BufferGeometry with per-part IDs & pivots
│       └── KaratekaCrowd.js      # 1-draw-call GPU crowd, 16 poses, 4x4 face shader & AI
├── index.html
├── vite.config.js
└── .github/workflows/deploy.yml  # Auto-deploy to GitHub Pages
```

---

## Run Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

---

## License

Personal creative-engineering showcase. Feel free to explore, learn from the shaders, and fork for experiments.
