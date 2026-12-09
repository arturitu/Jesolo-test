import * as THREE from 'three';

/**
 * Procedural Canvas texture generator for the Piazza Brescia architectural maquette.
 * Creates crisp travertine tiles, compass rose, baked contact AO, slate marble plinth,
 * paneled peach-terracotta Palazzo facades with window grids, corrugated roof vaults,
 * mottled Mediterranean grass, striped wheel awning, and the Palazzo del Turismo sign.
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
 * Piazza Brescia ground plaza: warm travertine slabs with subtle tonal grain,
 * stone joints, front-left compass rose, gray east/west aprons, and soft baked contact AO
 * right underneath Palazzo del Turismo, Wheel of Venice, and the west pavilion!
 */
export function createPlazaTexture() {
  const w = 1024;
  const h = 768;
  const { canvas, ctx } = makeCanvas(w, h);

  // Warm travertine base
  ctx.fillStyle = '#ebe2d3';
  ctx.fillRect(0, 0, w, h);

  // Subtle tile grid with organic warm variation
  const cols = 36;
  const rows = 27;
  const tw = w / cols;
  const th = h / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const hash = Math.sin(r * 127.1 + c * 311.7) * 43758.5453;
      const n = (hash - Math.floor(hash)) * 2 - 1;
      const R = 234 + n * 7;
      const G = 225 + n * 6;
      const B = 210 + n * 6;
      ctx.fillStyle = `rgb(${R | 0}, ${G | 0}, ${B | 0})`;
      ctx.fillRect(c * tw + 0.8, r * th + 0.8, tw - 1.6, th - 1.6);
    }
  }

  // Soft cool-stone asphalt/slate apron on right flank (under east terrace) & rear paths
  ctx.fillStyle = 'rgba(176, 178, 176, 0.42)';
  ctx.fillRect(w * 0.68, h * 0.48, w * 0.32, h * 0.28);

  // Warm cream travertine esplanade bands in front plaza
  ctx.strokeStyle = 'rgba(154, 140, 122, 0.24)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= cols; i += 3) {
    ctx.beginPath();
    ctx.moveTo(i * tw, h * 0.52);
    ctx.lineTo(i * tw, h);
    ctx.stroke();
  }
  for (let j = 14; j <= rows; j += 3) {
    ctx.beginPath();
    ctx.moveTo(0, j * th);
    ctx.lineTo(w, j * th);
    ctx.stroke();
  }

  // Fine tile grout lines everywhere
  ctx.strokeStyle = 'rgba(138, 125, 108, 0.16)';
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

  // Iconic Compass Rose engraved in Piazza Brescia forecourt (left-of-stairs!)
  // World (-2.2, z=3.4) -> UV: u = (-2.2 + 9.2)/18.4 = 0.38, v = (3.4 + 6.9)/13.8 = 0.746
  const rx = w * 0.38;
  const ry = h * 0.746;
  const rad = 28;
  ctx.save();
  ctx.translate(rx, ry);
  ctx.strokeStyle = 'rgba(120, 103, 82, 0.55)';
  ctx.fillStyle = 'rgba(135, 117, 94, 0.42)';
  ctx.lineWidth = 2.2;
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

  // Soft baked contact AO shadows under major architecture for that studio-maquette look!
  const drawSoftAO = (wx, wz, rw, rh, alpha = 0.24) => {
    const cx = ((wx + 9.2) / 18.4) * w;
    const cy = ((wz + 6.9) / 13.8) * h;
    const rxPx = (rw / 18.4) * w;
    const ryPx = (rh / 13.8) * h;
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

  drawSoftAO(1.55, -2.35, 4.9, 3.8, 0.25); // Palazzo footprint AO
  drawSoftAO(-5.55, -1.65, 2.5, 2.2, 0.22); // Wheel of Venice base AO
  drawSoftAO(-7.2, 3.6, 2.4, 2.0, 0.22); // West pavilion AO
  drawSoftAO(5.2, -5.2, 5.2, 2.6, 0.24); // Rear pinewood park AO

  // Subtle edge patina around the travertine slab perimeter
  ctx.strokeStyle = 'rgba(130, 114, 92, 0.26)';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  return toTexture(canvas);
}

/**
 * Dark slate / marble texture for the gallery exhibition base plinth.
 */
export function createSlatePlinthTexture() {
  const { canvas, ctx } = makeCanvas(256, 128);
  ctx.fillStyle = '#383d42';
  ctx.fillRect(0, 0, 256, 128);

  // Subtle diagonal mineral veins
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

/**
 * Warm peach-terracotta Palazzo facade with architectural panel joints,
 * recessed dark window grids, and bottom contact-AO gradient.
 */
export function createPalazzoFacadeTexture() {
  const w = 512;
  const h = 256;
  const { canvas, ctx } = makeCanvas(w, h);

  // Warm peach plaster base
  ctx.fillStyle = '#e5c4a8';
  ctx.fillRect(0, 0, w, h);

  // Architectural panel seams
  ctx.strokeStyle = 'rgba(130, 96, 72, 0.25)';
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

  // Clean dark-framed architectural windows in regular bands
  for (let row = 0; row < 2; row++) {
    const wy = 46 + row * 98;
    for (let col = 0; col < 8; col++) {
      const wx = 14 + col * 64;
      // Window recess frame
      ctx.fillStyle = '#47555f';
      ctx.fillRect(wx, wy, 36, 46);
      // Sky-tinted glass pane
      ctx.fillStyle = '#6c8596';
      ctx.fillRect(wx + 3, wy + 3, 30, 40);
      // Mullion crossbars
      ctx.fillStyle = '#d7cfc4';
      ctx.fillRect(wx + 17, wy + 3, 2, 40);
      ctx.fillRect(wx + 3, wy + 22, 30, 2);
      // Top inner shadow
      ctx.fillStyle = 'rgba(20, 28, 36, 0.28)';
      ctx.fillRect(wx + 3, wy + 3, 30, 6);
    }
  }

  // Subtle contact AO gradient near the base of the walls
  const ao = ctx.createLinearGradient(0, h - 42, 0, h);
  ao.addColorStop(0, 'rgba(65, 48, 36, 0)');
  ao.addColorStop(1, 'rgba(65, 48, 36, 0.22)');
  ctx.fillStyle = ao;
  ctx.fillRect(0, h - 42, w, 42);

  return toTexture(canvas, { repeatX: 2, repeatY: 1 });
}

/**
 * Brushed corrugated silver-metal texture for the Palazzo barrel-vault roofs.
 */
export function createCorrugatedVaultTexture() {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#cfd4d8';
  ctx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 8) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fillRect(x, 0, 3, 256);
    ctx.fillStyle = 'rgba(72, 82, 92, 0.22)';
    ctx.fillRect(x + 4, 0, 2, 256);
  }
  return toTexture(canvas, { repeatX: 3, repeatY: 2 });
}

/**
 * Mottled Mediterranean olive-green lawn texture (eliminates flat plastic green!).
 */
export function createGrassTexture() {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#6f8f45';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 2400; i++) {
    const x = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const y = (Math.sin(i * 19.191 + 1.7) * 23421.631) % 1;
    const px = Math.abs(x) * 256;
    const py = Math.abs(y) * 256;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(136, 168, 78, 0.35)'
        : i % 3 === 1
          ? 'rgba(74, 102, 42, 0.32)'
          : 'rgba(164, 184, 96, 0.22)';
    ctx.fillRect(px, py, 3, 3);
  }
  return toTexture(canvas, { repeatX: 4, repeatY: 4 });
}

/**
 * Red & cream striped awning texture for The Wheel of Venice ticket booth.
 */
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

/**
 * Clean "PALAZZO DEL TURISMO" architectural sign above the grand staircase entrance.
 */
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
