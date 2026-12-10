import * as THREE from 'three';

/**
 * Exact 1:1 procedural textures matched to the top-down orthographic plan (1796880911973.jpg)
 * and isometric maquette (1796857632784.jpg) at 4x playable area (36 x 36 world units).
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
 * Maps world (wx in [-18, 18], wz in [-18, 18]) to 2048x2048 high-res plan canvas coordinates.
 */
function worldToPx(wx, wz, size = 2048) {
  return [((wx + 18) / 36) * size, ((wz + 18) / 36) * size];
}

function fillRoundedRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
  ctx.fill();
}

export function createPlazaTexture() {
  const size = 2048;
  const { canvas, ctx } = makeCanvas(size, size);

  // 1. Clean light-gray matte architectural street base (#cccfd2)
  ctx.fillStyle = '#cccfd2';
  ctx.fillRect(0, 0, size, size);

  // Subtle matte paper grain
  for (let i = 0; i < 4000; i++) {
    const hx = Math.abs((Math.sin(i * 78.233) * 43758.5453) % 1);
    const hy = Math.abs((Math.sin(i * 19.191 + 1.7) * 23421.631) % 1);
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(255, 255, 255, 0.14)' : 'rgba(60, 64, 70, 0.06)';
    ctx.fillRect(hx * size, hy * size, 4, 4);
  }

  const rectWorld = (x1, z1, x2, z2, fill, radius = 0) => {
    const [px0, py0] = worldToPx(x1, z1, size);
    const [px1, py1] = worldToPx(x2, z2, size);
    ctx.fillStyle = fill;
    if (radius > 0) {
      fillRoundedRect(ctx, px0, py0, px1 - px0, py1 - py0, radius);
    } else {
      ctx.fillRect(px0, py0, px1 - px0, py1 - py0);
    }
  };

  // 2. Clean warm cream travertine sidewalks & central forecourt (exact match to 1796880911973.jpg!)
  // West sidewalk curve + inner courtyard apron
  rectWorld(-16.2, -14.2, 18.0, 15.6, '#e6ded2', 42);
  // Re-cut subtle light-gray street margin on North & South & Far-West
  rectWorld(-18.0, -16.0, 18.0, -13.6, '#cccfd2');
  rectWorld(-18.0, 15.4, 18.0, 18.0, '#cccfd2');
  rectWorld(-18.0, -18.0, -16.2, 18.0, '#cccfd2');
  // Central South entrance forecourt (warm cream travertine)
  rectWorld(-3.6, 8.2, 3.6, 15.8, '#efe7da');
  // Subtle cream paving around Palazzo east/west walkways
  rectWorld(-15.8, -5.0, -12.0, -1.0, '#efe7da');
  rectWorld(7.0, -12.2, 11.8, -8.5, '#efe7da');

  // 3. Soft contact ambient occlusion under Palazzo & Ferris Wheel
  const drawSoftAO = (wx, wz, rw, rh, alpha = 0.18) => {
    const [cx, cy] = worldToPx(wx, wz, size);
    const rxPx = (rw / 36) * size;
    const ryPx = (rh / 36) * size;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ryPx / rxPx);
    const grad = ctx.createRadialGradient(0, 0, rxPx * 0.4, 0, 0, rxPx);
    grad.addColorStop(0, `rgba(42, 38, 34, ${alpha})`);
    grad.addColorStop(1, 'rgba(42, 38, 34, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rxPx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawSoftAO(0, -1.5, 13.5, 12.0, 0.18);
  drawSoftAO(-16.2, 12.2, 4.4, 2.2, 0.2);

  return toTexture(canvas);
}

/**
 * Tactile sunlit terracotta plaster texture for Palazzo walls, towers & foyer.
 */
export function createTerracottaPlasterTexture() {
  const size = 512;
  const { canvas, ctx } = makeCanvas(size, size);

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#e9b093');
  grad.addColorStop(0.7, '#dfa082');
  grad.addColorStop(1, '#ce8c6e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 2000; i++) {
    const hx = Math.abs((Math.sin(i * 91.7) * 43758.5453) % 1);
    const hy = Math.abs((Math.sin(i * 27.3 + 4.1) * 23421.631) % 1);
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(255, 242, 230, 0.12)' : 'rgba(128, 72, 48, 0.08)';
    ctx.fillRect(hx * size, hy * size, 3, 3);
  }

  ctx.strokeStyle = 'rgba(130, 78, 56, 0.16)';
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
 * Smooth ribbed barrel-vault texture (warm cream or cool architectural gray).
 */
export function createVaultTexture(baseHex = '#efe6d8', seamAlpha = 0.16) {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size, size);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = `rgba(60, 56, 52, ${seamAlpha})`;
  ctx.lineWidth = 2;
  for (let y = 0; y <= size; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }

  return toTexture(canvas, { repeatX: 1, repeatY: 2 });
}

/**
 * Signature concentric terracotta-on-cream square mosaic for the front-right terrace
 * (exact match to 1796880911973.jpg!).
 */
export function createConcentricSquareRoofTexture() {
  const size = 512;
  const { canvas, ctx } = makeCanvas(size, size);

  // Clean light architectural stone paving base
  ctx.fillStyle = '#e8e3dc';
  ctx.fillRect(0, 0, size, size);

  // Subtle matte stone grain
  for (let i = 0; i < 900; i++) {
    const hx = Math.abs((Math.sin(i * 63.17) * 43758.5453) % 1);
    const hy = Math.abs((Math.sin(i * 17.83 + 2.1) * 23421.631) % 1);
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(255, 255, 255, 0.16)' : 'rgba(90, 84, 78, 0.06)';
    ctx.fillRect(hx * size, hy * size, 3, 3);
  }

  // Crisp architectural warm-gray concentric square mosaic (5 nested frames + center tile)
  const rings = 5;
  for (let i = 0; i < rings; i++) {
    const pad = 68 + i * 36;
    const w = size - pad * 2;
    if (w <= 0) break;
    ctx.strokeStyle = i % 2 === 0 ? '#9c938a' : '#afa79f';
    ctx.lineWidth = 14;
    ctx.strokeRect(pad, pad, w, w);
  }

  // Center square accent
  ctx.fillStyle = '#9c938a';
  ctx.fillRect(size * 0.5 - 16, size * 0.5 - 16, 32, 32);

  return toTexture(canvas);
}

/**
 * Lush, vibrant matte-meadow grass texture with subtle mowed-lawn bands and blade flecks.
 */
export function createGrassTexture() {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size, size);

  // Rich, vibrant sunny-park meadow green
  ctx.fillStyle = '#4ea642';
  ctx.fillRect(0, 0, size, size);

  // Subtle diagonal/stripe mowed-lawn tonal sheen for diorama depth
  ctx.fillStyle = 'rgba(128, 212, 86, 0.13)';
  for (let s = 0; s < size; s += 64) {
    ctx.fillRect(s, 0, 32, size);
  }

  // Organic sunlit blade highlights and deep lush shadow flecks
  for (let i = 0; i < 2200; i++) {
    const hx = Math.abs((Math.sin(i * 78.233) * 43758.5453) % 1);
    const hy = Math.abs((Math.sin(i * 19.191 + 1.7) * 23421.631) % 1);
    const pick = i % 3;
    ctx.fillStyle =
      pick === 0
        ? 'rgba(136, 224, 92, 0.28)'
        : pick === 1
          ? 'rgba(42, 118, 42, 0.22)'
          : 'rgba(98, 192, 68, 0.20)';
    ctx.fillRect(hx * size, hy * size, pick === 0 ? 2 : 3, pick === 1 ? 4 : 3);
  }

  return toTexture(canvas, { repeatX: 0.28, repeatY: 0.28 });
}
