import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Builds a single merged, mobile-optimized BufferGeometry for a minimalist matte chibi karateka:
 * - Smooth, clean rounded capsule-like head with NO eyes, NO hair, and NO headband
 * - Inclusive randomized smooth warm/clay skin tones per instance (head + bare feet)
 * - Crisp matte white karategi + prominent Aka (Red) / Ao (Blue) obi belt & WKF mitts
 *
 * Per-vertex attributes:
 *  - color   (vec3): base RGB albedo
 *  - aPartId (float): limb & tint group for GPU vertex shader:
 *      0.0 = karategi torso
 *      0.5 = smooth chibi head (tinted per instance)
 *      1.0 = obi belt, knot & tails (Aka Red / Ao Blue)
 *      2.0 = left leg gi
 *      2.5 = left bare foot (animated with left leg + head/skin tone)
 *      3.0 = right leg gi
 *      3.5 = right bare foot (animated with right leg + head/skin tone)
 *      4.0 = left sleeve gi
 *      4.5 = left WKF mitt (animated with left arm + Aka/Ao color)
 *      5.0 = right sleeve gi
 *      5.5 = right WKF mitt (animated with right arm + Aka/Ao color)
 *  - aPivot  (vec3): local joint pivot for articulated limb rotation in GPU
 */
export function createKaratekaGeometry() {
  const parts = [];

  const addPart = (rawGeometry, hexColor, partId, pivot, transformFn) => {
    const geom = rawGeometry.index
      ? rawGeometry.toNonIndexed()
      : rawGeometry.clone();
    rawGeometry.dispose();

    if (geom.attributes.uv) {
      geom.deleteAttribute('uv');
    }

    if (transformFn) {
      transformFn(geom);
    }

    geom.computeVertexNormals();

    const count = geom.attributes.position.count;
    const color = new THREE.Color(hexColor);
    const colors = new Float32Array(count * 3);
    const partIds = new Float32Array(count);
    const pivots = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
      partIds[i] = partId;
      pivots[i * 3] = pivot[0];
      pivots[i * 3 + 1] = pivot[1];
      pivots[i * 3 + 2] = pivot[2];
    }

    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geom.setAttribute('aPartId', new THREE.BufferAttribute(partIds, 1));
    geom.setAttribute('aPivot', new THREE.BufferAttribute(pivots, 3));

    parts.push(geom);
  };

  const GI_WHITE = 0xfaf7f0;
  const GI_LAPEL = 0xe9e3d7;
  const SHADER_TINT = 0xffffff;

  // --- CHUBBY CHIBI LEGS + SMOOTH ROUND FEET (hip pivot y = 0.115) ---
  addPart(
    new THREE.CylinderGeometry(0.045, 0.041, 0.095, 8),
    GI_WHITE,
    2.0,
    [-0.052, 0.115, 0],
    (g) => g.translate(-0.052, 0.068, 0),
  );
  addPart(
    new THREE.SphereGeometry(0.036, 8, 6),
    SHADER_TINT,
    2.5,
    [-0.052, 0.115, 0],
    (g) => {
      g.scale(1.0, 0.72, 1.24);
      g.translate(-0.052, 0.022, 0.014);
    },
  );

  addPart(
    new THREE.CylinderGeometry(0.045, 0.041, 0.095, 8),
    GI_WHITE,
    3.0,
    [0.052, 0.115, 0],
    (g) => g.translate(0.052, 0.068, 0),
  );
  addPart(
    new THREE.SphereGeometry(0.036, 8, 6),
    SHADER_TINT,
    3.5,
    [0.052, 0.115, 0],
    (g) => {
      g.scale(1.0, 0.72, 1.24);
      g.translate(0.052, 0.022, 0.014);
    },
  );

  // --- PLUMP CHIBI KARATEGI TORSO (waist pivot y = 0.12 for forward Rei bow) ---
  addPart(
    new THREE.CylinderGeometry(0.088, 0.116, 0.158, 10),
    GI_WHITE,
    0.0,
    [0, 0.12, 0],
    (g) => {
      g.scale(1.06, 1.0, 0.88);
      g.translate(0, 0.186, 0);
    },
  );
  // Subtle V-neck lapel overlap on chest (+Z is forward)
  addPart(
    new THREE.ConeGeometry(0.04, 0.066, 4),
    GI_LAPEL,
    0.0,
    [0, 0.12, 0],
    (g) => {
      g.rotateX(Math.PI);
      g.translate(0, 0.228, 0.074);
    },
  );

  // --- PROMINENT OBI BELT + KNOT + TAILS (Aka Red / Ao Blue) ---
  addPart(
    new THREE.CylinderGeometry(0.116, 0.119, 0.048, 10),
    SHADER_TINT,
    1.0,
    [0, 0.12, 0],
    (g) => {
      g.scale(1.07, 1.0, 0.9);
      g.translate(0, 0.156, 0);
    },
  );
  addPart(
    new THREE.BoxGeometry(0.046, 0.038, 0.036),
    SHADER_TINT,
    1.0,
    [0, 0.12, 0],
    (g) => g.translate(0, 0.156, 0.102),
  );
  addPart(
    new THREE.BoxGeometry(0.024, 0.068, 0.018),
    SHADER_TINT,
    1.0,
    [0, 0.12, 0],
    (g) => {
      g.rotateZ(0.26);
      g.translate(-0.022, 0.118, 0.104);
    },
  );
  addPart(
    new THREE.BoxGeometry(0.024, 0.068, 0.018),
    SHADER_TINT,
    1.0,
    [0, 0.12, 0],
    (g) => {
      g.rotateZ(-0.26);
      g.translate(0.022, 0.118, 0.104);
    },
  );

  // --- SMOOTH CHIBI CAPSULE HEAD (NO eyes, NO hair, NO headband — pure designer toy look) ---
  addPart(
    new THREE.CapsuleGeometry(0.112, 0.032, 6, 12),
    SHADER_TINT,
    0.5,
    [0, 0.12, 0],
    (g) => {
      g.scale(1.04, 0.96, 1.0);
      g.translate(0, 0.362, 0);
    },
  );

  // --- CHUBBY CHIBI ARMS + ROUND WKF MITTS (shoulder pivots y = 0.225) ---
  addPart(
    new THREE.CylinderGeometry(0.036, 0.032, 0.082, 7),
    GI_WHITE,
    4.0,
    [-0.116, 0.225, 0],
    (g) => {
      g.rotateZ(0.24);
      g.translate(-0.126, 0.19, 0.012);
    },
  );
  addPart(
    new THREE.SphereGeometry(0.038, 8, 6),
    SHADER_TINT,
    4.5,
    [-0.116, 0.225, 0],
    (g) => g.translate(-0.14, 0.145, 0.026),
  );

  addPart(
    new THREE.CylinderGeometry(0.036, 0.032, 0.082, 7),
    GI_WHITE,
    5.0,
    [0.116, 0.225, 0],
    (g) => {
      g.rotateZ(-0.24);
      g.translate(0.126, 0.19, 0.012);
    },
  );
  addPart(
    new THREE.SphereGeometry(0.038, 8, 6),
    SHADER_TINT,
    5.5,
    [0.116, 0.225, 0],
    (g) => g.translate(0.14, 0.145, 0.026),
  );

  const merged = mergeGeometries(parts, false);
  for (const part of parts) {
    part.dispose();
  }

  merged.computeBoundingSphere();
  return merged;
}
