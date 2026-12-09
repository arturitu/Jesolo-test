import * as THREE from 'three';

/**
 * Procedural Canvas textures matched to the exact real Piazza Brescia layout
 * and clean designer-toy diorama aesthetic (tree-free green lawn zones, crisp Palazzo facades).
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
 * Maps world (wx in [-11.2, 11.2], wz in [-8.4, 8.4]) to 1024x768 canvas coordinates.
 */
function worldToPx(wx, wz, w = 1024, h = 768) {
  return [((wx + 11.2) / 22.4) * w, ((wz + 8.4) / 16.8) * h];
}

export function createPlazaTexture() {
  const w = 1024;
  const h = 768;
  const { canvas, ctx } = makeCanvas(w, h);

  // 1. Clean warm travertine / limestone architectural maquette ground base
  ctx.fillStyle = '#e8dfd2';
  ctx.fillRect(0, 0, w, h);

  // Subtle architectural tile grid
  const cols = 44;
  const rows = 33;
  const tw = w / cols;
  const th = h / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const hash = Math.sin(r * 127.1 + c * 311.7) * 43758.5453;
      const n = (hash - Math.floor(hash)) * 2 - 1;
      const R = 233 + n * 3.5;
      const G = 224 + n * 3.5;
      const B = 211 + n * 3.5;
      ctx.fillStyle = `rgb(${R | 0}, ${G | 0}, ${B | 0})`;
      ctx.fillRect(c * tw + 0.5, r * th + 0.5, tw - 1.0, th - 1.0);
    }
  }

  ctx.strokeStyle = 'rgba(138, 125, 108, 0.1)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= cols; i++) {
    ctx.beginPath();
    ctx.moveTo(i * tw, 0);
    ctx.lineTo(i * tw, h);
    ctx.stroke();
  }
  for (let j = 0; j <= rows; j++) {
    ctx.beginPath();
    ctx.moveTo(0, j * th);
    ctx.lineTo(w, j * th);
    ctx.stroke();
  }

  // 2. Clean perimeter architectural roads (NO cars) matching the maquette render
  const drawRoad = (x1, z1, x2, z2) => {
    const [rx0, rz0] = worldToPx(x1, z1, w, h);
    const [rx1, rz1] = worldToPx(x2, z2, w, h);
    ctx.fillStyle = '#c4c7ca';
    ctx.fillRect(rx0, rz0, rx1 - rx0, rz1 - rz0);
    return [rx0, rz0, rx1, rz1];
  };

  drawRoad(-10.8, -5.8, 10.6, -4.3); // North cross-street
  drawRoad(8.8, -8.2, 10.6, 8.2);   // East Viale del Bersagliere
  drawRoad(-10.8, 6.0, 10.6, 7.6);  // Front esplanade road
  drawRoad(-10.8, -8.2, -9.2, 7.6); // West outer avenue

  // 3. Smooth matte light-gray concrete courtyard apron on east & rear of Palazzo
  const [ax0, az0] = worldToPx(3.6, -4.2, w, h);
  const [ax1, az1] = worldToPx(8.8, 5.9, w, h);
  ctx.fillStyle = 'rgba(196, 199, 204, 0.58)';
  ctx.fillRect(ax0, az0, ax1 - ax0, az1 - az0);

  // Subtle cream pedestrian walkway linking Grand Staircase to front road
  const [px0, pz0] = worldToPx(-2.6, 3.6, w, h);
  const [px1, pz1] = worldToPx(0.8, 6.0, w, h);
  ctx.fillStyle = '#ede5d7';
  ctx.fillRect(px0, pz0, px1 - px0, pz1 - pz0);

  // 4. Compass Rose engraved in front promenade (bottom of grand staircase)
  const [crx, cry] = worldToPx(-0.15, 4.75, w, h);
  const rad = 20;
  ctx.save();
  ctx.translate(crx, cry);
  ctx.strokeStyle = 'rgba(122, 106, 84, 0.42)';
  ctx.fillStyle = 'rgba(138, 120, 96, 0.3)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, rad * 0.72, 0, Math.PI * 2);
  ctx.stroke();
  for (let p = 0; p < 8; p++) {
    const a = (p * Math.PI) / 4;
    const len = p % 2 === 0 ? rad : rad * 0.65;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a - 0.18) * len * 0.3, Math.sin(a - 0.18) * len * 0.3);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.lineTo(Math.cos(a + 0.18) * len * 0.3, Math.sin(a + 0.18) * len * 0.3);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 5. Soft contact AO under Palazzo & Chibi Wheel
  const drawSoftAO = (wx, wz, rw, rh, alpha = 0.2) => {
    const [cx, cy] = worldToPx(wx, wz, w, h);
    const rxPx = (rw / 22.4) * w;
    const ryPx = (rh / 16.8) * h;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ryPx / rxPx);
    const grad = ctx.createRadialGradient(0, 0, rxPx * 0.35, 0, 0, rxPx);
    grad.addColorStop(0, `rgba(46, 40, 34, ${alpha})`);
    grad.addColorStop(1, 'rgba(46, 40, 34, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rxPx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawSoftAO(0.45, -1.05, 4.7, 3.3, 0.22); // Palazzo footprint AO
  drawSoftAO(-7.35, -2.05, 1.9, 1.4, 0.22); // Chibi Wheel base AO

  ctx.strokeStyle = 'rgba(130, 114, 92, 0.2)';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  return toTexture(canvas);
}

export function createSlatePlinthTexture() {
  const { canvas, ctx } = makeCanvas(256, 128);
  ctx.fillStyle = '#383d42';
  ctx.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 18; i++) {
    ctx.strokeStyle =
      i % 2 === 0 ? 'rgba(215, 224, 232, 0.08)' : 'rgba(18, 22, 26, 0.18)';
    ctx.lineWidth = 1 + (i % 3);
    ctx.beginPath();
    const x0 = (i * 23) % 256;
    ctx.moveTo(x0, 0);
    ctx.bezierCurveTo(x0 + 25, 42, x0 - 15, 86, x0 + 38, 128);
    ctx.stroke();
  }
  return toTexture(canvas, { repeatX: 3, repeatY: 1 });
}

export function createPalazzoFacadeTexture() {
  const w = 512;
  const h = 256;
  const { canvas, ctx } = makeCanvas(w, h);

  ctx.fillStyle = '#e8c8ad';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(130, 96, 72, 0.22)';
  ctx.lineWidth = 2;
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

  for (let row = 0; row < 2; row++) {
    const wy = 46 + row * 98;
    for (let col = 0; col < 8; col++) {
      const wx = 14 + col * 64;
      ctx.fillStyle = '#4a5a66';
      ctx.fillRect(wx, wy, 36, 46);
      ctx.fillStyle = '#738e9e';
      ctx.fillRect(wx + 3, wy + 3, 30, 40);
      ctx.fillStyle = '#dbd3c8';
      ctx.fillRect(wx + 17, wy + 3, 2, 40);
      ctx.fillRect(wx + 3, wy + 22, 30, 2);
      ctx.fillStyle = 'rgba(20, 28, 36, 0.26)';
      ctx.fillRect(wx + 3, wy + 3, 30, 6);
    }
  }

  const ao = ctx.createLinearGradient(0, h - 42, 0, h);
  ao.addColorStop(0, 'rgba(65, 48, 36, 0)');
  ao.addColorStop(1, 'rgba(65, 48, 36, 0.2)');
  ctx.fillStyle = ao;
  ctx.fillRect(0, h - 42, w, 42);

  return toTexture(canvas, { repeatX: 2, repeatY: 1 });
}

export function createCorrugatedVaultTexture() {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#cfd4d8';
  ctx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 8) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fillRect(x, 0, 3, 256);
    ctx.fillStyle = 'rgba(72, 82, 92, 0.2)';
    ctx.fillRect(x + 4, 0, 2, 256);
  }
  return toTexture(canvas, { repeatX: 3, repeatY: 2 });
}

export function createGrassTexture() {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#7ca34a';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1800; i++) {
    const x = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const y = (Math.sin(i * 19.191 + 1.7) * 23421.631) % 1;
    const px = Math.abs(x) * 256;
    const py = Math.abs(y) * 256;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(148, 184, 86, 0.34)'
        : i % 3 === 1
          ? 'rgba(84, 118, 46, 0.28)'
          : 'rgba(176, 198, 102, 0.22)';
    ctx.fillRect(px, py, 3, 3);
  }
  return toTexture(canvas, { repeatX: 4, repeatY: 4 });
}

export function createStripedAwningTexture() {
  const { canvas, ctx } = makeCanvas(256, 128);
  const stripes = 12;
  const sw = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#e2353d' : '#fffaf0';
    ctx.fillRect(i * sw, 0, sw + 1, 128);
  }
  return toTexture(canvas);
}

/**
 * Top landing compass-rose mosaic tile for the elevated entrance bridge
 * directly in front of the Palazzo del Turismo doors (visible in the drone photo!).
 */
export function createEntranceLandingTexture() {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size, size);
  ctx.fillStyle = '#e7dfd1';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(128, 112, 92, 0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, size - 16, size - 16);

  // Subtle compass star at the center of the upper staircase landing
  ctx.save();
  ctx.translate(size * 0.5, size * 0.5);
  ctx.strokeStyle = 'rgba(105, 92, 76, 0.55)';
  ctx.fillStyle = 'rgba(120, 105, 86, 0.4)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.stroke();
  for (let p = 0; p < 8; p++) {
    const a = (p * Math.PI) / 4;
    const len = p % 2 === 0 ? 64 : 42;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a - 0.2) * 16, Math.sin(a - 0.2) * 16);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.lineTo(Math.cos(a + 0.2) * 16, Math.sin(a + 0.2) * 16);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  return toTexture(canvas);
}

export function createPalazzoSignTexture() {
  const { canvas, ctx } = makeCanvas(512, 96);
  ctx.fillStyle = '#f6f2ea';
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = '#6b655c';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 88);

  ctx.fillStyle = '#2d3742';
  ctx.font = '800 34px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PALAZZO DEL TURISMO', 256, 50);
  return toTexture(canvas);
}
