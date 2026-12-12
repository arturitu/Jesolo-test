![Jesolo Hajime — 3D Three.js Karate Micro-Game Pipeline](docs/architecture-banner.jpg)

# Jesolo Hajime

**A Vanilla Three.js 3D micro-game built entirely from a Google Pixel 6a during a short trip — no laptop — coded straight in the browser at [antigravity.google.com](https://antigravity.google.com) with Gemini and Nano Banana 3, inspired by a youth karate tournament in Lido di Jesolo, Italy.**

[![Live Demo](https://img.shields.io/badge/Play_Live-jesolo--hajime-e2323a?style=flat-square)](https://arturitu.github.io/jesolo-hajime/)
[![Three.js](https://img.shields.io/badge/Three.js-0.187-000000?style=flat-square)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?style=flat-square)](https://vite.dev/)
[![Antigravity + Gemini](https://img.shields.io/badge/Built_with-Antigravity_%2B_Gemini-226be8?style=flat-square)](#built-on-a-pixel-6a)

**Play Live:** https://arturitu.github.io/jesolo-hajime/

---

## How to Play

1. Watch the opening swoop into **Piazza Brescia** (*Palazzo del Turismo* + *The Wheel of Venice*), pick **AKA (Red)** or **AO (Blue)**, and hit **HAJIME!**.
2. **Press & drag anywhere** to glide your chosen captain 1:1 just above your fingertip while acting as a **flock magnet** — nearby teammates rally behind you, climbing ledges and leaping across rooftops to overwhelm rivals and trigger chain conversions.
3. Protect your captain: if they fall, it's **KUMITE OVER (YAME! — YOU LOSE!)**. Convert **100%** of the plaza to trigger **AKA / AO NO KACHI! (YOU WIN!)**, a synchronized 3-block *Rei* bow formation across both lawns and the Grand Staircase, and a team-colored confetti shower.

---

## Architecture & Tech Breakdown

Built for **60 FPS on mobile** with **zero external 3D models** and **zero audio files**:

- **Nano Banana 3 — 4×4 Face Atlas ([`public/faces.png`](public/faces.png)):** A single 4×4 RGBA sprite sheet of 16 hand-tuned chibi expressions (*neutral, focused, kiai, fury, shock, hit, dizzy, defeated, victory, rei bow, taunt, meditation, block, exhausted, dash, proud*) projected spherically onto each matte head in the fragment shader — **0 extra draw calls**.
- **Three.js — 140 Instanced Karatekas in 1 Draw Call:** A single merged low-poly `BufferGeometry` rendered via `THREE.InstancedMesh` with per-instance attributes for team color, animation phase, pose state, and face tile index.
- **Custom GLSL Shaders (`onBeforeCompile` + `customDepthMaterial`):** Vertex shader drives all **16 live GPU body poses**, breathing, footstep bounce, martial-arts strikes, and bow animations directly on the GPU — mirrored in `customDepthMaterial` so real-time directional shadows match every pose accurately.
- **Procedural Jesolo Architectural Diorama:** *Palazzo del Turismo* (front foyer, 2-flight Grand Staircase, elevated side bridges, East space-frame truss & flagpoles, concentric terrace, corner towers), extruded pillowed-bevel emerald lawns with limestone curbing, and animated *The Wheel of Venice* — all built procedurally in Three.js.
- **Real-Time Procedural Web Audio SFX (`SoundEngine`):** Synthesizes organic chibi *kiai* shouts, soft combat impacts, *hyoshigi* woodblocks, taiko drums, footsteps, parkour hops, and victory/defeat stingers on the fly through a lightweight plaza early-reflection bus.
- **$O(N)$ Spatial Hash Grid & Multi-Level Parkour:** Analytical surface heightmap across plaza levels, rounded lawns, stairs, and rooftops with flock-magnet steering, wall-climbing, rooftop leaps, and a 720-piece instanced team-colored confetti pool in 1 draw call.

---

## Built on a Pixel 6a

Conceived, coded, iterated, and shipped to GitHub Pages **100% from a phone during a short trip with no laptop** using **[antigravity.google.com](https://antigravity.google.com)**, **Gemini**, and **Nano Banana 3** (for the 4×4 expression sprite sheet) — a creative-engineering experiment on the go.

---

## Local Dev

```bash
npm install
npm run dev
npm run build
```
