import * as THREE from 'three';

/**
 * Procedural architectural model of "The Wheel of Venice" (La Ruota Panoramica)
 * in Piazza Brescia, Lido di Jesolo.
 * Features white A-frame support legs, dual lattice rims, 24 cross-braced spokes,
 * 24 gravity-leveled enclosed panoramic gondolas, and 48 animated rim LEDs.
 */
export class FerrisWheel {
  constructor() {
    this.group = new THREE.Group();
    this.group.position.set(3.65, 0, -1.65);
    this.group.rotation.y = -0.34;

    this.hubY = 4.35;
    this.radius = 3.25;
    this.cabinCount = 24;
    this.ledCount = 48;

    this.baseSpinSpeed = 0.22;
    this.boostSpinSpeed = 0;
    this.wheelAngle = 0;
    this.lightWavePhase = 0;
    this.pulseBoost = 0;
    this.nightFactor = 0.5;

    this.disposables = [];

    // Architectural materials
    this.steelMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xf7f6f2,
        roughness: 0.32,
        metalness: 0.18,
      }),
    );
    this.deckMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xe6dfd2,
        roughness: 0.78,
        metalness: 0.04,
      }),
    );
    this.accentMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd8a85a,
        roughness: 0.3,
        metalness: 0.65,
      }),
    );
    this.cabinShellMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xfaf9f5,
        roughness: 0.28,
        metalness: 0.12,
      }),
    );
    this.cabinGlassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x3b5875,
        emissive: new THREE.Color(0xffc978),
        emissiveIntensity: 0.35,
        roughness: 0.15,
        metalness: 0.25,
      }),
    );
    this.hubGlowMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xfff5e0,
        emissive: new THREE.Color(0xffcf7a),
        emissiveIntensity: 0.85,
        roughness: 0.2,
      }),
    );
    this.ledMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
      }),
    );

    this.buildBaseAndLegs();
    this.buildRotatingWheel();
    this.buildHitTarget();
  }

  track(resource) {
    this.disposables.push(resource);
    return resource;
  }

  buildBaseAndLegs() {
    // Octagonal boarding platform
    const deckGeo = this.track(new THREE.CylinderGeometry(1.55, 1.72, 0.28, 12));
    const deck = new THREE.Mesh(deckGeo, this.deckMat);
    deck.position.y = 0.14;
    deck.receiveShadow = true;
    deck.castShadow = true;
    this.group.add(deck);

    // Subtle brass rim around boarding platform
    const trimGeo = this.track(new THREE.TorusGeometry(1.62, 0.032, 8, 32));
    const trim = new THREE.Mesh(trimGeo, this.accentMat);
    trim.rotation.x = Math.PI * 0.5;
    trim.position.y = 0.28;
    this.group.add(trim);

    // Four A-frame tubular legs supporting front & rear hub bearings
    const legOffsets = [
      [-1.18, 0.22, 0.62, 0, this.hubY, 0.38],
      [1.18, 0.22, 0.62, 0, this.hubY, 0.38],
      [-1.18, 0.22, -0.62, 0, this.hubY, -0.38],
      [1.18, 0.22, -0.62, 0, this.hubY, -0.38],
    ];

    const legGeo = this.track(new THREE.CylinderGeometry(0.068, 0.095, 1, 10));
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

    // Horizontal cross-braces between A-frame legs
    const braceGeo = this.track(new THREE.CylinderGeometry(0.038, 0.038, 1.5, 8));
    for (const zSign of [-1, 1]) {
      const brace = new THREE.Mesh(braceGeo, this.steelMat);
      brace.rotation.z = Math.PI * 0.5;
      brace.position.set(0, 1.85, zSign * 0.52);
      this.group.add(brace);
    }

    // Central horizontal axle
    const axleGeo = this.track(new THREE.CylinderGeometry(0.18, 0.18, 0.96, 16));
    const axle = new THREE.Mesh(axleGeo, this.steelMat);
    axle.rotation.x = Math.PI * 0.5;
    axle.position.y = this.hubY;
    axle.castShadow = true;
    this.group.add(axle);

    // Glowing decorative hub caps front & back
    const capGeo = this.track(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 20));
    for (const zSign of [-1, 1]) {
      const cap = new THREE.Mesh(capGeo, this.hubGlowMat);
      cap.rotation.x = Math.PI * 0.5;
      cap.position.set(0, this.hubY, zSign * 0.49);
      this.group.add(cap);
    }
  }

  buildRotatingWheel() {
    this.wheelPivot = new THREE.Group();
    this.wheelPivot.position.y = this.hubY;
    this.group.add(this.wheelPivot);

    // Front & back outer and inner steel rings
    const outerRingGeo = this.track(
      new THREE.TorusGeometry(this.radius, 0.052, 10, 64),
    );
    const innerRingGeo = this.track(
      new THREE.TorusGeometry(this.radius * 0.72, 0.032, 8, 48),
    );

    for (const zOff of [-0.26, 0.26]) {
      const outer = new THREE.Mesh(outerRingGeo, this.steelMat);
      outer.position.z = zOff;
      outer.castShadow = true;
      this.wheelPivot.add(outer);

      const inner = new THREE.Mesh(innerRingGeo, this.steelMat);
      inner.position.z = zOff * 0.85;
      this.wheelPivot.add(inner);
    }

    // 24 pairs of radial tension spokes (front & back) in one InstancedMesh
    const spokeGeo = this.track(
      new THREE.CylinderGeometry(0.015, 0.015, this.radius, 6),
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
      for (const zOff of [-0.24, 0.24]) {
        dummy.position.set(Math.cos(angle) * midR, Math.sin(angle) * midR, zOff);
        dummy.rotation.set(0, 0, angle - Math.PI * 0.5);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        spokeMesh.setMatrixAt(idx++, dummy.matrix);
      }
    }
    spokeMesh.instanceMatrix.needsUpdate = true;
    this.wheelPivot.add(spokeMesh);

    // 24 Enclosed panoramic gondolas (gravity-leveled each frame)
    this.cabins = [];
    const hangerGeo = this.track(new THREE.CylinderGeometry(0.016, 0.016, 0.54, 6));
    const shellGeo = this.track(new THREE.CapsuleGeometry(0.145, 0.11, 5, 10));
    const glassBandGeo = this.track(new THREE.CylinderGeometry(0.152, 0.148, 0.14, 10));

    for (let i = 0; i < this.cabinCount; i++) {
      const angle = (i / this.cabinCount) * Math.PI * 2;
      const cabinGroup = new THREE.Group();
      cabinGroup.position.set(
        Math.cos(angle) * this.radius,
        Math.sin(angle) * this.radius,
        0,
      );

      // Horizontal bar connecting front & back rims
      const bar = new THREE.Mesh(hangerGeo, this.steelMat);
      bar.rotation.x = Math.PI * 0.5;
      cabinGroup.add(bar);

      // Hanging gondola capsule below the pivot
      const pod = new THREE.Group();
      pod.position.y = -0.22;

      const shell = new THREE.Mesh(shellGeo, this.cabinShellMat);
      shell.castShadow = true;
      pod.add(shell);

      const glass = new THREE.Mesh(glassBandGeo, this.cabinGlassMat);
      glass.position.y = 0.01;
      pod.add(glass);

      cabinGroup.add(pod);
      this.wheelPivot.add(cabinGroup);
      this.cabins.push(cabinGroup);
    }

    // 48 Rim LED bulbs (front & back alternating) with per-instance animated colors
    const ledGeo = this.track(new THREE.SphereGeometry(0.055, 8, 6));
    this.ledMesh = new THREE.InstancedMesh(ledGeo, this.ledMat, this.ledCount);
    this._ledColor = new THREE.Color();

    for (let i = 0; i < this.ledCount; i++) {
      const angle = (i / this.ledCount) * Math.PI * 2;
      const zOff = i % 2 === 0 ? 0.31 : -0.31;
      dummy.position.set(
        Math.cos(angle) * (this.radius + 0.02),
        Math.sin(angle) * (this.radius + 0.02),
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
    // Invisible disc for easy tap detection on mobile screens
    const hitGeo = this.track(new THREE.CylinderGeometry(this.radius + 0.35, this.radius + 0.35, 1.1, 20));
    const hitMat = this.track(new THREE.MeshBasicMaterial({ visible: false }));
    this.hitMesh = new THREE.Mesh(hitGeo, hitMat);
    this.hitMesh.rotation.x = Math.PI * 0.5;
    this.hitMesh.position.y = this.hubY;
    this.group.add(this.hitMesh);
  }

  triggerSpinBoost() {
    this.boostSpinSpeed = Math.min(this.boostSpinSpeed + 1.35, 2.4);
    this.pulseBoost = 1.0;
  }

  setNightFactor(factor) {
    this.nightFactor = factor;
    this.cabinGlassMat.emissiveIntensity = THREE.MathUtils.lerp(0.12, 1.45, factor);
    this.hubGlowMat.emissiveIntensity = THREE.MathUtils.lerp(0.25, 1.8, factor);
  }

  update(delta) {
    this.boostSpinSpeed = THREE.MathUtils.damp(this.boostSpinSpeed, 0, 1.4, delta);
    this.pulseBoost = THREE.MathUtils.damp(this.pulseBoost, 0, 1.8, delta);

    const speed = this.baseSpinSpeed + this.boostSpinSpeed;
    this.wheelAngle += speed * delta;
    this.wheelPivot.rotation.z = this.wheelAngle;

    // Keep all 24 panoramic gondolas hanging vertically under gravity
    for (let i = 0; i < this.cabins.length; i++) {
      this.cabins[i].rotation.z = -this.wheelAngle;
    }

    // Animate rim LED chase wave (warm coastal gold + subtle Aka/Ao celebration on tap boost)
    this.lightWavePhase += delta * (2.6 + this.pulseBoost * 8.0);
    const glowStrength = Math.max(0.22, this.nightFactor * 0.95 + this.pulseBoost * 0.6);

    for (let i = 0; i < this.ledCount; i++) {
      const t = i / this.ledCount;
      const wave = 0.5 + 0.5 * Math.sin(t * Math.PI * 6 - this.lightWavePhase);
      if (this.pulseBoost > 0.08) {
        // Subtle warm-gold + Aka/Ao sparkle during interactive boost
        const hue = i % 2 === 0 ? 0.095 : 0.58;
        this._ledColor.setHSL(
          hue,
          0.75 * this.pulseBoost + 0.25,
          THREE.MathUtils.lerp(0.55, 0.92, wave * glowStrength),
        );
      } else {
        this._ledColor.setHSL(
          0.095,
          THREE.MathUtils.lerp(0.2, 0.72, this.nightFactor),
          THREE.MathUtils.lerp(0.68, 0.96, wave * glowStrength),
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
