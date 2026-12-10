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
