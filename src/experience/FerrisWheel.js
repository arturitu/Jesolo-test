import * as THREE from 'three';

/**
 * Full-scale architectural Ligne-Claire Ferris Wheel (The Wheel of Venice)
 * matched detail-for-detail to 1796859047627.jpg:
 * - Positioned cleanly on the far left (-10.2, 0, -0.35)
 * - Radius 3.25, Hub Y 4.35, 16 gravity-leveled panoramic gondolas
 * - Double-truss outer rim with diagonal lattice struts, radial spokes & A-frame cross-braces
 * - Curved arched boarding pavilion & stepped entry deck at the base
 */
export class FerrisWheel {
  constructor() {
    this.group = new THREE.Group();
    this.group.position.set(-10.2, 0, -0.35);
    this.group.rotation.y = 0.36;

    this.hubY = 4.35;
    this.radius = 3.25;
    this.cabinCount = 16;

    this.baseSpinSpeed = 0.16;
    this.boostSpinSpeed = 0;
    this.wheelAngle = 0;

    this.disposables = [];

    this.paperMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xfefdfc,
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
        color: 0xe6edf5,
        roughness: 0.38,
        metalness: 0.08,
      }),
    );

    this.inkMat = this.track(
      new THREE.LineBasicMaterial({
        color: 0x1b1f27,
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
    // Stepped concrete base pad + boarding deck
    const padGeo = this.track(new THREE.BoxGeometry(3.4, 0.22, 2.5));
    this.addOutlined(padGeo, this.paperMat, this.group, 0, 0.11, 0);

    const deckGeo = this.track(new THREE.BoxGeometry(2.7, 0.14, 1.35));
    this.addOutlined(deckGeo, this.paperShadeMat, this.group, 0, 0.24, 0.95);

    // Curved arched boarding pavilion canopy at the base (exact match to drawing!)
    const canopyGeo = this.track(
      new THREE.CylinderGeometry(0.62, 0.62, 1.92, 16, 1, false, 0, Math.PI),
    );
    canopyGeo.rotateZ(Math.PI * 0.5);
    canopyGeo.scale(1, 0.64, 1.0);
    this.addOutlined(canopyGeo, this.paperMat, this.group, 0, 0.82, 0.95, 24);

    const postGeo = this.track(new THREE.BoxGeometry(0.06, 0.58, 0.06));
    for (const px of [-0.82, 0.82]) {
      for (const pz of [0.54, 1.36]) {
        this.addOutlined(postGeo, this.paperMat, this.group, px, 0.58, pz);
      }
    }

    // Four crisp A-frame steel legs
    const legOffsets = [
      [-1.48, 0.18, 0.78, 0, this.hubY, 0.46],
      [1.48, 0.18, 0.78, 0, this.hubY, 0.46],
      [-1.48, 0.18, -0.78, 0, this.hubY, -0.46],
      [1.48, 0.18, -0.78, 0, this.hubY, -0.46],
    ];

    const legGeo = this.track(new THREE.CylinderGeometry(0.072, 0.105, 1, 8));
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

    // Horizontal cross-braces between A-frame legs
    const braceGeo = this.track(new THREE.BoxGeometry(1.75, 0.08, 0.08));
    for (const zSign of [-1, 1]) {
      this.addOutlined(braceGeo, this.paperMat, this.group, 0, 2.05, zSign * 0.62);
    }

    // Chunky central hub disc with crisp ink outline
    const hubGeo = this.track(new THREE.CylinderGeometry(0.42, 0.42, 1.08, 18));
    hubGeo.rotateX(Math.PI * 0.5);
    this.addOutlined(hubGeo, this.paperMat, this.group, 0, this.hubY, 0, 24);
  }

  buildRotatingWheel() {
    this.wheelPivot = new THREE.Group();
    this.wheelPivot.position.y = this.hubY;
    this.group.add(this.wheelPivot);

    // Outer double-truss rim + mid & inner rings
    const ringSpecs = [
      { r: this.radius, tube: 0.058 },
      { r: this.radius * 0.88, tube: 0.032 },
      { r: this.radius * 0.62, tube: 0.026 },
      { r: this.radius * 0.34, tube: 0.022 },
    ];

    for (const spec of ringSpecs) {
      const ringGeo = this.track(new THREE.TorusGeometry(spec.r, spec.tube, 8, 56));
      const ringEdge = this.track(new THREE.EdgesGeometry(ringGeo, 35));
      for (const zOff of [-0.32, 0.32]) {
        const ring = new THREE.Mesh(ringGeo, this.paperMat);
        ring.position.z = zOff;
        ring.castShadow = true;
        this.wheelPivot.add(ring);

        const edge = new THREE.LineSegments(ringEdge, this.inkMat);
        edge.position.z = zOff;
        this.wheelPivot.add(edge);
      }
    }

    // Crisp radial spokes + diagonal rim truss struts (single LineSegments draw call!)
    const spokePts = [];
    const innerR = this.radius * 0.88;
    for (let i = 0; i < this.cabinCount; i++) {
      const a0 = (i / this.cabinCount) * Math.PI * 2;
      const a1 = ((i + 1) / this.cabinCount) * Math.PI * 2;
      const cx0 = Math.cos(a0) * this.radius;
      const cy0 = Math.sin(a0) * this.radius;
      const ix0 = Math.cos(a0) * innerR;
      const iy0 = Math.sin(a0) * innerR;
      const cx1 = Math.cos(a1) * this.radius;
      const cy1 = Math.sin(a1) * this.radius;

      for (const zOff of [-0.32, 0.32]) {
        spokePts.push(0, 0, zOff, cx0, cy0, zOff);
        // Diagonal outer-rim truss strut
        spokePts.push(ix0, iy0, zOff, cx1, cy1, zOff);
      }
      // Cross-tie bar between front and back rim
      spokePts.push(cx0, cy0, -0.32, cx0, cy0, 0.32);
    }
    const spokeGeo = this.track(new THREE.BufferGeometry());
    spokeGeo.setAttribute('position', new THREE.Float32BufferAttribute(spokePts, 3));
    this.wheelPivot.add(new THREE.LineSegments(spokeGeo, this.inkMat));

    // 16 gravity-leveled panoramic architectural gondolas
    this.cabins = [];
    const bodyGeo = this.track(new THREE.BoxGeometry(0.42, 0.44, 0.36));
    const bodyEdges = this.track(new THREE.EdgesGeometry(bodyGeo, 20));
    const winGeo = this.track(new THREE.BoxGeometry(0.43, 0.18, 0.28));
    const hangerGeo = this.track(new THREE.CylinderGeometry(0.016, 0.016, 0.22, 6));

    for (let i = 0; i < this.cabinCount; i++) {
      const angle = (i / this.cabinCount) * Math.PI * 2;
      const cabinGroup = new THREE.Group();
      cabinGroup.position.set(
        Math.cos(angle) * this.radius,
        Math.sin(angle) * this.radius,
        0,
      );

      const pod = new THREE.Group();
      pod.position.y = -0.28;

      const hanger = new THREE.Mesh(hangerGeo, this.paperShadeMat);
      hanger.position.y = 0.22;
      pod.add(hanger);

      const body = new THREE.Mesh(bodyGeo, this.paperMat);
      body.castShadow = true;
      pod.add(body);

      const outline = new THREE.LineSegments(bodyEdges, this.inkMat);
      pod.add(outline);

      const win = new THREE.Mesh(winGeo, this.glassMat);
      win.position.y = 0.04;
      pod.add(win);

      cabinGroup.add(pod);
      this.wheelPivot.add(cabinGroup);
      this.cabins.push(cabinGroup);
    }
  }

  buildHitTarget() {
    const hitGeo = this.track(
      new THREE.CylinderGeometry(this.radius + 0.45, this.radius + 0.45, 1.0, 20),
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
