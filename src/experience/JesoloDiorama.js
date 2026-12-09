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
    this.buildFlatGreenLawns();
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

    // Clean beige architectural maquette skirt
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

  buildFlatGreenLawns() {
    // 100% flat green lawn zones flush with the ground — zero 3D hedges, bollards, or trees to get in the way!
    const grassTex = this.track(createGrassTexture());
    const grassMat = this.track(
      new THREE.MeshStandardMaterial({
        map: grassTex,
        color: 0x82b859,
        roughness: 0.94,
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

    const addFlatLawn = (x, z, w, d) => {
      const slab = new THREE.Mesh(
        this.track(new THREE.PlaneGeometry(w, d)),
        grassMat,
      );
      slab.rotation.x = -Math.PI * 0.5;
      slab.position.set(x, 0.004, z);
      slab.receiveShadow = true;
      this.group.add(slab);
      return slab;
    };

    // 1. Front angled green lawn polygon (flush on ground)
    const frontLawnShape = new THREE.Shape();
    frontLawnShape.moveTo(0.25, -2.55);
    frontLawnShape.lineTo(1.35, -3.55);
    frontLawnShape.lineTo(5.35, -3.25);
    frontLawnShape.lineTo(5.35, -5.55);
    frontLawnShape.lineTo(1.75, -5.55);
    frontLawnShape.closePath();

    const frontLawn = new THREE.Mesh(
      this.track(new THREE.ShapeGeometry(frontLawnShape)),
      grassMat,
    );
    frontLawn.rotation.x = -Math.PI * 0.5;
    frontLawn.position.set(0, 0.004, 0);
    frontLawn.receiveShadow = true;
    this.group.add(frontLawn);

    // 2. Large East Park Rectangular Lawn
    addFlatLawn(7.45, 1.65, 2.55, 5.4);

    // 3. North-West & North-East clean green park lawns + rear pockets
    addFlatLawn(-4.8, -7.1, 6.4, 1.45);
    addFlatLawn(4.6, -7.1, 6.2, 1.45);
    addFlatLawn(-3.9, -3.55, 2.1, 1.25);
    addFlatLawn(6.1, -3.55, 3.1, 1.25);

    // 4. Flat curved stone & grass pad under the rear-left Wheel (-7.35, -2.05)
    const wheelPadCurb = new THREE.Mesh(
      this.track(new THREE.CircleGeometry(2.55, 28)),
      stoneCurbMat,
    );
    wheelPadCurb.rotation.x = -Math.PI * 0.5;
    wheelPadCurb.position.set(-7.35, 0.003, -2.05);
    wheelPadCurb.receiveShadow = true;
    this.group.add(wheelPadCurb);

    addFlatLawn(-7.05, -0.55, 3.1, 2.2);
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
