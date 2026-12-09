import * as THREE from 'three';

/**
 * Clean, cute pastel Ferris Wheel (white steel + crimson gondolas & hub + warm amber deck)
 * matching the simple color palette of 1796857632784.jpg, positioned on the left (-7.2, 0, -0.5)
 * so it frames the arena cleanly without getting in the way of gameplay.
 */
export class FerrisWheel {
  constructor() {
    this.group = new THREE.Group();
    this.group.position.set(-7.2, 0, -0.5);
    this.group.rotation.y = 0.32;

    this.hubY = 3.35;
    this.radius = 2.45;
    this.cabinCount = 14;

    this.baseSpinSpeed = 0.18;
    this.boostSpinSpeed = 0;
    this.wheelAngle = 0;

    this.disposables = [];

    this.steelMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xf7f5f0,
        roughness: 0.65,
        metalness: 0.08,
      }),
    );

    this.redMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xdc3842,
        roughness: 0.58,
        metalness: 0.04,
      }),
    );

    this.glassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x3b586e,
        roughness: 0.25,
        metalness: 0.25,
      }),
    );

    this.amberDeckMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xf1b254,
        roughness: 0.85,
        metalness: 0.0,
      }),
    );

    this.basePadMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xe6dfd3,
        roughness: 0.9,
        metalness: 0.0,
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
    const pad = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.6, 0.16, 1.9)),
      this.basePadMat,
    );
    pad.position.set(0, 0.08, 0);
    pad.castShadow = true;
    pad.receiveShadow = true;
    this.group.add(pad);

    const amberDeck = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.15, 0.12, 1.0)),
      this.amberDeckMat,
    );
    amberDeck.position.set(0, 0.18, 0.72);
    amberDeck.castShadow = true;
    amberDeck.receiveShadow = true;
    this.group.add(amberDeck);

    // Four clean white A-frame legs
    const legOffsets = [
      [-1.08, 0.14, 0.56, 0, this.hubY, 0.36],
      [1.08, 0.14, 0.56, 0, this.hubY, 0.36],
      [-1.08, 0.14, -0.56, 0, this.hubY, -0.36],
      [1.08, 0.14, -0.56, 0, this.hubY, -0.36],
    ];

    const legGeo = this.track(new THREE.CylinderGeometry(0.068, 0.098, 1, 10));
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
      this.group.add(leg);
    }

    // Horizontal cross-braces
    const braceGeo = this.track(new THREE.CylinderGeometry(0.038, 0.038, 1.35, 8));
    for (const zSign of [-1, 1]) {
      const brace = new THREE.Mesh(braceGeo, this.steelMat);
      brace.rotation.z = Math.PI * 0.5;
      brace.position.set(0, 1.65, zSign * 0.46);
      this.group.add(brace);
    }

    // Central axle + signature crimson hub medallions
    const axle = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.18, 0.18, 0.9, 16)),
      this.steelMat,
    );
    axle.rotation.x = Math.PI * 0.5;
    axle.position.y = this.hubY;
    axle.castShadow = true;
    this.group.add(axle);

    const hubGeo = this.track(new THREE.SphereGeometry(0.36, 16, 12));
    hubGeo.scale(1, 1, 0.45);
    for (const zSign of [-1, 1]) {
      const medallion = new THREE.Mesh(hubGeo, this.redMat);
      medallion.position.set(0, this.hubY, zSign * 0.42);
      medallion.castShadow = true;
      this.group.add(medallion);
    }
  }

  buildRotatingWheel() {
    this.wheelPivot = new THREE.Group();
    this.wheelPivot.position.y = this.hubY;
    this.group.add(this.wheelPivot);

    const outerGeo = this.track(new THREE.TorusGeometry(this.radius, 0.06, 10, 56));
    const innerGeo = this.track(new THREE.TorusGeometry(this.radius * 0.55, 0.03, 8, 40));

    for (const zOff of [-0.26, 0.26]) {
      const outer = new THREE.Mesh(outerGeo, this.steelMat);
      outer.position.z = zOff;
      outer.castShadow = true;
      this.wheelPivot.add(outer);

      const inner = new THREE.Mesh(innerGeo, this.steelMat);
      inner.position.z = zOff * 0.85;
      this.wheelPivot.add(inner);
    }

    // Instanced radial spokes
    const spokeGeo = this.track(new THREE.CylinderGeometry(0.018, 0.018, this.radius, 6));
    const spokeMesh = new THREE.InstancedMesh(spokeGeo, this.steelMat, this.cabinCount * 2);
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let i = 0; i < this.cabinCount; i++) {
      const angle = (i / this.cabinCount) * Math.PI * 2;
      const midR = this.radius * 0.5;
      for (const zOff of [-0.25, 0.25]) {
        dummy.position.set(Math.cos(angle) * midR, Math.sin(angle) * midR, zOff);
        dummy.rotation.set(0, 0, angle - Math.PI * 0.5);
        dummy.updateMatrix();
        spokeMesh.setMatrixAt(idx++, dummy.matrix);
      }
    }
    spokeMesh.instanceMatrix.needsUpdate = true;
    this.wheelPivot.add(spokeMesh);

    // 14 gravity-leveled crimson gondolas
    this.cabins = [];
    const hangerGeo = this.track(new THREE.CylinderGeometry(0.016, 0.016, 0.52, 6));
    const shellGeo = this.track(new THREE.CapsuleGeometry(0.17, 0.14, 5, 10));
    const glassGeo = this.track(new THREE.CylinderGeometry(0.178, 0.172, 0.12, 10));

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
      pod.position.y = -0.22;

      const shell = new THREE.Mesh(shellGeo, this.redMat);
      shell.castShadow = true;
      pod.add(shell);

      const glass = new THREE.Mesh(glassGeo, this.glassMat);
      glass.position.y = 0.015;
      pod.add(glass);

      cabinGroup.add(pod);
      this.wheelPivot.add(cabinGroup);
      this.cabins.push(cabinGroup);
    }
  }

  buildHitTarget() {
    const hitGeo = this.track(
      new THREE.CylinderGeometry(this.radius + 0.35, this.radius + 0.35, 0.9, 20),
    );
    const hitMat = this.track(new THREE.MeshBasicMaterial({ visible: false }));
    this.hitMesh = new THREE.Mesh(hitGeo, hitMat);
    this.hitMesh.rotation.x = Math.PI * 0.5;
    this.hitMesh.position.y = this.hubY;
    this.group.add(this.hitMesh);
  }

  triggerSpinBoost() {
    this.boostSpinSpeed = Math.min(this.boostSpinSpeed + 0.65, 1.35);
  }

  setNightFactor() {}

  update(delta) {
    this.boostSpinSpeed *= Math.exp(-1.5 * delta);
    const speed = this.baseSpinSpeed + this.boostSpinSpeed;
    this.wheelAngle += speed * delta;
    this.wheelPivot.rotation.z = this.wheelAngle;

    for (let i = 0; i < this.cabins.length; i++) {
      this.cabins[i].rotation.z = -this.wheelAngle;
    }
  }

  dispose() {
    for (const res of this.disposables) {
      res.dispose?.();
    }
    this.disposables.length = 0;
  }
}
