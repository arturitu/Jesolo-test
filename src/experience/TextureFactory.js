import * as THREE from 'three';

/**
 * Clean, simple matte pastel textures for the gameplay-focused Jesolo diorama:
 * - Continuous lush green park ground across the ENTIRE maquette (no isolated green blotches!)
 * - Crisp warm travertine paving strictly for the entrance plaza & walkways around the pavilion.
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

  // 1. Continuous clean pastel green grass carpeting the ENTIRE diorama (no blotches!)
  ctx.fillStyle = '#84b85b';
  ctx.fillRect(0, 0, w, h);

  // Subtle matte organic grass grain so it feels soft & toy-like
  for (let i = 0; i < 3600; i++) {
    const hx = Math.abs((Math.sin(i * 78.233) * 43758.5453) % 1);
    const hy = Math.abs((Math.sin(i * 19.191 + 1.7) * 23421.631) % 1);
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(154, 198, 102, 0.22)' : 'rgba(92, 136, 56, 0.14)';
    ctx.fillRect(hx * w, hy * h, 4, 4);
  }

  // 2. Clean warm travertine stone paving strictly around the pavilion & entrance promenade
  const drawStoneRect = (x1, z1, x2, z2) => {
    const [px0, py0] = worldToPx(x1, z1, w, h);
    const [px1, py1] = worldToPx(x2, z2, w, h);
    ctx.fillStyle = '#ece4d7';
    ctx.fillRect(px0, py0, px1 - px0, py1 - py0);

    // Subtle stone border
    ctx.strokeStyle = 'rgba(130, 118, 102, 0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(px0, py0, px1 - px0, py1 - py0);
  };

  // Main paved forecourt directly in front of the pavilion & entrance ramp
  drawStoneRect(-4.6, 2.2, 7.6, 7.2);
  // Clean paved apron under the pavilion & right side hall
  drawStoneRect(-4.6, -5.8, 7.6, 2.4);

  // 3. Soft contact ambient occlusion under the pavilion & left Ferris wheel
  const drawSoftAO = (wx, wz, rw, rh, alpha = 0.16) => {
    const [cx, cy] = worldToPx(wx, wz, w, h);
    const rxPx = (rw / 26) * w;
    const ryPx = (rh / 19) * h;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ryPx / rxPx);
    const grad = ctx.createRadialGradient(0, 0, rxPx * 0.35, 0, 0, rxPx);
    grad.addColorStop(0, `rgba(46, 42, 36, ${alpha})`);
    grad.addColorStop(1, 'rgba(46, 42, 36, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rxPx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawSoftAO(0.6, -0.8, 7.8, 5.2, 0.16);
  drawSoftAO(-8.1, -0.5, 2.4, 1.8, 0.18);

  return toTexture(canvas);
}

export function createArenaFloorTexture() {
  const size = 512;
  const { canvas, ctx } = makeCanvas(size, size);

  ctx.fillStyle = '#68717d';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(244, 238, 227, 0.32)';
  ctx.lineWidth = 8;
  ctx.strokeRect(38, 38, size - 76, size - 76);

  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(size * 0.5, size * 0.5, 76, 0, Math.PI * 2);
  ctx.stroke();

  return toTexture(canvas);
}

/**
 * Clean concentric-square mosaic roof texture for the flat hall between the entrance and right hall
 * (matching markup_1000082451.jpg).
 */
export function createConcentricSquareRoofTexture() {
  const size = 512;
  const { canvas, ctx } = makeCanvas(size, size);

  ctx.fillStyle = '#ebe3d6';
  ctx.fillRect(0, 0, size, size);

  const rings = 6;
  for (let i = 0; i < rings; i++) {
    const pad = 42 + i * 32;
    const w = size - pad * 2;
    if (w <= 0) break;
    ctx.strokeStyle = i % 2 === 0 ? '#7d838c' : '#a8aeb6';
    ctx.lineWidth = 10;
    ctx.strokeRect(pad, pad, w, w);
  }

  return toTexture(canvas);
}

/**
 * Tactile sunlit terracotta architectural plaster with subtle panel seams, grain & soft base AO.
 */
export function createTerracottaPlasterTexture() {
  const size = 512;
  const { canvas, ctx } = makeCanvas(size, size);

  // Subtle vertical warm-to-shaded plaster gradient
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#e5aa8c');
  grad.addColorStop(0.75, '#dc9d7e');
  grad.addColorStop(1, '#c88668');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Fine matte plaster grain
  for (let i = 0; i < 2400; i++) {
    const hx = Math.abs((Math.sin(i * 91.7) * 43758.5453) % 1);
    const hy = Math.abs((Math.sin(i * 27.3 + 4.1) * 23421.631) % 1);
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(255, 240, 226, 0.14)' : 'rgba(128, 72, 48, 0.1)';
    ctx.fillRect(hx * size, hy * size, 3, 3);
  }

  // Clean subtle architectural panel joints
  ctx.strokeStyle = 'rgba(130, 78, 56, 0.18)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= size; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size);
    ctx.stroke();
  }
  for (let y = 0; y <= size; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }

  return toTexture(canvas, { repeatX: 2, repeatY: 1 });
}

/**
 * Warm travertine stone texture with clean subtle paving courses for ramps & landings.
 */
export function createTravertineRampTexture() {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size, size);

  ctx.fillStyle = '#ede5d8';
  ctx.fillRect(0, 0, size, size);

  // Subtle stone block tonal variation
  const rows = 8;
  const cols = 4;
  const rw = size / cols;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const h = Math.sin(r * 45.1 + c * 91.3) * 43758.5453;
      const n = (h - Math.floor(h)) * 2 - 1;
      ctx.fillStyle = `rgb(${(237 + n * 5) | 0}, ${(229 + n * 5) | 0}, ${(216 + n * 5) | 0})`;
      ctx.fillRect(c * rw + 1, r * rh + 1, rw - 2, rh - 2);
    }
  }

  ctx.strokeStyle = 'rgba(145, 132, 114, 0.24)';
  ctx.lineWidth = 1.5;
  for (let r = 0; r <= rows; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * rh);
    ctx.lineTo(size, r * rh);
    ctx.stroke();
  }

  return toTexture(canvas, { repeatX: 1, repeatY: 2 });
}

/**
 * Clean architectural matte slate roof texture with subtle membrane seams.
 */
export function createSlateRoofTexture() {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size, size);

  ctx.fillStyle = '#68717d';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1200; i++) {
    const hx = Math.abs((Math.sin(i * 63.1) * 43758.5453) % 1);
    const hy = Math.abs((Math.sin(i * 17.9 + 2.3) * 23421.631) % 1);
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(255, 255, 255, 0.05)' : 'rgba(24, 30, 38, 0.08)';
    ctx.fillRect(hx * size, hy * size, 3, 3);
  }

  ctx.strokeStyle = 'rgba(42, 48, 58, 0.22)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= size; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size);
    ctx.stroke();
  }

  return toTexture(canvas, { repeatX: 2, repeatY: 2 });
}

/**
 * Warm architectural limestone texture for the wide stepped stadium stands.
 */
export function createStandsTexture() {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size, size);

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#f4ede2');
  grad.addColorStop(1, '#e4d9c9');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(148, 134, 116, 0.22)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= size; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size);
    ctx.stroke();
  }

  return toTexture(canvas, { repeatX: 2, repeatY: 1 });
}
