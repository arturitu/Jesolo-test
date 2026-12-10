import * as THREE from 'three';
import { PalazzoTurismo } from './PalazzoTurismo.js';
import { FerrisWheel } from './FerrisWheel.js';
import { createPlazaTexture } from './TextureFactory.js';

/**
 * Clean, gameplay-first pastel architectural diorama (26 x 19 maquette slab)
 * containing ONLY the 5 requested elements:
 * - Entrance ramp, front hall, central square with 3-sided enclosed stands, right hall, and left Ferris wheel
 * - Plus flat ground plaza/lawns, grab landing ring helper, and confetti pool.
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

    // Clean 26 x 19 architectural maquette slab (top surface at y = 0)
    this.groundMesh = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(26, 0.72, 19)),
      [sideMat, sideMat, groundMat, sideMat, sideMat, sideMat],
    );
    this.groundMesh.position.y = -0.36;
    this.groundMesh.receiveShadow = true;
    this.group.add(this.groundMesh);
  }

  buildTactileIndicators() {
    this._ringUp = new THREE.Vector3(0, 1, 0);

    // Crisp drop-target ring projected ONLY while actively grabbing/dragging a karateka,
    // aligned to the exact surface normal so it hugs ramps cleanly without ever clipping!
    const magGeo = this.track(new THREE.RingGeometry(0.28, 0.4, 32));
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

    // Subtle vertical plumb-line connecting the lifted karateka to the exact landing spot on ramps/roofs
    const lineGeo = this.track(new THREE.CylinderGeometry(0.012, 0.012, 0.56, 6));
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
    const geo = this.track(new THREE.PlaneGeometry(0.1, 0.1));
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
          { x: -3.2, z: 5.0 },
          { x: 0.8, z: 4.8 },
          { x: 4.8, z: 5.0 },
        ]
      : [
          { x: -5.2, z: 5.2 },
          { x: -2.0, z: 4.8 },
          { x: 1.2, z: 4.6 },
          { x: 4.4, z: 4.8 },
          { x: 7.4, z: 5.2 },
        ];

    const perCannon = isEncore ? 60 : 68;

    for (let c = 0; c < cannons.length; c++) {
      const origin = cannons[c];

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

  setMagnetIndicator(visible, x = 0, z = 0, colorHex = 0xebb962, y = 0, normal = null) {
    this.magnetRing.visible = visible;
    this.dropLine.visible = visible;
    if (visible) {
      const n = normal || this._ringUp;
      this.magnetRing.position.set(x + n.x * 0.04, y + n.y * 0.04, z + n.z * 0.04);
      this.magnetRing.quaternion.setFromUnitVectors(this._ringUp, n);
      this.magnetRingMat.color.setHex(colorHex);

      this.dropLine.position.set(x, y + 0.3, z);
      this.dropLineMat.color.setHex(colorHex);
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
