import * as THREE from 'three';
import { PalazzoTurismo } from './PalazzoTurismo.js';
import { FerrisWheel } from './FerrisWheel.js';
import { createGrassTexture, createPlazaTexture } from './TextureFactory.js';

/**
 * Exact 36 x 36 square architectural maquette (4x playable area) measured directly
 * from the top-down orthographic plan (1796880911973.jpg) and isometric render (1796857632784.jpg).
 */
export class JesoloDiorama {
  constructor() {
    this.group = new THREE.Group();
    this.disposables = [];

    this.palazzo = new PalazzoTurismo();
    this.wheel = new FerrisWheel();
    this.group.add(this.palazzo.group);
    this.group.add(this.wheel.group);

    this.buildBaseSlab();
    this.buildPlanMatchedLawns();
    this.buildTactileIndicators();
    this.buildConfettiPool();

    // Solid surfaces used for fingertip landing raycasting
    this.landingTargets = [this.groundMesh, this.palazzo.group];
  }

  track(resource) {
    this.disposables.push(resource);
    return resource;
  }

  buildBaseSlab() {
    const plazaTex = this.track(createPlazaTexture());

    const groundMat = this.track(
      new THREE.MeshStandardMaterial({
        map: plazaTex,
        roughness: 0.92,
        metalness: 0.0,
      }),
    );

    const sideMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd5ccbe,
        roughness: 0.92,
        metalness: 0.0,
      }),
    );

    // 36 x 36 square architectural maquette board (top surface at y = 0)
    this.groundMesh = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(36, 1.0, 36)),
      [sideMat, sideMat, groundMat, sideMat, sideMat, sideMat],
    );
    this.groundMesh.position.y = -0.5;
    this.groundMesh.receiveShadow = true;
    this.group.add(this.groundMesh);
  }

  buildPlanMatchedLawns() {
    const grassTex = this.track(createGrassTexture());
    const grassMat = this.track(
      new THREE.MeshStandardMaterial({
        map: grassTex,
        color: 0xffffff,
        roughness: 0.94,
        metalness: 0.0,
      }),
    );

    const darkGreenMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x5d8b46,
        roughness: 0.94,
        metalness: 0.0,
      }),
    );

    const addLawn = (x, z, w, d, h = 0.04) => {
      const mesh = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(w, h, d)),
        grassMat,
      );
      mesh.position.set(x, h * 0.5, z);
      mesh.receiveShadow = true;
      this.group.add(mesh);
    };

    const addHedge = (x1, z1, x2, z2, width = 0.32, height = 0.28) => {
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      const mesh = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(len, height, width)),
        darkGreenMat,
      );
      mesh.position.set((x1 + x2) * 0.5, height * 0.5 + 0.02, (z1 + z2) * 0.5);
      mesh.rotation.y = -Math.atan2(dz, dx);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
    };

    // 1. North Park Strip along top edge (with right driveway notch matching 1796880911973.jpg)
    addLawn(-2.2, -17.0, 26.4, 2.0);
    addLawn(16.2, -17.0, 3.6, 2.0);

    // 2. North-West & West Sidewalk Green Pockets
    addLawn(-13.8, -11.4, 3.0, 3.8);
    addLawn(-9.0, -11.4, 3.0, 3.8);
    addLawn(-14.6, -7.2, 1.4, 4.6);
    addLawn(-14.6, 1.4, 1.4, 4.4);
    addLawn(-14.6, 6.2, 2.2, 2.8);

    // 3. Large East Rectangular Park Lawn (x: 13.4..18.0, z: -13.2..2.2) + sculpted SW curved hedge & architectural ground details
    addLawn(15.7, -5.5, 4.6, 15.4);
    // Curved dark-green accent hedge framing the SW corner of the East lawn next to the access ramp
    addHedge(13.65, 2.02, 14.35, 2.02, 0.34, 0.28);
    addHedge(14.35, 2.02, 14.68, 1.62, 0.34, 0.28);
    addHedge(14.68, 1.62, 14.55, 1.15, 0.34, 0.28);
    addHedge(14.55, 1.15, 14.05, 0.96, 0.34, 0.28);
    // Crisp square stone-rimmed light-well / planter & small light-gray utility cube on East lawn
    const stoneTrimMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd9d2c7,
        roughness: 0.9,
        metalness: 0.0,
      }),
    );
    const wellRim = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.92, 0.14, 0.92)), stoneTrimMat);
    wellRim.position.set(15.35, 0.08, 0.25);
    wellRim.castShadow = true;
    wellRim.receiveShadow = true;
    this.group.add(wellRim);
    const wellInner = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.68, 0.06, 0.68)), grassMat);
    wellInner.position.set(15.35, 0.13, 0.25);
    this.group.add(wellInner);
    const bollard = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.28, 0.3, 0.28)), stoneTrimMat);
    bollard.position.set(16.25, 0.17, -2.55);
    bollard.castShadow = true;
    bollard.receiveShadow = true;
    this.group.add(bollard);

    // 4. South-Right Big Green Lawn (x: 3.6..18.0, z: 9.78..14.4) + sculpted dark-green geometric wedge matching close-up
    addLawn(10.8, 12.09, 14.4, 4.62);
    // Angled signature hedge wedge meeting the outer edge of the right side bridge
    addHedge(3.6, 13.75, 5.75, 9.95, 0.42, 0.3);
    addHedge(5.75, 9.95, 5.15, 13.65, 0.42, 0.3);
    addHedge(5.15, 13.65, 8.85, 13.85, 0.36, 0.28);
    // Small front accent hedge blocks along the plaza curb
    addHedge(2.45, 14.15, 3.35, 14.15, 0.34, 0.24);
    // Sculpted curved dark-green hedge wrapping the East edge of the concentric-terrace forecourt
    addHedge(11.95, 9.95, 12.45, 10.35, 0.34, 0.28);
    addHedge(12.45, 10.35, 13.45, 10.35, 0.34, 0.28);
    addHedge(17.7, 9.85, 17.7, 14.2, 0.36, 0.26);

    // 5. South-Left Green Lawn under the Ferris Wheel (x: -18.0..-3.6, z: 9.78..14.4)
    addLawn(-10.8, 12.09, 14.4, 4.62);
    addHedge(-3.7, 9.85, -3.7, 14.3, 0.34, 0.26);
    addHedge(-8.4, 9.9, -3.7, 12.4, 0.34, 0.26);
  }

  buildTactileIndicators() {
    this._ringUp = new THREE.Vector3(0, 1, 0);

    // Ramp-safe drop-target ring aligned to exact surface normal (never clips!)
    const magGeo = this.track(new THREE.RingGeometry(0.32, 0.46, 32));
    magGeo.rotateX(-Math.PI * 0.5);
    this.magnetRingMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0xebb962,
        transparent: true,
        opacity: 0.86,
        depthWrite: false,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    );
    this.magnetRing = new THREE.Mesh(magGeo, this.magnetRingMat);
    this.magnetRing.position.y = 0.05;
    this.magnetRing.visible = false;
    this.group.add(this.magnetRing);

    // Subtle vertical plumb-line connecting the lifted karateka to the landing spot
    const lineGeo = this.track(new THREE.CylinderGeometry(0.015, 0.015, 0.62, 6));
    this.dropLineMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0xebb962,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      }),
    );
    this.dropLine = new THREE.Mesh(lineGeo, this.dropLineMat);
    this.dropLine.visible = false;
    this.group.add(this.dropLine);
  }

  buildConfettiPool() {
    this.confettiCount = 720;
    this.confettiCursor = 0;
    const geo = this.track(new THREE.PlaneGeometry(0.12, 0.12));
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
      const spread = 0.95 + Math.random() * 1.65;

      this.cPos[b] = x + Math.cos(angle) * 0.1;
      this.cPos[b + 1] = y + 0.48;
      this.cPos[b + 2] = z + Math.sin(angle) * 0.1;

      this.cVel[b] = Math.cos(angle) * spread;
      this.cVel[b + 1] = 2.8 + Math.random() * 2.1;
      this.cVel[b + 2] = Math.sin(angle) * spread;

      this.cRot[b] = Math.random() * Math.PI * 2;
      this.cRot[b + 1] = Math.random() * Math.PI * 2;
      this.cRot[b + 2] = Math.random() * Math.PI * 2;

      this.cSpin[b] = (Math.random() - 0.5) * 14;
      this.cSpin[b + 1] = (Math.random() - 0.5) * 14;
      this.cSpin[b + 2] = (Math.random() - 0.5) * 14;

      this.cAge[idx] = 0;
      this.cLife[idx] = 0.65 + Math.random() * 0.35;
      this.cScale[idx] = 1.05;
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
          { x: -3.0, z: 12.6 },
          { x: 2.5, z: 12.2 },
          { x: 8.0, z: 12.6 },
        ]
      : [
          { x: -3.2, z: 13.0 },
          { x: 0.4, z: 12.5 },
          { x: 4.5, z: 12.0 },
          { x: 8.5, z: 12.4 },
          { x: 12.5, z: 13.0 },
        ];

    const perCannon = isEncore ? 60 : 68;

    for (let c = 0; c < cannons.length; c++) {
      const origin = cannons[c];

      for (let k = 0; k < perCannon; k++) {
        const idx = this.confettiCursor;
        this.confettiCursor = (this.confettiCursor + 1) % this.confettiCount;
        const b = idx * 3;

        const angle = (k / perCannon) * Math.PI * 2 + Math.random() * 0.7;
        const spread = 1.4 + Math.random() * 5.2;

        this.cPos[b] = origin.x + (Math.random() - 0.5) * 1.1;
        this.cPos[b + 1] = 0.65 + Math.random() * 0.55;
        this.cPos[b + 2] = origin.z + (Math.random() - 0.5) * 1.1;

        this.cVel[b] = Math.cos(angle) * spread;
        this.cVel[b + 1] = 6.2 + Math.random() * 5.2;
        this.cVel[b + 2] = Math.sin(angle) * spread * 0.85;

        this.cRot[b] = Math.random() * Math.PI * 2;
        this.cRot[b + 1] = Math.random() * Math.PI * 2;
        this.cRot[b + 2] = Math.random() * Math.PI * 2;

        this.cSpin[b] = (Math.random() - 0.5) * 11;
        this.cSpin[b + 1] = (Math.random() - 0.5) * 11;
        this.cSpin[b + 2] = (Math.random() - 0.5) * 11;

        this.cAge[idx] = 0;
        this.cLife[idx] = 2.1 + Math.random() * 1.45;
        this.cScale[idx] = 1.65 + Math.random() * 1.25;
        this.cGrav[idx] = 5.4;
        this.cActive[idx] = 1;

        const hex = palette[(k + c * 2) % palette.length];
        this.confettiMesh.setColorAt(idx, this._cColor.setHex(hex));
      }
    }
    this.confettiMesh.instanceColor.needsUpdate = true;
    this.wheel.triggerSpinBoost();
  }

  setMagnetIndicator(
    visible,
    x = 0,
    z = 0,
    colorHex = 0xebb962,
    y = 0,
    normal = null,
    showPlumbLine = true,
  ) {
    this.magnetRing.visible = visible;
    this.dropLine.visible = visible && showPlumbLine;
    if (visible) {
      const n = normal || this._ringUp;
      this.magnetRing.position.set(x + n.x * 0.045, y + n.y * 0.045, z + n.z * 0.045);
      this.magnetRing.quaternion.setFromUnitVectors(this._ringUp, n);
      this.magnetRingMat.color.setHex(colorHex);

      if (showPlumbLine) {
        this.dropLine.position.set(x, y + 0.34, z);
        this.dropLineMat.color.setHex(colorHex);
      }
    }
  }

  setNightFactor(factor) {
    this.palazzo.setNightFactor(factor);
    this.wheel.setNightFactor(factor);
  }

  update(delta, elapsed) {
    this.wheel.update(delta);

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
