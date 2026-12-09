import * as THREE from 'three';
import { PalazzoTurismo } from './PalazzoTurismo.js';
import { FerrisWheel } from './FerrisWheel.js';
import {
  createGrassTexture,
  createPlazaTexture,
  createSlatePlinthTexture,
} from './TextureFactory.js';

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
    this.buildPlazaBollards();
    this.buildTactileIndicators();
    this.buildConfettiPool();

    // Exact solid surfaces used for fingertip landing raycasting
    this.landingTargets = [this.groundMesh, this.palazzo.group];
  }

  track(resource) {
    this.disposables.push(resource);
    return resource;
  }

  buildPlinthAndPlaza() {
    const plazaTex = this.track(createPlazaTexture());
    const plinthTex = this.track(createSlatePlinthTexture());

    const groundMat = this.track(
      new THREE.MeshStandardMaterial({
        map: plazaTex,
        roughness: 0.9,
        metalness: 0.02,
      }),
    );

    const maquetteSideMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd0c8ba,
        roughness: 0.9,
        metalness: 0.02,
      }),
    );

    const plinthMat = this.track(
      new THREE.MeshStandardMaterial({
        map: plinthTex,
        color: 0x3a4046,
        roughness: 0.85,
        metalness: 0.05,
      }),
    );

    // Top plaza & avenue deck (22.4 x 0.4 x 16.8) -> top surface at y = 0
    this.groundMesh = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(22.4, 0.4, 16.8)),
      [
        maquetteSideMat,
        maquetteSideMat,
        groundMat,
        maquetteSideMat,
        maquetteSideMat,
        maquetteSideMat,
      ],
    );
    this.groundMesh.position.y = -0.2;
    this.groundMesh.receiveShadow = true;
    this.group.add(this.groundMesh);

    // Architectural maquette base skirt matching clean gallery model look
    const stoneSkirt = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(22.4, 0.56, 16.8)),
      maquetteSideMat,
    );
    stoneSkirt.position.y = -0.68;
    stoneSkirt.receiveShadow = true;
    this.group.add(stoneSkirt);

    // Recessed dark slate base shadow reveal
    const lowerPlinth = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(21.7, 0.34, 16.1)),
      plinthMat,
    );
    lowerPlinth.position.y = -1.12;
    lowerPlinth.receiveShadow = true;
    this.group.add(lowerPlinth);
  }

  buildLawnsAndHedges() {
    const grassTex = this.track(createGrassTexture());
    const grassMat = this.track(
      new THREE.MeshStandardMaterial({
        map: grassTex,
        color: 0x82b859,
        roughness: 0.94,
        metalness: 0.0,
      }),
    );

    const hedgeMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x4b7438,
        roughness: 0.95,
        metalness: 0.0,
      }),
    );

    const stoneCurbMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xe8dfd1,
        roughness: 0.85,
        metalness: 0.02,
      }),
    );

    // Helper for clean box lawn zones (tree-free)
    const addLawnSlab = (x, z, w, d, h = 0.04) => {
      const slab = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(w, h, d)),
        grassMat,
      );
      slab.position.set(x, h * 0.5, z);
      slab.receiveShadow = true;
      this.group.add(slab);
      return slab;
    };

    const addHedgeSeg = (x1, z1, x2, z2, width = 0.16, height = 0.24) => {
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      const hedge = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(len, height, width)),
        hedgeMat,
      );
      hedge.position.set((x1 + x2) * 0.5, height * 0.5 + 0.02, (z1 + z2) * 0.5);
      hedge.rotation.y = -Math.atan2(dz, dx);
      hedge.castShadow = true;
      hedge.receiveShadow = true;
      this.group.add(hedge);
    };

    // 1. Front angled green lawn & iconic sculpted olive hedges (in front-right of stairs)
    const frontLawnShape = new THREE.Shape();
    frontLawnShape.moveTo(0.25, -2.55);
    frontLawnShape.lineTo(1.35, -3.55);
    frontLawnShape.lineTo(5.35, -3.25);
    frontLawnShape.lineTo(5.35, -5.55);
    frontLawnShape.lineTo(1.75, -5.55);
    frontLawnShape.closePath();

    const frontLawnGeo = this.track(
      new THREE.ExtrudeGeometry(frontLawnShape, {
        depth: 0.045,
        bevelEnabled: false,
      }),
    );
    frontLawnGeo.rotateX(-Math.PI * 0.5);
    const frontLawn = new THREE.Mesh(frontLawnGeo, grassMat);
    frontLawn.position.set(0, 0.002, 0);
    frontLawn.receiveShadow = true;
    this.group.add(frontLawn);

    // Sculpted Y/L geometric hedges bounding the front-right lawn (matching reference render)
    addHedgeSeg(0.25, 2.55, 1.35, 3.55, 0.16, 0.24);
    addHedgeSeg(1.35, 3.55, 5.25, 3.25, 0.16, 0.24);
    addHedgeSeg(0.55, 2.75, 1.85, 5.45, 0.15, 0.22);
    addHedgeSeg(1.85, 5.45, 5.3, 5.45, 0.16, 0.24);
    addHedgeSeg(5.3, 5.45, 5.3, 3.9, 0.16, 0.24);

    // 2. Large East Park Rectangular Lawn (x: 6.15..9.1, z: -1.45..4.65)
    addLawnSlab(7.45, 1.65, 2.55, 5.4, 0.045);
    addHedgeSeg(6.18, -0.55, 6.18, 0.75, 0.14, 0.2);
    addHedgeSeg(6.18, 0.75, 6.75, 0.75, 0.14, 0.2);

    // Subtle tiny travertine square pad details inside East Lawn (from reference render)
    const detailPad = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.42, 0.06, 0.42)),
      stoneCurbMat,
    );
    detailPad.position.set(6.95, 0.03, 1.45);
    detailPad.receiveShadow = true;
    this.group.add(detailPad);

    const detailBox = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.18, 0.12, 0.18)),
      stoneCurbMat,
    );
    detailBox.position.set(7.75, 0.06, 0.25);
    detailBox.castShadow = true;
    this.group.add(detailBox);

    // 3. North-West & North-East clean green lawn strips (NO trees)
    addLawnSlab(-4.8, -7.1, 6.4, 1.45, 0.045);
    addLawnSlab(4.6, -7.1, 6.2, 1.45, 0.045);
    addLawnSlab(-4.85, -3.55, 2.9, 1.25, 0.04); // rear-left pocket beside Palazzo
    addLawnSlab(6.1, -3.55, 3.1, 1.25, 0.04);  // rear-right pocket

    // 4. Dedicated curved sidewalk & green lawn pad under the chibi Wheel (out of the way!)
    const wheelPadCurb = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(2.35, 2.42, 0.035, 24)),
      stoneCurbMat,
    );
    wheelPadCurb.position.set(-7.45, 0.017, 1.05);
    wheelPadCurb.receiveShadow = true;
    this.group.add(wheelPadCurb);

    addLawnSlab(-6.65, 2.25, 2.85, 1.65, 0.04);
    addHedgeSeg(-8.05, 3.05, -5.25, 3.05, 0.14, 0.2);
  }

  buildPlazaBollards() {
    // Clean travertine bollards along the south promenade & east lane (zero clutter)
    const positions = [
      [-6.5, 5.7],
      [-5.1, 5.7],
      [-3.7, 5.7],
      [-2.3, 5.7],
      [1.2, 5.7],
      [2.6, 5.7],
      [4.0, 5.7],
      [5.4, 5.7],
      [6.8, 5.7],
      [8.2, 5.7],
      [5.85, -3.8],
      [5.85, -2.4],
    ];

    const geo = this.track(new THREE.CylinderGeometry(0.052, 0.06, 0.26, 8));
    const mat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xe6ddd0,
        roughness: 0.72,
        metalness: 0.05,
      }),
    );

    const inst = new THREE.InstancedMesh(geo, mat, positions.length);
    inst.castShadow = true;
    const dummy = new THREE.Object3D();
    positions.forEach(([x, z], i) => {
      dummy.position.set(x, 0.13, z);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    this.group.add(inst);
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

    // Crisp drop-target ring projected directly under a lifted karateka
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

  spawnSuperTada(isAo, isEncore = false) {
    const palette = isAo
      ? [0x1c62e8, 0x2a7cff, 0x5ca9ff, 0x1647b5, 0x2a7cff, 0xf5c84c, 0xfcfaf5]
      : [0xe62b34, 0xff4249, 0xc41c24, 0xff6b6b, 0xe62b34, 0xf5c84c, 0xfcfaf5];

    const cannons = isEncore
      ? [
          { x: -3.8, z: 4.1 },
          { x: 0.0, z: 3.8 },
          { x: 3.8, z: 4.1 },
        ]
      : [
          { x: -5.4, z: 4.2 },
          { x: -2.7, z: 3.7 },
          { x: 0.0, z: 3.5 },
          { x: 2.7, z: 3.7 },
          { x: 5.4, z: 4.2 },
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
