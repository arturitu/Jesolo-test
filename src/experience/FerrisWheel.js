import * as THREE from 'three';

/**
 * Architectural Ligne-Claire Ferris Wheel (The Wheel of Venice) matched to 1796859047627.jpg:
 * - Clean matte white paper volumes + crisp dark ink EdgesGeometry outlines
 * - 14 gravity-leveled panoramic gondolas, radial spoke truss, A-frame legs & arched boarding pavilion
 * - Positioned cleanly on the far left (-7.15, 0, -0.25) so it frames the Palazzo without blocking gameplay
 */
export class FerrisWheel {
  constructor() {
    this.group = new THREE.Group();
    this.group.position.set(-7.15, 0, -0.25);
    this.group.rotation.y = 0.42;

    this.hubY = 3.18;
    this.radius = 2.35;
    this.cabinCount = 14;

    this.baseSpinSpeed = 0.18;
    this.boostSpinSpeed = 0;
    this.wheelAngle = 0;

    this.disposables = [];

    this.paperMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xfdfcfa,
        roughness: 0.9,
        metalness: 0.0,
      }),
    );

    this.paperShadeMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xf0f2f5,
        roughness: 0.9,
        metalness: 0.0,
      }),
    );

    this.glassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xe6edf4,
        roughness: 0.38,
        metalness: 0.08,
      }),
    );

    this.inkMat = this.track(
      new THREE.LineBasicMaterial({
        color: 0x1e2229,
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

  addOutlined(geo, mat, parent, x = 0, y = 0, z = 0, threshold = 24) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);

    const edges = this.track(new THREE.EdgesGeometry(geo, threshold));
    const lines = new THREE.LineSegments(edges, this.inkMat);
    lines.position.set(x, y, z);
    parent.add(lines);
    return mesh;
  }

  buildBaseAndLegs() {
    // Base platform & arched boarding pavilion matching 1796859047627.jpg
    const padGeo = this.track(new THREE.BoxGeometry(2.45, 0.16, 1.85));
    this.addOutlined(padGeo, this.paperMat, this.group, 0, 0.08, 0);

    const deckGeo = this.track(new THREE.BoxGeometry(1.95, 0.1, 0.98));
    this.addOutlined(deckGeo, this.paperShadeMat, this.group, 0, 0.18, 0.72);

    // Curved arched boarding canopy at the base
    const canopyGeo = this.track(
      new THREE.CylinderGeometry(0.46, 0.46, 1.32, 14, 1, false, 0, Math.PI),
    );
    canopyGeo.rotateZ(Math.PI * 0.5);
    canopyGeo.scale(1, 0.65, 1.0);
    this.addOutlined(canopyGeo, this.paperMat, this.group, 0, 0.58, 0.72, 26);

    const postGeo = this.track(new THREE.BoxGeometry(0.05, 0.42, 0.05));
    for (const px of [-0.58, 0.58]) {
      for (const pz of [0.42, 1.02]) {
        this.addOutlined(postGeo, this.paperMat, this.group, px, 0.42, pz);
      }
    }

    // Four crisp A-frame steel legs
    const legOffsets = [
      [-1.08, 0.14, 0.58, 0, this.hubY, 0.36],
      [1.08, 0.14, 0.58, 0, this.hubY, 0.36],
      [-1.08, 0.14, -0.58, 0, this.hubY, -0.36],
      [1.08, 0.14, -0.58, 0, this.hubY, -0.36],
    ];

    const legGeo = this.track(new THREE.CylinderGeometry(0.058, 0.082, 1, 8));
    const legEdges = this.track(new THREE.EdgesGeometry(legGeo, 25));
    const up = new THREE.Vector3(0, 1, 0);

    for (const [x1, y1, z1, x2, y2, z2] of legOffsets) {
      const start = new THREE.Vector3(x1, y1, z1);
      const end = new THREE.Vector3(x2, y2, z2);
      const dir = end.clone().sub(start);
      const len = dir.length();
      const mid = start.clone().addScaledVector(dir, 0.5);
      const quat = new THREE.Quaternion().setFromUnitVectors(up, dir.normalize());

      const leg = new THREE.Mesh(legGeo, this.paperMat);
      leg.scale.set(1, len, 1);
      leg.position.copy(mid);
      leg.quaternion.copy(quat);
      leg.castShadow = true;
      this.group.add(leg);

      const line = new THREE.LineSegments(legEdges, this.inkMat);
      line.scale.set(1, len, 1);
      line.position.copy(mid);
      line.quaternion.copy(quat);
      this.group.add(line);
    }

    // Central hub disc with crisp ink outline
    const hubGeo = this.track(new THREE.CylinderGeometry(0.32, 0.32, 0.86, 16));
    hubGeo.rotateX(Math.PI * 0.5);
    this.addOutlined(hubGeo, this.paperMat, this.group, 0, this.hubY, 0, 26);
  }

  buildRotatingWheel() {
    this.wheelPivot = new THREE.Group();
    this.wheelPivot.position.y = this.hubY;
    this.group.add(this.wheelPivot);

    // Outer & inner wheel rings (white + crisp ink wireframe rings)
    const ringRadii = [
      { r: this.radius, tube: 0.052 },
      { r: this.radius * 0.78, tube: 0.026 },
      { r: this.radius * 0.44, tube: 0.022 },
    ];

    for (const spec of ringRadii) {
      const ringGeo = this.track(new THREE.TorusGeometry(spec.r, spec.tube, 8, 48));
      const ringEdge = this.track(new THREE.EdgesGeometry(ringGeo, 35));
      for (const zOff of [-0.24, 0.24]) {
        const ring = new THREE.Mesh(ringGeo, this.paperMat);
        ring.position.z = zOff;
        ring.castShadow = true;
        this.wheelPivot.add(ring);

        const edge = new THREE.LineSegments(ringEdge, this.inkMat);
        edge.position.z = zOff;
        this.wheelPivot.add(edge);
      }
    }

    // Crisp ink radial spokes (single LineSegments draw call!)
    const spokePts = [];
    for (let i = 0; i < this.cabinCount; i++) {
      const angle = (i / this.cabinCount) * Math.PI * 2;
      const cx = Math.cos(angle) * this.radius;
      const cy = Math.sin(angle) * this.radius;
      for (const zOff of [-0.24, 0.24]) {
        spokePts.push(0, 0, zOff, cx, cy, zOff);
      }
      // Cross-tie between front and back rim
      spokePts.push(cx, cy, -0.24, cx, cy, 0.24);
    }
    const spokeGeo = this.track(new THREE.BufferGeometry());
    spokeGeo.setAttribute('position', new THREE.Float32BufferAttribute(spokePts, 3));
    this.wheelPivot.add(new THREE.LineSegments(spokeGeo, this.inkMat));

    // 14 gravity-leveled panoramic architectural gondolas
    this.cabins = [];
    const bodyGeo = this.track(new THREE.BoxGeometry(0.32, 0.34, 0.28));
    const bodyEdges = this.track(new THREE.EdgesGeometry(bodyGeo, 20));
    const winGeo = this.track(new THREE.BoxGeometry(0.33, 0.14, 0.22));
    const hangerGeo = this.track(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 6));

    for (let i = 0; i < this.cabinCount; i++) {
      const angle = (i / this.cabinCount) * Math.PI * 2;
      const cabinGroup = new THREE.Group();
      cabinGroup.position.set(
        Math.cos(angle) * this.radius,
        Math.sin(angle) * this.radius,
        0,
      );

      const pod = new THREE.Group();
      pod.position.y = -0.22;

      const hanger = new THREE.Mesh(hangerGeo, this.paperShadeMat);
      hanger.position.y = 0.16;
      pod.add(hanger);

      const body = new THREE.Mesh(bodyGeo, this.paperMat);
      body.castShadow = true;
      pod.add(body);

      const outline = new THREE.LineSegments(bodyEdges, this.inkMat);
      pod.add(outline);

      const win = new THREE.Mesh(winGeo, this.glassMat);
      win.position.y = 0.03;
      pod.add(win);

      cabinGroup.add(pod);
      this.wheelPivot.add(cabinGroup);
      this.cabins.push(cabinGroup);
    }
  }

  buildHitTarget() {
    const hitGeo = this.track(
      new THREE.CylinderGeometry(this.radius + 0.35, this.radius + 0.35, 0.85, 20),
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

  setNightFactor() {
    // Crisp daylight ink-line aesthetic
  }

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
