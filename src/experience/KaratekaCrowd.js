import * as THREE from 'three';
import { createKaratekaGeometry } from './KaratekaGeometry.js';

// Full 4x playable area bounds on the 36 x 36 top-down plan maquette
const BOUNDS = { minX: -15.0, maxX: 17.2, minZ: -13.6, maxZ: 15.2 };

// Pavilion centered at world origin (matches PalazzoTurismo.js)
const PX = 0;
const PZ = 0;

// 4 symmetrical courtyard corner towers (matches PalazzoTurismo.js)
const TOWERS = [
  { x: -5.35, z: -7.55, half: 1.05, y: 4.0 },
  { x: 5.35, z: -7.55, half: 1.05, y: 4.0 },
  { x: -5.35, z: 2.35, half: 1.05, y: 4.0 },
  { x: 5.35, z: 2.35, half: 1.05, y: 4.0 },
];

// 14 huge, airy combat territories spanning the entire 4x Palazzo & park lawns!
const ZONES = [
  // Rooftop & elevated territories on Palazzo del Turismo
  { name: 'central-court', minX: -3.6, maxX: 3.6, minZ: -5.8, maxZ: 0.8 },
  { name: 'north-vaults', minX: -3.8, maxX: 3.8, minZ: -13.0, maxZ: -7.2 },
  { name: 'west-vaults', minX: -11.4, maxX: -4.8, minZ: -6.2, maxZ: 1.0 },
  { name: 'east-vaults', minX: 4.8, maxX: 11.4, minZ: -6.2, maxZ: 1.0 },
  { name: 'foyer-roof', minX: -6.5, maxX: 6.5, minZ: 3.6, maxZ: 7.6 },
  { name: 'concentric-terrace', minX: 7.6, maxX: 11.8, minZ: 3.7, maxZ: 7.8 },
  { name: 'tropicarium-roof', minX: -11.8, maxX: -7.6, minZ: 5.2, maxZ: 7.8 },
  { name: 'entrance-landing', minX: -1.4, maxX: 1.4, minZ: 8.5, maxZ: 10.2 },
  // Spacious ground plazas & green park lawns
  { name: 'entrance-forecourt', minX: -3.2, maxX: 3.2, minZ: 13.5, maxZ: 15.1 },
  { name: 'south-right-lawn', minX: 4.6, maxX: 16.8, minZ: 9.6, maxZ: 13.8 },
  { name: 'south-left-lawn', minX: -13.2, maxX: -4.2, minZ: 10.0, maxZ: 13.8 },
  { name: 'east-lawn-south', minX: 13.8, maxX: 17.2, minZ: -2.0, maxZ: 2.2 },
  { name: 'east-lawn-north', minX: 13.8, maxX: 17.2, minZ: -12.6, maxZ: -2.5 },
];

export const GRAB_LIFT_Y = 0.62;
// Temporary gameplay experiment: selected teammate acts as a magnet for allies; if converted, pick another teammate!
// Set to false to instantly restore the previous grab-and-drop 2v1 mechanic.
export const MAGNET_CAPTAIN_MODE = true;

/**
 * Keeps karatekas strictly in camera-visible playable areas (eliminating all blind spots behind the Palazzo,
 * the front moat trench, and the relocated Ferris wheel base pad).
 */
function isBlockedGround(x, z) {
  if (x < BOUNDS.minX || x > BOUNDS.maxX || z < BOUNDS.minZ || z > BOUNDS.maxZ) return true;
  // 1. Relocated Ferris wheel base pad (-16.2, 12.2)
  if (x < -13.7 && z > 10.6 && z < 14.0) return true;
  // 2. Entire West ground strip & NW pocket hidden behind the West Wing & Tropicarium from FIXED_VIEW_DIR
  if (x < -11.8 && z < 8.4) return true;
  // 3. North-West & North-East ground pockets hidden behind the West/East/North Wings
  if (z < -8.2 && (x < -6.2 || (x > 6.2 && x < 13.2))) return true;
  // 4. Narrow recessed front moat trench hidden behind the elevated side bridges
  if (Math.abs(x) > 2.05 && Math.abs(x) < 7.2 && z > 8.2 && z < 8.95) return true;
  return false;
}

/**
 * Clamps a target (x, z) out of any blocked / camera-occluded region cleanly.
 */
function clampToPlayable(worldX, worldZ) {
  let cx = THREE.MathUtils.clamp(worldX, BOUNDS.minX + 0.3, BOUNDS.maxX - 0.3);
  let cz = THREE.MathUtils.clamp(worldZ, BOUNDS.minZ + 0.3, BOUNDS.maxZ - 0.3);
  // 1. Ferris wheel base pad
  if (cx < -13.7 && cz > 10.6 && cz < 14.0) {
    cx = -13.7;
  }
  // 2. West hidden ground strip behind West Wing & Tropicarium
  if (cx < -11.8 && cz < 8.4) {
    if (-11.8 - cx < 8.4 - cz) {
      cx = -11.8;
    } else {
      cz = 8.4;
    }
  }
  // 3. North-West & North-East hidden ground pockets behind wings
  if (cz < -8.2 && cx < -6.2) {
    if (-6.2 - cx < -8.2 - cz) {
      cx = -6.2;
    } else {
      cz = -8.2;
    }
  } else if (cz < -8.2 && cx > 6.2 && cx < 13.2) {
    const dLeft = cx - 6.2;
    const dRight = 13.2 - cx;
    const dSouth = -8.2 - cz;
    if (dRight <= dLeft && dRight <= dSouth) {
      cx = 13.2;
    } else if (dLeft <= dSouth) {
      cx = 6.2;
    } else {
      cz = -8.2;
    }
  }
  // 4. Recessed front moat trench behind elevated side bridges
  if (Math.abs(cx) > 2.05 && Math.abs(cx) < 7.2 && cz > 8.2 && cz < 8.95) {
    cz = cz < 8.58 ? 8.18 : 8.98;
  }
  return { x: cx, z: cz };
}

/**
 * Exact analytical surface height for the 36 x 36 plan-matched Palazzo, vaults, buttresses, planters, stairs & lawns.
 */
export function getSurfaceHeight(x, z) {
  // 1. 4 Symmetrical corner towers (parapet y = 4.0, central drum y = 4.11)
  for (let i = 0; i < TOWERS.length; i++) {
    const t = TOWERS[i];
    const dx = Math.abs(x - t.x);
    const dz = Math.abs(z - t.z);
    if (dx <= t.half && dz <= t.half) {
      if (dx * dx + dz * dz <= 0.58 * 0.58) return 4.11;
      return t.y;
    }
  }

  const lx = x - PX;
  const lz = z - PZ;

  // 2. Central Square Recessed Court (y = 3.26) & peach border (y = 3.21)
  if (lx >= -2.7 && lx <= 2.7 && lz >= -5.0 && lz <= -0.2) return 3.26;
  if (lx >= -4.4 && lx <= 4.4 && lz >= -6.6 && lz <= 1.4) return 3.21;

  // 3. North Wing: 3 cool-gray E-W barrel vaults
  if (lx >= -4.35 && lx <= 4.35 && lz >= -13.4 && lz <= -6.6) {
    const bays = [
      { z: -12.15, r: 1.12 },
      { z: -9.9, r: 1.12 },
      { z: -7.8, r: 0.88 },
    ];
    let bestH = 2.85;
    for (let b = 0; b < bays.length; b++) {
      const dz = Math.abs(lz - bays[b].z);
      if (dz < bays[b].r) {
        bestH = Math.max(
          bestH,
          2.85 + Math.sqrt(Math.max(0, bays[b].r * bays[b].r - dz * dz)) * 0.72,
        );
      }
    }
    return bestH;
  }

  // 4. West & East Wings: 3 warm-cream N-S barrel vaults on each flank
  if (Math.abs(lx) >= 4.55 && Math.abs(lx) <= 11.75 && lz >= -6.7 && lz <= 1.5) {
    const absX = Math.abs(lx);
    const bays = [5.75, 8.15, 10.55];
    let bestH = 2.85;
    for (let b = 0; b < bays.length; b++) {
      const dx = Math.abs(absX - bays[b]);
      if (dx < 1.12) {
        bestH = Math.max(
          bestH,
          2.85 + Math.sqrt(Math.max(0, 1.12 * 1.12 - dx * dx)) * 0.74,
        );
      }
    }
    return bestH;
  }

  // 5. Flanking terracotta buttress borders on West wing (North & South) & East wing (North) (top y = 3.53)
  if (lx >= -11.96 && lx <= -5.74 && ((lz >= -8.28 && lz <= -6.72) || (lz >= 1.56 && lz <= 3.14))) {
    return 3.53;
  }
  if (lx >= 5.74 && lx <= 11.96 && lz >= -8.28 && lz <= -6.72) {
    return 3.53;
  }

  // 5b. South-East sloping terracotta buttress roof (x: 6.35..11.82, z: 1.94..3.32, y: 2.08 -> 3.28)
  if (lx >= 6.35 && lx <= 11.96 && lz >= 1.94 && lz <= 3.34) {
    const t = THREE.MathUtils.clamp((lx - 6.35) / (11.82 - 6.35), 0, 1);
    return THREE.MathUtils.lerp(2.08, 3.28, t);
  }

  // 5c. Remaining main Palazzo core & North wing flanking buttresses (y = 3.57)
  if (lx >= -6.24 && lx <= 6.24 && lz >= -14.0 && lz <= -6.6) return 3.57;
  if (lx >= -11.82 && lx <= 11.98 && lz >= -8.2 && lz <= 3.0) return 2.85;

  // 6. Front Foyer Towers (HVAC top y = 3.08, tower roof y = 2.96) & Central HVAC (y = 2.61) & Foyer Roof (y = 2.06)
  const absX = Math.abs(lx);
  if (Math.abs(absX - 4.2) <= 0.42 && lz >= 6.0 && lz <= 7.64) return 3.08;
  if (Math.abs(absX - 4.2) <= 0.8 && lz >= 5.42 && lz <= 8.22) return 2.96;
  if (lx >= -1.36 && lx <= 1.36 && lz >= 1.78 && lz <= 3.34) return 2.61;
  if (lx >= -7.22 && lx <= 7.22 && lz >= 2.4 && lz <= 8.22) return 2.06;

  // 7. Front-Left Tropicarium Annex Roof (y = 1.45)
  if (lx >= -12.22 && lx <= -7.2 && lz >= 4.8 && lz <= 8.22) return 1.45;

  // 8. Front-Right Concentric-Square Mosaic Terrace (y = 1.05)
  if (lx >= 7.2 && lx <= 12.22 && lz >= 3.3 && lz <= 8.22) return 1.05;

  // 9. East 2-Flight Descending Stairs (z: 3.8..5.6) & Tall Planter Cheek Walls (y = 0.93)
  if (lx >= 12.18 && lx <= 14.08 && ((lz >= 3.26 && lz <= 3.82) || (lz >= 5.6 && lz <= 6.16))) {
    return 0.93;
  }
  if (lx >= 12.2 && lx <= 14.0 && lz >= 3.8 && lz <= 5.6) {
    if (lx <= 12.92) {
      return THREE.MathUtils.lerp(1.05, 0.52, (lx - 12.2) / 0.72);
    }
    if (lx <= 13.26) return 0.52;
    return THREE.MathUtils.lerp(0.52, 0.0, (lx - 13.26) / 0.74);
  }

  // 9b. Elevated East Promenade Plinth (y = 0.55), Sloping Concrete Access Ramp & NE Green Planter Pockets
  if (lx >= 11.8 && lx <= 13.56 && lz >= -9.56 && lz <= -7.54) return 0.62;
  if (lx >= 7.2 && lx <= 11.2 && lz >= -12.02 && lz <= -10.18) return 0.74;
  if (lx > 11.98 && lx <= 13.26 && lz >= -7.55 && lz <= 2.35) return 0.55;
  if (lx >= 13.26 && lx <= 13.78 && lz >= -1.6 && lz <= 2.0) {
    const t = THREE.MathUtils.clamp((lz - -1.6) / 3.6, 0, 1);
    return THREE.MathUtils.lerp(0.55, 0.0, t);
  }
  if (lx >= 13.1 && lx <= 13.8 && lz >= -3.52 && lz <= -1.68) return 0.3;

  // 10. West Side Stairs (x: -11.8 -> -13.6, y: 0.9 -> 0.0)
  if (lx >= -13.6 && lx <= -11.8 && lz >= -3.8 && lz <= -1.4) {
    const t = THREE.MathUtils.clamp((-11.8 - lx) / 1.8, 0, 1);
    return THREE.MathUtils.lerp(0.9, 0.0, t);
  }

  // 11. Flush Entrance Vestibule (y = 1.84), Entrance Landing (y = 1.05), Side Bridges & 2-Flight Grand Staircase
  if (lx >= -1.2 && lx <= 1.2 && lz >= 8.2 && lz <= 8.7) return 1.84;
  if (lx >= -2.05 && lx <= 2.05 && lz >= 8.2 && lz <= 10.45) return 1.05;
  // Left & Right elevated side bridges over the front moat + corner connector to concentric terrace
  if (lx >= -7.2 && lx <= 7.2 && lz >= 8.95 && lz <= 9.77) return 1.05;
  if (lx >= 7.2 && lx <= 8.12 && lz >= 8.2 && lz <= 9.77) return 1.05;
  // West retaining wall continuing left side bridge (y = 0.64)
  if (lx >= -11.82 && lx <= -7.2 && lz >= 9.04 && lz <= 9.68) return 0.64;
  // 2-Flight Grand Staircase with Mid-Landing (z: 10.45..13.55)
  if (lx >= -2.05 && lx <= 2.05 && lz >= 10.45 && lz <= 13.55) {
    if (lz <= 11.65) {
      return THREE.MathUtils.lerp(1.05, 0.55, (lz - 10.45) / 1.2);
    }
    if (lz <= 12.25) return 0.55;
    return THREE.MathUtils.lerp(0.55, 0.0, (lz - 12.25) / 1.3);
  }

  // 12. Raised green lawn beds (extruded beveled grass cushions, top y = 0.145)
  if (x >= 3.6 && x <= 18.0 && z >= 9.78 && z <= 14.4) return 0.145;
  if (x >= -18.0 && x <= -3.6 && z >= 9.78 && z <= 14.4) return 0.145;
  if (x >= 13.4 && x <= 18.0 && z >= -13.2 && z <= 2.2) return 0.145;

  return 0.0;
}

/**
 * Computes the exact analytical surface normal at world (x, z) so ground/ramp rings
 * tilt to hug ANY slope cleanly with zero clipping (while ignoring vertical cliff walls).
 */
export function getSurfaceNormal(x, z, outVec = new THREE.Vector3()) {
  const eps = 0.08;
  const hL = getSurfaceHeight(x - eps, z);
  const hR = getSurfaceHeight(x + eps, z);
  const hD = getSurfaceHeight(x, z - eps);
  const hU = getSurfaceHeight(x, z + eps);

  const dx = Math.abs(hR - hL) < 0.32 ? (hR - hL) / (2 * eps) : 0;
  const dz = Math.abs(hU - hD) < 0.32 ? (hU - hD) / (2 * eps) : 0;

  return outVec.set(-dx, 1, -dz).normalize();
}

const SHADER_HELPERS = /* glsl */ `
  vec2 rot2(vec2 v, float a) {
    float c = cos(a);
    float s = sin(a);
    return vec2(v.x * c - v.y * s, v.x * s + v.y * c);
  }
`;

const SHADER_VERTEX_DEFORM = /* glsl */ `
  vec4 anim = aAnim;
  float phase = anim.x;
  float param = anim.y;
  float pose = floor(anim.z + 0.5);
  float hop = anim.w;

  float walkAmp = clamp(param, 0.0, 1.35);
  bool isHeadOrTorso = (aPartId < 1.75);
  bool isUpperBody   = (aPartId < 1.75 || aPartId > 3.7);
  bool isLeftLeg     = (aPartId > 1.8 && aPartId < 2.7);
  bool isRightLeg    = (aPartId > 2.8 && aPartId < 3.7);
  bool isLeftArm     = (aPartId > 3.8 && aPartId < 4.7);
  bool isRightArm    = (aPartId > 4.8 && aPartId < 5.7);

  vec3 p = transformed - aPivot;
  float angleX = 0.0;
  float angleZ = 0.0;
  float torsoLean = 0.0;
  float torsoTwist = 0.0;
  float torsoRoll = 0.0;
  float bodyDrop = 0.0;
  float extraBounce = 0.0;
  float waddle = 0.0;

  if (pose < 0.5) {
    // 0 (Expr #1): Reposo / Neutral — guardia básica y caminata atenta
    float legSwing = sin(phase) * 0.65 * walkAmp;
    float armSwing = -sin(phase) * 0.55 * walkAmp;
    if (isLeftLeg)  angleX = legSwing;
    if (isRightLeg) angleX = -legSwing;
    if (isLeftArm)  angleX = armSwing;
    if (isRightArm) angleX = -armSwing;
    extraBounce = abs(sin(phase)) * 0.045 * walkAmp;
    waddle = sin(phase) * 0.085 * walkAmp;
  } else if (pose < 1.5) {
    // 1 (Expr #3): Kiai / Ataque — puñetazo frontal rápido con torsión
    float pw = sin(phase * 2.6);
    float lp = max(0.0, pw);
    float rp = max(0.0, -pw);
    if (isLeftLeg)  angleX = -0.22;
    if (isRightLeg) angleX = 0.20;
    if (isLeftArm)  { angleX = -0.88 - lp * 0.95; angleZ = -0.15; }
    if (isRightArm) { angleX = -0.88 - rp * 0.95; angleZ = 0.15; }
    torsoLean = 0.18;
    torsoTwist = pw * 0.28;
    extraBounce = abs(sin(phase * 2.0)) * 0.036;
  } else if (pose < 2.5) {
    // 2 (Expr #4): Furia / Combate — patada alta / combo agresivo vibrante
    float kw = max(0.0, sin(phase * 2.1));
    if (isLeftLeg)  angleX = -0.24;
    if (isRightLeg) angleX = 0.18 - kw * 1.55;
    if (isLeftArm)  { angleX = -1.15 - sin(phase * 4.0) * 0.25; angleZ = -0.24; }
    if (isRightArm) { angleX = -1.15 + sin(phase * 4.0) * 0.25; angleZ = 0.24; }
    torsoLean = 0.12 - kw * 0.26;
    torsoTwist = sin(phase * 3.2) * 0.2;
    extraBounce = abs(sin(phase * 2.1)) * 0.042;
  } else if (pose < 3.5) {
    // 3 (Expr #5): Sorpresa en el aire (Agarrado) — brazos abiertos + péndulo por inercia
    if (isLeftArm)  { angleX = -0.6; angleZ = -0.45; }
    if (isRightArm) { angleX = -0.6; angleZ = 0.45; }
  } else if (pose < 4.5) {
    // 4 (Expr #10): Saludo / Respeto (Rei) — reverencia tradicional suave
    float bowDepth = clamp(param, 0.0, 1.0);
    torsoLean = bowDepth * 0.96;
  } else if (pose < 5.5) {
    // 5 (Expr #9): Victoria / Celebración — puños arriba en V agitándose
    float cw = sin(phase * 3.4) * 0.2;
    if (isLeftArm)  { angleX = -2.68; angleZ = -0.36 + cw; }
    if (isRightArm) { angleX = -2.68; angleZ = 0.36 - cw; }
    torsoLean = -0.08;
  } else if (pose < 6.5) {
    // 6 (Expr #2): Concentrado — postura baja firme y mirada de enfoque
    bodyDrop = -0.036;
    if (isLeftLeg)  { angleX = -0.26; angleZ = -0.14; }
    if (isRightLeg) { angleX = 0.26;  angleZ = 0.14; }
    if (isLeftArm)  { angleX = -0.92; angleZ = 0.22; }
    if (isRightArm) { angleX = -0.92; angleZ = -0.22; }
    torsoLean = 0.16;
    extraBounce = sin(phase * 1.6) * 0.012;
  } else if (pose < 7.5) {
    // 7 (Expr #5): Sorpresa / Shock en el suelo — sobresalto con brazos arriba
    if (isLeftArm)  { angleX = -1.75; angleZ = -0.62; }
    if (isRightArm) { angleX = -1.75; angleZ = 0.62; }
    torsoLean = -0.22;
    torsoRoll = sin(phase * 7.0) * 0.08;
    extraBounce = 0.025;
  } else if (pose < 8.5) {
    // 8 (Expr #6): Golpeado / Daño — impacto hacia atrás con sacudida
    if (isLeftArm)  { angleX = -1.1; angleZ = -0.85; }
    if (isRightArm) { angleX = -1.1; angleZ = 0.85; }
    if (isLeftLeg)  angleX = -0.28;
    if (isRightLeg) angleX = 0.25;
    torsoLean = -0.44;
    torsoRoll = sin(phase * 8.5) * 0.14;
  } else if (pose < 9.5) {
    // 9 (Expr #7): Mareado / Débil — tambaleo lateral borracho
    float sway = sin(phase * 2.2) * 0.34;
    if (isLeftArm)  { angleX = -0.25; angleZ = -0.35 + sway * 0.5; }
    if (isRightArm) { angleX = -0.25; angleZ = 0.35 + sway * 0.5; }
    torsoRoll = sway;
    torsoLean = 0.12 + abs(sway) * 0.25;
  } else if (pose < 10.5) {
    // 10 (Expr #8): Derrotado / Triste — de rodillas, encogido y cabizbajo
    bodyDrop = -0.068;
    if (isLeftLeg)  angleX = 1.1;
    if (isRightLeg) angleX = 1.1;
    if (isLeftArm)  { angleX = -0.28; angleZ = 0.18; }
    if (isRightArm) { angleX = -0.28; angleZ = -0.18; }
    torsoLean = 0.58;
  } else if (pose < 11.5) {
    // 11 (Expr #11): Burla / Provocación — gesto "ven aquí" con brazo derecho
    float beckon = abs(sin(phase * 3.0)) * 0.55;
    if (isLeftArm)  { angleX = -0.35; angleZ = -0.35; }
    if (isRightArm) { angleX = -1.35 - beckon; angleZ = 0.18; }
    torsoTwist = 0.32;
    torsoLean = -0.08;
    extraBounce = abs(sin(phase * 1.8)) * 0.022;
  } else if (pose < 12.5) {
    // 12 (Expr #12): Meditación — postura zen sentado, manos juntas y respiración calma
    bodyDrop = -0.082;
    if (isLeftLeg)  { angleX = -1.25; angleZ = -0.38; }
    if (isRightLeg) { angleX = -1.25; angleZ = 0.38; }
    if (isLeftArm)  { angleX = -0.78; angleZ = 0.44; }
    if (isRightArm) { angleX = -0.78; angleZ = -0.44; }
    extraBounce = sin(phase * 0.85) * 0.01;
  } else if (pose < 13.5) {
    // 13 (Expr #13): Bloqueo / Defensa — brazos cruzados en X firme (Juji-uke)
    bodyDrop = -0.024;
    if (isLeftLeg)  angleX = -0.24;
    if (isRightLeg) angleX = 0.24;
    if (isLeftArm)  { angleX = -1.38; angleZ = 0.58; }
    if (isRightArm) { angleX = -1.38; angleZ = -0.58; }
    torsoLean = -0.14;
  } else if (pose < 14.5) {
    // 14 (Expr #14): Agotado / Cansado — encorvado y jadeando
    float pant = sin(phase * 2.8) * 0.09;
    bodyDrop = -0.022;
    if (isLeftArm)  { angleX = -0.36; angleZ = 0.14; }
    if (isRightArm) { angleX = -0.36; angleZ = -0.14; }
    torsoLean = 0.52 + pant;
    extraBounce = -pant * 0.06;
  } else if (pose < 15.5) {
    // 15 (Expr #15): Esquive / Rapidez — sprint ágil muy inclinado con brazos atrás
    float fastLeg = sin(phase * 1.45) * 0.92;
    if (isLeftLeg)  angleX = fastLeg;
    if (isRightLeg) angleX = -fastLeg;
    if (isLeftArm)  { angleX = 0.95; angleZ = -0.22; }
    if (isRightArm) { angleX = 0.95; angleZ = 0.22; }
    torsoLean = 0.44;
    extraBounce = abs(sin(phase * 1.45)) * 0.055;
  } else {
    // 16 (Expr #16): Orgulloso — pecho erguido y brazos cruzados satisfecho
    if (isLeftArm)  { angleX = -1.05; angleZ = 0.68; }
    if (isRightArm) { angleX = -1.05; angleZ = -0.68; }
    torsoLean = -0.14;
    extraBounce = 0.014 + sin(phase * 1.2) * 0.008;
  }

  if (abs(angleX) > 0.001) {
    p.yz = rot2(p.yz, angleX);
  }
  if (abs(angleZ) > 0.001) {
    p.xy = rot2(p.xy, angleZ);
  }
  transformed = p + aPivot;

  // Independent head turn toward the camera (aLook.w in radians) so expressions stay super visible!
  if (aPartId > 1.25 && aPartId < 1.75 && abs(aLook.w) > 0.001) {
    vec3 hp = transformed - vec3(0.0, 0.405, 0.0);
    hp.xz = rot2(hp.xz, -aLook.w);
    transformed = hp + vec3(0.0, 0.405, 0.0);
  }

  if (isUpperBody && (abs(torsoLean) > 0.001 || abs(torsoTwist) > 0.001 || abs(torsoRoll) > 0.001)) {
    vec3 tp = transformed - vec3(0.0, 0.12, 0.0);
    if (abs(torsoLean) > 0.001)  tp.yz = rot2(tp.yz, torsoLean);
    if (abs(torsoTwist) > 0.001) tp.xz = rot2(tp.xz, torsoTwist);
    if (abs(torsoRoll) > 0.001)  tp.xy = rot2(tp.xy, torsoRoll);
    transformed = tp + vec3(0.0, 0.12, 0.0);
  }

  // Calm held pendulum inertia pivoted at the bigger sphere head (y = 0.405) when pose == 3 (grabbed)
  if (pose > 2.5 && pose < 3.5) {
    vec3 gp = transformed - vec3(0.0, 0.405, 0.0);
    gp.yz = rot2(gp.yz, anim.x);
    gp.xy = rot2(gp.xy, anim.y);
    transformed = gp + vec3(0.0, 0.405, 0.0);
  }

  if (abs(waddle) > 0.001) {
    transformed.xy = rot2(transformed.xy, waddle);
  }
  transformed.y += bodyDrop + extraBounce + hop;
`;

export class KaratekaCrowd {
  constructor(count = 240, wheel = null, callbacks = {}) {
    this.count = count % 2 === 0 ? count : count - 1;
    this.wheel = wheel;
    this.callbacks = callbacks;
    this.geometry = createKaratekaGeometry();

    this.teamArray = new Float32Array(this.count);
    this.displayTeam = new Float32Array(this.count);
    this.pressure = new Float32Array(this.count);
    this.convertCooldown = new Float32Array(this.count);
    this.heroTimer = new Float32Array(this.count);
    this.faceIndex = new Uint8Array(this.count);
    this.headYaw = new Float32Array(this.count);
    // Dynamic aLook (vec4): x = displayTeam, y = pressure, z = faceIdx [0..15], w = headYaw (rad)
    this.lookArray = new Float32Array(this.count * 4);
    this.animArray = new Float32Array(this.count * 4);

    this.lookAttr = new THREE.InstancedBufferAttribute(this.lookArray, 4);
    this.lookAttr.setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('aLook', this.lookAttr);

    this.animAttr = new THREE.InstancedBufferAttribute(this.animArray, 4);
    this.animAttr.setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('aAnim', this.animAttr);

    // Load 4x4 RGBA karateka expression sprite sheet onto the matte sphere head
    this.faceTexture = new THREE.TextureLoader().load('./faces.png');
    this.faceTexture.colorSpace = THREE.SRGBColorSpace;
    this.faceTexture.wrapS = THREE.ClampToEdgeWrapping;
    this.faceTexture.wrapT = THREE.ClampToEdgeWrapping;
    this.faceTexture.anisotropy = 4;

    this.shaderUniforms = {
      uTime: { value: 0 },
      uFaceMap: { value: this.faceTexture },
    };

    // Ultra-matte soft clay / vinyl designer-toy finish + 4x4 animated face decal on sphere head
    this.material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.16,
    });

    this.material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.shaderUniforms.uTime;
      shader.uniforms.uFaceMap = this.shaderUniforms.uFaceMap;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          uniform float uTime;
          attribute float aPartId;
          attribute vec3 aPivot;
          attribute vec4 aLook;
          attribute vec4 aAnim;
          varying float vPartId;
          varying vec3 vHeadLocal;
          varying float vFaceIdx;
          ${SHADER_HELPERS}
          `,
        )
        .replace(
          '#include <color_vertex>',
          /* glsl */ `
          #include <color_vertex>
          vPartId = aPartId;
          vHeadLocal = (position - vec3(0.0, 0.405, 0.0)) / 0.162;
          vFaceIdx = aLook.z;

          // Tint sphere head (1.5), obi belt (1.0) and WKF mitts (4.5, 5.5) with Aka Red or Ao Blue
          // + subtle diegetic pulse when outnumbered (2v1+) and about to flip!
          bool isTeamPart =
            (abs(aPartId - 1.0) < 0.12) ||
            (abs(aPartId - 1.5) < 0.12) ||
            (abs(aPartId - 4.5) < 0.12) ||
            (abs(aPartId - 5.5) < 0.12);
          if (isTeamPart) {
            vec3 akaRed = vec3(0.86, 0.02, 0.03);
            vec3 aoBlue = vec3(0.08, 0.36, 0.92);
            vec3 baseTeam = mix(akaRed, aoBlue, aLook.x);
            float press = clamp(aLook.y, 0.0, 1.0);
            float warn = smoothstep(0.22, 1.0, press);
            float pulse = (0.5 + 0.5 * sin(uTime * 15.0 + aAnim.x)) * warn;
            vec3 oppTeam = mix(aoBlue, akaRed, aLook.x);
            vColor.rgb = mix(baseTeam, mix(oppTeam, vec3(1.0), 0.35), pulse * 0.68);
          }
          `,
        )
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          #include <begin_vertex>
          ${SHADER_VERTEX_DEFORM}
          `,
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          uniform sampler2D uFaceMap;
          varying float vPartId;
          varying vec3 vHeadLocal;
          varying float vFaceIdx;
          `,
        )
        .replace(
          '#include <color_fragment>',
          /* glsl */ `
          #include <color_fragment>
          // Project the selected 4x4 expression cleanly onto the front hemisphere of the big head
          if (vPartId > 1.25 && vPartId < 1.75 && vHeadLocal.z > 0.02) {
            vec3 hn = normalize(vHeadLocal);
            float u = (atan(hn.x, hn.z) / 1.42) * 0.5 + 0.5;
            float v = (asin(clamp(hn.y, -1.0, 1.0)) / 1.42) * 0.5 + 0.5;
            if (u > 0.02 && u < 0.98 && v > 0.02 && v < 0.98) {
              float fi = clamp(floor(vFaceIdx + 0.5), 0.0, 15.0);
              float col = mod(fi, 4.0);
              float row = floor(fi / 4.0);
              vec2 atlasUv = vec2((col + u) * 0.25, (3.0 - row + v) * 0.25);
              vec4 faceSample = texture2D(uFaceMap, atlasUv);
              diffuseColor.rgb = mix(diffuseColor.rgb, faceSample.rgb, faceSample.a);
            }
          }
          `,
        );
    };

    this.depthMaterial = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
    });
    this.depthMaterial.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          attribute float aPartId;
          attribute vec3 aPivot;
          attribute vec4 aLook;
          attribute vec4 aAnim;
          ${SHADER_HELPERS}
          `,
        )
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          #include <begin_vertex>
          ${SHADER_VERTEX_DEFORM}
          `,
        );
    };

    this.mesh = new THREE.InstancedMesh(this.geometry, this.material, this.count);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.customDepthMaterial = this.depthMaterial;
    this.mesh.frustumCulled = false;

    // Agent arrays (full 3D + 16-expression situational state timers!)
    this.posX = new Float32Array(this.count);
    this.posY = new Float32Array(this.count);
    this.posZ = new Float32Array(this.count);
    this.velX = new Float32Array(this.count);
    this.velZ = new Float32Array(this.count);
    this.heading = new Float32Array(this.count);
    this.phase = new Float32Array(this.count);
    this.baseSpeed = new Float32Array(this.count);
    this.scale = new Float32Array(this.count);
    this.zoneIdx = new Int8Array(this.count);
    this.wheelCabin = new Int8Array(this.count);
    this.fightStyle = new Uint8Array(this.count);
    this.hopY = new Float32Array(this.count);
    this.hopVel = new Float32Array(this.count);
    this.formTargetX = new Float32Array(this.count);
    this.formTargetZ = new Float32Array(this.count);
    this.formHeading = new Float32Array(this.count);
    this.actionState = new Float32Array(this.count);
    this.strikeCooldown = new Float32Array(this.count);

    // Per-agent situational emotion timers for all 16 expressions!
    this.hurtTimer = new Float32Array(this.count);
    this.shockTimer = new Float32Array(this.count);
    this.defeatTimer = new Float32Array(this.count);
    this.celebrateUnitTimer = new Float32Array(this.count);
    this.blockTimer = new Float32Array(this.count);
    this.fatigueTimer = new Float32Array(this.count);
    this.tauntTimer = new Float32Array(this.count);
    this.dashTimer = new Float32Array(this.count);
    this.stamina = new Float32Array(this.count);
    this.idleMood = new Uint8Array(this.count); // 0 = neutral, 1 = meditation, 2 = proud

    // Spatial hash grid sized cleanly for generous airy spacing
    this.cellSize = 1.25;
    this.gridCols = Math.ceil((BOUNDS.maxX - BOUNDS.minX) / this.cellSize) + 2;
    this.gridRows = Math.ceil((BOUNDS.maxZ - BOUNDS.minZ) / this.cellSize) + 2;
    this.gridHead = new Int32Array(this.gridCols * this.gridRows);
    this.gridNext = new Int32Array(this.count);
    this.localCrowdCount = new Uint8Array(this.count);
    this.targetedCount = new Uint8Array(this.count);

    // Individual fingertip grab state / Magnet Captain selection
    this.grabbedIndex = -1;
    this.followedIndex = -1;
    this.magnetCaptainIndex = -1;
    this.grabTargetX = 0;
    this.grabTargetY = 0;
    this.grabTargetZ = 0;

    // Whole-swarm magnet mode
    this.magnetActive = false;
    this.magnetPos = new THREE.Vector2(0, 3.6);

    // Global choreography state: starts in INTRO_PICK (1 Red vs 1 Blue standoff!)
    this.mode = 'INTRO_PICK';
    this.modeTimer = 0;

    // Match state for Domino 2v1 / Magnet Captain gameplay
    this.playerTeam = null; // 0 = Aka Red, 1 = Ao Blue (locked on intro pick)
    this.crowdReveal = 1; // 1 at wide intro start -> fades to 0 on zoom-in -> pops back to 1 on HAJIME!
    this.winner = null; // null | 'red' | 'blue'
    this.celebrateTimer = 0;
    this.lastReportedRed = -1;
    this.lastReportedBlue = -1;
    this.elapsedTime = 0;

    this._dummy = new THREE.Object3D();
    this._rayPoint = new THREE.Vector3();
    this._agentPos = new THREE.Vector3();
    this._cabinPos = new THREE.Vector3();

    this.initAgents();
    this.syncMatrices();
    this.reportBalance();
  }

  resetMatch() {
    this.grabbedIndex = -1;
    this.grabHoverCabin = -1;
    this.magnetCaptainIndex = -1;
    this.playerTeam = null;
    this.crowdReveal = 1;
    this.winner = null;
    this.celebrateTimer = 0;
    this.mode = 'INTRO_PICK';
    this.modeTimer = 0;
    this.lastReportedRed = -1;
    this.lastReportedBlue = -1;
    this.initAgents();
    this.syncMatrices();
    this.reportBalance();
  }

  initAgents() {
    this.wheelCabin.fill(-1);
    this.pressure.fill(0);
    this.convertCooldown.fill(0);
    this.heroTimer.fill(0);
    this.hurtTimer.fill(0);
    this.shockTimer.fill(0);
    this.defeatTimer.fill(0);
    this.celebrateUnitTimer.fill(0);
    this.blockTimer.fill(0);
    this.fatigueTimer.fill(0);
    this.tauntTimer.fill(0);
    this.dashTimer.fill(0);
    this.stamina.fill(1.0);
    this.headYaw.fill(0);

    // 0. Center-stage intro standoff: index 0 (Red) vs index 1 (Blue) at (0, 0, 4.15)!
    const introFighters = 2;

    // 1. All remaining pairs distribute cleanly across arched roof, canopy, plazas, and flat lawns!
    const towerFighters = 0;

    // 2. Pre-generate clean, well-spaced 1v1 duel centers across every zone (keeping the intro center clear!)
    const remainingPairs = Math.floor((this.count - introFighters - towerFighters) / 2);
    const pairCenters = [];
    for (let p = 0; p < remainingPairs; p++) {
      const zoneIndex = p % ZONES.length;
      const zn = ZONES[zoneIndex];
      let cx = (zn.minX + zn.maxX) * 0.5;
      let cz = (zn.minZ + zn.maxZ) * 0.5;
      for (let attempt = 0; attempt < 28; attempt++) {
        const tx = THREE.MathUtils.lerp(zn.minX + 0.45, zn.maxX - 0.45, Math.random());
        const tz = THREE.MathUtils.lerp(zn.minZ + 0.45, zn.maxZ - 0.45, Math.random());
        let tooClose = Math.hypot(tx - 0, tz - 3.55) < 2.2;
        if (!tooClose) {
          for (let k = 0; k < pairCenters.length; k++) {
            if (Math.hypot(tx - pairCenters[k].x, tz - pairCenters[k].z) < 1.35) {
              tooClose = true;
              break;
            }
          }
        }
        cx = tx;
        cz = tz;
        if (!tooClose) break;
      }
      pairCenters.push({ x: cx, z: cz, zoneIndex });
    }

    for (let i = 0; i < this.count; i++) {
      const team = i % 2; // 0 = Aka Red, 1 = Ao Blue
      this.teamArray[i] = team;
      this.displayTeam[i] = team;
      this.faceIndex[i] = i < 2 ? 1 : 0; // Intro duelists start focused (#2)!
      this.lookArray[i * 4] = team;
      this.lookArray[i * 4 + 1] = 0;
      this.lookArray[i * 4 + 2] = this.faceIndex[i];
      this.lookArray[i * 4 + 3] = 0;
      this.idleMood[i] = i % 3; // 0 = neutral, 1 = zen meditation, 2 = proud arms-crossed
      this.phase[i] = Math.random() * Math.PI * 2;
      this.baseSpeed[i] = 1.15 + Math.random() * 0.35;
      // Slightly chunkier, more legible designer-toy proportions on mobile!
      this.scale[i] = 1.16 + Math.random() * 0.14;
      this.fightStyle[i] = Math.random() < 0.4 ? 1 : 0;
      this.hopY[i] = 0;
      this.hopVel[i] = 0;
      this.actionState[i] = i < 2 ? 6 : 0;
      this.strikeCooldown[i] = 0.6 + Math.random() * 1.4;

      if (i < introFighters) {
        // Star Red vs Blue standoff on the cream entrance forecourt aligned screen-left (AKA) / screen-right (AO)!
        this.posX[i] = team === 0 ? -0.55 : 0.55;
        this.posZ[i] = team === 0 ? 14.52 : 14.08;
        this.posY[i] = getSurfaceHeight(this.posX[i], this.posZ[i]);
        this.heading[i] = team === 0 ? 1.48 : -0.68;
        this.headYaw[i] = angleDiff(this.heading[i], 0.44);
        this.lookArray[i * 4 + 3] = this.headYaw[i];
        this.scale[i] = 1.24;
        this.zoneIdx[i] = 8;
        this.velX[i] = 0;
        this.velZ[i] = 0;
        continue;
      }

      if (i < introFighters + towerFighters) {
        const towerIdx = Math.floor((i - introFighters) / 2);
        const tower = TOWERS[towerIdx];
        const side = team === 0 ? -0.26 : 0.26;
        this.posX[i] = tower.x + side;
        this.posZ[i] = tower.z;
        this.posY[i] = tower.y;
        this.heading[i] = team === 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        this.zoneIdx[i] = -2 - towerIdx;
        continue;
      }

      const pairIdx = Math.floor((i - introFighters - towerFighters) / 2);
      const pair = pairCenters[pairIdx % pairCenters.length];
      this.zoneIdx[i] = pair.zoneIndex;

      // Place each Aka/Ao pair cleanly face-to-face in an orderly 1v1 duel!
      const sideOffset = team === 0 ? -0.4 : 0.4;
      const xPos = THREE.MathUtils.clamp(pair.x + sideOffset, BOUNDS.minX + 0.4, BOUNDS.maxX - 0.4);
      const zPos = pair.z;

      this.posX[i] = xPos;
      this.posZ[i] = zPos;
      this.posY[i] = getSurfaceHeight(xPos, zPos);
      this.heading[i] = team === 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      this.velX[i] = 0;
      this.velZ[i] = 0;
    }

    this.lookAttr.needsUpdate = true;
  }

  reportBalance() {
    let redCount = 0;
    let blueCount = 0;
    for (let i = 0; i < this.count; i++) {
      if (this.teamArray[i] < 0.5) {
        redCount += 1;
      } else {
        blueCount += 1;
      }
    }

    if (!this.winner && (redCount === 0 || blueCount === 0)) {
      const winColor = redCount > 0 ? 'red' : 'blue';
      this.triggerVictoryCeremony(winColor);
      redCount = winColor === 'red' ? this.count : 0;
      blueCount = winColor === 'blue' ? this.count : 0;
    }

    if (redCount !== this.lastReportedRed || blueCount !== this.lastReportedBlue) {
      this.lastReportedRed = redCount;
      this.lastReportedBlue = blueCount;
      this.callbacks.onBalanceChange?.({
        redCount,
        blueCount,
        redRatio: redCount / (redCount + blueCount || 1),
        winner: this.winner,
      });
    }
  }

  /**
   * Victory Ceremony:
   * 1) All 100 karatekas stop fighting and line up cleanly in a 5x20 formation on Piazza Brescia.
   * 2) Synchronized bow to the front (Shomen ni rei).
   * 3) Turn 90° and synchronized bow to the side.
   * 4) Turn front, raise arms, jump for joy, and launch a massive team-colored SUPER TADA!
   */
  triggerVictoryCeremony(winner) {
    this.winner = winner;
    this.grabbedIndex = -1;
    this.grabHoverCabin = -1;
    this.magnetActive = false;
    this.heroTimer.fill(0);
    this.pressure.fill(0);
    this.mode = 'VICTORY_FORM';
    this.modeTimer = 0;
    this._victoryTadaFired = false;
    this._victoryEncoreFired = false;

    const winVal = winner === 'red' ? 0 : 1;
    for (let i = 0; i < this.count; i++) {
      this.teamArray[i] = winVal;
      this.wheelCabin[i] = -1;
      this.velX[i] = 0;
      this.velZ[i] = 0;
    }

    // Assign 3 symmetric 5-row blocks across the entire front:
    // Left lawn (60), Center Grand Staircase (20 tiered on the steps!), and Right lawn (60)
    const rows = 5;
    const stairCount = 20;
    const wingCount = Math.floor((this.count - stairCount) / 2);
    const allByX = Array.from({ length: this.count }, (_, idx) => idx).sort(
      (a, b) => this.posX[a] - this.posX[b],
    );
    const blocks = [
      { list: allByX.slice(0, wingCount), minX: -12.6, maxX: -3.8, minZ: 10.25, maxZ: 14.05 },
      {
        list: allByX.slice(wingCount, wingCount + stairCount),
        minX: -1.55,
        maxX: 1.55,
        minZ: 10.55,
        maxZ: 13.45,
      },
      { list: allByX.slice(wingCount + stairCount), minX: 3.8, maxX: 12.6, minZ: 10.25, maxZ: 14.05 },
    ];

    for (const block of blocks) {
      const cols = Math.ceil(block.list.length / rows);
      block.list.sort((a, b) => this.posZ[a] - this.posZ[b]);
      for (let r = 0; r < rows; r++) {
        const start = r * cols;
        const end = Math.min(start + cols, block.list.length);
        const band = block.list.slice(start, end);
        band.sort((a, b) => this.posX[a] - this.posX[b]);

        const rowZ =
          rows > 1
            ? THREE.MathUtils.lerp(block.minZ, block.maxZ, r / (rows - 1))
            : (block.minZ + block.maxZ) * 0.5;
        for (let c = 0; c < band.length; c++) {
          const agentIdx = band[c];
          const colX =
            band.length > 1
              ? THREE.MathUtils.lerp(block.minX, block.maxX, c / (band.length - 1))
              : (block.minX + block.maxX) * 0.5;
          this.formTargetX[agentIdx] = colX;
          this.formTargetZ[agentIdx] = rowZ;
          this.formHeading[agentIdx] = 0.44; // Facing directly toward the viewer

          // Give elevated rooftop/tower fighters a graceful leap down into formation!
          if (this.posY[agentIdx] > 0.45) {
            this.hopVel[agentIdx] = 2.5 + Math.random() * 0.8;
          }
        }
      }
    }

    this.magnetCaptainIndex = -1;
    this.callbacks.onVictoryStart?.(winner === 'blue');
  }

  pickKarateka(ray, maxDistance = 0.72) {
    if (this.winner || this.mode === 'INTRO_PICK') return -1;
    let bestIdx = -1;
    let bestRayDist = maxDistance;
    let bestCamDist = Infinity;

    for (let i = 0; i < this.count; i++) {
      // You can only pick karatekas from YOUR chosen team!
      if (this.playerTeam !== null) {
        const agentTeam = this.teamArray[i] > 0.5 ? 1 : 0;
        if (agentTeam !== this.playerTeam) continue;
      }
      this._agentPos.set(
        this.posX[i],
        this.posY[i] + 0.26 + this.hopY[i],
        this.posZ[i],
      );
      ray.closestPointToPoint(this._agentPos, this._rayPoint);
      const distToRay = this._rayPoint.distanceTo(this._agentPos);
      if (distToRay < bestRayDist) {
        const camDist = ray.origin.distanceTo(this._agentPos);
        if (distToRay < bestRayDist - 0.1 || camDist < bestCamDist) {
          bestRayDist = distToRay;
          bestCamDist = camDist;
          bestIdx = i;
        }
      }
    }

    return bestIdx;
  }

  /**
   * Selects a teammate as the active Magnet Captain so nearby allies rally toward them.
   */
  selectMagnetCaptain(index) {
    if (index < 0 || index >= this.count || this.winner) return null;
    const agentTeam = this.teamArray[index] > 0.5 ? 1 : 0;
    if (this.playerTeam !== null && agentTeam !== this.playerTeam) return null;

    this.magnetCaptainIndex = index;
    if (this.hopY[index] === 0) {
      this.hopVel[index] = 1.95;
    }
    this.celebrateUnitTimer[index] = Math.max(this.celebrateUnitTimer[index], 0.45);
    return {
      index,
      isAo: this.teamArray[index] > 0.5,
      x: this.posX[index],
      y: this.posY[index],
      z: this.posZ[index],
    };
  }

  grabKarateka(index) {
    this.grabbedIndex = index;
    this.wheelCabin[index] = -1;
    const x = this.posX[index];
    const z = this.posZ[index];
    const surfaceY = getSurfaceHeight(x, z);
    this.posY[index] = surfaceY;
    this.grabTargetX = x;
    this.grabTargetZ = z;
    this.grabTargetY = surfaceY + GRAB_LIFT_Y;
    this.grabHoverCabin = -1;
    this.hopY[index] = GRAB_LIFT_Y;
    this.actionState[index] = 3.0;
    return {
      isAo: this.teamArray[index] > 0.5,
      x,
      y: surfaceY,
      z,
    };
  }

  /**
   * Moves the grabbed karateka so it hovers cleanly right above the EXACT (x, z)
   * landing spot under the user's finger on any walkable surface.
   */
  dragGrabbedKarateka(worldX, worldZ) {
    if (this.grabbedIndex < 0) return { x: 0, y: 0, z: 0, onWheel: false };

    this.grabHoverCabin = -1;
    const { x: clampedX, z: clampedZ } = clampToPlayable(worldX, worldZ);
    const surfaceY = getSurfaceHeight(clampedX, clampedZ);

    this.grabTargetX = clampedX;
    this.grabTargetZ = clampedZ;
    this.grabTargetY = surfaceY + GRAB_LIFT_Y;

    return {
      x: clampedX,
      y: surfaceY,
      z: clampedZ,
      onWheel: false,
    };
  }

  releaseGrabbedKarateka() {
    if (this.grabbedIndex < 0) return null;
    const idx = this.grabbedIndex;
    this.grabbedIndex = -1;
    this.grabHoverCabin = -1;

    // Land at the EXACT (grabTargetX, grabTargetZ) under the user's finger!
    const x = this.grabTargetX;
    const z = this.grabTargetZ;
    const landingY = getSurfaceHeight(x, z);
    const currentWorldY = this.posY[idx] + this.hopY[idx];

    this.posX[idx] = x;
    this.posZ[idx] = z;
    this.posY[idx] = landingY;
    this.hopY[idx] = Math.max(0, currentWorldY - landingY);
    this.hopVel[idx] = 0.25;
    this.velX[idx] = 0;
    this.velZ[idx] = 0;

    // Player-deployed Reinforcement / Champion buff:
    // immune to enemy conversion for 5.5s, counts as 2.5 fighters, rescues allies & knocks enemies back!
    this.heroTimer[idx] = 5.5;
    this.convertCooldown[idx] = 5.5;
    this.pressure[idx] = 0;
    this.hurtTimer[idx] = 0;
    this.defeatTimer[idx] = 0;
    this.fatigueTimer[idx] = 0;
    this.stamina[idx] = 1.0;
    this.actionState[idx] = 0.0;

    const myTeam = this.teamArray[idx];
    for (let j = 0; j < this.count; j++) {
      if (j === idx || this.wheelCabin[j] >= 0) continue;
      if (Math.abs(this.posY[j] - landingY) > 0.72) continue;
      const dx = this.posX[j] - x;
      const dz = this.posZ[j] - z;
      const dist = Math.hypot(dx, dz);
      if (dist < 1.9 && dist > 0.001) {
        if (this.teamArray[j] !== myTeam) {
          const push = (1 - dist / 1.9) * 3.1;
          this.velX[j] += (dx / dist) * push;
          this.velZ[j] += (dz / dist) * push;
          if (this.hopY[j] === 0) {
            this.hopVel[j] = 1.5 + (1 - dist / 1.9) * 0.9;
          }
          // Close enemies get knocked back (#6 Golpeado), slightly farther ones gasp (#5 Sorpresa)!
          if (dist < 1.15) {
            this.hurtTimer[j] = 0.85;
          } else {
            this.shockTimer[j] = 0.75;
          }
        } else {
          // Instant relief + joyful cheer for nearby allies you just reinforced!
          this.pressure[j] = 0;
          this.defeatTimer[j] = 0;
          this.convertCooldown[j] = Math.max(this.convertCooldown[j], 1.5);
          this.celebrateUnitTimer[j] = 0.9;
        }
      }
    }

    // Assign them to the exact tower or zone where they landed
    let assignedTower = false;
    for (let t = 0; t < TOWERS.length; t++) {
      const tw = TOWERS[t];
      if (Math.abs(x - tw.x) <= tw.half && Math.abs(z - tw.z) <= tw.half) {
        this.zoneIdx[idx] = -2 - t;
        assignedTower = true;
        break;
      }
    }
    if (!assignedTower) {
      let bestZone = 6;
      let bestDist = Infinity;
      for (let zi = 0; zi < ZONES.length; zi++) {
        const zn = ZONES[zi];
        const cx = (zn.minX + zn.maxX) * 0.5;
        const cz = (zn.minZ + zn.maxZ) * 0.5;
        const zy = getSurfaceHeight(cx, cz);
        const d = Math.hypot(x - cx, z - cz) + Math.abs(landingY - zy) * 4.0;
        if (d < bestDist) {
          bestDist = d;
          bestZone = zi;
        }
      }
      this.zoneIdx[idx] = bestZone;
    }

    return {
      index: idx,
      x,
      y: landingY,
      z,
      isAo: this.teamArray[idx] > 0.5,
    };
  }

  /**
   * During the initial 1v1 Red vs Blue close-up, determines which fighter (0 = Red, 1 = Blue)
   * the user tapped (falling back cleanly to left/right half of the screen so taps never miss).
   */
  pickIntroChoice(ray, ndcX = 0) {
    let bestIdx = -1;
    let bestDist = 1.15;
    for (let i = 0; i < 2; i++) {
      this._agentPos.set(
        this.posX[i],
        this.posY[i] + 0.28 + this.hopY[i],
        this.posZ[i],
      );
      ray.closestPointToPoint(this._agentPos, this._rayPoint);
      const d = this._rayPoint.distanceTo(this._agentPos);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    if (bestIdx !== -1) return bestIdx;
    return ndcX < 0 ? 0 : 1;
  }

  /**
   * Starts the match right after picking AKA Red (0) or AO Blue (1) in the intro:
   * applies a randomized starting momentum (34%..66% for the chosen team) across
   * Piazza Brescia zones so every match opens either with an edge, even, or as a comeback!
   */
  startFromIntro(chosenIndex) {
    const idx = chosenIndex === 1 ? 1 : 0;
    const chosenTeam = idx; // 0 = Aka Red, 1 = Ao Blue
    const enemyTeam = chosenTeam === 0 ? 1 : 0;

    this.playerTeam = chosenTeam;
    this.crowdReveal = 0;
    this.mode = 'ROAM';
    this.modeTimer = 0;

    // Randomize how well or badly your chosen color starts (-16..+16 fighters from 50/50!)
    const shift = Math.round((Math.random() * 2 - 1) * 16);
    if (shift !== 0) {
      const fromTeam = shift > 0 ? enemyTeam : chosenTeam;
      const toTeam = shift > 0 ? chosenTeam : enemyTeam;
      const flipsNeeded = Math.abs(shift);

      // Collect eligible candidates (never flip the two center intro fighters 0 & 1)
      const candidates = [];
      for (let j = 2; j < this.count; j++) {
        if (this.teamArray[j] === fromTeam) {
          candidates.push(j);
        }
      }

      // Shuffle candidates by zone clusters so zones look organically contested/dominated
      const zonePriority = Array.from({ length: ZONES.length }, (_, z) => z).sort(
        () => Math.random() - 0.5,
      );
      candidates.sort((a, b) => {
        const za = this.zoneIdx[a] >= 0 ? zonePriority[this.zoneIdx[a]] : 99;
        const zb = this.zoneIdx[b] >= 0 ? zonePriority[this.zoneIdx[b]] : 99;
        if (za !== zb) return za - zb;
        return Math.random() - 0.5;
      });

      const flips = Math.min(flipsNeeded, candidates.length);
      for (let k = 0; k < flips; k++) {
        const agent = candidates[k];
        this.teamArray[agent] = toTeam;
        this.displayTeam[agent] = toTeam;
        this.lookArray[agent * 4] = toTeam;
      }
      this.lookAttr.needsUpdate = true;
    }

    // Pop all remaining 98 karatekas into the arena with a lively reveal hop as camera zooms out!
    for (let j = 2; j < this.count; j++) {
      this.hopVel[j] = 1.5 + Math.random() * 1.1;
    }

    // Chosen fighter leaps into action with a joyful spark!
    this.hopVel[idx] = 2.8;
    if (MAGNET_CAPTAIN_MODE) {
      this.magnetCaptainIndex = idx;
      this.heroTimer[idx] = 0;
      this.convertCooldown[idx] = 1.8;
    } else {
      this.magnetCaptainIndex = -1;
      this.heroTimer[idx] = 2.6;
      this.convertCooldown[idx] = 3.0;
    }

    const other = idx === 0 ? 1 : 0;
    this.hopVel[other] = 1.6;
    this.shockTimer[other] = 0.55;

    // Immediately broadcast the randomized starting balance so the top bar reflects it!
    this.lastReportedRed = -1;
    this.lastReportedBlue = -1;
    this.reportBalance();

    return {
      index: idx,
      isAo: this.teamArray[idx] > 0.5,
      x: this.posX[idx],
      y: this.posY[idx],
      z: this.posZ[idx],
    };
  }

  getAgentPosition(index, outVec) {
    if (index < 0 || index >= this.count) return false;
    outVec.set(this.posX[index], this.posY[index] + this.hopY[index], this.posZ[index]);
    return true;
  }

  setMagnet(active, worldX = 0, worldZ = 0) {
    const wasActive = this.magnetActive;
    this.magnetActive = active;
    if (active) {
      const { x: cx, z: cz } = clampToPlayable(worldX, worldZ);
      this.magnetPos.set(cx, cz);
      return { x: cx, y: getSurfaceHeight(cx, cz), z: cz };
    }

    // When releasing the finger magnet, anchor the leader AND nearby flock to the zone they reached
    if (wasActive && MAGNET_CAPTAIN_MODE && this.magnetCaptainIndex >= 0) {
      const idx = this.magnetCaptainIndex;
      const lx = this.posX[idx];
      const ly = this.posY[idx];
      const lz = this.posZ[idx];
      const leaderTeam = this.teamArray[idx];
      let bestZone = 6;
      let bestDist = Infinity;
      for (let zi = 0; zi < ZONES.length; zi++) {
        const zn = ZONES[zi];
        const zcx = (zn.minX + zn.maxX) * 0.5;
        const zcz = (zn.minZ + zn.maxZ) * 0.5;
        const zy = getSurfaceHeight(zcx, zcz);
        const d = Math.hypot(lx - zcx, lz - zcz) + Math.abs(ly - zy) * 4.0;
        if (d < bestDist) {
          bestDist = d;
          bestZone = zi;
        }
      }
      this.zoneIdx[idx] = bestZone;
      for (let j = 0; j < this.count; j++) {
        if (j === idx || this.teamArray[j] !== leaderTeam) continue;
        if (Math.hypot(this.posX[j] - lx, this.posZ[j] - lz) < 5.2) {
          this.zoneIdx[j] = bestZone;
        }
      }
    }
    return null;
  }

  /**
   * ¡Hajime! Multi-Level Tournament Formation:
   * - Ferris wheel riders bow & cheer right on the turning wheel!
   * - Rooftop & plaza fighters line up into crisp Red (left) vs Blue (right) ranks
   *   with generous breathing room, perform a synchronized FORWARD Rei bow, and charge!
   */
  triggerHajime(onChargeStart) {
    this.onChargeStart = onChargeStart;
    this.magnetActive = false;
    this.mode = 'FORMING';
    this.modeTimer = 0;
    this._chargeBurstFired = false;

    const rows = 7;
    const spacingX = 0.72;
    const spacingZ = 0.68;
    const centerX = 0.25;
    const centerZ = 3.9;

    let akaIdx = 0;
    let aoIdx = 0;

    for (let i = 0; i < this.count; i++) {
      if (this.wheelCabin[i] >= 0) continue; // Wheel riders perform Hajime right on the Ferris wheel!

      const isAo = this.teamArray[i] > 0.5;

      // Keep rooftop/tower fighters fighting on their rooftops during Hajime too!
      if (this.posY[i] >= 1.1) {
        const roofCenterX = PX;
        this.formTargetX[i] = isAo
          ? Math.max(this.posX[i], roofCenterX + 0.45)
          : Math.min(this.posX[i], roofCenterX - 0.45);
        this.formTargetZ[i] = this.posZ[i];
        this.formHeading[i] = isAo ? -Math.PI * 0.5 : Math.PI * 0.5;
        if (i !== this.grabbedIndex) this.hopVel[i] = 1.4;
        continue;
      }

      const idx = isAo ? aoIdx++ : akaIdx++;
      const col = Math.floor(idx / rows);
      const row = idx % rows;

      const zOffset = (row - (rows - 1) * 0.5) * spacingZ;
      const xRank = 0.95 + col * spacingX;

      this.formTargetX[i] = THREE.MathUtils.clamp(
        isAo ? centerX + xRank : centerX - xRank,
        BOUNDS.minX + 0.45,
        BOUNDS.maxX - 0.45,
      );
      this.formTargetZ[i] = THREE.MathUtils.clamp(
        centerZ + zOffset,
        1.8,
        BOUNDS.maxZ - 0.45,
      );
      this.formHeading[i] = isAo ? -Math.PI * 0.5 : Math.PI * 0.5;

      if (i !== this.grabbedIndex) {
        this.hopVel[i] = 1.2 + Math.random() * 0.7;
      }
    }
  }

  rebuildSpatialGrid() {
    this.gridHead.fill(-1);
    const invCell = 1 / this.cellSize;
    for (let i = 0; i < this.count; i++) {
      if (this.wheelCabin[i] >= 0) continue;
      const cx = Math.max(
        0,
        Math.min(this.gridCols - 1, Math.floor((this.posX[i] - BOUNDS.minX) * invCell)),
      );
      const cz = Math.max(
        0,
        Math.min(this.gridRows - 1, Math.floor((this.posZ[i] - BOUNDS.minZ) * invCell)),
      );
      const cell = cz * this.gridCols + cx;
      this.gridNext[i] = this.gridHead[cell];
      this.gridHead[cell] = i;
    }
  }

  update(delta) {
    this.elapsedTime += delta;
    this.shaderUniforms.uTime.value = this.elapsedTime;

    const FRONT_HEADING = 0.44;
    const SIDE_HEADING = FRONT_HEADING + Math.PI * 0.5;

    // Intro 1v1 standoff: Red (0) & Blue (1) hold low Focused (#2) stance with big heads turned right at the camera!
    if (this.mode === 'INTRO_PICK') {
      const glance = Math.sin(this.elapsedTime * 1.45) * 0.16;
      for (let i = 0; i < this.count; i++) {
        this.phase[i] += delta * (i < 2 ? 3.2 : 1.0);
        const base4 = i * 4;
        this.animArray[base4] = this.phase[i];
        this.animArray[base4 + 1] = 0;
        this.animArray[base4 + 2] = i < 2 ? 6.0 : 0.0; // Pose 6 = Concentrado
        this.animArray[base4 + 3] = 0;

        // Turn the 2 intro fighters' heads directly toward the camera (with a subtle glance toward each other!)
        let yaw = 0;
        if (i < 2) {
          const toCam = angleDiff(this.heading[i], FRONT_HEADING);
          yaw = toCam + (i === 0 ? glance : -glance);
          this.headYaw[i] = yaw;
        }
        this.lookArray[base4] = this.displayTeam[i];
        this.lookArray[base4 + 1] = 0;
        this.lookArray[base4 + 2] = i < 2 ? 1.0 : 0.0; // Face #2 (index 1) = Concentrado
        this.lookArray[base4 + 3] = yaw;
      }
      this.animAttr.needsUpdate = true;
      this.lookAttr.needsUpdate = true;
      this.syncMatrices();
      return;
    }

    if (this.crowdReveal < 1) {
      this.crowdReveal = Math.min(1, this.crowdReveal + delta * 3.0);
    }

    if (this.mode !== 'ROAM') {
      this.modeTimer += delta;
      if (this.mode === 'VICTORY_FORM' && this.modeTimer >= 2.0) {
        this.mode = 'VICTORY_BOW_FRONT';
        this.modeTimer = 0;
      } else if (this.mode === 'VICTORY_BOW_FRONT' && this.modeTimer >= 1.4) {
        this.mode = 'VICTORY_BOW_SIDE';
        this.modeTimer = 0;
      } else if (this.mode === 'VICTORY_BOW_SIDE' && this.modeTimer >= 1.7) {
        this.mode = 'VICTORY_CHEER';
        this.modeTimer = 0;
        if (!this._victoryTadaFired) {
          this._victoryTadaFired = true;
          for (let i = 0; i < this.count; i++) {
            this.hopVel[i] = 2.7 + Math.random() * 1.4;
          }
          this.callbacks.onVictoryTada?.(this.winner === 'blue', false);
        }
      } else if (
        this.mode === 'VICTORY_CHEER' &&
        !this._victoryEncoreFired &&
        this.modeTimer >= 1.15
      ) {
        this._victoryEncoreFired = true;
        this.callbacks.onVictoryTada?.(this.winner === 'blue', true);
      } else if (this.mode === 'FORMING' && this.modeTimer >= 2.0) {
        this.mode = 'BOW';
        this.modeTimer = 0;
      } else if (this.mode === 'BOW' && this.modeTimer >= 1.35) {
        this.mode = 'CHARGE';
        this.modeTimer = 0;
        if (!this._chargeBurstFired) {
          this._chargeBurstFired = true;
          for (let i = 0; i < this.count; i++) {
            if (i === this.grabbedIndex) continue;
            const isAo = this.teamArray[i] > 0.5;
            this.hopVel[i] = 2.4 + Math.random() * 0.8;
            if (this.wheelCabin[i] < 0) {
              this.velX[i] = (isAo ? -1 : 1) * 3.6;
            }
          }
          this.onChargeStart?.(0.25, 3.9);
        }
      } else if (this.mode === 'CHARGE' && this.modeTimer >= 0.85) {
        this.mode = 'ROAM';
        this.modeTimer = 0;
      }
    }

    const isVictoryMode = this.mode.startsWith('VICTORY_');
    let currentBowDepth = 0;
    if (this.mode === 'VICTORY_BOW_FRONT') {
      currentBowDepth = computeBowCurve(this.modeTimer, 0.1, 0.44, 0.96, 1.32);
    } else if (this.mode === 'VICTORY_BOW_SIDE') {
      currentBowDepth = computeBowCurve(this.modeTimer, 0.36, 0.7, 1.22, 1.6);
    } else if (this.mode === 'BOW') {
      currentBowDepth = computeBowCurve(this.modeTimer, 0.08, 0.38, 0.98, 1.3);
    }

    if (!isVictoryMode) {
      this.rebuildSpatialGrid();
      this.targetedCount.fill(0);
    }

    // Wide, super readable spacing so every duel has clear breathing room!
    const invCell = 1 / this.cellSize;
    const minSep = 0.84;
    const minSepSq = minSep * minSep;
    const engageDist = 1.2;
    const idealCombatGap = 0.88;
    const seekDistSq = 4.5 * 4.5;
    const pressureRadiusSq = 1.65 * 1.65;
    const morphT = 1 - Math.exp(-9 * delta);

    for (let i = 0; i < this.count; i++) {
      if (this.convertCooldown[i] > 0) {
        this.convertCooldown[i] = Math.max(0, this.convertCooldown[i] - delta);
      }
      if (this.heroTimer[i] > 0) {
        const prevHero = this.heroTimer[i];
        this.heroTimer[i] = Math.max(0, this.heroTimer[i] - delta);
        // Right after Champion burst ends, catch a quick breath (#14 Agotado)!
        if (prevHero > 0 && this.heroTimer[i] === 0 && !isVictoryMode) {
          this.fatigueTimer[i] = 1.35;
        }
      }
      if (this.hurtTimer[i] > 0) this.hurtTimer[i] = Math.max(0, this.hurtTimer[i] - delta);
      if (this.shockTimer[i] > 0) this.shockTimer[i] = Math.max(0, this.shockTimer[i] - delta);
      if (this.defeatTimer[i] > 0) this.defeatTimer[i] = Math.max(0, this.defeatTimer[i] - delta);
      if (this.celebrateUnitTimer[i] > 0) {
        this.celebrateUnitTimer[i] = Math.max(0, this.celebrateUnitTimer[i] - delta);
      }
      if (this.blockTimer[i] > 0) this.blockTimer[i] = Math.max(0, this.blockTimer[i] - delta);
      if (this.fatigueTimer[i] > 0) this.fatigueTimer[i] = Math.max(0, this.fatigueTimer[i] - delta);
      if (this.tauntTimer[i] > 0) this.tauntTimer[i] = Math.max(0, this.tauntTimer[i] - delta);
      if (this.dashTimer[i] > 0) this.dashTimer[i] = Math.max(0, this.dashTimer[i] - delta);

      // Smoothly morph displayed Red/Blue color on GPU
      this.displayTeam[i] = THREE.MathUtils.lerp(
        this.displayTeam[i],
        this.teamArray[i],
        morphT,
      );

      // --- 1. GRABBED KARATEKA (TURNS DIRECTLY TO CAMERA WITH SHOCKED #5 FACE + PENDULUM INERTIA!) ---
      if (i === this.grabbedIndex) {
        this.pressure[i] = 0;
        const followT = 1 - Math.exp(-36 * delta);
        const prevX = this.posX[i];
        const prevZ = this.posZ[i];
        this.posX[i] = THREE.MathUtils.lerp(this.posX[i], this.grabTargetX, followT);
        this.posZ[i] = THREE.MathUtils.lerp(this.posZ[i], this.grabTargetZ, followT);

        const instVx = (this.posX[i] - prevX) / Math.max(delta, 0.001);
        const instVz = (this.posZ[i] - prevZ) / Math.max(delta, 0.001);
        const velSmooth = 1 - Math.exp(-10 * delta);
        this.velX[i] = THREE.MathUtils.lerp(this.velX[i], instVx, velSmooth);
        this.velZ[i] = THREE.MathUtils.lerp(this.velZ[i], instVz, velSmooth);

        // Smoothly spin body to face the camera & snap head look straight at the player!
        this.heading[i] = lerpAngle(
          this.heading[i],
          FRONT_HEADING,
          1 - Math.exp(-10 * delta),
        );
        const grabHeadTarget = THREE.MathUtils.clamp(
          angleDiff(this.heading[i], FRONT_HEADING),
          -1.25,
          1.25,
        );
        this.headYaw[i] = THREE.MathUtils.lerp(
          this.headYaw[i],
          grabHeadTarget,
          1 - Math.exp(-18 * delta),
        );

        const targetSurfaceY = this.grabTargetY - GRAB_LIFT_Y;
        this.posY[i] = THREE.MathUtils.lerp(this.posY[i], targetSurfaceY, followT);
        this.hopY[i] = THREE.MathUtils.lerp(this.hopY[i], GRAB_LIFT_Y, followT);
        this.hopVel[i] = 0;
        this.actionState[i] = 3.0;
        this.faceIndex[i] = 4; // Face #5 (index 4): Sorpresa / Shock!

        const h = this.heading[i];
        const sinH = Math.sin(h);
        const cosH = Math.cos(h);
        const localFwd = this.velX[i] * sinH + this.velZ[i] * cosH;
        const localRight = this.velX[i] * cosH - this.velZ[i] * sinH;

        const pitchTilt = THREE.MathUtils.clamp(localFwd * 0.075, -0.42, 0.42);
        const rollTilt = THREE.MathUtils.clamp(-localRight * 0.075, -0.42, 0.42);

        const base4 = i * 4;
        this.animArray[base4] = pitchTilt;
        this.animArray[base4 + 1] = rollTilt;
        this.animArray[base4 + 2] = 3.0;
        this.animArray[base4 + 3] = this.hopY[i];

        this.lookArray[base4] = this.displayTeam[i];
        this.lookArray[base4 + 1] = 0;
        this.lookArray[base4 + 2] = 4.0;
        this.lookArray[base4 + 3] = this.headYaw[i];
        continue;
      }

      // --- 2. WHEEL OF VENICE RIDERS (UNUSED, KEPT SAFE) ---
      if (this.wheelCabin[i] >= 0 && this.wheel) {
        this.pressure[i] = 0;
        this.wheel.getCabinPerchWorldPosition(this.wheelCabin[i], this._cabinPos);
        this.posX[i] = this._cabinPos.x;
        this.posY[i] = this._cabinPos.y;
        this.posZ[i] = this._cabinPos.z;
        this.phase[i] += delta * 6.0;

        const base4 = i * 4;
        this.animArray[base4] = this.phase[i];
        this.animArray[base4 + 1] = 0;
        this.animArray[base4 + 2] = 0;
        this.animArray[base4 + 3] = this.hopY[i];

        this.lookArray[base4] = this.displayTeam[i];
        this.lookArray[base4 + 1] = 0;
        this.lookArray[base4 + 2] = 0;
        this.lookArray[base4 + 3] = 0;
        continue;
      }

      // --- 3. MULTI-LEVEL SURFACE FIGHTERS (DOMINO 2v1 COMBAT) ---
      const myTeam = this.teamArray[i];
      let x = this.posX[i];
      let y = this.posY[i];
      let z = this.posZ[i];
      let vx = this.velX[i];
      let vz = this.velZ[i];

      let steerX = 0;
      let steerZ = 0;
      let targetAction = 0;
      let maxSpeed = this.baseSpeed[i];
      let lockHeading = false;

      const cx = Math.max(
        0,
        Math.min(this.gridCols - 1, Math.floor((x - BOUNDS.minX) * invCell)),
      );
      const cz = Math.max(
        0,
        Math.min(this.gridRows - 1, Math.floor((z - BOUNDS.minZ) * invCell)),
      );

      let nearestEnemy = -1;
      let bestEnemyScore = seekDistSq;
      let nearbyCount = 0;
      let localAllies = this.heroTimer[i] > 0 ? 2.5 : 1.0; // Includes self (Champions count as 2.5!)
      let localEnemies = 0;
      let enemyHeroNearby = false;
      const sepStrength = this.mode === 'FORMING' ? 3.5 : 13.5;

      if (!isVictoryMode && this.mode !== 'BOW') {
        for (let oz = -2; oz <= 2; oz++) {
          const nz = cz + oz;
          if (nz < 0 || nz >= this.gridRows) continue;
          for (let ox = -2; ox <= 2; ox++) {
            const nx = cx + ox;
            if (nx < 0 || nx >= this.gridCols) continue;
            let j = this.gridHead[nz * this.gridCols + nx];
            let checks = 0;
            while (j !== -1 && checks < 10) {
              if (
                j !== i &&
                j !== this.grabbedIndex &&
                Math.abs(y - this.posY[j]) < 0.72
              ) {
                const dx = x - this.posX[j];
                const dz = z - this.posZ[j];
                const d2 = dx * dx + dz * dz;
                if (d2 > 0.00001 && d2 < minSepSq) {
                  const d = Math.sqrt(d2);
                  const push = ((minSep - d) / minSep) * sepStrength;
                  steerX += (dx / d) * push;
                  steerZ += (dz / d) * push;
                  nearbyCount += 1;
                }
                if (d2 < pressureRadiusSq) {
                  const isHero = this.heroTimer[j] > 0;
                  const weight = isHero ? 2.5 : 1.0;
                  if (this.teamArray[j] === myTeam) {
                    localAllies += weight;
                  } else {
                    localEnemies += weight;
                    if (isHero) enemyHeroNearby = true;
                  }
                }
                if (this.teamArray[j] !== myTeam && d2 < seekDistSq) {
                  // Strongly prefer untargeted foes so normal AI stays in calm, readable 1v1 duels!
                  const crowdPenalty =
                    this.heroTimer[i] > 0
                      ? this.targetedCount[j] * 0.4
                      : this.targetedCount[j] * 3.8 + this.localCrowdCount[j] * 1.4;
                  const score = d2 + crowdPenalty;
                  if (score < bestEnemyScore) {
                    bestEnemyScore = score;
                    nearestEnemy = j;
                  }
                }
              }
              j = this.gridNext[j];
              checks += 1;
            }
          }
        }
      }
      this.localCrowdCount[i] = nearbyCount;
      if (nearestEnemy !== -1) {
        this.targetedCount[nearestEnemy] += 1;
      }

      // --- CONVERSION MECHANIC (MAGNET_CAPTAIN_MODE vs original DOMINO 2v1) ---
      if (!this.winner && this.convertCooldown[i] <= 0 && this.mode === 'ROAM') {
        if (MAGNET_CAPTAIN_MODE) {
          if (localEnemies > localAllies) {
            const advantage = localEnemies - localAllies;
            this.pressure[i] += advantage * 0.52 * delta;
          } else if (this.pressure[i] > 0) {
            const decay = localEnemies > 0 ? 0.16 : 0.55;
            this.pressure[i] = Math.max(0, this.pressure[i] - decay * delta);
          }
        } else if (localEnemies >= 2 && localEnemies > localAllies) {
          const advantage = localEnemies - localAllies;
          const rate = enemyHeroNearby ? 0.68 : 0.18;
          this.pressure[i] += advantage * rate * delta;
        } else if (this.pressure[i] > 0) {
          this.pressure[i] = Math.max(0, this.pressure[i] - 0.65 * delta);
        }

        if (this.pressure[i] >= 1.0) {
          const newTeam = myTeam > 0.5 ? 0 : 1;
          this.teamArray[i] = newTeam;
          this.pressure[i] = 0;
          this.convertCooldown[i] = 2.4;
          this.hopVel[i] = 2.65;
          // Converted fighter drops to knees briefly (#8 Derrotado / Triste) before fighting for new team!
          this.defeatTimer[i] = 1.15;
          this.hurtTimer[i] = 0;
          this.fatigueTimer[i] = 0;
          // Nearby triumphant allies cheer (#9 Victoria / Celebración)!
          if (nearestEnemy !== -1 && this.teamArray[nearestEnemy] === newTeam) {
            this.celebrateUnitTimer[nearestEnemy] = 1.1;
            if (this.hopY[nearestEnemy] === 0) {
              this.hopVel[nearestEnemy] = 2.2;
            }
          }
          // If the player's selected karateka gets converted, deactivate magnet so player must pick another teammate!
          if (MAGNET_CAPTAIN_MODE && i === this.magnetCaptainIndex) {
            this.magnetCaptainIndex = -1;
            this.magnetActive = false;
            this.callbacks.onCaptainConverted?.(i, x, y, z);
          }
          this.callbacks.onConvert?.(x, y, z, newTeam > 0.5);
        }
      } else {
        this.pressure[i] = Math.max(0, this.pressure[i] - 1.5 * delta);
      }

      const isStationaryCeremony =
        this.mode === 'BOW' ||
        this.mode === 'VICTORY_BOW_FRONT' ||
        this.mode === 'VICTORY_BOW_SIDE' ||
        this.mode === 'VICTORY_CHEER';

      // Default pose & face for this frame: #1 Reposo / Neutral (pose 0, face 0)
      let poseId = 0;
      let faceIdx = 0;

      if (this.mode === 'VICTORY_FORM') {
        // All 100 winners stop fighting and dash (#15 Esquive / Rapidez) into crisp 5x20 formation!
        const dx = this.formTargetX[i] - x;
        const dz = this.formTargetZ[i] - z;
        const dist = Math.hypot(dx, dz);
        maxSpeed = 6.8;
        if (dist > 0.14) {
          const pull = Math.min(dist * 9.5, 16.0);
          steerX += (dx / dist) * pull;
          steerZ += (dz / dist) * pull;
          poseId = 15;
          faceIdx = 14; // #15 Esquive / Rapidez
        } else {
          x = THREE.MathUtils.lerp(x, this.formTargetX[i], 1 - Math.exp(-12 * delta));
          z = THREE.MathUtils.lerp(z, this.formTargetZ[i], 1 - Math.exp(-12 * delta));
          vx *= 0.72;
          vz *= 0.72;
          lockHeading = true;
          this.heading[i] = lerpAngle(
            this.heading[i],
            FRONT_HEADING,
            1 - Math.exp(-12 * delta),
          );
          poseId = 0;
          faceIdx = 0; // #1 Reposo / Neutral ready for Rei bow
        }
      } else if (this.mode === 'VICTORY_BOW_FRONT') {
        // Phase 2: Synchronized bow to the front (#10 Saludo / Respeto)!
        x = THREE.MathUtils.lerp(x, this.formTargetX[i], 1 - Math.exp(-12 * delta));
        z = THREE.MathUtils.lerp(z, this.formTargetZ[i], 1 - Math.exp(-12 * delta));
        y = THREE.MathUtils.lerp(y, getSurfaceHeight(x, z), 1 - Math.exp(-12 * delta));
        vx = 0;
        vz = 0;
        lockHeading = true;
        this.heading[i] = lerpAngle(
          this.heading[i],
          FRONT_HEADING,
          1 - Math.exp(-14 * delta),
        );
        poseId = 4;
        faceIdx = 9; // #10 Saludo / Respeto
      } else if (this.mode === 'VICTORY_BOW_SIDE') {
        // Phase 3: Crisp 90-degree turn and synchronized bow to the side (#10 Saludo / Respeto)!
        x = THREE.MathUtils.lerp(x, this.formTargetX[i], 1 - Math.exp(-12 * delta));
        z = THREE.MathUtils.lerp(z, this.formTargetZ[i], 1 - Math.exp(-12 * delta));
        y = THREE.MathUtils.lerp(y, getSurfaceHeight(x, z), 1 - Math.exp(-12 * delta));
        vx = 0;
        vz = 0;
        lockHeading = true;
        this.heading[i] = lerpAngle(
          this.heading[i],
          SIDE_HEADING,
          1 - Math.exp(-14 * delta),
        );
        poseId = 4;
        faceIdx = 9; // #10 Saludo / Respeto
      } else if (this.mode === 'VICTORY_CHEER') {
        // Phase 4: Turn front, raise both arms in V, and jump for joy (#9 Victoria / Celebración)!
        x = THREE.MathUtils.lerp(x, this.formTargetX[i], 1 - Math.exp(-12 * delta));
        z = THREE.MathUtils.lerp(z, this.formTargetZ[i], 1 - Math.exp(-12 * delta));
        y = THREE.MathUtils.lerp(y, getSurfaceHeight(x, z), 1 - Math.exp(-12 * delta));
        vx = 0;
        vz = 0;
        lockHeading = true;
        this.heading[i] = lerpAngle(
          this.heading[i],
          FRONT_HEADING,
          1 - Math.exp(-14 * delta),
        );
        poseId = 5;
        faceIdx = 8; // #9 Victoria / Celebración
        if (this.hopY[i] === 0 && Math.random() < delta * 2.4) {
          this.hopVel[i] = 2.4 + Math.random() * 1.35;
        }
      } else if (this.mode === 'FORMING') {
        const dx = this.formTargetX[i] - x;
        const dz = this.formTargetZ[i] - z;
        const dist = Math.hypot(dx, dz);
        maxSpeed = 4.2;
        if (dist > 0.05) {
          const pull = Math.min(dist * 7.5, 9.5);
          steerX += (dx / dist) * pull;
          steerZ += (dz / dist) * pull;
          poseId = 0;
          faceIdx = 1;
        } else {
          vx *= 0.78;
          vz *= 0.78;
          lockHeading = true;
          this.heading[i] = lerpAngle(
            this.heading[i],
            this.formHeading[i],
            1 - Math.exp(-10 * delta),
          );
          poseId = 6;
          faceIdx = 1;
        }
      } else if (this.mode === 'BOW') {
        x = THREE.MathUtils.lerp(x, this.formTargetX[i], 1 - Math.exp(-9 * delta));
        z = THREE.MathUtils.lerp(z, this.formTargetZ[i], 1 - Math.exp(-9 * delta));
        vx *= 0.7;
        vz *= 0.7;
        lockHeading = true;
        this.heading[i] = lerpAngle(
          this.heading[i],
          this.formHeading[i],
          1 - Math.exp(-12 * delta),
        );
        poseId = 4;
        faceIdx = 9;
      } else if (this.mode === 'CHARGE') {
        const isAo = myTeam > 0.5;
        maxSpeed = 4.2;
        steerX += (isAo ? -1 : 1) * 9.5;
        poseId = 15;
        faceIdx = 14;
      } else {
        // --- ROAM: FULL 16-EXPRESSION SITUATIONAL AI ---
        const isIncapacitated =
          this.defeatTimer[i] > 0 ||
          this.hurtTimer[i] > 0 ||
          this.shockTimer[i] > 0 ||
          this.fatigueTimer[i] > 0 ||
          this.celebrateUnitTimer[i] > 0;

        if (!isIncapacitated && nearestEnemy !== -1) {
          const edx = this.posX[nearestEnemy] - x;
          const edz = this.posZ[nearestEnemy] - z;
          const edist = Math.hypot(edx, edz) || 0.001;

          if (edist < engageDist) {
            lockHeading = true;
            const faceEnemy = Math.atan2(edx, edz);
            this.heading[i] = lerpAngle(
              this.heading[i],
              faceEnemy,
              1 - Math.exp(-14 * delta),
            );

            const gapDiff = edist - idealCombatGap;
            steerX += (edx / edist) * gapDiff * 7.8;
            steerZ += (edz / edist) * gapDiff * 7.8;

            const circleDir = (i % 2 === 0 ? 1 : -1) * Math.sin(this.phase[i] * 0.25);
            steerX += (-edz / edist) * circleDir * 1.15;
            steerZ += (edx / edist) * circleDir * 1.15;

            vx *= 0.84;
            vz *= 0.84;

            if (this.blockTimer[i] > 0) {
              poseId = 13;
              faceIdx = 12; // #13 Bloqueo / Defensa
            } else if (this.dashTimer[i] > 0) {
              poseId = 15;
              faceIdx = 14; // #15 Esquive / Rapidez
            } else if (this.tauntTimer[i] > 0) {
              poseId = 11;
              faceIdx = 10; // #11 Burla / Provocación
            } else {
              const kickBurst = Math.sin(this.phase[i] * 0.4 + i) > 0.45;
              const isFurious = this.heroTimer[i] > 0 || this.fightStyle[i] === 1 || kickBurst;
              if (isFurious) {
                poseId = 2;
                faceIdx = 3; // #4 Furia / Combate
              } else {
                poseId = 1;
                faceIdx = 2; // #3 Kiai / Ataque
              }
            }

            this.strikeCooldown[i] -= delta;
            if (this.strikeCooldown[i] <= 0) {
              this.strikeCooldown[i] = 0.9 + Math.random() * 1.7;
              if (this.hopY[i] === 0) {
                this.hopVel[i] = 1.45 + Math.random() * 0.7;
              }

              // Drain stamina slightly on attacks -> occasional #14 Agotado breathing beat!
              this.stamina[i] -= 0.14;
              if (this.stamina[i] <= 0 && this.heroTimer[i] <= 0) {
                this.stamina[i] = 1.0;
                this.fatigueTimer[i] = 1.35;
              }

              // React on enemy: Block (#13), Dodge-dash (#15), or Hit-damage (#6)!
              const roll = Math.random();
              if (roll < 0.34) {
                this.blockTimer[nearestEnemy] = 0.65;
                this.callbacks.onBlock?.(x, z);
              } else if (roll < 0.62) {
                this.dashTimer[nearestEnemy] = 0.55;
                const side = Math.random() < 0.5 ? 1 : -1;
                this.velX[nearestEnemy] += (-edz / edist) * side * 2.5;
                this.velZ[nearestEnemy] += (edx / edist) * side * 2.5;
              } else {
                this.hurtTimer[nearestEnemy] = 0.52;
                this.velX[nearestEnemy] += (edx / edist) * 1.5;
                this.velZ[nearestEnemy] += (edz / edist) * 1.5;
                this.callbacks.onHit?.(x, z);
                this.callbacks.onHurt?.(
                  this.posX[nearestEnemy],
                  this.posZ[nearestEnemy],
                  nearestEnemy === this.captainIndex,
                );
                if (MAGNET_CAPTAIN_MODE && this.convertCooldown[nearestEnemy] <= 0) {
                  this.pressure[nearestEnemy] = Math.min(
                    1.0,
                    this.pressure[nearestEnemy] + 0.28,
                  );
                }
              }
            }
          } else {
            // Approaching opponent: Focused (#2), Taunting (#11), or Speed Dash (#15)!
            const speedBoost = this.dashTimer[i] > 0 || edist > 2.4 ? 1.55 : 1.25;
            maxSpeed = this.baseSpeed[i] * speedBoost;
            steerX += (edx / edist) * 4.0;
            steerZ += (edz / edist) * 4.0;

            if (this.dashTimer[i] > 0 || edist > 2.4) {
              poseId = 15;
              faceIdx = 14; // #15 Esquive / Rapidez (sprint!)
            } else if (this.tauntTimer[i] > 0) {
              vx *= 0.65;
              vz *= 0.65;
              lockHeading = true;
              this.heading[i] = lerpAngle(
                this.heading[i],
                Math.atan2(edx, edz),
                1 - Math.exp(-12 * delta),
              );
              poseId = 11;
              faceIdx = 10; // #11 Burla / Provocación
            } else {
              poseId = 6;
              faceIdx = 1; // #2 Concentrado (postura baja antes de atacar!)
              if (Math.random() < delta * 0.16) {
                this.tauntTimer[i] = 1.05;
              }
            }
          }
        } else if (!isIncapacitated) {
          // No enemy nearby (conquered/peaceful territory): Meditación (#12), Orgulloso (#16), or Neutral (#1)!
          this.stamina[i] = Math.min(1.0, this.stamina[i] + delta * 0.35);
          vx *= 0.82;
          vz *= 0.82;
          if (this.idleMood[i] === 1) {
            poseId = 12;
            faceIdx = 11; // #12 Meditación zen sentado!
          } else if (this.idleMood[i] === 2) {
            poseId = 16;
            faceIdx = 15; // #16 Orgulloso brazos cruzados!
          } else {
            poseId = 0;
            faceIdx = 0; // #1 Reposo / Neutral
          }
        } else {
          // Slow down gently during hit/defeat/fatigue/cheer reaction beats
          vx *= 0.84;
          vz *= 0.84;
        }

        // --- FLOCK LEADER (1:1 WITH FINGER) + BIRD-FLOCK MAGNET FOR NEARBY ALLIES ---
        let isFingerLeader = false;
        let isFlockMember = false;
        if (
          MAGNET_CAPTAIN_MODE &&
          this.magnetActive &&
          i === this.magnetCaptainIndex &&
          this.defeatTimer[i] <= 0
        ) {
          isFingerLeader = true;
          lockHeading = false;
        } else if (
          MAGNET_CAPTAIN_MODE &&
          !isIncapacitated &&
          this.magnetCaptainIndex >= 0 &&
          i !== this.magnetCaptainIndex &&
          this.teamArray[i] === this.teamArray[this.magnetCaptainIndex]
        ) {
          const capX = this.posX[this.magnetCaptainIndex];
          const capZ = this.posZ[this.magnetCaptainIndex];
          const mdx = capX - x;
          const mdz = capZ - z;
          const mdist = Math.hypot(mdx, mdz);
          const flockRadius = this.magnetActive ? 9.5 : 5.2;
          if (mdist > 1.05 && mdist < flockRadius) {
            isFlockMember = true;
            const inCloseDuel =
              nearestEnemy !== -1 &&
              Math.hypot(this.posX[nearestEnemy] - x, this.posZ[nearestEnemy] - z) < engageDist;
            // Strong cohesive flock pull while leader is dragging; gentle cohesion when paused
            const basePull = this.magnetActive
              ? mdist > 2.4
                ? 13.5
                : 7.5
              : 4.0;
            const pull = inCloseDuel && !this.magnetActive ? 2.0 : basePull;
            steerX += (mdx / mdist) * pull;
            steerZ += (mdz / mdist) * pull;
            // Subtle velocity alignment with the leader for organic bird-flock motion!
            if (this.magnetActive) {
              steerX += this.velX[this.magnetCaptainIndex] * 0.45;
              steerZ += this.velZ[this.magnetCaptainIndex] * 0.45;
            }
            maxSpeed = Math.max(
              maxSpeed,
              this.baseSpeed[i] * (this.magnetActive ? 1.95 : 1.35),
            );
            if (!inCloseDuel && mdist > 1.9) {
              poseId = 15;
              faceIdx = 14; // #15 Esquive / Rapidez flocking with the leader!
            }
          }
        }

        // Priority situational overrides (always clearly visible!)
        if (this.defeatTimer[i] > 0) {
          poseId = 10;
          faceIdx = 7; // #8 Derrotado / Triste (de rodillas cabizbajo!)
        } else if (this.hurtTimer[i] > 0 && !isFingerLeader) {
          poseId = 8;
          faceIdx = 5; // #6 Golpeado / Daño (impacto atrás + ojos espiral!)
        } else if (this.shockTimer[i] > 0 && !isFingerLeader) {
          poseId = 7;
          faceIdx = 4; // #5 Sorpresa / Shock (sobresalto!)
        } else if (this.pressure[i] > 0.45) {
          poseId = 9;
          faceIdx = 6; // #7 Mareado / Débil (tambaleo + ojos en X + estrellas!)
        } else if (this.celebrateUnitTimer[i] > 0 && !isFingerLeader && !isFlockMember) {
          poseId = 5;
          faceIdx = 8; // #9 Victoria / Celebración!
        } else if (this.fatigueTimer[i] > 0 && !isFingerLeader && !isFlockMember) {
          poseId = 14;
          faceIdx = 13; // #14 Agotado / Cansado (encorvado jadeando!)
        } else if (
          this.pressure[i] > 0.16 &&
          this.blockTimer[i] <= 0 &&
          !isFingerLeader &&
          !isFlockMember
        ) {
          poseId = 13;
          faceIdx = 12; // #13 Bloqueo / Defensa bajo presión!
        }

        // Gentle home-territory pull keeps rooftops, towers, terrace & all plaza corners populated
        // (suspended for the finger-led leader and their active flock!)
        if (!isFingerLeader && !isFlockMember) {
          if (this.zoneIdx[i] <= -2) {
            const tower = TOWERS[-2 - this.zoneIdx[i]];
            steerX += (tower.x - x) * 3.5;
            steerZ += (tower.z - z) * 3.5;
          } else if (this.zoneIdx[i] >= 0) {
            const zn = ZONES[this.zoneIdx[i]];
            const margin = 0.22;
            if (x < zn.minX + margin) steerX += (zn.minX + margin - x) * 5.5;
            if (x > zn.maxX - margin) steerX += (zn.maxX - margin - x) * 5.5;
            if (z < zn.minZ + margin) steerZ += (zn.minZ + margin - z) * 5.5;
            if (z > zn.maxZ - margin) steerZ += (zn.maxZ - margin - z) * 5.5;
          }
        }
      }

      if (!isStationaryCeremony) {
        const isDirectLeader =
          MAGNET_CAPTAIN_MODE &&
          this.magnetActive &&
          i === this.magnetCaptainIndex &&
          this.defeatTimer[i] <= 0;

        if (isDirectLeader) {
          // Move the selected flock leader DIRECTLY 1:1 with the user's finger on the ground surface!
          const snapT = 1 - Math.exp(-28 * delta);
          const prevX = x;
          const prevZ = z;
          x = THREE.MathUtils.lerp(x, this.magnetPos.x, snapT);
          z = THREE.MathUtils.lerp(z, this.magnetPos.y, snapT);
          const targetY = getSurfaceHeight(x, z);
          const leaderDy = targetY - y;
          if (Math.abs(leaderDy) > 0.45 && this.hopY[i] === 0) {
            this.hopVel[i] = leaderDy > 0 ? Math.min(3.2, 1.9 + leaderDy * 0.7) : 2.1;
            this.callbacks.onJump?.(x, z, leaderDy > 0);
          }
          y = THREE.MathUtils.lerp(y, targetY, 1 - Math.exp(-18 * delta));

          const instVx = (x - prevX) / Math.max(delta, 0.001);
          const instVz = (z - prevZ) / Math.max(delta, 0.001);
          vx = THREE.MathUtils.lerp(vx, instVx, 1 - Math.exp(-14 * delta));
          vz = THREE.MathUtils.lerp(vz, instVz, 1 - Math.exp(-14 * delta));

          const moveSpeed = Math.hypot(vx, vz);
          if (moveSpeed > 0.35) {
            poseId = 15;
            faceIdx = 14; // #15 Esquive / Rapidez leading the flock!
            if (this.hopY[i] === 0 && moveSpeed > 1.1) {
              this.callbacks.onFootstep?.(x, z);
            }
            this.heading[i] = lerpAngle(
              this.heading[i],
              Math.atan2(vx, vz),
              1 - Math.exp(-16 * delta),
            );
          }
        } else {
          vx += steerX * delta;
          vz += steerZ * delta;

          const speed = Math.hypot(vx, vz);
          if (speed > maxSpeed) {
            vx = (vx / speed) * maxSpeed;
            vz = (vz / speed) * maxSpeed;
          }

          const nextX = THREE.MathUtils.clamp(x + vx * delta, BOUNDS.minX, BOUNDS.maxX);
          const nextZ = THREE.MathUtils.clamp(z + vz * delta, BOUNDS.minZ, BOUNDS.maxZ);

          const nextY = getSurfaceHeight(nextX, nextZ);
          const dy = nextY - y;

          // Flock followers near the active leader can parkour-climb up walls & leap down rooftops!
          const canParkourFlock =
            MAGNET_CAPTAIN_MODE &&
            this.magnetCaptainIndex >= 0 &&
            i !== this.magnetCaptainIndex &&
            this.teamArray[i] === this.teamArray[this.magnetCaptainIndex] &&
            Math.hypot(
              this.posX[this.magnetCaptainIndex] - x,
              this.posZ[this.magnetCaptainIndex] - z,
            ) < (this.magnetActive ? 9.5 : 5.2);

          if (this.mode === 'VICTORY_FORM') {
            x = nextX;
            z = nextZ;
            if (dy < -0.35 && this.hopY[i] === 0) {
              this.hopVel[i] = 2.0;
            }
            y = THREE.MathUtils.lerp(y, nextY, 1 - Math.exp(-10 * delta));
          } else if (canParkourFlock && !isBlockedGround(nextX, nextZ)) {
            if (dy > 0.32) {
              // Agile parkour climb / vault up onto terrace, foyer, or vault roofs!
              if (this.hopY[i] === 0) {
                this.hopVel[i] = Math.min(4.2, 2.2 + dy * 1.05);
                this.callbacks.onJump?.(x, z, true);
              }
              x = THREE.MathUtils.lerp(x, nextX, 0.72);
              z = THREE.MathUtils.lerp(z, nextZ, 0.72);
              y = THREE.MathUtils.lerp(y, nextY, 1 - Math.exp(-11 * delta));
            } else if (dy < -0.32) {
              // Graceful rooftop / ledge leap down!
              if (this.hopY[i] === 0) {
                this.hopVel[i] = Math.min(3.1, 1.55 + Math.abs(dy) * 0.48);
                this.callbacks.onJump?.(x, z, false);
              }
              x = nextX;
              z = nextZ;
              y = THREE.MathUtils.lerp(y, nextY, 1 - Math.exp(-9 * delta));
            } else {
              x = nextX;
              z = nextZ;
              y = THREE.MathUtils.lerp(y, nextY, 1 - Math.exp(-16 * delta));
              if (this.hopY[i] === 0 && speed > 1.6) {
                this.callbacks.onFootstep?.(x, z);
              }
            }
          } else if (
            !isBlockedGround(nextX, nextZ) &&
            (Math.abs(dy) <= 0.42 || this.hopY[i] > 0.15)
          ) {
            x = nextX;
            z = nextZ;
            y = THREE.MathUtils.lerp(y, nextY, 1 - Math.exp(-16 * delta));
          } else {
            vx *= -0.55;
            vz *= -0.55;
          }
        }

        const faceCameraBody =
          poseId === 5 ||
          poseId === 7 ||
          poseId === 9 ||
          poseId === 10 ||
          poseId === 12 ||
          poseId === 14 ||
          poseId === 16 ||
          (poseId === 0 && nearestEnemy === -1);

        if (faceCameraBody && this.mode === 'ROAM') {
          this.heading[i] = lerpAngle(
            this.heading[i],
            FRONT_HEADING,
            1 - Math.exp(-7 * delta),
          );
        } else if (!lockHeading) {
          const curSpeed = Math.hypot(vx, vz);
          if (curSpeed > 0.14) {
            const desiredAngle = Math.atan2(vx, vz);
            this.heading[i] = lerpAngle(
              this.heading[i],
              desiredAngle,
              1 - Math.exp(-10 * delta),
            );
          }
        }
      }

      if (this.hopY[i] > 0 || this.hopVel[i] > 0) {
        this.hopVel[i] -= 16.5 * delta;
        this.hopY[i] += this.hopVel[i] * delta;
        if (this.hopY[i] <= 0) {
          this.hopY[i] = 0;
          if (this.hopVel[i] < -2.8) {
            this.hopVel[i] = -this.hopVel[i] * 0.3;
          } else {
            this.hopVel[i] = 0;
          }
        }
      }

      this.actionState[i] = poseId;
      this.faceIndex[i] = faceIdx;

      const finalSpeed = Math.hypot(vx, vz);
      this.phase[i] += delta * (5.2 + finalSpeed * 5.0);

      this.posX[i] = x;
      this.posY[i] = y;
      this.posZ[i] = z;
      this.velX[i] = vx;
      this.velZ[i] = vz;

      const isBowPose =
        this.mode === 'BOW' ||
        this.mode === 'VICTORY_BOW_FRONT' ||
        this.mode === 'VICTORY_BOW_SIDE';

      // Cheat-to-camera head turn: keeps all 16 big chibi expressions facing the viewer!
      let targetHeadYaw = 0;
      if (!isBowPose) {
        const toCam = angleDiff(this.heading[i], FRONT_HEADING);
        if (Math.abs(toCam) < 2.1) {
          targetHeadYaw = THREE.MathUtils.clamp(toCam * 0.62, -0.82, 0.82);
        }
      }
      this.headYaw[i] = THREE.MathUtils.lerp(
        this.headYaw[i],
        targetHeadYaw,
        1 - Math.exp(-10 * delta),
      );

      const base4 = i * 4;
      this.animArray[base4] = this.phase[i];
      this.animArray[base4 + 1] = isBowPose
        ? currentBowDepth
        : Math.min(finalSpeed * 0.72, 1.3);
      this.animArray[base4 + 2] = poseId;
      this.animArray[base4 + 3] = this.hopY[i];

      this.lookArray[base4] = this.displayTeam[i];
      this.lookArray[base4 + 1] = this.pressure[i];
      this.lookArray[base4 + 2] = faceIdx;
      this.lookArray[base4 + 3] = this.headYaw[i];
    }

    this.animAttr.needsUpdate = true;
    this.lookAttr.needsUpdate = true;
    this.syncMatrices();
    this.reportBalance();
  }

  syncMatrices() {
    const d = this._dummy;
    const isIntro = this.mode === 'INTRO_PICK';
    const revealEase = isIntro
      ? THREE.MathUtils.clamp(this.crowdReveal, 0, 1)
      : 1 - Math.pow(1 - this.crowdReveal, 3);

    for (let i = 0; i < this.count; i++) {
      d.position.set(this.posX[i], this.posY[i], this.posZ[i]);
      d.rotation.set(0, this.heading[i], 0);
      const heroBoost =
        this.heroTimer[i] > 0 ? 1 + Math.min(this.heroTimer[i] / 1.5, 1) * 0.22 : 1;
      const followBoost = i === this.followedIndex ? 1.24 : 1;
      const baseScale =
        i === this.grabbedIndex
          ? this.scale[i] * 1.2
          : this.scale[i] * Math.max(heroBoost, followBoost);
      const s = i >= 2 ? baseScale * revealEase : baseScale;
      d.scale.setScalar(s);
      d.updateMatrix();
      this.mesh.setMatrixAt(i, d.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
    this.depthMaterial.dispose();
    this.faceTexture?.dispose();
  }
}

function angleDiff(a, b) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function lerpAngle(a, b, t) {
  return a + angleDiff(a, b) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function computeBowCurve(t, start, holdStart, holdEnd, end) {
  if (t <= start || t >= end) return 0;
  if (t < holdStart) return smoothstep(start, holdStart, t);
  if (t <= holdEnd) return 1;
  return 1 - smoothstep(holdEnd, end, t);
}
