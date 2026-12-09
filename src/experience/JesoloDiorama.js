import * as THREE from 'three';
import { PalazzoTurismo } from './PalazzoTurismo.js';
import { FerrisWheel } from './FerrisWheel.js';

/**
 * Faithful floating architectural maquette of Piazza Brescia, Lido di Jesolo:
 * - Spacious 18.4 x 13.8 plinth giving generous room for Red vs Blue kumite skirmishes
 * - Real spatial layout: Wheel of Venice on the left, Palazzo del Turismo center-right
 * - Authentic warm paving esplanade, iconic lush green lawns in front & on the east flank,
 *   and dense green Mediterranean pinewood park (Parco Pegaso) behind the arena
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
    this.buildLawns();
    this.buildMediterraneanWoods();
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

  createPlazaTexture() {
    const w = 1024;
    const h = 768;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    // Warm light travertine / Piazza Brescia paving stone base
    ctx.fillStyle = '#e7e0d5';
    ctx.fillRect(0, 0, w, h);

    // Subtle stone grid
    const cols = 32;
    const rows = 24;
    const tw = w / cols;
    const th = h / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const shade = ((r * 11 + c * 7) % 7) - 3;
        const R = 231 + shade * 1.4;
        const G = 224 + shade * 1.3;
        const B = 213 + shade * 1.2;
        ctx.fillStyle = `rgb(${Math.round(R)}, ${Math.round(G)}, ${Math.round(B)})`;
        ctx.fillRect(c * tw + 1, r * th + 1, tw - 2, th - 2);
      }
    }

    // Subtle warmer porphyry promenade strip leading past the Wheel of Venice (left-front)
    ctx.fillStyle = 'rgba(182, 148, 134, 0.24)';
    ctx.fillRect(0, h * 0.56, w * 0.42, h * 0.44);

    // Clean white travertine forecourt apron directly below Palazzo del Turismo grand staircase
    ctx.fillStyle = 'rgba(246, 243, 238, 0.65)';
    ctx.fillRect(w * 0.28, h * 0.62, w * 0.24, h * 0.28);

    // Subtle paving grout lines
    ctx.strokeStyle = 'rgba(145, 134, 120, 0.16)';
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

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return this.track(texture);
  }

  buildPlinthAndPlaza() {
    const plazaMap = this.createPlazaTexture();

    const topMat = this.track(
      new THREE.MeshStandardMaterial({
        map: plazaMap,
        roughness: 0.96,
        metalness: 0.0,
      }),
    );
    const edgeMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd9cfc0,
        roughness: 0.95,
        metalness: 0.0,
      }),
    );
    const baseMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x373430,
        roughness: 0.92,
        metalness: 0.02,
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

    // Stepped gallery exhibition plinth underneath
    const lowerPlinth = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(17.7, 0.62, 13.1)),
      baseMat,
    );
    lowerPlinth.position.y = -0.69;
    lowerPlinth.castShadow = true;
    lowerPlinth.receiveShadow = true;
    this.group.add(lowerPlinth);

    // Subtle brass architectural trim line
    const trim = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(18.08, 0.045, 13.48)),
      this.track(
        new THREE.MeshStandardMaterial({
          color: 0xc99c52,
          roughness: 0.55,
          metalness: 0.38,
        }),
      ),
    );
    trim.position.y = -0.39;
    this.group.add(trim);
  }

  buildLawns() {
    const lawnMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x5f8244,
        roughness: 0.96,
        metalness: 0.0,
      }),
    );
    const curbMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xe6dfd2,
        roughness: 0.95,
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

    // 3. Subtle low travertine border curbs framing the front plaza
    const curb = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(5.1, 0.045, 0.1)),
      curbMat,
    );
    curb.position.set(1.9, 0.022, 2.75);
    curb.receiveShadow = true;
    this.group.add(curb);
  }

  buildMediterraneanWoods() {
    // Dense pinewood park behind Palazzo del Turismo (Parco Pegaso) + umbrella pines beside the Wheel
    const trees = [
      // Dense back-right pine grove behind Palazzo del Turismo (as in the aerial photo!)
      { x: 5.7, z: -5.9, s: 1.05 },
      { x: 6.6, z: -5.5, s: 1.18 },
      { x: 7.5, z: -5.85, s: 1.02 },
      { x: 8.2, z: -5.1, s: 1.12 },
      { x: 6.1, z: -4.85, s: 0.96 },
      { x: 7.1, z: -4.6, s: 1.08 },
      { x: 8.05, z: -4.15, s: 0.95 },
      { x: 4.7, z: -5.85, s: 1.05 },
      { x: 3.7, z: -5.95, s: 0.94 },
      { x: 2.65, z: -5.9, s: 1.02 },
      { x: 1.6, z: -5.95, s: 0.92 },
      // Umbrella pines along the left promenade behind & beside the Wheel of Venice
      { x: -8.1, z: -4.8, s: 1.15 },
      { x: -8.25, z: -3.4, s: 1.02 },
      { x: -7.9, z: -1.9, s: 0.92 },
      { x: -8.15, z: 0.25, s: 1.08 },
      { x: -8.0, z: 4.85, s: 0.95 },
      // Street trees lining the right boulevard edge
      { x: 8.35, z: 2.8, s: 0.9 },
      { x: 8.35, z: 4.6, s: 0.95 },
    ];

    const trunkGeo = this.track(new THREE.CylinderGeometry(0.055, 0.09, 0.95, 6));
    const trunkMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x765943, roughness: 0.95 }),
    );
    const canopyGeo = this.track(new THREE.IcosahedronGeometry(0.58, 1));
    canopyGeo.scale(1.16, 0.56, 1.16);
    const canopyMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x4c7045,
        roughness: 0.92,
        flatShading: true,
      }),
    );

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length);
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, trees.length);
    trunks.castShadow = true;
    canopies.castShadow = true;
    canopies.receiveShadow = true;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    trees.forEach((t, i) => {
      dummy.position.set(t.x, 0.47 * t.s, t.z);
      dummy.rotation.set(0, i * 1.1, 0);
      dummy.scale.setScalar(t.s);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, 1.04 * t.s, t.z);
      dummy.rotation.set(0, i * 1.7, 0);
      dummy.scale.setScalar(t.s);
      dummy.updateMatrix();
      canopies.setMatrixAt(i, dummy.matrix);

      // Gentle natural variation in Mediterranean pine greens
      color.setHSL(0.31 + ((i % 3) - 1) * 0.018, 0.28, 0.34 + (i % 4) * 0.025);
      canopies.setColorAt(i, color);
    });

    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    canopies.instanceColor.needsUpdate = true;
    this.group.add(trunks, canopies);
  }

  buildStreetlamps() {
    const lampPositions = [
      [-7.2, 2.2],
      [-3.1, 2.3],
      [-2.1, 5.4],
      [4.9, 5.2],
      [6.1, 2.3],
    ];

    const poleGeo = this.track(new THREE.CylinderGeometry(0.024, 0.032, 1.2, 6));
    const poleMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x3b414a, roughness: 0.72 }),
    );
    const bulbGeo = this.track(new THREE.SphereGeometry(0.075, 8, 6));
    this.lampBulbMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xfff3d4,
        emissive: new THREE.Color(0xffc96b),
        emissiveIntensity: 0.65,
        roughness: 0.3,
      }),
    );

    const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampPositions.length);
    const bulbs = new THREE.InstancedMesh(bulbGeo, this.lampBulbMat, lampPositions.length);
    poles.castShadow = true;

    const dummy = new THREE.Object3D();
    lampPositions.forEach(([x, z], i) => {
      dummy.position.set(x, 0.6, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      poles.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 1.24, z);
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
