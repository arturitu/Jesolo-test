import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Builds a single merged BufferGeometry for a stylized miniature karateka figurine.
 * Each vertex carries:
 *  - color   (vec3): base RGB albedo
 *  - aPartId (float): limb / tint group used in the GPU vertex shader
 *      0.0 = torso / gi jacket
 *      0.5 = head & hair
 *      1.0 = obi belt & tails (tinted Aka Red or Ao Blue per instance)
 *      2.0 = left leg
 *      3.0 = right leg
 *      4.0 = left sleeve
 *      4.5 = left mitt (tinted Aka/Ao + animated with left arm)
 *      5.0 = right sleeve
 *      5.5 = right mitt (tinted Aka/Ao + animated with right arm)
 *  - aPivot  (vec3): local joint pivot for articulated limb rotation in GPU
 */
export function createKaratekaGeometry() {
  const parts = [];

  const addPart = (rawGeometry, hexColor, partId, pivot, transformFn) => {
    const geom = rawGeometry.index ? rawGeometry.toNonIndexed() : rawGeometry.clone();
    rawGeometry.dispose();

    // Remove UVs so every part has identical attribute sets for mergeGeometries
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

  const GI_WHITE = 0xfaf8f2;
  const GI_SHADOW = 0xe8e4da;
  const SKIN = 0xf2c8a2;
  const HAIR = 0x3b332f;
  const TEAM_BASE = 0xffffff; // Multiplied by Aka/Ao color in shader

  // --- LEGS (pivoted at hips y = 0.145) ---
  addPart(
    new THREE.CylinderGeometry(0.036, 0.031, 0.14, 7),
    GI_WHITE,
    2.0,
    [-0.045, 0.145, 0],
    (g) => g.translate(-0.045, 0.075, 0),
  );
  addPart(
    new THREE.BoxGeometry(0.046, 0.028, 0.068),
    SKIN,
    2.0,
    [-0.045, 0.145, 0],
    (g) => g.translate(-0.045, 0.014, 0.012),
  );

  addPart(
    new THREE.CylinderGeometry(0.036, 0.031, 0.14, 7),
    GI_WHITE,
    3.0,
    [0.045, 0.145, 0],
    (g) => g.translate(0.045, 0.075, 0),
  );
  addPart(
    new THREE.BoxGeometry(0.046, 0.028, 0.068),
    SKIN,
    3.0,
    [0.045, 0.145, 0],
    (g) => g.translate(0.045, 0.014, 0.012),
  );

  // --- TORSO / KARATEGI JACKET (pivoted at waist y = 0.15 for bowing) ---
  addPart(
    new THREE.CylinderGeometry(0.074, 0.096, 0.18, 8),
    GI_WHITE,
    0.0,
    [0, 0.15, 0],
    (g) => {
      g.scale(1.08, 1.0, 0.78);
      g.translate(0, 0.225, 0);
    },
  );
  // Subtle V-neck lapel shadow on chest (+Z is forward)
  addPart(
    new THREE.ConeGeometry(0.034, 0.07, 4),
    GI_SHADOW,
    0.0,
    [0, 0.15, 0],
    (g) => {
      g.rotateX(Math.PI);
      g.translate(0, 0.28, 0.056);
    },
  );

  // --- OBI BELT + KNOT + TAILS (tinted Aka Red or Ao Blue in shader) ---
  addPart(
    new THREE.CylinderGeometry(0.095, 0.098, 0.046, 8),
    TEAM_BASE,
    1.0,
    [0, 0.15, 0],
    (g) => {
      g.scale(1.1, 1.0, 0.84);
      g.translate(0, 0.195, 0);
    },
  );
  // Belt knot in front
  addPart(
    new THREE.BoxGeometry(0.042, 0.04, 0.036),
    TEAM_BASE,
    1.0,
    [0, 0.15, 0],
    (g) => g.translate(0, 0.195, 0.078),
  );
  // Two diagonal belt tails hanging in front
  addPart(
    new THREE.BoxGeometry(0.024, 0.082, 0.018),
    TEAM_BASE,
    1.0,
    [0, 0.15, 0],
    (g) => {
      g.rotateZ(0.24);
      g.translate(-0.02, 0.152, 0.08);
    },
  );
  addPart(
    new THREE.BoxGeometry(0.024, 0.082, 0.018),
    TEAM_BASE,
    1.0,
    [0, 0.15, 0],
    (g) => {
      g.rotateZ(-0.24);
      g.translate(0.02, 0.152, 0.08);
    },
  );

  // --- HEAD + HAIR CAP + TEAM HACHIMAKI HEADBAND ---
  addPart(
    new THREE.SphereGeometry(0.076, 10, 8),
    SKIN,
    0.5,
    [0, 0.15, 0],
    (g) => g.translate(0, 0.375, 0),
  );
  // Hair cap (slightly offset back/up for charming toy silhouette)
  addPart(
    new THREE.SphereGeometry(0.08, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.56),
    HAIR,
    0.5,
    [0, 0.15, 0],
    (g) => {
      g.rotateX(-0.28);
      g.translate(0, 0.386, -0.008);
    },
  );
  // Crisp Aka/Ao headband (hachimaki) so team colors pop vividly from above
  addPart(
    new THREE.TorusGeometry(0.076, 0.014, 6, 12),
    TEAM_BASE,
    1.0,
    [0, 0.15, 0],
    (g) => {
      g.rotateX(Math.PI * 0.5 - 0.14);
      g.translate(0, 0.402, 0);
    },
  );

  // --- LEFT ARM + WKF MITT (pivoted at shoulder (-0.105, 0.285, 0)) ---
  addPart(
    new THREE.CylinderGeometry(0.03, 0.026, 0.115, 7),
    GI_WHITE,
    4.0,
    [-0.105, 0.285, 0],
    (g) => {
      g.rotateZ(0.18);
      g.translate(-0.112, 0.235, 0.01);
    },
  );
  addPart(
    new THREE.SphereGeometry(0.032, 7, 6),
    TEAM_BASE,
    4.5,
    [-0.105, 0.285, 0],
    (g) => g.translate(-0.122, 0.172, 0.024),
  );

  // --- RIGHT ARM + WKF MITT (pivoted at shoulder (+0.105, 0.285, 0)) ---
  addPart(
    new THREE.CylinderGeometry(0.03, 0.026, 0.115, 7),
    GI_WHITE,
    5.0,
    [0.105, 0.285, 0],
    (g) => {
      g.rotateZ(-0.18);
      g.translate(0.112, 0.235, 0.01);
    },
  );
  addPart(
    new THREE.SphereGeometry(0.032, 7, 6),
    TEAM_BASE,
    5.5,
    [0.105, 0.285, 0],
    (g) => g.translate(0.122, 0.172, 0.024),
  );

  const merged = mergeGeometries(parts, false);
  for (const part of parts) {
    part.dispose();
  }

  merged.computeBoundingSphere();
  return merged;
}
