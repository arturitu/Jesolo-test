import * as THREE from 'three';

/**
 * High-resolution architectural Ligne-Claire (ink on crisp white paper) textures
 * matched directly to the full perspective drawing (1796859047627.jpg) on a 40 x 32 world sheet.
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
 * Maps world (wx in [-20, 20], wz in [-16, 16]) to 2048x1638 crisp ink-line canvas coordinates.
 */
function worldToPx(wx, wz, w = 2048, h = 1638) {
  return [((wx + 20) / 40) * w, ((wz + 16) / 32) * h];
}

export function createPlazaTexture() {
  const w = 2048;
  const h = 1638;
  const { canvas, ctx } = makeCanvas(w, h);

  // Crisp pure white architectural drawing paper
  ctx.fillStyle = '#fcfcfa';
  ctx.fillRect(0, 0, w, h);

  const line = (x1, z1, x2, z2, lw = 2.0, color = '#242932') => {
    const [px1, py1] = worldToPx(x1, z1, w, h);
    const [px2, py2] = worldToPx(x2, z2, w, h);
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(px1, py1);
    ctx.lineTo(px2, py2);
    ctx.stroke();
  };

  const rect = (x1, z1, x2, z2, lw = 2.0, stroke = '#242932', fill = null) => {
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

  // 1. Subtle architectural paving tile grid across playable plazas
  for (let x = -13; x <= 14; x += 1.5) {
    line(x, -6.5, x, 8.2, 0.9, 'rgba(36, 41, 50, 0.085)');
  }
  for (let z = -6.5; z <= 8.2; z += 1.5) {
    line(-13, z, 14, z, 0.9, 'rgba(36, 41, 50, 0.085)');
  }

  // 2. Front boulevard curbs, crosswalk & angled parking bays (bottom-left & bottom-center of drawing)
  line(-16.5, 7.6, 13.5, 7.6, 2.4, '#1f242c');
  line(-16.5, 9.4, 13.5, 9.4, 2.2, '#2d333d');
  // Subtle road centerline dashes
  for (let x = -14.5; x <= 11.5; x += 2.2) {
    line(x, 8.5, x + 0.9, 8.5, 1.5, 'rgba(36, 41, 50, 0.35)');
  }

  // Zebra crosswalk at bottom-left near foreground corner building
  for (let i = 0; i < 6; i++) {
    const z = 7.8 + i * 0.28;
    line(-10.4, z, -9.2, z, 3.0, '#3a404c');
  }

  // Row of angled parking bays along front-left and front-center edge
  for (let x = -8.6; x <= -1.2; x += 0.9) {
    line(x, 9.4, x - 0.35, 10.6, 1.8, '#3f4652');
  }
  line(-8.95, 10.6, -1.55, 10.6, 2.0, '#2d333d');

  for (let x = 0.8; x <= 6.2; x += 0.9) {
    line(x, 9.4, x - 0.35, 10.6, 1.8, '#3f4652');
  }
  line(0.45, 10.6, 5.85, 10.6, 2.0, '#2d333d');

  // 3. Front-right lawn/garden rectangle between grand stairs and East courtyard
  rect(0.8, 4.7, 7.6, 7.6, 2.2, '#222730', '#f4f6f2');
  // Subtle inner curb border
  rect(1.05, 4.95, 7.35, 7.35, 1.2, 'rgba(34, 39, 48, 0.35)');

  // 4. Grand staircase forecourt promenade & 4 square floor medallions
  rect(-3.4, 4.4, 0.6, 7.6, 2.0, '#2c313b', '#ffffff');
  for (let i = 0; i < 4; i++) {
    const [bx, by] = worldToPx(-2.65 + i * 0.85, 6.45, w, h);
    ctx.strokeStyle = '#222730';
    ctx.lineWidth = 2.0;
    ctx.strokeRect(bx - 5, by - 5, 10, 10);
  }

  // 5. Prominent East (+X) hero courtyard walkways, stepped plaza lines & outer perimeter
  rect(5.8, -5.2, 12.6, 7.6, 2.2, '#222730', '#f6f7f5');
  line(6.8, -4.8, 6.8, 5.8, 1.8, '#3d4450');
  line(8.2, -4.8, 8.2, 5.8, 1.8, '#3d4450');
  // Right-side cross path leading to the courtyard pit & benches
  line(8.2, 1.8, 12.6, 1.8, 1.6, '#4c5462');
  line(8.2, 3.9, 12.6, 3.9, 1.6, '#4c5462');
  // Outer East road curb
  line(12.6, -7.2, 12.6, 9.4, 2.4, '#1f242c');
  line(14.2, -7.2, 14.2, 9.4, 1.8, '#4c5462');

  // 6. Curved architectural landscape arcs sweeping between Ferris Wheel, Tropicarium & Grand Stairs
  const [wx, wy] = worldToPx(-10.2, -0.35, w, h);
  ctx.strokeStyle = '#2c323c';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(wx, wy, 205, -0.35, 1.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(wx, wy, 255, -0.25, 1.55);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(wx, wy, 305, -0.1, 1.15);
  ctx.stroke();

  // Curved leaf-shaped plaza island between Wheel and Grand Staircase (visible in drawing!)
  const [ix0, iy0] = worldToPx(-6.8, 3.4, w, h);
  const [ix1, iy1] = worldToPx(-3.6, 6.8, w, h);
  ctx.strokeStyle = '#2c323c';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(ix0, iy0);
  ctx.quadraticCurveTo(ix0 + 115, iy0 + 30, ix1, iy1);
  ctx.quadraticCurveTo(ix0 + 25, iy1 - 20, ix0, iy0);
  ctx.stroke();

  // 7. Rear cross-street & horizon construction lines (matching subtle outer perspective lines)
  line(-15.5, -6.5, 14.2, -6.5, 1.8, '#4c5462');
  line(-15.5, -8.2, 14.2, -8.2, 1.4, 'rgba(76, 84, 98, 0.45)');

  return toTexture(canvas);
}

/**
 * Crisp architectural 2-story mullioned window grid texture for Palazzo walls.
 */
export function createPalazzoFacadeTexture() {
  const w = 512;
  const h = 256;
  const { canvas, ctx } = makeCanvas(w, h);

  ctx.fillStyle = '#fdfdfb';
  ctx.fillRect(0, 0, w, h);

  // Subtle architectural panel seams
  ctx.strokeStyle = 'rgba(34, 39, 48, 0.3)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= w; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(w, 128);
  ctx.stroke();

  // Crisp ink-outlined recessed architectural windows (paired mullions)
  for (let row = 0; row < 2; row++) {
    const wy = 32 + row * 118;
    for (let col = 0; col < 8; col++) {
      const wx = 12 + col * 64;
      ctx.fillStyle = '#ebf0f5';
      ctx.fillRect(wx, wy, 40, 56);
      ctx.strokeStyle = '#1e232b';
      ctx.lineWidth = 2.6;
      ctx.strokeRect(wx, wy, 40, 56);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(wx + 20, wy);
      ctx.lineTo(wx + 20, wy + 56);
      ctx.moveTo(wx, wy + 28);
      ctx.lineTo(wx + 40, wy + 28);
      ctx.stroke();
    }
  }

  return toTexture(canvas, { repeatX: 2, repeatY: 1 });
}

/**
 * Multi-pane vertical curtain-wall glass grid texture for the tall corner towers & East facade!
 */
export function createGlassGridTexture() {
  const w = 256;
  const h = 512;
  const { canvas, ctx } = makeCanvas(w, h);

  ctx.fillStyle = '#e9f0f7';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#1f242d';
  ctx.lineWidth = 3.2;
  for (let x = 0; x <= w; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Subtle diagonal glass reflections
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(20, 90);
  ctx.lineTo(90, 20);
  ctx.moveTo(90, 280);
  ctx.lineTo(220, 150);
  ctx.stroke();

  return toTexture(canvas);
}

/**
 * Crisp ribbed architectural barrel-vault paneling texture.
 */
export function createCorrugatedVaultTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#fefefd';
  ctx.fillRect(0, 0, 512, 512);

  // Structural transverse arch seams
  ctx.strokeStyle = 'rgba(30, 35, 44, 0.65)';
  ctx.lineWidth = 2.8;
  for (let y = 0; y <= 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Fine longitudinal sheet-metal seams
  ctx.strokeStyle = 'rgba(30, 35, 44, 0.16)';
  ctx.lineWidth = 1.4;
  for (let x = 0; x <= 512; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }

  return toTexture(canvas);
}

/**
 * Signature front-right terrace mosaic: 3 concentric circles framing 6 crisp concentric squares
 * matching 1796859047627.jpg!
 */
export function createConcentricMosaicTexture() {
  const size = 512;
  const { canvas, ctx } = makeCanvas(size, size);

  ctx.fillStyle = '#fdfdfb';
  ctx.fillRect(0, 0, size, size);

  // Outer concentric circles
  ctx.strokeStyle = '#333944';
  ctx.lineWidth = 3.2;
  for (const r of [240, 218, 194]) {
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.5, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Inner concentric squares
  ctx.strokeStyle = '#1e232c';
  ctx.lineWidth = 3.6;
  for (let i = 0; i < 6; i++) {
    const pad = 112 + i * 24;
    const w = size - pad * 2;
    if (w <= 0) break;
    ctx.strokeRect(pad, pad, w, w);
  }

  // Radial paving lines between outer circles
  ctx.strokeStyle = 'rgba(36, 42, 52, 0.24)';
  ctx.lineWidth = 1.8;
  for (let a = 0; a < 12; a++) {
    const ang = (a * Math.PI) / 6;
    ctx.beginPath();
    ctx.moveTo(size * 0.5 + Math.cos(ang) * 194, size * 0.5 + Math.sin(ang) * 194);
    ctx.lineTo(size * 0.5 + Math.cos(ang) * 248, size * 0.5 + Math.sin(ang) * 248);
    ctx.stroke();
  }

  return toTexture(canvas);
}
