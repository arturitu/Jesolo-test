import * as THREE from 'three';
import { PalazzoTurismo } from './PalazzoTurismo.js';
import { FerrisWheel } from './FerrisWheel.js';

/**
 * Floating museum-grade architectural maquette of Piazza Brescia, Lido di Jesolo.
 * Combines stepped travertine plinth, procedural Italian paving stones, inlaid
 * outdoor tatami mat, Palazzo del Turismo, The Wheel of Venice, Mediterranean pines,
 * minimalist streetlamps, and tactile ground ripple rings.
 */
export class JesoloDiorama {
  constructor() {
    this.group = new THREE.Group();
    this.disposables = [];

    this.palazzo = new PalazzoTurismo();
    this.wheel = new FerrisWheel();
    this.group.add(this.palazzo.group);
    this.group.add(this.wheel.group);

    this.buildPlinth();
    this.buildOutdoorTatami();
    this.buildMediterraneanTrees();
    this.buildStreetlamps();
    this.buildTactileRipples();
  }

  track(resource) {
    this.disposables.push(resource);
    return resource;
  }

  createPavingTexture() {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // Warm Venetian travertine base
    ctx.fillStyle = '#ece4d6';
    ctx.fillRect(0, 0, size, size);

    // Subtle stone tile grid with gentle tonal variation
    const cols = 16;
    const rows = 16;
    const tileW = size / cols;
    const tileH = size / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const shade = ((r * 13 + c * 7) % 9) - 4;
        const baseR = 236 + shade * 1.4;
        const baseG = 228 + shade * 1.3;
        const baseB = 214 + shade * 1.2;
        ctx.fillStyle = `rgb(${Math.round(baseR)}, ${Math.round(baseG)}, ${Math.round(baseB)})`;
        ctx.fillRect(c * tileW + 1, r * tileH + 1, tileW - 2, tileH - 2);
      }
    }

    // Subtle warm grout lines
    ctx.strokeStyle = 'rgba(155, 140, 118, 0.24)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i <= cols; i++) {
      ctx.beginPath();
      ctx.moveTo(i * tileW, 0);
      ctx.lineTo(i * tileW, size);
      ctx.stroke();
    }
    for (let j = 0; j <= rows; j++) {
      ctx.beginPath();
      ctx.moveTo(0, j * tileH);
      ctx.lineTo(size, j * tileH);
      ctx.stroke();
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(3, 2.5);
    texture.anisotropy = 4;
    return this.track(texture);
  }

  buildPlinth() {
    const pavingMap = this.createPavingTexture();

    const topMat = this.track(
      new THREE.MeshStandardMaterial({
        map: pavingMap,
        roughness: 0.86,
        metalness: 0.02,
      }),
    );
    const edgeMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xdccfb9,
        roughness: 0.8,
        metalness: 0.03,
      }),
    );
    const baseMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x38342f,
        roughness: 0.72,
        metalness: 0.08,
      }),
    );

    // Main Piazza Brescia top slab (walkable surface sits cleanly at y = 0)
    const topGeo = this.track(new THREE.BoxGeometry(14.0, 0.36, 11.6));
    const topSlab = new THREE.Mesh(topGeo, [
      edgeMat,
      edgeMat,
      topMat,
      edgeMat,
      edgeMat,
      edgeMat,
    ]);
    topSlab.position.y = -0.18;
    topSlab.receiveShadow = true;
    topSlab.castShadow = true;
    this.group.add(topSlab);
    this.groundMesh = topSlab;

    // Stepped dark walnut/slate architectural exhibition plinth underneath
    const lowerGeo = this.track(new THREE.BoxGeometry(13.4, 0.56, 11.0));
    const lowerPlinth = new THREE.Mesh(lowerGeo, baseMat);
    lowerPlinth.position.y = -0.64;
    lowerPlinth.castShadow = true;
    lowerPlinth.receiveShadow = true;
    this.group.add(lowerPlinth);

    // Subtle brass maquette trim strip between travertine and gallery base
    const trimGeo = this.track(new THREE.BoxGeometry(13.72, 0.045, 11.32));
    const trimMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xc99c52,
        roughness: 0.35,
        metalness: 0.7,
      }),
    );
    const trim = new THREE.Mesh(trimGeo, trimMat);
    trim.position.y = -0.37;
    this.group.add(trim);
  }

  buildOutdoorTatami() {
    // Minimalist outdoor competition tatami inlaid on Piazza Brescia front-center
    const tatamiGroup = new THREE.Group();
    tatamiGroup.position.set(-0.35, 0.012, 2.45);

    const outerMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x2b62b8,
        roughness: 0.78,
        metalness: 0.02,
      }),
    );
    const innerMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xddd4c4,
        roughness: 0.82,
        metalness: 0.02,
      }),
    );
    const redLineMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd43838,
        roughness: 0.72,
      }),
    );
    const blueLineMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x2463d8,
        roughness: 0.72,
      }),
    );

    // Outer subtle safety border
    const border = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(5.6, 0.02, 3.9)),
      outerMat,
    );
    border.receiveShadow = true;
    tatamiGroup.add(border);

    // Inner neutral competition mat
    const inner = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(4.85, 0.024, 3.15)),
      innerMat,
    );
    inner.receiveShadow = true;
    tatamiGroup.add(inner);

    // Official Aka (left) and Ao (right) starting marks
    const markGeo = this.track(new THREE.BoxGeometry(0.14, 0.028, 0.85));
    const akaMark = new THREE.Mesh(markGeo, redLineMat);
    akaMark.position.set(-0.72, 0.002, 0);
    akaMark.receiveShadow = true;
    tatamiGroup.add(akaMark);

    const aoMark = new THREE.Mesh(markGeo, blueLineMat);
    aoMark.position.set(0.72, 0.002, 0);
    aoMark.receiveShadow = true;
    tatamiGroup.add(aoMark);

    this.group.add(tatamiGroup);
  }

  buildMediterraneanTrees() {
    // Iconic Lido di Jesolo umbrella pines framing the diorama edges (outside walkways)
    const pineCoords = [
      { x: -6.15, z: -4.65, s: 1.15 },
      { x: -6.28, z: -3.15, s: 0.92 },
      { x: -6.18, z: 3.95, s: 1.05 },
      { x: -5.35, z: 4.92, s: 0.82 },
      { x: 6.1, z: -4.45, s: 1.08 },
      { x: 6.18, z: 3.65, s: 0.98 },
      { x: 5.25, z: 4.85, s: 0.85 },
      { x: 1.85, z: -4.95, s: 0.9 },
    ];

    const trunkGeo = this.track(new THREE.CylinderGeometry(0.055, 0.09, 1.05, 7));
    const trunkMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x7c5d46, roughness: 0.9 }),
    );
    const canopyGeo = this.track(new THREE.IcosahedronGeometry(0.56, 1));
    canopyGeo.scale(1.18, 0.52, 1.18);
    const canopyMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x4c6e49,
        roughness: 0.85,
        flatShading: true,
      }),
    );

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, pineCoords.length);
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, pineCoords.length);
    trunks.castShadow = true;
    canopies.castShadow = true;
    canopies.receiveShadow = true;

    const dummy = new THREE.Object3D();
    pineCoords.forEach((p, i) => {
      dummy.position.set(p.x, 0.52 * p.s, p.z);
      dummy.rotation.set(0, i * 1.1, 0);
      dummy.scale.setScalar(p.s);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, 1.12 * p.s, p.z);
      dummy.rotation.set(0, i * 1.7, 0);
      dummy.scale.setScalar(p.s);
      dummy.updateMatrix();
      canopies.setMatrixAt(i, dummy.matrix);
    });

    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    this.group.add(trunks, canopies);
  }

  buildStreetlamps() {
    const lampPositions = [
      [-4.9, 0.5],
      [1.35, 0.55],
      [5.4, 1.45],
      [-4.65, 4.35],
      [3.3, 4.45],
    ];

    const poleGeo = this.track(new THREE.CylinderGeometry(0.024, 0.032, 1.15, 6));
    const poleMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x3c424b,
        roughness: 0.45,
        metalness: 0.55,
      }),
    );
    const bulbGeo = this.track(new THREE.SphereGeometry(0.075, 10, 8));
    this.lampBulbMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xfff3d4,
        emissive: new THREE.Color(0xffc96b),
        emissiveIntensity: 0.65,
        roughness: 0.25,
      }),
    );

    const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampPositions.length);
    const bulbs = new THREE.InstancedMesh(bulbGeo, this.lampBulbMat, lampPositions.length);
    poles.castShadow = true;

    const dummy = new THREE.Object3D();
    lampPositions.forEach(([x, z], i) => {
      dummy.position.set(x, 0.575, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      poles.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 1.18, z);
      dummy.updateMatrix();
      bulbs.setMatrixAt(i, dummy.matrix);
    });

    poles.instanceMatrix.needsUpdate = true;
    bulbs.instanceMatrix.needsUpdate = true;
    this.group.add(poles, bulbs);
  }

  buildTactileRipples() {
    // Pool of expanding golden ripple rings for tap & Kiai feedback
    this.ripples = [];
    const ringGeo = this.track(new THREE.RingGeometry(0.76, 1.0, 48));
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
      mesh.position.y = 0.04;
      mesh.visible = false;
      this.group.add(mesh);
      this.ripples.push({ mesh, mat, age: 1, duration: 0.9, maxScale: 2.2 });
    }
    this.rippleCursor = 0;

    // Live magnet cursor ring shown while thumb-herding in Imán mode
    const magGeo = this.track(new THREE.RingGeometry(0.42, 0.56, 36));
    magGeo.rotateX(-Math.PI * 0.5);
    this.magnetRingMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0xebb962,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
      }),
    );
    this.magnetRing = new THREE.Mesh(magGeo, this.magnetRingMat);
    this.magnetRing.position.y = 0.045;
    this.magnetRing.visible = false;
    this.group.add(this.magnetRing);
  }

  spawnRipple(x, z, maxScale = 2.4, colorHex = 0xe8b55d) {
    const r = this.ripples[this.rippleCursor];
    this.rippleCursor = (this.rippleCursor + 1) % this.ripples.length;

    r.age = 0;
    r.duration = 0.95;
    r.maxScale = maxScale;
    r.mat.color.setHex(colorHex);
    r.mesh.position.set(x, 0.045, z);
    r.mesh.scale.setScalar(0.15);
    r.mesh.visible = true;
  }

  setMagnetIndicator(visible, x = 0, z = 0) {
    this.magnetRing.visible = visible;
    if (visible) {
      this.magnetRing.position.set(x, 0.045, z);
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
      const pulse = 1 + Math.sin(elapsed * 7) * 0.09;
      this.magnetRing.scale.setScalar(pulse);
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
