import * as THREE from 'three';
import { createArenaFloorTexture } from './TextureFactory.js';

/**
 * Clean, gameplay-first pastel pavilion with generous walkable minimums:
 * 1. Entrada en rampa -> amplio rellano (1.0m deep) -> entrada real al pabellón (puertas + marquesina)
 * 2. Rampa lateral derecha: BAJA suavemente de izquierda (y=0.62) a derecha (y=0.0) hacia la nave derecha
 * 3. Nave frontal amplia (techo plano limpio)
 * 4. Cuadrado grande detrás con gradas cerradas a 3 caras (3 amplias terrazas de grada >= 0.82m de ancho para combates cómodos)
 * 5. Nave a la derecha minimalista (volumen limpio sin ruido)
 */
export class PalazzoTurismo {
  constructor() {
    this.group = new THREE.Group();
    this.group.position.set(0.2, 0, -0.8);
    this.disposables = [];

    this.initMaterials();
    this.buildEntranceRampAndPortal();
    this.buildFrontHall();
    this.buildCentralSquareAndPlayableStands();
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
   * 1. Entrada en rampa + rellano amplio + puerta de entrada + rampa lateral DESCENDENTE izda -> dcha:
   * - Generous flat threshold landing (2.8 x 1.0 at y = 0.62, lz = 3.0..4.0)
   * - Wide front ramp climbing from plaza (lz = 6.1, y = 0) up to landing (lz = 4.0, y = 0.62)
   * - Lateral ramp on the right side of the landing DESCENDING left-to-right from (lx = 0.8, y = 0.62)
   *   down to ground level (lx = 4.6, y = 0.0) right in front of the right hall!
   */
  buildEntranceRampAndPortal() {
    // Generous flat landing directly outside the entrance doors (y = 0.62, lz = 3.0..4.0)
    const landing = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.8, 0.62, 1.0)),
      this.stoneMat,
    );
    landing.position.set(-0.6, 0.31, 3.5);
    landing.castShadow = true;
    landing.receiveShadow = true;
    this.group.add(landing);

    // Wide front entrance ramp climbing from plaza (lz = 6.1, y = 0) to landing (lz = 4.0, y = 0.62)
    const rampShape = new THREE.Shape();
    rampShape.moveTo(0, 0);
    rampShape.lineTo(2.1, 0);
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
    ramp.position.set(0.8, 0, 4.0);
    ramp.castShadow = true;
    ramp.receiveShadow = true;
    this.group.add(ramp);

    // Left-edge subtle curb on the landing
    const leftCurb = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.14, 0.1, 1.02)),
      this.creamMat,
    );
    leftCurb.position.set(-2.02, 0.67, 3.5);
    this.group.add(leftCurb);

    // === Clear Pavilion Entrance Portal right at the top of the ramp ===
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

    const portalDoors = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(1.78, 0.72, 0.1)),
      this.portalGlassMat,
    );
    portalDoors.position.set(-0.6, 0.98, 2.98);
    this.group.add(portalDoors);

    const doorMullion = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.06, 0.72, 0.14)),
      this.creamMat,
    );
    doorMullion.position.set(-0.6, 0.98, 2.99);
    this.group.add(doorMullion);

    const canopy = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.38, 0.12, 0.82)),
      this.creamMat,
    );
    canopy.position.set(-0.6, 1.44, 3.3);
    canopy.castShadow = true;
    canopy.receiveShadow = true;
    this.group.add(canopy);

    // === Lateral Ramp DESCENDING from Left (lx=0.8, y=0.62) to Right (lx=4.6, y=0.0) toward the Right Hall ===
    const sideRampShape = new THREE.Shape();
    sideRampShape.moveTo(0, 0);
    sideRampShape.lineTo(3.8, 0);
    sideRampShape.lineTo(0, 0.62);
    sideRampShape.closePath();

    const sideRampGeo = this.track(
      new THREE.ExtrudeGeometry(sideRampShape, {
        depth: 1.0,
        bevelEnabled: false,
      }),
    );
    const sideRamp = new THREE.Mesh(sideRampGeo, this.stoneMat);
    // Extrude spans +Z [0..1.0] -> placed at lz = 3.0..4.0, lx = 0.8..4.6, descending y = 0.62 -> 0.0!
    sideRamp.position.set(0.8, 0, 3.0);
    sideRamp.castShadow = true;
    sideRamp.receiveShadow = true;
    this.group.add(sideRamp);

    // Subtle cream front curb descending along the lateral ramp
    const sideCurbShape = new THREE.Shape();
    sideCurbShape.moveTo(0, 0.62);
    sideCurbShape.lineTo(3.8, 0.0);
    sideCurbShape.lineTo(3.8, 0.08);
    sideCurbShape.lineTo(0, 0.7);
    sideCurbShape.closePath();
    const sideCurbGeo = this.track(
      new THREE.ExtrudeGeometry(sideCurbShape, {
        depth: 0.1,
        bevelEnabled: false,
      }),
    );
    const sideCurb = new THREE.Mesh(sideCurbGeo, this.creamMat);
    sideCurb.position.set(0.8, 0, 3.92);
    sideCurb.castShadow = true;
    this.group.add(sideCurb);
  }

  /**
   * 2. Nave frontal: wide, clean flat-roofed front hall (lx: -3.4..3.4, lz: 1.0..3.0, y_top = 1.43)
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
   * 3. Cuadrado grande detrás con gradas cerradas a 3 caras:
   * - Big central square arena at y = 1.66 (4.4 x 3.8)
   * - 3 WIDE playable stepped stand terraces (0.82m wide each on Left/Right, 0.72m deep on Back)
   *   so karatekas have generous minimum space to stand, duel & be dropped comfortably!
   */
  buildCentralSquareAndPlayableStands() {
    const base = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(9.32, 1.65, 5.96)),
      this.terracottaMat,
    );
    base.position.set(0, 0.825, -1.98);
    base.castShadow = true;
    base.receiveShadow = true;
    this.group.add(base);

    const arenaFloor = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(4.36, 3.76)),
      this.arenaFloorMat,
    );
    arenaFloor.rotation.x = -Math.PI * 0.5;
    arenaFloor.position.set(0, 1.655, -0.9);
    arenaFloor.receiveShadow = true;
    this.group.add(arenaFloor);

    // 3 generous playable stand terraces (wide enough for clean 1v1 duels & fingertip drops!)
    const tiers = 3;
    const sideTierW = 0.82; // 3 * 0.82 = 2.46 wide side stands!
    const backTierD = 0.72; // 3 * 0.72 = 2.16 deep back stand!
    const tierH = 0.34;     // 3 * 0.34 = 1.02 rise (y = 1.65 -> 2.67)

    for (let t = 0; t < tiers; t++) {
      const h = (t + 1) * tierH;
      const yCenter = 1.65 + h * 0.5;
      const mat = t % 2 === 0 ? this.standStepMat : this.creamMat;

      // Left wide stand terrace (-X: -2.2 outward to -4.66)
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

      // Right wide stand terrace (+X: +2.2 outward to +4.66)
      const rx = 2.2 + (t + 0.5) * sideTierW;
      const rightStep = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(sideTierW + 0.01, h, sideLen)),
        mat,
      );
      rightStep.position.set(rx, yCenter, sideZCenter);
      rightStep.castShadow = true;
      rightStep.receiveShadow = true;
      this.group.add(rightStep);

      // Back wide stand terrace (-Z: -2.8 backward to -4.96)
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
      this.track(new THREE.BoxGeometry(0.2, wallH, 6.14)),
      this.terracottaShadeMat,
    );
    leftWall.position.set(-4.72, wallY, -1.98);
    leftWall.castShadow = true;
    leftWall.receiveShadow = true;
    this.group.add(leftWall);

    const rightWall = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.2, wallH, 6.14)),
      this.terracottaShadeMat,
    );
    rightWall.position.set(4.72, wallY, -1.98);
    rightWall.castShadow = true;
    rightWall.receiveShadow = true;
    this.group.add(rightWall);

    const backWall = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(9.64, wallH, 0.2)),
      this.terracottaShadeMat,
    );
    backWall.position.set(0, wallY, -5.0);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    this.group.add(backWall);

    // Clean cream coping trim crowning the 3-sided enclosure
    const copingY = 1.65 + wallH + 0.03;
    const leftCap = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.26, 0.06, 6.22)),
      this.creamMat,
    );
    leftCap.position.set(-4.72, copingY, -1.98);
    this.group.add(leftCap);

    const rightCap = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.26, 0.06, 6.22)),
      this.creamMat,
    );
    rightCap.position.set(4.72, copingY, -1.98);
    this.group.add(rightCap);

    const backCap = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(9.7, 0.06, 0.26)),
      this.creamMat,
    );
    backCap.position.set(0, copingY, -5.0);
    this.group.add(backCap);
  }

  /**
   * 4. Nave a la derecha minimalista (lx: 4.82..7.22, lz: -2.6..3.0, y_top = 1.49)
   */
  buildMinimalRightHall() {
    const body = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.4, 1.42, 5.6)),
      this.terracottaMat,
    );
    body.position.set(6.02, 0.71, 0.2);
    body.castShadow = true;
    body.receiveShadow = true;
    this.group.add(body);

    const roofCap = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.48, 0.08, 5.68)),
      this.creamMat,
    );
    roofCap.position.set(6.02, 1.45, 0.2);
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
