# Jesolo Hajime

**A Vanilla Three.js 3D micro-game built entirely from a Google Pixel 6a during a short trip — no laptop — using Google Antigravity, Gemini, and Nano Banana 3, inspired by a youth karate tournament in Lido di Jesolo, Italy.**

[![Live Demo](https://img.shields.io/badge/Play_Live-jesolo--hajime-e2323a?style=flat-square)](https://arturitu.github.io/jesolo-hajime/)
[![Three.js](https://img.shields.io/badge/Three.js-0.187-000000?style=flat-square)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?style=flat-square)](https://vite.dev/)
[![Antigravity + Gemini](https://img.shields.io/badge/Built_with-Antigravity_%2B_Gemini-226be8?style=flat-square)](#built-on-a-pixel-6a)

**Live:** https://arturitu.github.io/jesolo-hajime/

---

## How to Play

1. Watch the opening swoop into **Piazza Brescia** (*Palazzo del Turismo* + *The Wheel of Venice*), pick **AKA (Red)** or **AO (Blue)**, and hit **HAJIME!**.
2. **Press & drag anywhere** to glide your chosen captain 1:1 just above your fingertip while acting as a **flock magnet** — nearby teammates rally behind you, climbing ledges and leaping across rooftops to overwhelm rivals and trigger chain conversions.
3. Protect your captain: if they fall, it's **KUMITE OVER (YAME! — YOU LOSE!)**. Convert **100%** of the plaza to trigger **AKA / AO NO KACHI! (YOU WIN!)**, a synchronized 3-block *Rei* bow formation across both lawns and the Grand Staircase, and a team-colored confetti shower.

---

## Three.js & Web Audio Highlights

Built for **60 FPS on mobile** with zero external 3D models and zero audio files:

- **140 GPU-animated karatekas in 1 draw call:** Single merged `BufferGeometry` + `InstancedMesh`, custom vertex shader (`onBeforeCompile`), and matching `customDepthMaterial` for shadows.
- **16 expressions & 16 GPU body poses (0 extra draw calls):** A 4×4 RGBA sprite sheet ([`public/faces.png`](public/faces.png)) generated with **Nano Banana 3** is spherically projected onto each matte head in the fragment shader, synced to 16 live poses (*neutral, focused, kiai, fury, shock, hit, dizzy, defeated, victory, rei bow, taunt, meditation, block, exhausted, dash, proud*).
- **Procedural Jesolo architectural diorama:** *Palazzo del Turismo* (front foyer, 2-flight Grand Staircase, elevated side bridges, East space-frame truss & flagpoles, concentric terrace, corner towers) and animated *The Wheel of Venice*, all constructed procedurally in Three.js.
- **Real-time procedural Web Audio SFX (`SoundEngine`):** Synthesizes organic chibi *kiai* shouts, soft impacts, woodblock *hyoshigi*, taiko drums, footsteps, parkour hops, and victory/defeat stingers on the fly with plaza early reflections.
- **$O(N)$ spatial hash grid & multi-level parkour:** Analytical surface heightmap across plaza levels, lawns, stairs, and rooftops with flock-magnet steering, wall-climbing, rooftop leaps, and a 720-piece instanced team-colored confetti pool in 1 draw call.

---

## Built on a Pixel 6a

Conceived, coded, iterated, and shipped to GitHub Pages **100% from a phone during a short trip with no laptop** using **Google Antigravity**, **Gemini**, and **Nano Banana 3** (for the 4×4 expression sprite sheet) — a creative-engineering experiment on the go.

---

## Local Dev

```bash
npm install
npm run dev
npm run build
```
