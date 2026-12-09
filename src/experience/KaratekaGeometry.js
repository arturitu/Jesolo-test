import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Builds a single merged, mobile-optimized (~480 tris) BufferGeometry for an adorable
 * matte chibi-style miniature karateka. No colored headband; team identity (Aka Red / Ao Blue)
 * lives on the obi belt and WKF mitts, while skin & hair tones are randomized per instance.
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
  const EYE_DARK = 0x241f1e;
  const SHADER_TINT = 0xffffff;

  // --- CHUBBY CHIBI LEGS + TINY ROUND FEET (hip pivot y = 0.115) ---
  addPart(
    new THREE.CylinderGeometry(0.044, 0.04, 0.095, 6),
    GI_WHITE,
    2.0,
    [-0.052, 0.115, 0],
    (g) => g.translate(-0.052, 0.068, 0),
  );
  addPart(
    new THREE.IcosahedronGeometry(0.036, 0),
    SHADER_TINT,
    2.5,
    [-0.052, 0.115, 0],
    (g) => {
      g.scale(1.0, 0.72, 1.24);
      g.translate(-0.052, 0.022, 0.014);
    },
  );

  addPart(
    new THREE.CylinderGeometry(0.044, 0.04, 0.095, 6),
    GI_WHITE,
    3.0,
    [0.052, 0.115, 0],
    (g) => g.translate(0.052, 0.068, 0),
  );
  addPart(
    new THREE.IcosahedronGeometry(0.036, 0),
    SHADER_TINT,
    3.5,
    [0.052, 0.115, 0],
    (g) => {
      g.scale(1.0, 0.72, 1.24);
      g.translate(0.052, 0.022, 0.014);
    },
  );

  // --- PLUMP CHIBI KARATEGI TORSO (waist pivot y = 0.12 for Rei bow) ---
  addPart(
    new THREE.CylinderGeometry(0.086, 0.114, 0.155, 8),
    GI_WHITE,
    0.0,
    [0, 0.12, 0],
    (g) => {
      g.scale(1.06, 1.0, 0.86);
      g.translate(0, 0.185, 0);
    },
  );
  addPart(
    new THREE.ConeGeometry(0.04, 0.068, 4),
    GI_LAPEL,
    0.0,
    [0, 0.12, 0],
    (g) => {
      g.rotateX(Math.PI);
      g.translate(0, 0.228, 0.072);
    },
  );

  // --- PROMINENT OBI BELT + KNOT + TAILS (Aka Red / Ao Blue, no headband) ---
  addPart(
    new THREE.CylinderGeometry(0.114, 0.117, 0.046, 8),
    SHADER_TINT,
    1.0,
    [0, 0.12, 0],
    (g) => {
      g.scale(1.07, 1.0, 0.88);
      g.translate(0, 0.156, 0);
    },
  );
  addPart(
    new THREE.BoxGeometry(0.046, 0.038, 0.036),
    SHADER_TINT,
    1.0,
    [0, 0.12, 0],
    (g) => g.translate(0, 0.156, 0.098),
  );
  addPart(
    new THREE.BoxGeometry(0.024, 0.068, 0.018),
    SHADER_TINT,
    1.0,
    [0, 0.12, 0],
    (g) => {
      g.rotateZ(0.26);
      g.translate(-0.022, 0.118, 0.1);
    },
  );
  addPart(
    new THREE.BoxGeometry(0.024, 0.068, 0.018),
    SHADER_TINT,
    1.0,
    [0, 0.12, 0],
    (g) => {
      g.rotateZ(-0.26);
      g.translate(0.022, 0.118, 0.1);
    },
  );

  // --- BIG CUTE CHIBI HEAD + SOFT HAIR CAP + TINY DOT EYES (no headband) ---
  addPart(
    new THREE.SphereGeometry(0.118, 10, 7),
    SHADER_TINT,
    0.5,
    [0, 0.12, 0],
    (g) => {
      g.scale(1.05, 0.95, 1.0);
      g.translate(0, 0.352, 0);
    },
  );
  addPart(
    new THREE.SphereGeometry(0.125, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.56),
    SHADER_TINT,
    0.75,
    [0, 0.12, 0],
    (g) => {
      g.scale(1.06, 0.97, 1.02);
      g.rotateX(-0.32);
      g.translate(0, 0.362, -0.01);
    },
  );
  for (const xSign of [-1, 1]) {
    addPart(
      new THREE.IcosahedronGeometry(0.016, 0),
      EYE_DARK,
      0.9,
      [0, 0.12, 0],
      (g) => g.translate(xSign * 0.045, 0.336, 0.112),
    );
  }

  // --- CHUBBY CHIBI ARMS + ROUND WKF MITTS (shoulder pivots y = 0.225) ---
  addPart(
    new THREE.CylinderGeometry(0.036, 0.032, 0.082, 6),
    GI_WHITE,
    4.0,
    [-0.114, 0.225, 0],
    (g) => {
      g.rotateZ(0.24);
      g.translate(-0.124, 0.19, 0.012);
    },
  );
  addPart(
    new THREE.IcosahedronGeometry(0.038, 0),
    SHADER_TINT,
    4.5,
    [-0.114, 0.225, 0],
    (g) => g.translate(-0.138, 0.145, 0.026),
  );

  addPart(
    new THREE.CylinderGeometry(0.036, 0.032, 0.082, 6),
    GI_WHITE,
    5.0,
    [0.114, 0.225, 0],
    (g) => {
      g.rotateZ(-0.24);
      g.translate(0.124, 0.19, 0.012);
    },
  );
  addPart(
    new THREE.IcosahedronGeometry(0.038, 0),
    SHADER_TINT,
    5.5,
    [0.114, 0.225, 0],
    (g) => g.translate(0.138, 0.145, 0.026),
  );

  const merged = mergeGeometries(parts, false);
  for (const part of parts) {
    part.dispose();
  }

  merged.computeBoundingSphere();
  return merged;
}
