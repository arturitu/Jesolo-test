import * as THREE from 'three';
import { PalazzoTurismo } from './PalazzoTurismo.js';
import { FerrisWheel } from './FerrisWheel.js';
import {
  createGrassTexture,
  createPlazaTexture,
  createSlatePlinthTexture,
} from './TextureFactory.js';

/**
 * Faithful floating architectural maquette of Piazza Brescia, Lido di Jesolo:
 * - Spacious 18.4 x 13.8 travertine plinth with compass rose, baked contact AO, gold trim & slate base
 * - Real spatial layout: Wheel of Venice (left), Palazzo del Turismo (center-right), low west pavilion
 * - Mottled green lawns framed by sculpted dark hedges, stone bollards & Mediterranean umbrella pines
 *   with colorful festive pennants in Parco Pegaso
 */
export class JesoloDiorama {
  constructor() {
    this.group = new THREE.Group();
    this.disposables = [];

    this.palazzo = new PalazzoTurismo();
    this.wheel = new FerrisWheel();
    this.group.add(this.palazzo.group);
    this.group.add(this.wheel.group);

    this.buildPlinthAndPlaza();
    this.buildLawnsAndHedges();
    this.buildWestPavilionAndBollards();
    this.buildMediterraneanWoodsAndPennants();
    this.buildStreetlamps();
    this.buildTactileIndicators();
    this.buildConfettiPool();

    // Exact solid surfaces used for fingertip landing raycasting (excludes invisible hitMesh, trees & ripples)
    this.landingTargets = [this.groundMesh, this.palazzo.group];
  }

  track(resource) {
    this.disposables.push(resource);
    return resource;
  }

  buildPlinthAndPlaza() {
    const plazaMap = this.track(createPlazaTexture());
    const slateMap = this.track(createSlatePlinthTexture());

    const topMat = this.track(
      new THREE.MeshStandardMaterial({
        map: plazaMap,
        roughness: 0.94,
        metalness: 0.0,
      }),
    );
    const edgeMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xded3c1,
        roughness: 0.92,
        metalness: 0.0,
      }),
    );
    const baseMat = this.track(
      new THREE.MeshStandardMaterial({
        map: slateMap,
        color: 0xffffff,
        roughness: 0.78,
        metalness: 0.08,
      }),
    );

    // Spacious 18.4 x 13.8 Piazza Brescia top slab (walkable surface y = 0)
    const topGeo = this.track(new THREE.BoxGeometry(18.4, 0.38, 13.8));
    const topSlab = new THREE.Mesh(topGeo, [
      edgeMat,
      edgeMat,
      topMat,
      edgeMat,
      edgeMat,
      edgeMat,
    ]);
    topSlab.position.y = -0.19;
    topSlab.receiveShadow = true;
    topSlab.castShadow = true;
    this.group.add(topSlab);
    this.groundMesh = topSlab;

    // Stepped dark slate-marble exhibition plinth underneath
    const lowerPlinth = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(17.85, 0.62, 13.25)),
      baseMat,
    );
    lowerPlinth.position.y = -0.7;
    lowerPlinth.castShadow = true;
    lowerPlinth.receiveShadow = true;
    this.group.add(lowerPlinth);

    // Warm brushed-brass gallery trim band separating travertine from slate marble
    const trim = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(18.14, 0.055, 13.54)),
      this.track(
        new THREE.MeshStandardMaterial({
          color: 0xcfa457,
          roughness: 0.42,
          metalness: 0.48,
        }),
      ),
    );
    trim.position.y = -0.395;
    this.group.add(trim);
  }

  buildLawnsAndHedges() {
    const grassTex = this.track(createGrassTexture());
    const lawnMat = this.track(
      new THREE.MeshStandardMaterial({
        map: grassTex,
        color: 0xf4f8ec,
        roughness: 0.96,
        metalness: 0.0,
      }),
    );
    const hedgeMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x3f5e2c,
        roughness: 0.94,
        metalness: 0.0,
      }),
    );
    const curbMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xe9e1d4,
        roughness: 0.94,
      }),
    );

    // 1. Iconic curved green wedge lawn right in front of Palazzo del Turismo (walkable!)
    const frontLawnShape = new THREE.Shape();
    frontLawnShape.moveTo(-1.1, -1.6);
    frontLawnShape.lineTo(3.8, -1.6);
    frontLawnShape.lineTo(3.4, 1.35);
    frontLawnShape.quadraticCurveTo(0.8, 1.8, -1.6, 0.9);
    frontLawnShape.closePath();

    const frontLawnGeo = this.track(
      new THREE.ExtrudeGeometry(frontLawnShape, {
        depth: 0.025,
        bevelEnabled: false,
        curveSegments: 14,
      }),
    );
    frontLawnGeo.rotateX(Math.PI * 0.5);

    const frontLawn = new THREE.Mesh(frontLawnGeo, lawnMat);
    frontLawn.position.set(0.65, 0.026, 4.45);
    frontLawn.receiveShadow = true;
    this.group.add(frontLawn);

    // 2. East flank green lawn strip along the right side of Palazzo del Turismo (walkable!)
    const eastLawn = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.55, 0.024, 5.2)),
      lawnMat,
    );
    eastLawn.position.set(7.45, 0.012, -1.15);
    eastLawn.receiveShadow = true;
    this.group.add(eastLawn);

    // 3. Sculpted dark-green trimmed hedges framing the lawns & plaza accents (matching reference!)
    const hedgeSegments = [
      // Framing front green wedge
      { x: 1.9, z: 2.8, w: 4.5, d: 0.24, rot: 0 },
      { x: 4.25, z: 4.2, w: 0.24, d: 2.6, rot: 0.14 },
      { x: -0.68, z: 3.9, w: 0.24, d: 2.2, rot: -0.22 },
      // Small decorative plaza planters on the front-left apron
      { x: -3.2, z: 5.2, w: 1.05, d: 0.28, rot: 0 },
      { x: -1.65, z: 4.55, w: 0.45, d: 0.28, rot: 0 },
      // East lawn back trim hedge
      { x: 7.45, z: -3.65, w: 2.45, d: 0.26, rot: 0 },
    ];

    const hBox = this.track(new THREE.BoxGeometry(1, 0.22, 1));
    for (const seg of hedgeSegments) {
      const h = new THREE.Mesh(hBox, hedgeMat);
      h.position.set(seg.x, 0.11, seg.z);
      h.scale.set(seg.w, 1, seg.d);
      h.rotation.y = seg.rot;
      h.castShadow = true;
      h.receiveShadow = true;
      this.group.add(h);
    }

    // Subtle low travertine border curb along front lawn
    const curb = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(5.1, 0.045, 0.1)),
      curbMat,
    );
    curb.position.set(1.9, 0.022, 2.75);
    curb.receiveShadow = true;
    this.group.add(curb);
  }

  buildWestPavilionAndBollards() {
    // Simplified low-rise architectural pavilion on the front-left edge (matching reference!)
    const wallMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xdfdbd3, roughness: 0.9 }),
    );
    const brickMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xb97b5d, roughness: 0.92 }),
    );
    const roofMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x5c636b, roughness: 0.86 }),
    );
    const glassMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x3b4d5a, roughness: 0.35 }),
    );

    const pav = new THREE.Group();
    pav.position.set(-7.55, 0, 3.65);

    const base = new THREE.Mesh(this.track(new THREE.BoxGeometry(2.6, 0.68, 2.45)), wallMat);
    base.position.set(0, 0.34, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    pav.add(base);

    const roof = new THREE.Mesh(this.track(new THREE.BoxGeometry(2.74, 0.1, 2.58)), roofMat);
    roof.position.set(0, 0.72, 0);
    roof.castShadow = true;
    roof.receiveShadow = true;
    pav.add(roof);

    const skylight = new THREE.Mesh(this.track(new THREE.BoxGeometry(1.15, 0.22, 0.9)), wallMat);
    skylight.position.set(0.1, 0.86, -0.15);
    skylight.castShadow = true;
    pav.add(skylight);

    const frontGlass = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.08, 0.42, 1.75)), glassMat);
    frontGlass.position.set(1.29, 0.3, 0.05);
    pav.add(frontGlass);

    const annex = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.95, 0.44, 0.85)), brickMat);
    annex.position.set(1.18, 0.22, 1.15);
    annex.rotation.y = 0.22;
    annex.castShadow = true;
    pav.add(annex);

    this.group.add(pav);

    // Cute stone bollards lining the front edge of Piazza Brescia (matching reference!)
    const bollardGeo = this.track(new THREE.CylinderGeometry(0.08, 0.1, 0.28, 8));
    const bollardMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xe6ded1, roughness: 0.92 }),
    );
    const bollardXs = [-2.2, -0.8, 0.6, 2.0, 3.4];
    const bollards = new THREE.InstancedMesh(bollardGeo, bollardMat, bollardXs.length);
    bollards.castShadow = true;
    bollards.receiveShadow = true;
    const d = new THREE.Object3D();
    bollardXs.forEach((bx, idx) => {
      d.position.set(bx, 0.14, 6.22);
      d.rotation.set(0, 0, 0);
      d.scale.setScalar(1);
      d.updateMatrix();
      bollards.setMatrixAt(idx, d.matrix);
    });
    bollards.instanceMatrix.needsUpdate = true;
    this.group.add(bollards);
  }

  buildMediterraneanWoodsAndPennants() {
    // Lush Mediterranean umbrella pine grove (Parco Pegaso) behind Palazzo + left flank
    const trees = [
      // Dense back-right pine grove behind Palazzo del Turismo
      { x: 5.5, z: -5.9, s: 1.08 },
      { x: 6.5, z: -5.55, s: 1.2 },
      { x: 7.45, z: -5.85, s: 1.05 },
      { x: 8.25, z: -5.05, s: 1.14 },
      { x: 6.1, z: -4.85, s: 0.98 },
      { x: 7.15, z: -4.55, s: 1.1 },
      { x: 8.1, z: -4.1, s: 0.96 },
      { x: 4.5, z: -5.85, s: 1.06 },
      { x: 3.4, z: -5.95, s: 0.96 },
      { x: 2.3, z: -5.9, s: 1.04 },
      { x: 1.2, z: -5.95, s: 0.94 },
      { x: 0.1, z: -5.85, s: 1.02 },
      { x: -1.1, z: -5.75, s: 0.98 },
      { x: -2.3, z: -5.8, s: 1.06 },
      // Umbrella pines lining the far-left edge behind the Wheel of Venice
      { x: -8.1, z: -4.8, s: 1.15 },
      { x: -8.25, z: -3.4, s: 1.04 },
      { x: -8.15, z: -1.9, s: 0.94 },
      { x: -8.25, z: 0.25, s: 1.08 },
      { x: -8.1, z: 5.5, s: 0.92 },
    ];

    const trunkGeo = this.track(new THREE.CylinderGeometry(0.052, 0.088, 1.05, 6));
    const trunkMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x73563f, roughness: 0.95 }),
    );

    // Multi-puff organic umbrella pine canopy (5 puffs per tree in 1 InstancedMesh!)
    const puffGeo = this.track(new THREE.DodecahedronGeometry(0.38, 1));
    puffGeo.scale(1.15, 0.62, 1.15);
    const canopyMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.92,
        flatShading: false,
      }),
    );

    const puffsPerTree = 5;
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length);
    const canopies = new THREE.InstancedMesh(
      puffGeo,
      canopyMat,
      trees.length * puffsPerTree,
    );
    trunks.castShadow = true;
    canopies.castShadow = true;
    canopies.receiveShadow = true;

    const puffOffsets = [
      [0, 0.14, 0, 1.18],
      [-0.3, -0.02, 0.18, 0.85],
      [0.32, 0.0, 0.14, 0.88],
      [0.08, -0.03, -0.3, 0.86],
      [-0.22, 0.02, -0.24, 0.8],
    ];
    const pinePalette = [0x4c6e38, 0x5d8142, 0x3f5d2d, 0x6b8f4c];

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    let puffCursor = 0;

    trees.forEach((t, i) => {
      const leanX = ((i % 3) - 1) * 0.06;
      const leanZ = (((i + 1) % 3) - 1) * 0.06;
      dummy.position.set(t.x, 0.5 * t.s, t.z);
      dummy.rotation.set(leanX, i * 1.1, leanZ);
      dummy.scale.setScalar(t.s);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      for (let p = 0; p < puffsPerTree; p++) {
        const [ox, oy, oz, ps] = puffOffsets[p];
        const ang = i * 1.3;
        const rx = ox * Math.cos(ang) - oz * Math.sin(ang);
        const rz = ox * Math.sin(ang) + oz * Math.cos(ang);
        dummy.position.set(
          t.x + rx * t.s,
          (1.06 + oy) * t.s,
          t.z + rz * t.s,
        );
        dummy.rotation.set(0, ang + p * 0.9, 0);
        dummy.scale.setScalar(t.s * ps);
        dummy.updateMatrix();
        canopies.setMatrixAt(puffCursor, dummy.matrix);

        color.setHex(pinePalette[(i + p) % pinePalette.length]);
        canopies.setColorAt(puffCursor, color);
        puffCursor += 1;
      }
    });

    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    canopies.instanceColor.needsUpdate = true;
    this.group.add(trunks, canopies);

    // Festive colorful pennant garlands strung between the Parco Pegaso pines (1 InstancedMesh!)
    const garlandSpans = [
      [-1.1, -5.75, 2.3, -5.9],
      [2.3, -5.9, 5.5, -5.9],
      [5.5, -5.9, 8.1, -4.1],
    ];
    const flagsPerSpan = 10;
    const totalFlags = garlandSpans.length * flagsPerSpan;
    const flagGeo = this.track(new THREE.ConeGeometry(0.085, 0.16, 3));
    flagGeo.rotateX(Math.PI);
    const flagMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 }),
    );
    const flags = new THREE.InstancedMesh(flagGeo, flagMat, totalFlags);
    const flagColors = [0xe43b42, 0x2a76e8, 0xf2c144, 0xfaf7f0, 0x4ca66b];
    let fIdx = 0;
    for (const [x1, z1, x2, z2] of garlandSpans) {
      const spanAngle = Math.atan2(x2 - x1, z2 - z1);
      for (let k = 0; k < flagsPerSpan; k++) {
        const u = (k + 0.5) / flagsPerSpan;
        const sag = Math.sin(u * Math.PI) * 0.28;
        dummy.position.set(
          THREE.MathUtils.lerp(x1, x2, u),
          1.18 - sag,
          THREE.MathUtils.lerp(z1, z2, u),
        );
        dummy.rotation.set(0, spanAngle, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        flags.setMatrixAt(fIdx, dummy.matrix);
        color.setHex(flagColors[fIdx % flagColors.length]);
        flags.setColorAt(fIdx, color);
        fIdx += 1;
      }
    }
    flags.instanceMatrix.needsUpdate = true;
    flags.instanceColor.needsUpdate = true;
    this.group.add(flags);
  }

  buildStreetlamps() {
    const lampPositions = [
      [-4.6, 2.1],
      [-2.8, 2.5],
      [0.4, 5.35],
      [2.6, 5.45],
      [4.9, 5.1],
      [6.1, 2.3],
    ];

    const poleGeo = this.track(new THREE.CylinderGeometry(0.022, 0.03, 1.15, 6));
    const poleMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x4a525c, roughness: 0.72 }),
    );
    const bulbGeo = this.track(new THREE.SphereGeometry(0.068, 8, 6));
    this.lampBulbMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xfff5dc,
        emissive: new THREE.Color(0xffc96b),
        emissiveIntensity: 0.45,
        roughness: 0.3,
      }),
    );

    const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampPositions.length);
    const bulbs = new THREE.InstancedMesh(bulbGeo, this.lampBulbMat, lampPositions.length);
    poles.castShadow = true;

    const dummy = new THREE.Object3D();
    lampPositions.forEach(([x, z], i) => {
      dummy.position.set(x, 0.58, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      poles.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 1.2, z);
      dummy.updateMatrix();
      bulbs.setMatrixAt(i, dummy.matrix);
    });

    poles.instanceMatrix.needsUpdate = true;
    bulbs.instanceMatrix.needsUpdate = true;
    this.group.add(poles, bulbs);
  }

  buildTactileIndicators() {
    this.ripples = [];
    const ringGeo = this.track(new THREE.RingGeometry(0.76, 1.0, 36));
    ringGeo.rotateX(-Math.PI * 0.5);

    for (let i = 0; i < 4; i++) {
      const mat = this.track(
        new THREE.MeshBasicMaterial({
          color: 0xe6b45c,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
      );
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.position.y = 0.045;
      mesh.visible = false;
      this.group.add(mesh);
      this.ripples.push({ mesh, mat, age: 1, duration: 0.85, maxScale: 2.0 });
    }
    this.rippleCursor = 0;

    // Crisp drop-target ring projected directly under a lifted karateka or magnet thumb
    const magGeo = this.track(new THREE.RingGeometry(0.28, 0.4, 32));
    magGeo.rotateX(-Math.PI * 0.5);
    this.magnetRingMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0xebb962,
        transparent: true,
        opacity: 0.82,
        depthWrite: false,
      }),
    );
    this.magnetRing = new THREE.Mesh(magGeo, this.magnetRingMat);
    this.magnetRing.position.y = 0.05;
    this.magnetRing.visible = false;
    this.group.add(this.magnetRing);
  }

  buildConfettiPool() {
    this.confettiCount = 720;
    this.confettiCursor = 0;
    const geo = this.track(new THREE.PlaneGeometry(0.092, 0.092));
    const mat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
      }),
    );

    this.confettiMesh = new THREE.InstancedMesh(geo, mat, this.confettiCount);
    this.confettiMesh.frustumCulled = false;

    this.cPos = new Float32Array(this.confettiCount * 3);
    this.cVel = new Float32Array(this.confettiCount * 3);
    this.cRot = new Float32Array(this.confettiCount * 3);
    this.cSpin = new Float32Array(this.confettiCount * 3);
    this.cAge = new Float32Array(this.confettiCount);
    this.cLife = new Float32Array(this.confettiCount);
    this.cScale = new Float32Array(this.confettiCount);
    this.cGrav = new Float32Array(this.confettiCount);
    this.cActive = new Uint8Array(this.confettiCount);

    this._cDummy = new THREE.Object3D();
    this._cColor = new THREE.Color();

    // Hide all pooled confetti pieces initially
    this._cDummy.scale.setScalar(0);
    this._cDummy.updateMatrix();
    for (let i = 0; i < this.confettiCount; i++) {
      this.confettiMesh.setMatrixAt(i, this._cDummy.matrix);
      this.confettiMesh.setColorAt(i, this._cColor.setHex(0xffffff));
    }
    this.confettiMesh.instanceMatrix.needsUpdate = true;
    this.confettiMesh.instanceColor.needsUpdate = true;
    this.group.add(this.confettiMesh);
  }

  /**
   * Pops a joyful "Tada!" fountain of matte geometric mini-confetti tiles
   * in the winning team color + warm gold + chalk white right above a conversion!
   */
  spawnConfetti(x, y, z, isAo, count = 12) {
    const teamHex = isAo ? 0x226ef0 : 0xe83038;
    const palette = [teamHex, teamHex, teamHex, 0xf3c34e, 0xfcfaf5];

    for (let k = 0; k < count; k++) {
      const idx = this.confettiCursor;
      this.confettiCursor = (this.confettiCursor + 1) % this.confettiCount;
      const b = idx * 3;

      const angle = (k / count) * Math.PI * 2 + Math.random() * 0.5;
      const spread = 0.85 + Math.random() * 1.45;

      this.cPos[b] = x + Math.cos(angle) * 0.08;
      this.cPos[b + 1] = y + 0.44;
      this.cPos[b + 2] = z + Math.sin(angle) * 0.08;

      this.cVel[b] = Math.cos(angle) * spread;
      this.cVel[b + 1] = 2.6 + Math.random() * 1.9;
      this.cVel[b + 2] = Math.sin(angle) * spread;

      this.cRot[b] = Math.random() * Math.PI * 2;
      this.cRot[b + 1] = Math.random() * Math.PI * 2;
      this.cRot[b + 2] = Math.random() * Math.PI * 2;

      this.cSpin[b] = (Math.random() - 0.5) * 14;
      this.cSpin[b + 1] = (Math.random() - 0.5) * 14;
      this.cSpin[b + 2] = (Math.random() - 0.5) * 14;

      this.cAge[idx] = 0;
      this.cLife[idx] = 0.65 + Math.random() * 0.35;
      this.cScale[idx] = 1.0;
      this.cGrav[idx] = 9.8;
      this.cActive[idx] = 1;

      const hex = palette[k % palette.length];
      this.confettiMesh.setColorAt(idx, this._cColor.setHex(hex));
    }
    this.confettiMesh.instanceColor.needsUpdate = true;
  }

  /**
   * Launches a massive stadium-style "SUPER TADA!" confetti eruption in the winning team's colors
   * across the whole victory formation in Piazza Brescia!
   */
  spawnSuperTada(isAo, isEncore = false) {
    const palette = isAo
      ? [0x1c62e8, 0x2a7cff, 0x5ca9ff, 0x1647b5, 0x2a7cff, 0xf5c84c, 0xfcfaf5]
      : [0xe62b34, 0xff4249, 0xc41c24, 0xff6b6b, 0xe62b34, 0xf5c84c, 0xfcfaf5];

    const cannons = isEncore
      ? [
          { x: -3.8, z: 3.4 },
          { x: 0.0, z: 3.1 },
          { x: 3.8, z: 3.4 },
        ]
      : [
          { x: -5.4, z: 3.6 },
          { x: -2.7, z: 3.0 },
          { x: 0.0, z: 2.7 },
          { x: 2.7, z: 3.0 },
          { x: 5.4, z: 3.6 },
        ];

    const perCannon = isEncore ? 60 : 68;
    const ringColor = isAo ? 0x2463d8 : 0xe03238;

    for (let c = 0; c < cannons.length; c++) {
      const origin = cannons[c];
      if (!isEncore || c === 1) {
        this.spawnRipple(origin.x, origin.z, isEncore ? 3.8 : 4.6, ringColor, 0.02);
      }

      for (let k = 0; k < perCannon; k++) {
        const idx = this.confettiCursor;
        this.confettiCursor = (this.confettiCursor + 1) % this.confettiCount;
        const b = idx * 3;

        const angle = (k / perCannon) * Math.PI * 2 + Math.random() * 0.7;
        const spread = 1.1 + Math.random() * 4.4;

        this.cPos[b] = origin.x + (Math.random() - 0.5) * 0.9;
        this.cPos[b + 1] = 0.55 + Math.random() * 0.5;
        this.cPos[b + 2] = origin.z + (Math.random() - 0.5) * 0.9;

        this.cVel[b] = Math.cos(angle) * spread;
        this.cVel[b + 1] = 5.8 + Math.random() * 4.8;
        this.cVel[b + 2] = Math.sin(angle) * spread * 0.85;

        this.cRot[b] = Math.random() * Math.PI * 2;
        this.cRot[b + 1] = Math.random() * Math.PI * 2;
        this.cRot[b + 2] = Math.random() * Math.PI * 2;

        this.cSpin[b] = (Math.random() - 0.5) * 11;
        this.cSpin[b + 1] = (Math.random() - 0.5) * 11;
        this.cSpin[b + 2] = (Math.random() - 0.5) * 11;

        this.cAge[idx] = 0;
        this.cLife[idx] = 2.1 + Math.random() * 1.45;
        this.cScale[idx] = 1.55 + Math.random() * 1.15;
        this.cGrav[idx] = 5.4;
        this.cActive[idx] = 1;

        const hex = palette[(k + c * 2) % palette.length];
        this.confettiMesh.setColorAt(idx, this._cColor.setHex(hex));
      }
    }
    this.confettiMesh.instanceColor.needsUpdate = true;
    this.wheel.triggerSpinBoost();
  }

  spawnRipple(x, z, maxScale = 2.0, colorHex = 0xe8b55d, y = 0) {
    const r = this.ripples[this.rippleCursor];
    this.rippleCursor = (this.rippleCursor + 1) % this.ripples.length;

    r.age = 0;
    r.duration = 0.85;
    r.maxScale = maxScale;
    r.mat.color.setHex(colorHex);
    r.mesh.position.set(x, y + 0.05, z);
    r.mesh.scale.setScalar(0.15);
    r.mesh.visible = true;
  }

  setMagnetIndicator(visible, x = 0, z = 0, colorHex = 0xebb962, y = 0) {
    this.magnetRing.visible = visible;
    if (visible) {
      this.magnetRing.position.set(x, y + 0.05, z);
      this.magnetRingMat.color.setHex(colorHex);
    }
  }

  setNightFactor(factor) {
    this.palazzo.setNightFactor(factor);
    this.wheel.setNightFactor(factor);
    this.lampBulbMat.emissiveIntensity = THREE.MathUtils.lerp(0.15, 2.2, factor);
  }

  update(delta, elapsed) {
    this.wheel.update(delta);

    for (const r of this.ripples) {
      if (!r.mesh.visible) continue;
      r.age += delta;
      const t = r.age / r.duration;
      if (t >= 1) {
        r.mesh.visible = false;
        continue;
      }
      const easeOut = 1 - Math.pow(1 - t, 3);
      r.mesh.scale.setScalar(0.2 + easeOut * r.maxScale);
      r.mat.opacity = (1 - t) * 0.85;
    }

    if (this.magnetRing.visible) {
      const pulse = 1 + Math.sin(elapsed * 8) * 0.08;
      this.magnetRing.scale.setScalar(pulse);
    }

    // Update pooled mini-confetti bursts
    let confettiDirty = false;
    const d = this._cDummy;
    const drag = Math.exp(-2.2 * delta);

    for (let i = 0; i < this.confettiCount; i++) {
      if (!this.cActive[i]) continue;
      confettiDirty = true;

      this.cAge[i] += delta;
      const t = this.cAge[i] / this.cLife[i];
      if (t >= 1) {
        this.cActive[i] = 0;
        d.scale.setScalar(0);
        d.updateMatrix();
        this.confettiMesh.setMatrixAt(i, d.matrix);
        continue;
      }

      const b = i * 3;
      this.cVel[b] *= drag;
      this.cVel[b + 2] *= drag;
      this.cVel[b + 1] -= this.cGrav[i] * delta;

      this.cPos[b] += this.cVel[b] * delta;
      this.cPos[b + 1] += this.cVel[b + 1] * delta;
      this.cPos[b + 2] += this.cVel[b + 2] * delta;

      if (this.cPos[b + 1] < 0.04) {
        this.cPos[b + 1] = 0.04;
        this.cVel[b + 1] = 0;
        this.cVel[b] *= 0.7;
        this.cVel[b + 2] *= 0.7;
      }

      this.cRot[b] += this.cSpin[b] * delta;
      this.cRot[b + 1] += this.cSpin[b + 1] * delta;
      this.cRot[b + 2] += this.cSpin[b + 2] * delta;

      const popIn = Math.min(t / 0.08, 1);
      const fadeOut = t > 0.68 ? 1 - (t - 0.68) / 0.32 : 1;
      const s = popIn * fadeOut * this.cScale[i];

      d.position.set(this.cPos[b], this.cPos[b + 1], this.cPos[b + 2]);
      d.rotation.set(this.cRot[b], this.cRot[b + 1], this.cRot[b + 2]);
      d.scale.setScalar(s);
      d.updateMatrix();
      this.confettiMesh.setMatrixAt(i, d.matrix);
    }

    if (confettiDirty) {
      this.confettiMesh.instanceMatrix.needsUpdate = true;
    }
  }

  dispose() {
    this.palazzo.dispose();
    this.wheel.dispose();
    for (const item of this.disposables) {
      item.dispose();
    }
  }
}
