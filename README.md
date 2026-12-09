# Jesolo · Piazza Brescia — 400 Instanced Karatekas

Experimento personal de *creative engineering* en **Vanilla Three.js + Vite**, creado y desplegado íntegramente desde un Google Pixel 6a durante un torneo de karate en **Lido di Jesolo**.

## Demo en vivo

- **GitHub Pages:** https://arturitu.github.io/Jesolo-test/

## Qué hay en la escena

- **Piazza Brescia (maqueta arquitectónica):** plinto de travertino con adoquinado procedural, tatami exterior, pinos mediterráneos y farolas.
- **Palazzo del Turismo (PalaInvent):** cubierta abovedada con costillas de acero, fachada acristalada y tatamis interiores iluminados.
- **The Wheel of Venice (La Ruota Panoramica):** 24 cabinas niveladas por gravedad, celosía blanca y 48 micro-LEDs animados (toca la noria para impulsarla).
- **400 mini karatekas (*Aka* rojo vs *Ao* azul):** renderizados en **un solo `InstancedMesh` (1 draw call)** con animación procedural de extremidades y saltos en **GPU (`onBeforeCompile` + `customDepthMaterial`)** y simulación de multitud $O(N)$ por *spatial hash grid*.
- **Interacciones táctiles:** toca la plaza para reunir a los *Lemmings*, activa el modo **Imán** para guiarlos con el pulgar, pulsa **¡Hajime!** para una formación sincronizada (*Rei* + *Kiai*), cambia la atmósfera (**Tarde / Noche / Día**) y usa **Rec** para grabar vídeo vertical limpio.

## Desarrollo local

```bash
npm install
npm run dev
npm run build
```
