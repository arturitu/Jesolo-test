import * as THREE from 'three';
import { createStripedAwningTexture } from './TextureFactory.js';

/**
 * Faithful stylized model of "The Wheel of Venice" (La Ruota Panoramica) in Piazza Brescia:
 * - Positioned on the left flank of Palazzo del Turismo
 * - Crisp white A-frame steel legs & twin lattice wheel rims
 * - Signature CRIMSON RED panoramic gondolas & RED central hub medallion
 * - Warm golden-amber boarding deck platform with red-and-cream striped ticket awning
 */
export class FerrisWheel {
  constructor() {
    this.group = new THREE.Group();
    this.group.position.set(-5.45, 0, 1.65);
    this.group.rotation.y = 0.14;

    this.hubY = 4.25;
    this.radius = 3.15;
    this.cabinCount = 26;
    this.ledCount = 52;

    this.baseSpinSpeed = 0.2;
    this.boostSpinSpeed = 0;
    this.wheelAngle = 0;
    this.lightWavePhase = 0;
    this.pulseBoost = 0;
    this.nightFactor = 0.5;

    this.disposables = [];

    this.steelMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xf7f6f2,
        roughness: 0.84,
        metalness: 0.06,
      }),
    );
    this.redCabinMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xc92b36,
        roughness: 0.72,
        metalness: 0.05,
      }),
    );
    this.amberDeckMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xe3a652,
        roughness: 0.88,
        metalness: 0.02,
      }),
    );
    this.basePlinthMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xc8c3ba,
        roughness: 0.9,
        metalness: 0.02,
      }),
    );
    this.cabinGlassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x2d3f52,
        emissive: new THREE.Color(0xffc978),
        emissiveIntensity: 0.32,
        roughness: 0.25,
        metalness: 0.15,
      }),
    );
    this.hubRedMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd12e39,
        emissive: new THREE.Color(0xff6b5a),
        emissiveIntensity: 0.28,
        roughness: 0.65,
      }),
    );
    this.ledMat = this.track(new THREE.MeshBasicMaterial({ color: 0xffffff }));

    this.buildBaseAndLegs();
    this.buildRotatingWheel();
    this.buildHitTarget();
  }

  track(resource) {
    this.disposables.push(resource);
    return resource;
  }

  buildBaseAndLegs() {
    // Concrete base pad + signature warm golden-amber boarding ramp from Piazza Brescia
    const pad = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(3.4, 0.22, 2.55)),
      this.basePlinthMat,
    );
    pad.position.set(0, 0.11, 0);
    pad.receiveShadow = true;
    pad.castShadow = true;
    this.group.add(pad);

    const amberRamp = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.95, 0.14, 1.35)),
      this.amberDeckMat,
    );
    amberRamp.position.set(0, 0.25, 0.92);
    amberRamp.receiveShadow = true;
    amberRamp.castShadow = true;
    this.group.add(amberRamp);

    // Cute red-and-cream striped ticket awning right on the boarding deck (matching reference!)
    const awningTex = this.track(createStripedAwningTexture());
    const awningMat = this.track(
      new THREE.MeshStandardMaterial({
        map: awningTex,
        roughness: 0.85,
        metalness: 0.0,
      }),
    );
    const awningGeo = this.track(
      new THREE.CylinderGeometry(0.42, 0.42, 1.38, 12, 1, false, 0, Math.PI),
    );
    awningGeo.rotateZ(Math.PI * 0.5);
    awningGeo.scale(1, 0.65, 1.15);
    const awning = new THREE.Mesh(awningGeo, awningMat);
    awning.position.set(0, 0.72, 1.02);
    awning.castShadow = true;
    awning.receiveShadow = true;
    this.group.add(awning);

    const postGeo = this.track(new THREE.CylinderGeometry(0.025, 0.025, 0.48, 6));
    for (const px of [-0.62, 0.62]) {
      for (const pz of [0.68, 1.34]) {
        const post = new THREE.Mesh(postGeo, this.steelMat);
        post.position.set(px, 0.52, pz);
        this.group.add(post);
      }
    }

    // Four crisp white A-frame steel legs
    const legOffsets = [
      [-1.32, 0.18, 0.68, 0, this.hubY, 0.42],
      [1.32, 0.18, 0.68, 0, this.hubY, 0.42],
      [-1.32, 0.18, -0.68, 0, this.hubY, -0.42],
      [1.32, 0.18, -0.68, 0, this.hubY, -0.42],
    ];

    const legGeo = this.track(new THREE.CylinderGeometry(0.072, 0.1, 1, 10));
    const up = new THREE.Vector3(0, 1, 0);

    for (const [x1, y1, z1, x2, y2, z2] of legOffsets) {
      const start = new THREE.Vector3(x1, y1, z1);
      const end = new THREE.Vector3(x2, y2, z2);
      const dir = end.clone().sub(start);
      const len = dir.length();

      const leg = new THREE.Mesh(legGeo, this.steelMat);
      leg.scale.set(1, len, 1);
      leg.position.copy(start).addScaledVector(dir, 0.5);
      leg.quaternion.setFromUnitVectors(up, dir.normalize());
      leg.castShadow = true;
      leg.receiveShadow = true;
      this.group.add(leg);
    }

    // Horizontal cross-braces
    const braceGeo = this.track(new THREE.CylinderGeometry(0.04, 0.04, 1.7, 8));
    for (const zSign of [-1, 1]) {
      const brace = new THREE.Mesh(braceGeo, this.steelMat);
      brace.rotation.z = Math.PI * 0.5;
      brace.position.set(0, 1.95, zSign * 0.56);
      this.group.add(brace);
    }

    // Central axle + signature crimson red hub medallions
    const axle = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.2, 0.2, 1.04, 16)),
      this.steelMat,
    );
    axle.rotation.x = Math.PI * 0.5;
    axle.position.y = this.hubY;
    axle.castShadow = true;
    this.group.add(axle);

    const hubGeo = this.track(new THREE.SphereGeometry(0.42, 16, 12));
    hubGeo.scale(1.0, 1.0, 0.45);
    for (const zSign of [-1, 1]) {
      const medallion = new THREE.Mesh(hubGeo, this.hubRedMat);
      medallion.position.set(0, this.hubY, zSign * 0.48);
      medallion.castShadow = true;
      this.group.add(medallion);
    }
  }

  buildRotatingWheel() {
    this.wheelPivot = new THREE.Group();
    this.wheelPivot.position.y = this.hubY;
    this.group.add(this.wheelPivot);

    const outerRingGeo = this.track(
      new THREE.TorusGeometry(this.radius, 0.056, 10, 64),
    );
    const midRingGeo = this.track(
      new THREE.TorusGeometry(this.radius * 0.78, 0.032, 8, 48),
    );
    const innerRingGeo = this.track(
      new THREE.TorusGeometry(this.radius * 0.45, 0.024, 8, 36),
    );

    for (const zOff of [-0.28, 0.28]) {
      const outer = new THREE.Mesh(outerRingGeo, this.redCabinMat);
      outer.position.z = zOff;
      outer.castShadow = true;
      this.wheelPivot.add(outer);

      const mid = new THREE.Mesh(midRingGeo, this.steelMat);
      mid.position.z = zOff * 0.88;
      this.wheelPivot.add(mid);

      const inner = new THREE.Mesh(innerRingGeo, this.steelMat);
      inner.position.z = zOff * 0.75;
      this.wheelPivot.add(inner);
    }

    // Instanced radial spokes
    const spokeGeo = this.track(
      new THREE.CylinderGeometry(0.016, 0.016, this.radius, 6),
    );
    const spokeMesh = new THREE.InstancedMesh(
      spokeGeo,
      this.steelMat,
      this.cabinCount * 2,
    );
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let i = 0; i < this.cabinCount; i++) {
      const angle = (i / this.cabinCount) * Math.PI * 2;
      const midR = this.radius * 0.5;
      for (const zOff of [-0.26, 0.26]) {
        dummy.position.set(Math.cos(angle) * midR, Math.sin(angle) * midR, zOff);
        dummy.rotation.set(0, 0, angle - Math.PI * 0.5);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        spokeMesh.setMatrixAt(idx++, dummy.matrix);
      }
    }
    spokeMesh.instanceMatrix.needsUpdate = true;
    this.wheelPivot.add(spokeMesh);

    // 26 Crimson Red enclosed panoramic gondolas (gravity-leveled every frame)
    this.cabins = [];
    const hangerGeo = this.track(new THREE.CylinderGeometry(0.016, 0.016, 0.58, 6));
    const shellGeo = this.track(new THREE.CapsuleGeometry(0.15, 0.12, 4, 8));
    const glassBandGeo = this.track(new THREE.CylinderGeometry(0.158, 0.152, 0.13, 8));

    for (let i = 0; i < this.cabinCount; i++) {
      const angle = (i / this.cabinCount) * Math.PI * 2;
      const cabinGroup = new THREE.Group();
      cabinGroup.position.set(
        Math.cos(angle) * this.radius,
        Math.sin(angle) * this.radius,
        0,
      );

      const bar = new THREE.Mesh(hangerGeo, this.steelMat);
      bar.rotation.x = Math.PI * 0.5;
      cabinGroup.add(bar);

      const pod = new THREE.Group();
      pod.position.y = -0.23;

      const shell = new THREE.Mesh(shellGeo, this.redCabinMat);
      shell.castShadow = true;
      pod.add(shell);

      const glass = new THREE.Mesh(glassBandGeo, this.cabinGlassMat);
      glass.position.y = 0.01;
      pod.add(glass);

      cabinGroup.add(pod);
      this.wheelPivot.add(cabinGroup);
      this.cabins.push(cabinGroup);
    }

    // 52 Rim LED bulbs
    const ledGeo = this.track(new THREE.SphereGeometry(0.052, 6, 5));
    this.ledMesh = new THREE.InstancedMesh(ledGeo, this.ledMat, this.ledCount);
    this._ledColor = new THREE.Color();

    for (let i = 0; i < this.ledCount; i++) {
      const angle = (i / this.ledCount) * Math.PI * 2;
      const zOff = i % 2 === 0 ? 0.34 : -0.34;
      dummy.position.set(
        Math.cos(angle) * (this.radius + 0.03),
        Math.sin(angle) * (this.radius + 0.03),
        zOff,
      );
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      this.ledMesh.setMatrixAt(i, dummy.matrix);
      this.ledMesh.setColorAt(i, this._ledColor.setHex(0xffe1a6));
    }
    this.ledMesh.instanceMatrix.needsUpdate = true;
    this.ledMesh.instanceColor.needsUpdate = true;
    this.wheelPivot.add(this.ledMesh);
  }

  buildHitTarget() {
    const hitGeo = this.track(
      new THREE.CylinderGeometry(this.radius + 0.4, this.radius + 0.4, 1.2, 20),
    );
    const hitMat = this.track(new THREE.MeshBasicMaterial({ visible: false }));
    this.hitMesh = new THREE.Mesh(hitGeo, hitMat);
    this.hitMesh.rotation.x = Math.PI * 0.5;
    this.hitMesh.position.y = this.hubY;
    this.group.add(this.hitMesh);
  }

  getCabinPerchWorldPosition(cabinIndex, outVec) {
    const cabin = this.cabins[cabinIndex % this.cabins.length];
    // Top of the hanging red gondola pod (pod is at y = -0.23, top cap ~ +0.02 in cabin local space)
    outVec.set(0, -0.01, 0);
    cabin.localToWorld(outVec);
    return outVec;
  }

  triggerSpinBoost() {
    this.boostSpinSpeed = Math.min(this.boostSpinSpeed + 1.35, 2.4);
    this.pulseBoost = 1.0;
  }

  setNightFactor(factor) {
    this.nightFactor = factor;
    this.cabinGlassMat.emissiveIntensity = THREE.MathUtils.lerp(0.1, 1.45, factor);
    this.hubRedMat.emissiveIntensity = THREE.MathUtils.lerp(0.1, 1.35, factor);
  }

  update(delta) {
    this.boostSpinSpeed = THREE.MathUtils.damp(this.boostSpinSpeed, 0, 1.4, delta);
    this.pulseBoost = THREE.MathUtils.damp(this.pulseBoost, 0, 1.8, delta);

    const speed = this.baseSpinSpeed + this.boostSpinSpeed;
    this.wheelAngle += speed * delta;
    this.wheelPivot.rotation.z = this.wheelAngle;

    for (let i = 0; i < this.cabins.length; i++) {
      this.cabins[i].rotation.z = -this.wheelAngle;
    }

    this.group.updateMatrixWorld(true);

    this.lightWavePhase += delta * (2.6 + this.pulseBoost * 8.0);
    const glowStrength = Math.max(0.22, this.nightFactor * 0.95 + this.pulseBoost * 0.6);

    for (let i = 0; i < this.ledCount; i++) {
      const t = i / this.ledCount;
      const wave = 0.5 + 0.5 * Math.sin(t * Math.PI * 6 - this.lightWavePhase);
      if (this.pulseBoost > 0.08) {
        const hue = i % 2 === 0 ? 0.98 : 0.6;
        this._ledColor.setHSL(
          hue,
          0.78 * this.pulseBoost + 0.2,
          THREE.MathUtils.lerp(0.55, 0.92, wave * glowStrength),
        );
      } else {
        this._ledColor.setHSL(
          0.095,
          THREE.MathUtils.lerp(0.18, 0.72, this.nightFactor),
          THREE.MathUtils.lerp(0.7, 0.96, wave * glowStrength),
        );
      }
      this.ledMesh.setColorAt(i, this._ledColor);
    }
    this.ledMesh.instanceColor.needsUpdate = true;
  }

  dispose() {
    for (const item of this.disposables) {
      item.dispose();
    }
  }
}
