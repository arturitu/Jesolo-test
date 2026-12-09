import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Builds a single merged BufferGeometry for a minimalist designer-toy matte chibi karateka:
 * - Mathematically PERFECT smooth sphere head colored Aka Red or Ao Blue (no skin color, no eyes, no hair)
 * - Crisp matte chalk-white karategi + clean white rounded feet
 * - Matching Aka Red / Ao Blue obi belt (with knot & tails) and WKF mitts
 * - Smooth vertex normals preserved BEFORE toNonIndexed() so spheres & cylinders stay silky smooth
 */
export function createKaratekaGeometry() {
  const parts = [];

  const addPart = (rawGeometry, hexColor, partId, pivot, transformFn) => {
    if (transformFn) {
      transformFn(rawGeometry);
    }

    if (!rawGeometry.attributes.normal) {
      rawGeometry.computeVertexNormals();
    }

    // Keep smooth indexed normals intact when converting to non-indexed
    const geom = rawGeometry.index
      ? rawGeometry.toNonIndexed()
      : rawGeometry.clone();
    rawGeometry.dispose();

    if (geom.attributes.uv) {
      geom.deleteAttribute('uv');
    }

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

  const GI_WHITE = 0xfaf7f1;
  const GI_LAPEL = 0xe8e2d6;
  const FOOT_IVORY = 0xf0ebe0;
  const TEAM_TINT = 0xffffff; // Multiplied by Aka Red or Ao Blue in GPU shader

  // --- CHUBBY CHIBI LEGS + CLEAN ROUNDED FEET (hip pivot y = 0.115) ---
  addPart(
    new THREE.CylinderGeometry(0.045, 0.041, 0.095, 10),
    GI_WHITE,
    2.0,
    [-0.052, 0.115, 0],
    (g) => g.translate(-0.052, 0.068, 0),
  );
  addPart(
    new THREE.SphereGeometry(0.036, 10, 8),
    FOOT_IVORY,
    2.0,
    [-0.052, 0.115, 0],
    (g) => {
      g.scale(1.0, 0.72, 1.24);
      g.translate(-0.052, 0.022, 0.014);
    },
  );

  addPart(
    new THREE.CylinderGeometry(0.045, 0.041, 0.095, 10),
    GI_WHITE,
    3.0,
    [0.052, 0.115, 0],
    (g) => g.translate(0.052, 0.068, 0),
  );
  addPart(
    new THREE.SphereGeometry(0.036, 10, 8),
    FOOT_IVORY,
    3.0,
    [0.052, 0.115, 0],
    (g) => {
      g.scale(1.0, 0.72, 1.24);
      g.translate(0.052, 0.022, 0.014);
    },
  );

  // --- PLUMP CHIBI KARATEGI TORSO (waist pivot y = 0.12 for forward Rei bow) ---
  addPart(
    new THREE.CylinderGeometry(0.088, 0.116, 0.158, 12),
    GI_WHITE,
    0.0,
    [0, 0.12, 0],
    (g) => {
      g.scale(1.06, 1.0, 0.88);
      g.translate(0, 0.186, 0);
    },
  );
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
    new THREE.CylinderGeometry(0.116, 0.119, 0.048, 12),
    TEAM_TINT,
    1.0,
    [0, 0.12, 0],
    (g) => {
      g.scale(1.07, 1.0, 0.9);
      g.translate(0, 0.156, 0);
    },
  );
  addPart(
    new THREE.BoxGeometry(0.046, 0.038, 0.036),
    TEAM_TINT,
    1.0,
    [0, 0.12, 0],
    (g) => g.translate(0, 0.156, 0.102),
  );
  addPart(
    new THREE.BoxGeometry(0.024, 0.068, 0.018),
    TEAM_TINT,
    1.0,
    [0, 0.12, 0],
    (g) => {
      g.rotateZ(0.26);
      g.translate(-0.022, 0.118, 0.104);
    },
  );
  addPart(
    new THREE.BoxGeometry(0.024, 0.068, 0.018),
    TEAM_TINT,
    1.0,
    [0, 0.12, 0],
    (g) => {
      g.rotateZ(-0.26);
      g.translate(0.022, 0.118, 0.104);
    },
  );

  // --- PERFECT SMOOTH MATTE SPHERE HEAD (partId 1.5 = Aka Red / Ao Blue + 4x4 face sprite sheet!) ---
  addPart(
    new THREE.SphereGeometry(0.114, 24, 18),
    TEAM_TINT,
    1.5,
    [0, 0.12, 0],
    (g) => g.translate(0, 0.365, 0),
  );

  // --- CHUBBY CHIBI ARMS + SMOOTH ROUND WKF MITTS (shoulder pivots y = 0.225) ---
  addPart(
    new THREE.CylinderGeometry(0.036, 0.032, 0.082, 8),
    GI_WHITE,
    4.0,
    [-0.116, 0.225, 0],
    (g) => {
      g.rotateZ(0.24);
      g.translate(-0.126, 0.19, 0.012);
    },
  );
  addPart(
    new THREE.SphereGeometry(0.038, 10, 8),
    TEAM_TINT,
    4.5,
    [-0.116, 0.225, 0],
    (g) => g.translate(-0.14, 0.145, 0.026),
  );

  addPart(
    new THREE.CylinderGeometry(0.036, 0.032, 0.082, 8),
    GI_WHITE,
    5.0,
    [0.116, 0.225, 0],
    (g) => {
      g.rotateZ(-0.24);
      g.translate(0.126, 0.19, 0.012);
    },
  );
  addPart(
    new THREE.SphereGeometry(0.038, 10, 8),
    TEAM_TINT,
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
