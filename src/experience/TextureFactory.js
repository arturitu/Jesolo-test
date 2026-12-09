import * as THREE from 'three';

/**
 * Clean, simple matte pastel textures for the gameplay-focused Jesolo diorama
 * (warm travertine plaza + flat sage-green lawn accents, zero clutter).
 */

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') };
}

function toTexture(canvas, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.anisotropy = 4;
  return tex;
}

/**
 * Maps world (wx in [-13, 13], wz in [-9.5, 9.5]) to 1024x768 canvas coordinates.
 */
function worldToPx(wx, wz, w = 1024, h = 768) {
  return [((wx + 13) / 26) * w, ((wz + 9.5) / 19) * h];
}

export function createPlazaTexture() {
  const w = 1024;
  const h = 768;
  const { canvas, ctx } = makeCanvas(w, h);

  // 1. Clean warm travertine plaza base
  ctx.fillStyle = '#ece4d7';
  ctx.fillRect(0, 0, w, h);

  // Very subtle architectural stone paving grid
  const cols = 32;
  const rows = 24;
  const tw = w / cols;
  const th = h / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const hash = Math.sin(r * 127.1 + c * 311.7) * 43758.5453;
      const n = (hash - Math.floor(hash)) * 2 - 1;
      const R = 236 + n * 3;
      const G = 228 + n * 3;
      const B = 215 + n * 3;
      ctx.fillStyle = `rgb(${R | 0}, ${G | 0}, ${B | 0})`;
      ctx.fillRect(c * tw + 0.5, r * th + 0.5, tw - 1, th - 1);
    }
  }

  // 2. Clean flat sage-green lawn zones (flush with ground, zero obstacles)
  const drawRect = (x1, z1, x2, z2, fill) => {
    const [px0, py0] = worldToPx(x1, z1, w, h);
    const [px1, py1] = worldToPx(x2, z2, w, h);
    ctx.fillStyle = fill;
    ctx.fillRect(px0, py0, px1 - px0, py1 - py0);
  };

  // Front-right lawn
  drawRect(1.8, 3.6, 7.2, 6.8, '#88b962');
  // Far-right lawn alongside the right hall
  drawRect(8.4, -4.4, 11.4, 6.2, '#88b962');
  // Soft lawn pad tucked under the left Ferris Wheel
  drawRect(-10.2, -3.6, -5.2, 2.2, '#88b962');

  // 3. Soft contact ambient occlusion under the Palazzo & Ferris Wheel
  const drawSoftAO = (wx, wz, rw, rh, alpha = 0.16) => {
    const [cx, cy] = worldToPx(wx, wz, w, h);
    const rxPx = (rw / 26) * w;
    const ryPx = (rh / 19) * h;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ryPx / rxPx);
    const grad = ctx.createRadialGradient(0, 0, rxPx * 0.35, 0, 0, rxPx);
    grad.addColorStop(0, `rgba(52, 46, 40, ${alpha})`);
    grad.addColorStop(1, 'rgba(52, 46, 40, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rxPx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawSoftAO(0.6, -0.8, 7.2, 4.8, 0.16);
  drawSoftAO(-7.2, -0.5, 2.4, 1.8, 0.16);

  return toTexture(canvas);
}

export function createArenaFloorTexture() {
  const size = 512;
  const { canvas, ctx } = makeCanvas(size, size);

  ctx.fillStyle = '#68717d';
  ctx.fillRect(0, 0, size, size);

  // Subtle clean dojo/court perimeter & center line inside the big central square
  ctx.strokeStyle = 'rgba(244, 238, 227, 0.32)';
  ctx.lineWidth = 8;
  ctx.strokeRect(38, 38, size - 76, size - 76);

  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(size * 0.5, size * 0.5, 76, 0, Math.PI * 2);
  ctx.stroke();

  return toTexture(canvas);
}
