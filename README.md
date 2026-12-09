# Jesolo Hajime

**A Vanilla Three.js 3D micro-game built entirely from a Google Pixel 6a — no laptop — using Google Antigravity and Gemini during a 3-day youth karate tournament in Lido di Jesolo, Italy.**

[![Live Demo](https://img.shields.io/badge/Play_Live-jesolo--hajime-e2323a?style=flat-square)](https://arturitu.github.io/jesolo-hajime/)
[![Three.js](https://img.shields.io/badge/Three.js-0.187-000000?style=flat-square)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?style=flat-square)](https://vite.dev/)
[![Antigravity + Gemini](https://img.shields.io/badge/Built_with-Antigravity_%2B_Gemini-226be8?style=flat-square)](#built-on-a-pixel-6a)

**Live:** https://arturitu.github.io/jesolo-hajime/

---

## How to Play

1. Pick **AKA (Red)** or **AO (Blue)** — hit **HAJIME!** to zoom out across **Piazza Brescia** (*Palazzo del Turismo* + *The Wheel of Venice*). Each match starts with randomized territory momentum.
2. **Grab & drop** fighters from your team anywhere (plaza, lawns, stairs, mosaic terrace, rooftops, or corner towers) to reinforce duels (`2v1+`) and trigger **Domino** conversions.
3. Releasing a fighter locks a smooth steadycam onto them; reach **100%** for the synchronized *Rei* bow ceremony and **SUPER TADA!** confetti burst.

---

## Three.js Highlights

Built for **60 FPS on mobile** with zero external 3D models:

- **100 GPU-animated karatekas in 1 draw call:** Single merged `BufferGeometry` + `InstancedMesh`, custom vertex shader (`onBeforeCompile`) and matching `customDepthMaterial` for shadows.
- **16 expressions & 16 GPU body poses (0 extra draw calls):** A 4×4 RGBA sprite sheet ([`public/faces.png`](public/faces.png)) generated with **Nano Banana 3** is spherically projected onto each matte head in the fragment shader, synced to 16 live poses (*neutral, focused, kiai, fury, shock, hit, dizzy, defeated, victory, rei bow, taunt, meditation, block, exhausted, dash, proud*).
- **$O(N)$ spatial hash grid:** Clean 1v1 duel spacing, target spreading, and 2v1 Domino pressure.
- **Multi-level terrain & 1:1 fingertip grab:** Analytical surface heightmap + 3D raycasting, macro auto-zoom, edge-panning, and pendulum drag inertia.
- **720-piece instanced confetti pool:** 1 draw call for conversion pops and the multi-cannon victory shower.

---

## Built on a Pixel 6a

Conceived, coded, iterated, and shipped to GitHub Pages **100% from a phone** using **Google Antigravity** (web), **Gemini**, and **Nano Banana 3** (for the 4×4 expression sprite sheet) — a personal weekend creative-engineering experiment.

---

## Local Dev

```bash
npm install
npm run dev
npm run build
```
