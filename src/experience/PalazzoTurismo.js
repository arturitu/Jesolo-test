import * as THREE from 'three';
import { createArenaFloorTexture } from './TextureFactory.js';

/**
 * Clean, gameplay-first pastel pavilion built strictly from the 4 requested elements:
 * 1. Entrada en rampa acabando en una entrada real al pabellón (ramp -> landing -> recessed portal & canopy)
 * 2. Nave frontal (wide flat-roofed front hall)
 * 3. Cuadrado grande detrás con gradas cerradas a 3 caras (wider, bigger side stands on left & right + back stand)
 * 4. Nave a la derecha minimalista (clean, low-detail side hall volume)
 */
export class PalazzoTurismo {
  constructor() {
    this.group = new THREE.Group();
    this.group.position.set(0.2, 0, -0.8);
    this.disposables = [];

    this.initMaterials();
    this.buildEntranceRampAndPortal();
    this.buildFrontHall();
    this.buildCentralSquareAndBigStands();
    this.buildMinimalRightHall();
  }

  track(resource) {
    this.disposables.push(resource);
    return resource;
  }

  initMaterials() {
    const arenaTex = this.track(createArenaFloorTexture());

    this.terracottaMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xdfa386,
        roughness: 0.9,
        metalness: 0.0,
      }),
    );

    this.terracottaShadeMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xc98b6d,
        roughness: 0.92,
        metalness: 0.0,
      }),
    );

    this.creamMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xf2ebe0,
        roughness: 0.86,
        metalness: 0.0,
      }),
    );

    this.stoneMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xeae2d5,
        roughness: 0.88,
        metalness: 0.0,
      }),
    );

    this.slateRoofMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x6b737f,
        roughness: 0.92,
        metalness: 0.02,
      }),
    );

    this.arenaFloorMat = this.track(
      new THREE.MeshStandardMaterial({
        map: arenaTex,
        roughness: 0.92,
        metalness: 0.02,
      }),
    );

    this.standStepMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xe9dfd2,
        roughness: 0.88,
        metalness: 0.0,
      }),
    );

    this.portalGlassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x263b4a,
        emissive: 0x122634,
        emissiveIntensity: 0.35,
        roughness: 0.25,
        metalness: 0.3,
      }),
    );
  }

  /**
   * 1. Entrada en rampa acabando en una entrada clara al pabellón:
   * - Smooth ramp climbing from plaza (lz = 5.8, y = 0) up to entrance landing (lz = 3.6, y = 0.62)
   * - Flat landing platform directly outside the pavilion's recessed glass entrance portal & canopy (lz = 3.0..3.6)
   */
  buildEntranceRampAndPortal() {
    // Flat threshold landing right outside the entrance doors (y = 0.62)
    const landing = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.8, 0.62, 0.65)),
      this.stoneMat,
    );
    landing.position.set(-0.6, 0.31, 3.32);
    landing.castShadow = true;
    landing.receiveShadow = true;
    this.group.add(landing);

    // Wide walkable ramp climbing from lz = 5.8 (y = 0) to lz = 3.64 (y = 0.62)
    const rampShape = new THREE.Shape();
    rampShape.moveTo(0, 0);
    rampShape.lineTo(2.16, 0);
    rampShape.lineTo(0, 0.62);
    rampShape.closePath();

    const rampGeo = this.track(
      new THREE.ExtrudeGeometry(rampShape, {
        depth: 2.8,
        bevelEnabled: false,
      }),
    );
    rampGeo.rotateY(-Math.PI * 0.5);
    const ramp = new THREE.Mesh(rampGeo, this.stoneMat);
    ramp.position.set(0.8, 0, 3.64);
    ramp.castShadow = true;
    ramp.receiveShadow = true;
    this.group.add(ramp);

    // Subtle cream side curbs framing the ramp & landing
    const curbGeo = this.track(new THREE.BoxGeometry(0.14, 0.1, 0.68));
    for (const cx of [-2.02, 0.82]) {
      const topCurb = new THREE.Mesh(curbGeo, this.creamMat);
      topCurb.position.set(cx, 0.67, 3.32);
      this.group.add(topCurb);
    }

    // === Clear Pavilion Entrance Portal right at the top of the ramp ===
    // Cream architectural portico frame surrounding the entrance opening
    const frameLeft = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.18, 0.78, 0.24)),
      this.creamMat,
    );
    frameLeft.position.set(-1.58, 1.0, 3.04);
    frameLeft.castShadow = true;
    this.group.add(frameLeft);

    const frameRight = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.18, 0.78, 0.24)),
      this.creamMat,
    );
    frameRight.position.set(0.38, 1.0, 3.04);
    frameRight.castShadow = true;
    this.group.add(frameRight);

    // Recessed dark glass double entrance doors
    const portalDoors = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(1.78, 0.72, 0.1)),
      this.portalGlassMat,
    );
    portalDoors.position.set(-0.6, 0.98, 2.98);
    this.group.add(portalDoors);

    // Center door mullion
    const doorMullion = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.06, 0.72, 0.14)),
      this.creamMat,
    );
    doorMullion.position.set(-0.6, 0.98, 2.99);
    this.group.add(doorMullion);

    // Sleek cantilevered entrance canopy crowning the doorway
    const canopy = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.38, 0.12, 0.76)),
      this.creamMat,
    );
    canopy.position.set(-0.6, 1.44, 3.26);
    canopy.castShadow = true;
    canopy.receiveShadow = true;
    this.group.add(canopy);

    // === Connecting Ramp from the right side of the entrance landing (lx=0.8, y=0.62) up to the Right Hall (lx=4.76, y=1.45) ===
    const sideRampShape = new THREE.Shape();
    sideRampShape.moveTo(0, 0);
    sideRampShape.lineTo(3.96, 0);
    sideRampShape.lineTo(3.96, 1.45);
    sideRampShape.lineTo(0, 0.62);
    sideRampShape.closePath();

    const sideRampGeo = this.track(
      new THREE.ExtrudeGeometry(sideRampShape, {
        depth: 0.88,
        bevelEnabled: false,
      }),
    );
    const sideRamp = new THREE.Mesh(sideRampGeo, this.stoneMat);
    // Extrude spans +Z [0..0.88] -> placed at lz = 3.0..3.88, lx = 0.8..4.76
    sideRamp.position.set(0.8, 0, 3.0);
    sideRamp.castShadow = true;
    sideRamp.receiveShadow = true;
    this.group.add(sideRamp);

    // Subtle cream front curb along the left-to-right connecting ramp
    const sideCurbShape = new THREE.Shape();
    sideCurbShape.moveTo(0, 0.62);
    sideCurbShape.lineTo(3.96, 1.45);
    sideCurbShape.lineTo(3.96, 1.53);
    sideCurbShape.lineTo(0, 0.7);
    sideCurbShape.closePath();
    const sideCurbGeo = this.track(
      new THREE.ExtrudeGeometry(sideCurbShape, {
        depth: 0.1,
        bevelEnabled: false,
      }),
    );
    const sideCurb = new THREE.Mesh(sideCurbGeo, this.creamMat);
    sideCurb.position.set(0.8, 0, 3.8);
    sideCurb.castShadow = true;
    this.group.add(sideCurb);
  }

  /**
   * 2. Nave frontal: wide, clean flat-roofed front hall (lx: -3.4..3.4, lz: 1.0..3.0, y_top = 1.42)
   * framing the entrance portal cleanly.
   */
  buildFrontHall() {
    const body = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(6.8, 1.38, 2.0)),
      this.terracottaMat,
    );
    body.position.set(0, 0.69, 2.0);
    body.castShadow = true;
    body.receiveShadow = true;
    this.group.add(body);

    const roof = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(6.9, 0.06, 2.08)),
      this.slateRoofMat,
    );
    roof.position.set(0, 1.4, 2.0);
    roof.receiveShadow = true;
    this.group.add(roof);
  }

  /**
   * 3. Cuadrado grande detrás con gradas cerradas a 3 caras (gradas laterales MÁS GRANDES):
   * - Big central square arena at y = 1.65 (lx: -2.2..2.2, lz: -2.8..1.0)
   * - Larger, wider 5-tier stepped stands on LEFT (-X: -2.2..-4.6) & RIGHT (+X: +2.2..+4.6),
   *   plus matching 5-tier BACK stand (-Z: -2.8..-4.7) rising up to y = 2.85!
   * - Cleanly enclosed on all 3 outer faces by solid warm terracotta walls!
   */
  buildCentralSquareAndBigStands() {
    // Solid main base block supporting the central square & expanded 3-sided stands
    const base = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(9.2, 1.65, 5.7)),
      this.terracottaMat,
    );
    base.position.set(0, 0.825, -1.85);
    base.castShadow = true;
    base.receiveShadow = true;
    this.group.add(base);

    // Big central square arena floor (4.4 x 3.8 at y = 1.66)
    const arenaFloor = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(4.36, 3.76)),
      this.arenaFloorMat,
    );
    arenaFloor.rotation.x = -Math.PI * 0.5;
    arenaFloor.position.set(0, 1.655, -0.9);
    arenaFloor.receiveShadow = true;
    this.group.add(arenaFloor);

    // 5 bigger, bolder stepped tiers on Left (-X), Right (+X), and Back (-Z)!
    const tiers = 5;
    const sideTierW = 0.48; // 5 * 0.48 = 2.40 wide side stands!
    const backTierD = 0.38; // 5 * 0.38 = 1.90 deep back stand
    const tierH = 0.24;     // 5 * 0.24 = 1.20 rise (y = 1.65 -> 2.85)

    for (let t = 0; t < tiers; t++) {
      const h = (t + 1) * tierH;
      const yCenter = 1.65 + h * 0.5;
      const mat = t % 2 === 0 ? this.standStepMat : this.creamMat;

      // Left BIG stand tier (-X: -2.2 outward to -4.6)
      const lx = -2.2 - (t + 0.5) * sideTierW;
      const sideLen = 3.8 + (t + 1) * backTierD;
      const sideZCenter = 1.0 - sideLen * 0.5;
      const leftStep = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(sideTierW + 0.01, h, sideLen)),
        mat,
      );
      leftStep.position.set(lx, yCenter, sideZCenter);
      leftStep.castShadow = true;
      leftStep.receiveShadow = true;
      this.group.add(leftStep);

      // Right BIG stand tier (+X: +2.2 outward to +4.6)
      const rx = 2.2 + (t + 0.5) * sideTierW;
      const rightStep = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(sideTierW + 0.01, h, sideLen)),
        mat,
      );
      rightStep.position.set(rx, yCenter, sideZCenter);
      rightStep.castShadow = true;
      rightStep.receiveShadow = true;
      this.group.add(rightStep);

      // Back stand tier (-Z: -2.8 backward to -4.7)
      const bz = -2.8 - (t + 0.5) * backTierD;
      const backW = 4.4 + (t + 1) * sideTierW * 2;
      const backStep = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(backW, h, backTierD + 0.01)),
        mat,
      );
      backStep.position.set(0, yCenter, bz);
      backStep.castShadow = true;
      backStep.receiveShadow = true;
      this.group.add(backStep);
    }

    // Solid warm terracotta outer enclosure walls closing the 3 outer faces of the stands!
    const wallH = tiers * tierH + 0.14;
    const wallY = 1.65 + wallH * 0.5;

    const leftWall = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.2, wallH, 5.88)),
      this.terracottaShadeMat,
    );
    leftWall.position.set(-4.66, wallY, -1.85);
    leftWall.castShadow = true;
    leftWall.receiveShadow = true;
    this.group.add(leftWall);

    const rightWall = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.2, wallH, 5.88)),
      this.terracottaShadeMat,
    );
    rightWall.position.set(4.66, wallY, -1.85);
    rightWall.castShadow = true;
    rightWall.receiveShadow = true;
    this.group.add(rightWall);

    const backWall = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(9.52, wallH, 0.2)),
      this.terracottaShadeMat,
    );
    backWall.position.set(0, wallY, -4.74);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    this.group.add(backWall);

    // Clean cream coping trim crowning the 3-sided enclosure
    const copingY = 1.65 + wallH + 0.03;
    const leftCap = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.26, 0.06, 5.96)),
      this.creamMat,
    );
    leftCap.position.set(-4.66, copingY, -1.85);
    this.group.add(leftCap);

    const rightCap = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.26, 0.06, 5.96)),
      this.creamMat,
    );
    rightCap.position.set(4.66, copingY, -1.85);
    this.group.add(rightCap);

    const backCap = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(9.58, 0.06, 0.26)),
      this.creamMat,
    );
    backCap.position.set(0, copingY, -4.74);
    this.group.add(backCap);
  }

  /**
   * 4. Nave a la derecha con menos detalle:
   * Ultra-clean minimalist architectural volume flush beside the expanded right stand
   * (lx: 4.76..7.16, lz: -2.6..3.0, y_top = 1.48) — zero pilasters or noisy windows!
   */
  buildMinimalRightHall() {
    const body = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.4, 1.42, 5.6)),
      this.terracottaMat,
    );
    body.position.set(5.96, 0.71, 0.2);
    body.castShadow = true;
    body.receiveShadow = true;
    this.group.add(body);

    const roofCap = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.48, 0.08, 5.68)),
      this.creamMat,
    );
    roofCap.position.set(5.96, 1.45, 0.2);
    roofCap.castShadow = true;
    roofCap.receiveShadow = true;
    this.group.add(roofCap);
  }

  setNightFactor() {}

  dispose() {
    for (const res of this.disposables) {
      res.dispose?.();
    }
    this.disposables.length = 0;
  }
}
