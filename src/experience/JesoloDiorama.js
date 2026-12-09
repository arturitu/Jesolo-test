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

    // Spacious 20.0 x 15.0 Piazza Brescia top slab (walkable surface y = 0)
    const topGeo = this.track(new THREE.BoxGeometry(20.0, 0.4, 15.0));
    const topSlab = new THREE.Mesh(topGeo, [
      edgeMat,
      edgeMat,
      topMat,
      edgeMat,
      edgeMat,
      edgeMat,
    ]);
    topSlab.position.y = -0.2;
    topSlab.receiveShadow = true;
    topSlab.castShadow = true;
    this.group.add(topSlab);
    this.groundMesh = topSlab;

    // Stepped dark slate-marble exhibition plinth underneath
    const lowerPlinth = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(19.4, 0.62, 14.4)),
      baseMat,
    );
    lowerPlinth.position.y = -0.71;
    lowerPlinth.castShadow = true;
    lowerPlinth.receiveShadow = true;
    this.group.add(lowerPlinth);

    // Warm brushed-brass gallery trim band separating travertine from slate marble
    const trim = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(19.72, 0.055, 14.72)),
      this.track(
        new THREE.MeshStandardMaterial({
          color: 0xcfa457,
          roughness: 0.42,
          metalness: 0.48,
        }),
      ),
    );
    trim.position.y = -0.405;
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
        color: 0x4b6e32,
        roughness: 0.92,
        metalness: 0.0,
      }),
    );

    // 1. Iconic curved front-right green lawn (Google Maps + reference!)
    const frontLawnShape = new THREE.Shape();
    frontLawnShape.moveTo(-1.8, -1.35);
    frontLawnShape.lineTo(3.9, -1.35);
    frontLawnShape.lineTo(3.9, 1.35);
    frontLawnShape.quadraticCurveTo(0.4, 1.45, -2.1, 0.75);
    frontLawnShape.closePath();

    const frontLawnGeo = this.track(
      new THREE.ExtrudeGeometry(frontLawnShape, {
        depth: 0.025,
        bevelEnabled: false,
        curveSegments: 16,
      }),
    );
    frontLawnGeo.rotateX(Math.PI * 0.5);

    const frontLawn = new THREE.Mesh(frontLawnGeo, lawnMat);
    frontLawn.position.set(1.55, 0.025, 3.85);
    frontLawn.receiveShadow = true;
    this.group.add(frontLawn);

    // 2. East flank green lawn strip along Viale del Bersagliere (exact Google Maps rectangle!)
    const eastLawn = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.15, 0.024, 4.4)),
      lawnMat,
    );
    eastLawn.position.set(5.95, 0.012, -0.7);
    eastLawn.receiveShadow = true;
    this.group.add(eastLawn);

    // 3. Cute triangular lawn strip right behind/east of The Wheel of Venice
    const wheelLawn = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(1.7, 0.022, 1.3)),
      lawnMat,
    );
    wheelLawn.position.set(-4.3, 0.011, 1.75);
    wheelLawn.rotation.y = 0.28;
    wheelLawn.receiveShadow = true;
    this.group.add(wheelLawn);

    // 4. Sculpted dark-green S-curve hedges framing the front lawn & east lawn
    const hedgeSegments = [
      { x: 2.3, z: 2.52, w: 3.4, d: 0.24, rot: 0 },
      { x: 0.25, z: 3.1, w: 0.24, d: 1.5, rot: 0.52 },
      { x: -0.2, z: 4.35, w: 0.24, d: 1.35, rot: -0.45 },
      { x: 4.55, z: 4.85, w: 1.9, d: 0.24, rot: -0.25 },
      { x: 5.95, z: -2.8, w: 2.05, d: 0.24, rot: 0 },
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
  }

  buildWestPavilionAndBollards() {
    // Simplified pastel toy coastal hotels & beach sailboats along the left edge (matching reference!)
    const wallCream = this.track(
      new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.9 }),
    );
    const wallPeach = this.track(
      new THREE.MeshStandardMaterial({ color: 0xe4bca2, roughness: 0.9 }),
    );
    const wallSage = this.track(
      new THREE.MeshStandardMaterial({ color: 0xc2d1c8, roughness: 0.9 }),
    );
    const roofGray = this.track(
      new THREE.MeshStandardMaterial({ color: 0x5c646d, roughness: 0.85 }),
    );
    const glassBlue = this.track(
      new THREE.MeshStandardMaterial({ color: 0x456073, roughness: 0.35 }),
    );

    // 1. Clean front-left coastal hotel block (replaces old boxy pavilion)
    const b1 = new THREE.Mesh(this.track(new THREE.BoxGeometry(1.5, 0.92, 2.2)), wallCream);
    b1.position.set(-6.9, 0.46, 3.9);
    b1.castShadow = true;
    b1.receiveShadow = true;
    this.group.add(b1);

    const b1Glass = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.12, 0.65, 1.7)), glassBlue);
    b1Glass.position.set(-6.13, 0.5, 3.9);
    this.group.add(b1Glass);

    const b1Roof = new THREE.Mesh(this.track(new THREE.BoxGeometry(1.62, 0.1, 2.3)), roofGray);
    b1Roof.position.set(-6.9, 0.96, 3.9);
    this.group.add(b1Roof);

    // 2. Taller seaside pastel condo towers tucked behind the Wheel on the far-left edge
    const b2 = new THREE.Mesh(this.track(new THREE.BoxGeometry(1.3, 2.2, 1.4)), wallSage);
    b2.position.set(-7.1, 1.1, -0.9);
    b2.castShadow = true;
    b2.receiveShadow = true;
    this.group.add(b2);

    const b3 = new THREE.Mesh(this.track(new THREE.BoxGeometry(1.4, 1.45, 1.5)), wallPeach);
    b3.position.set(-6.8, 0.725, -2.55);
    b3.castShadow = true;
    b3.receiveShadow = true;
    this.group.add(b3);

    // 3. Two tiny toy sailboats resting on the pastel Adriatic strip (far left!)
    const sailMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xfffdf8, roughness: 0.7 }),
    );
    const sailGeo = this.track(new THREE.ConeGeometry(0.16, 0.42, 3));
    for (const [sx, sz] of [
      [-9.25, -4.6],
      [-9.1, -1.8],
    ]) {
      const sail = new THREE.Mesh(sailGeo, sailMat);
      sail.position.set(sx, 0.21, sz);
      this.group.add(sail);
    }

    // 4. Cute stone bollards along Piazza Brescia front edge (no cars!)
    const bollardGeo = this.track(new THREE.CylinderGeometry(0.075, 0.095, 0.26, 8));
    const bollardMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xe9e1d4, roughness: 0.92 }),
    );
    const bollardXs = [-2.6, -1.3, 0.0, 1.3, 2.6, 3.9];
    const bollards = new THREE.InstancedMesh(bollardGeo, bollardMat, bollardXs.length);
    bollards.castShadow = true;
    const d = new THREE.Object3D();
    bollardXs.forEach((bx, idx) => {
      d.position.set(bx, 0.13, 5.45);
      d.rotation.set(0, 0, 0);
      d.scale.setScalar(1);
      d.updateMatrix();
      bollards.setMatrixAt(idx, d.matrix);
    });
    bollards.instanceMatrix.needsUpdate = true;
    this.group.add(bollards);
  }

  buildMediterraneanWoodsAndPennants() {
    // Clean matte rounded toy trees for Parco Pegaso (North) + Viale del Bersagliere (East)!
    const trees = [];

    // 1. Dense Parco Pegaso pine grove rows matching Google Maps (z in [-7.0, -4.3], x in [-6.8, 6.8])
    const rowsZ = [-6.8, -5.95, -5.1, -4.35];
    for (let r = 0; r < rowsZ.length; r++) {
      for (let x = -6.2; x <= 6.7; x += 0.92) {
        // Leave subtle Google Maps park clearings
        if (Math.abs(x - 0.3) < 0.4 && r === 1) continue;
        const jx = x + ((r % 2) * 0.42 - 0.2);
        const jz = rowsZ[r] + (Math.sin(x * 3.1 + r) * 0.14);
        const s = 0.85 + ((Math.abs(Math.round(x * 7 + r * 5)) % 4) * 0.1);
        trees.push({ x: jx, z: jz, s, pill: true });
      }
    }

    // 2. Neat avenue trees along Viale del Bersagliere median (East, x = 8.37)
    for (let z = -6.6; z <= 6.4; z += 1.45) {
      trees.push({ x: 8.37, z, s: 0.72, pill: false });
    }

    // 3. Decorative cluster of cute rounded pines beside the Wheel & East lawn
    trees.push(
      { x: -6.9, z: 2.1, s: 0.78, pill: false },
      { x: -7.5, z: 1.4, s: 0.82, pill: false },
      { x: 4.95, z: 1.9, s: 0.68, pill: false },
    );

    const trunkGeo = this.track(new THREE.CylinderGeometry(0.055, 0.085, 0.9, 6));
    const trunkMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x7a5c44, roughness: 0.95 }),
    );

    // Smooth matte toy rounded canopies (matching the clean olive/sage shapes in reference!)
    const canopyGeo = this.track(new THREE.SphereGeometry(0.42, 12, 10));
    const canopyMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.9,
        metalness: 0.0,
      }),
    );

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length);
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, trees.length);
    trunks.castShadow = true;
    canopies.castShadow = true;
    canopies.receiveShadow = true;

    const palette = [0x678d43, 0x789e4e, 0x567937, 0x89ab5a];
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    trees.forEach((t, i) => {
      dummy.position.set(t.x, 0.44 * t.s, t.z);
      dummy.rotation.set(0, i * 0.9, 0);
      dummy.scale.setScalar(t.s);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, (t.pill ? 1.05 : 0.98) * t.s, t.z);
      dummy.rotation.set(0, i * 0.7, 0);
      if (t.pill) {
        dummy.scale.set(t.s * 1.05, t.s * 1.38, t.s * 1.05);
      } else {
        dummy.scale.set(t.s * 1.25, t.s * 0.88, t.s * 1.25);
      }
      dummy.updateMatrix();
      canopies.setMatrixAt(i, dummy.matrix);

      color.setHex(palette[i % palette.length]);
      canopies.setColorAt(i, color);
    });

    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    canopies.instanceColor.needsUpdate = true;
    this.group.add(trunks, canopies);
  }

  buildStreetlamps() {
    const lampPositions = [
      [-3.9, 3.0],
      [-2.2, 3.2],
      [0.6, 5.1],
      [3.1, 5.1],
      [4.9, 3.8],
      [7.15, 2.2],
    ];

    const poleGeo = this.track(new THREE.CylinderGeometry(0.022, 0.03, 1.08, 6));
    const poleMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x4a525c, roughness: 0.72 }),
    );
    const bulbGeo = this.track(new THREE.SphereGeometry(0.065, 8, 6));
    this.lampBulbMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xfff5dc,
        emissive: new THREE.Color(0xffc96b),
        emissiveIntensity: 0.4,
        roughness: 0.3,
      }),
    );

    const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampPositions.length);
    const bulbs = new THREE.InstancedMesh(bulbGeo, this.lampBulbMat, lampPositions.length);
    poles.castShadow = true;

    const dummy = new THREE.Object3D();
    lampPositions.forEach(([x, z], i) => {
      dummy.position.set(x, 0.54, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      poles.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 1.12, z);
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
