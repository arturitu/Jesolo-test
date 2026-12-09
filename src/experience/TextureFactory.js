import * as THREE from 'three';

/**
 * Crisp architectural line-art (Ligne Claire) procedural Canvas textures
 * inspired directly by the technical perspective drawing of Piazza Brescia & PalaInvent.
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
 * Maps world (wx in [-14, 14], wz in [-11, 11]) to 2048x1536 crisp line-art canvas coordinates.
 */
function worldToPx(wx, wz, w = 2048, h = 1536) {
  return [((wx + 14) / 28) * w, ((wz + 11) / 22) * h];
}

export function createPlazaTexture() {
  const w = 2048;
  const h = 1536;
  const { canvas, ctx } = makeCanvas(w, h);

  // Clean crisp white architectural paper base
  ctx.fillStyle = '#fafaf8';
  ctx.fillRect(0, 0, w, h);

  const line = (x1, z1, x2, z2, lw = 2.2, color = '#2c313a') => {
    const [px1, py1] = worldToPx(x1, z1, w, h);
    const [px2, py2] = worldToPx(x2, z2, w, h);
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(px1, py1);
    ctx.lineTo(px2, py2);
    ctx.stroke();
  };

  const rect = (x1, z1, x2, z2, lw = 2.0, stroke = '#2c313a', fill = null) => {
    const [px1, py1] = worldToPx(x1, z1, w, h);
    const [px2, py2] = worldToPx(x2, z2, w, h);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fillRect(px1, py1, px2 - px1, py2 - py1);
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.strokeRect(px1, py1, px2 - px1, py2 - py1);
    }
  };

  // 1. Subtle architectural plaza paving lines in front & right courtyard
  for (let x = -9; x <= 9.5; x += 1.2) {
    line(x, -4.6, x, 6.2, 1.0, 'rgba(44, 49, 58, 0.1)');
  }
  for (let z = -4.6; z <= 6.2; z += 1.2) {
    line(-9, z, 9.5, z, 1.0, 'rgba(44, 49, 58, 0.1)');
  }

  // 2. Front esplanade avenue & subtle parking bay ink lines (matching drawing foreground)
  line(-11.5, 5.6, 10.2, 5.6, 2.4, '#2b3038');
  line(-11.5, 6.9, 10.2, 6.9, 2.0, '#464d59');
  // Parking bay ticks along front-left & front-center curb
  for (let x = -7.5; x <= -1.0; x += 0.65) {
    line(x, 6.9, x - 0.25, 7.65, 1.6, '#5c6470');
  }
  line(-7.75, 7.65, -1.25, 7.65, 1.8, '#464d59');

  // 3. Front lawn / garden outline in front-right of stairs (clean paper fill + crisp ink curb)
  rect(0.4, 3.35, 5.4, 5.6, 2.2, '#2b3038', '#f3f5f1');

  // 4. East (+X) hero courtyard walkway & perimeter border (right side of Palazzo)
  rect(4.2, -3.5, 8.9, 5.6, 2.2, '#2b3038', '#f5f6f4');
  // Inner architectural walkway parallel to east facade
  line(4.85, -3.2, 4.85, 4.4, 1.8, '#464d59');
  line(5.95, -3.2, 5.95, 4.4, 1.8, '#464d59');
  // Far-right park perimeter line
  line(8.9, -4.8, 8.9, 6.2, 2.2, '#2b3038');

  // 5. Curved architectural paths around the Ferris Wheel forecourt (left side)
  const [wx, wy] = worldToPx(-7.15, -0.25, w, h);
  ctx.strokeStyle = '#3a404a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(wx, wy, 205, -0.4, 1.9);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(wx, wy, 245, -0.2, 1.6);
  ctx.stroke();

  // 6. Rear cross-road lines
  line(-10.5, -4.6, 10.2, -4.6, 1.8, '#5c6470');

  // 7. Crisp architectural compass / walkway details below the grand staircase
  rect(-2.45, 3.15, 0.25, 5.6, 1.8, '#3a404a', '#ffffff');
  for (let i = 0; i < 4; i++) {
    const [bx, by] = worldToPx(-2.05 + i * 0.62, 4.85, w, h);
    ctx.strokeStyle = '#2b3038';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(bx - 4, by - 4, 8, 8);
  }

  return toTexture(canvas);
}

/**
 * Architectural window-grid line-art texture for Palazzo walls.
 */
export function createPalazzoFacadeTexture() {
  const w = 512;
  const h = 256;
  const { canvas, ctx } = makeCanvas(w, h);

  ctx.fillStyle = '#fcfcfa';
  ctx.fillRect(0, 0, w, h);

  // Subtle architectural panel grid
  ctx.strokeStyle = 'rgba(38, 43, 52, 0.28)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= w; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Crisp ink-outlined recessed architectural windows
  for (let row = 0; row < 2; row++) {
    const wy = 34 + row * 114;
    for (let col = 0; col < 8; col++) {
      const wx = 14 + col * 64;
      ctx.fillStyle = '#edf1f5';
      ctx.fillRect(wx, wy, 36, 52);
      ctx.strokeStyle = '#232830';
      ctx.lineWidth = 2.6;
      ctx.strokeRect(wx, wy, 36, 52);
      // Center mullion
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(wx + 18, wy);
      ctx.lineTo(wx + 18, wy + 52);
      ctx.moveTo(wx, wy + 26);
      ctx.lineTo(wx + 36, wy + 26);
      ctx.stroke();
    }
  }

  return toTexture(canvas, { repeatX: 2, repeatY: 1 });
}

/**
 * Crisp ribbed architectural barrel-vault line-art texture.
 */
export function createCorrugatedVaultTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#fdfdfb';
  ctx.fillRect(0, 0, 512, 512);

  // Clean structural transverse arch seams matching the technical drawing
  ctx.strokeStyle = 'rgba(34, 39, 48, 0.55)';
  ctx.lineWidth = 2.6;
  for (let y = 0; y <= 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Subtle fine metal paneling ribs along the barrel length
  ctx.strokeStyle = 'rgba(34, 39, 48, 0.14)';
  ctx.lineWidth = 1.4;
  for (let x = 0; x <= 512; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }

  return toTexture(canvas, { repeatX: 1, repeatY: 1 });
}

/**
 * Signature front-right terrace mosaic: concentric circles framing concentric squares
 * matching 1796859047627.jpg!
 */
export function createConcentricMosaicTexture() {
  const size = 512;
  const { canvas, ctx } = makeCanvas(size, size);

  ctx.fillStyle = '#fcfcfa';
  ctx.fillRect(0, 0, size, size);

  // Outer concentric circles
  ctx.strokeStyle = '#383e48';
  ctx.lineWidth = 3.2;
  for (const r of [235, 212, 188]) {
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.5, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Inner concentric squares
  ctx.strokeStyle = '#242932';
  ctx.lineWidth = 3.6;
  for (let i = 0; i < 6; i++) {
    const pad = 112 + i * 24;
    const w = size - pad * 2;
    if (w <= 0) break;
    ctx.strokeRect(pad, pad, w, w);
  }

  // Subtle radial paving joints
  ctx.strokeStyle = 'rgba(40, 46, 56, 0.22)';
  ctx.lineWidth = 1.6;
  for (let a = 0; a < 8; a++) {
    const ang = (a * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(size * 0.5 + Math.cos(ang) * 188, size * 0.5 + Math.sin(ang) * 188);
    ctx.lineTo(size * 0.5 + Math.cos(ang) * 246, size * 0.5 + Math.sin(ang) * 246);
    ctx.stroke();
  }

  return toTexture(canvas);
}
