import * as THREE from 'three';

/**
 * Procedural Canvas textures aligned 1:1 with the real Google Maps footprint of
 * Piazza Brescia (Lido di Jesolo) and the clean matte toy aesthetic:
 * - 20 x 15 diorama top map: sandy beach & Adriatic sea strip (far-left),
 *   warm travertine plaza + compass rose, Viale del Bersagliere avenue (east),
 *   rear cross-street (north), front parking bays (south), and baked contact AO.
 * - Slate marble plinth, Palazzo window facades, corrugated silver roof vaults,
 *   mottled olive grass, striped wheel awning, and Palazzo del Turismo sign.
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
 * Maps world (wx in [-10, 10], wz in [-7.5, 7.5]) to 1024x768 canvas coordinates.
 */
function worldToPx(wx, wz, w = 1024, h = 768) {
  return [((wx + 10) / 20) * w, ((wz + 7.5) / 15) * h];
}

export function createPlazaTexture() {
  const w = 1024;
  const h = 768;
  const { canvas, ctx } = makeCanvas(w, h);

  // 1. Warm travertine / Piazza Brescia paving base
  ctx.fillStyle = '#e8dfd0';
  ctx.fillRect(0, 0, w, h);

  // Subtle paving tile variation
  const cols = 40;
  const rows = 30;
  const tw = w / cols;
  const th = h / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const hash = Math.sin(r * 127.1 + c * 311.7) * 43758.5453;
      const n = (hash - Math.floor(hash)) * 2 - 1;
      const R = 232 + n * 5;
      const G = 223 + n * 5;
      const B = 208 + n * 5;
      ctx.fillStyle = `rgb(${R | 0}, ${G | 0}, ${B | 0})`;
      ctx.fillRect(c * tw + 0.6, r * th + 0.6, tw - 1.2, th - 1.2);
    }
  }

  // Subtle stone grout lines in central Piazza Brescia
  ctx.strokeStyle = 'rgba(138, 125, 108, 0.14)';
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

  // 2. Clean matte green park floor under Parco Pegaso (North, z in [-7.5, -3.95])
  const [px0, pz0] = worldToPx(-10, -7.5, w, h);
  const [px1, pz1] = worldToPx(7.35, -3.95, w, h);
  ctx.fillStyle = '#8aa85d';
  ctx.fillRect(px0, pz0, px1 - px0, pz1 - pz0);

  // Park dirt footpaths inside Parco Pegaso
  ctx.strokeStyle = '#d4c9b4';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(...worldToPx(-6.8, -5.6, w, h));
  ctx.lineTo(...worldToPx(6.8, -5.6, w, h));
  ctx.stroke();

  // 3. Roads matching Google Maps layout:
  const drawRoad = (x1, z1, x2, z2) => {
    const [rx0, rz0] = worldToPx(x1, z1, w, h);
    const [rx1, rz1] = worldToPx(x2, z2, w, h);
    ctx.fillStyle = '#9aa0a6';
    ctx.fillRect(rx0, rz0, rx1 - rx0, rz1 - rz0);
    return [rx0, rz0, rx1, rz1];
  };

  // Rear East-West access road behind Palazzo (z in [-3.95, -3.3])
  const [brx0, brz0, brx1, brz1] = drawRoad(-7.8, -3.95, 9.4, -3.3);
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 253, 248, 0.72)';
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(brx0 + 8, (brz0 + brz1) * 0.5);
  ctx.lineTo(brx1 - 8, (brz0 + brz1) * 0.5);
  ctx.stroke();
  ctx.restore();

  // Viale del Bersagliere (North-South boulevard on far-right edge, x in [7.35, 9.4])
  const [erx0, erz0, erx1, erz1] = drawRoad(7.35, -7.4, 9.4, 7.2);
  ctx.fillStyle = '#7b9a4f';
  const [mx0] = worldToPx(8.22, 0, w, h);
  const [mx1] = worldToPx(8.52, 0, w, h);
  ctx.fillRect(mx0, erz0 + 8, mx1 - mx0, erz1 - erz0 - 16);

  ctx.save();
  ctx.strokeStyle = 'rgba(255, 253, 248, 0.78)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 9]);
  const [l1x] = worldToPx(7.78, 0, w, h);
  const [l2x] = worldToPx(8.96, 0, w, h);
  ctx.beginPath();
  ctx.moveTo(l1x, erz0 + 10);
  ctx.lineTo(l1x, erz1 - 10);
  ctx.moveTo(l2x, erz0 + 10);
  ctx.lineTo(l2x, erz1 - 10);
  ctx.stroke();
  ctx.restore();

  // Front promenade road & parking strip (South, z in [5.65, 7.15])
  const [frx0, frz0, frx1, frz1] = drawRoad(-7.4, 5.65, 9.4, 7.15);
  // Crisp white parking stall lines along front edge
  ctx.strokeStyle = 'rgba(255, 253, 248, 0.72)';
  ctx.lineWidth = 2;
  const [parkTop] = [worldToPx(0, 5.7, w, h)[1]];
  const [parkBot] = [worldToPx(0, 6.28, w, h)[1]];
  for (let wx = -5.4; wx <= 6.2; wx += 0.62) {
    const [sx] = worldToPx(wx, 0, w, h);
    ctx.beginPath();
    ctx.moveTo(sx, parkTop);
    ctx.lineTo(sx - 6, parkBot);
    ctx.stroke();
  }
  ctx.save();
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(frx0 + 12, (frz0 + frz1) * 0.5 + 12);
  ctx.lineTo(frx1 - 12, (frz0 + frz1) * 0.5 + 12);
  ctx.stroke();
  ctx.restore();

  // 4. Sandy Jesolo beach & pastel Adriatic Sea along the far-left edge (x in [-10, -7.8])
  const [bx0, bz0] = worldToPx(-10, -7.5, w, h);
  const [bx1, bz1] = worldToPx(-8.05, 7.5, w, h);
  ctx.fillStyle = '#e7d7b9';
  ctx.fillRect(bx0, bz0, bx1 - bx0, bz1 - bz0);

  const [wx0] = worldToPx(-10, 0, w, h);
  const [wx1] = worldToPx(-8.65, 0, w, h);
  const seaGrad = ctx.createLinearGradient(wx0, 0, wx1, 0);
  seaGrad.addColorStop(0, '#7ebcd1');
  seaGrad.addColorStop(0.75, '#9ed0de');
  seaGrad.addColorStop(1, '#dcebe8');
  ctx.fillStyle = seaGrad;
  ctx.fillRect(wx0, bz0, wx1 - wx0, bz1 - bz0);

  // 5. Compass Rose engraved cleanly in Piazza Brescia forecourt (left of grand stairs)
  const [crx, cry] = worldToPx(-1.95, 3.6, w, h);
  const rad = 24;
  ctx.save();
  ctx.translate(crx, cry);
  ctx.strokeStyle = 'rgba(122, 106, 84, 0.5)';
  ctx.fillStyle = 'rgba(138, 120, 96, 0.38)';
  ctx.lineWidth = 2;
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

  // 6. Soft baked contact AO shadows under buildings & Wheel
  const drawSoftAO = (wx, wz, rw, rh, alpha = 0.24) => {
    const [cx, cy] = worldToPx(wx, wz, w, h);
    const rxPx = (rw / 20) * w;
    const ryPx = (rh / 15) * h;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ryPx / rxPx);
    const grad = ctx.createRadialGradient(0, 0, rxPx * 0.35, 0, 0, rxPx);
    grad.addColorStop(0, `rgba(48, 42, 36, ${alpha})`);
    grad.addColorStop(1, 'rgba(48, 42, 36, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rxPx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawSoftAO(0.45, -1.05, 4.6, 3.4, 0.24); // Palazzo footprint AO
  drawSoftAO(-5.45, 1.65, 2.3, 1.8, 0.22); // Wheel of Venice base AO
  drawSoftAO(-3.1, 0.1, 1.6, 1.6, 0.2); // Tropicarium annex AO

  // Subtle warm stone border around entire slab
  ctx.strokeStyle = 'rgba(130, 114, 92, 0.24)';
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

  ctx.fillStyle = '#e7c6ab';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(130, 96, 72, 0.24)';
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

  for (let i = 0; i < 2000; i++) {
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
    ctx.fillStyle = i % 2 === 0 ? '#cc3138' : '#faf4e8';
    ctx.fillRect(i * sw, 0, sw + 1, 128);
  }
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
