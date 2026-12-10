import * as THREE from 'three';
import {
  createArenaFloorTexture,
  createConcentricSquareRoofTexture,
  createSlateRoofTexture,
  createStandsTexture,
  createTerracottaPlasterTexture,
  createTravertineRampTexture,
} from './TextureFactory.js';

/**
 * Clean, gameplay-first pastel pavilion with rich tactile textures and generous walkable minimums:
 * 1. Entrada en rampa -> amplio rellano (1.0m) -> entrada real al pabellón (puertas + marquesina)
 * 2. Nave frontal (detrás de la entrada)
 * 3. Nave plana con cuadrados concéntricos entre la entrada y la nave derecha (al mismo nivel del rellano!)
 *    + rampa lateral bajando de izquierda a derecha hacia la plaza derecha
 * 4. Cuadrado grande detrás con gradas cerradas a 3 caras (3 terrazas anchas jugables)
 * 5. Nave a la derecha minimalista
 */
export class PalazzoTurismo {
  constructor() {
    this.group = new THREE.Group();
    this.group.position.set(0.2, 0, -0.8);
    this.disposables = [];

    this.initMaterials();
    this.buildEntranceRampAndPortal();
    this.buildFrontHall();
    this.buildConcentricSquareHallAndSideRamp();
    this.buildCentralSquareAndPlayableStands();
    this.buildMinimalRightHall();
  }

  track(resource) {
    this.disposables.push(resource);
    return resource;
  }

  initMaterials() {
    const arenaTex = this.track(createArenaFloorTexture());
    const concentricTex = this.track(createConcentricSquareRoofTexture());
    const terracottaTex = this.track(createTerracottaPlasterTexture());
    const travertineTex = this.track(createTravertineRampTexture());
    const slateTex = this.track(createSlateRoofTexture());
    const standsTex = this.track(createStandsTexture());

    this.terracottaMat = this.track(
      new THREE.MeshStandardMaterial({
        map: terracottaTex,
        color: 0xffffff,
        roughness: 0.9,
        metalness: 0.0,
      }),
    );

    this.terracottaShadeMat = this.track(
      new THREE.MeshStandardMaterial({
        map: terracottaTex,
        color: 0xead5ca,
        roughness: 0.92,
        metalness: 0.0,
      }),
    );

    this.creamMat = this.track(
      new THREE.MeshStandardMaterial({
        map: standsTex,
        color: 0xfffcf7,
        roughness: 0.86,
        metalness: 0.0,
      }),
    );

    this.stoneMat = this.track(
      new THREE.MeshStandardMaterial({
        map: travertineTex,
        color: 0xffffff,
        roughness: 0.88,
        metalness: 0.0,
      }),
    );

    this.slateRoofMat = this.track(
      new THREE.MeshStandardMaterial({
        map: slateTex,
        color: 0xffffff,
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

    this.concentricRoofMat = this.track(
      new THREE.MeshStandardMaterial({
        map: concentricTex,
        roughness: 0.88,
        metalness: 0.0,
      }),
    );

    this.standStepMat = this.track(
      new THREE.MeshStandardMaterial({
        map: standsTex,
        color: 0xf4ece2,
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
   * 1. Entrada en rampa + rellano amplio (2.8 x 1.0 a y = 0.62) + puerta de entrada al pabellón
   */
  buildEntranceRampAndPortal() {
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
  }

  /**
   * 2. Nave frontal: clean flat-roofed front hall directly behind the entrance portal
   * (lx: -3.4..0.8, lz: 1.0..3.0, y_top = 1.43)
   */
  buildFrontHall() {
    const body = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(4.2, 1.38, 2.0)),
      this.terracottaMat,
    );
    body.position.set(-1.3, 0.69, 2.0);
    body.castShadow = true;
    body.receiveShadow = true;
    this.group.add(body);

    const roof = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(4.28, 0.06, 2.08)),
      this.slateRoofMat,
    );
    roof.position.set(-1.3, 1.4, 2.0);
    roof.receiveShadow = true;
    this.group.add(roof);
  }

  /**
   * 3. Nave intermedia con tejado plano de cuadrados concéntricos (entre la entrada y la nave derecha!)
   * - Flush with the entrance landing at y = 0.62 (lx: 0.8..4.76, lz: 1.0..4.0) so karatekas walk seamlessly across!
   * - Descending lateral ramp on its right flank (lx: 4.76..6.4, lz: 2.6..4.0) going from y = 0.62 down to y = 0.0!
   */
  buildConcentricSquareHallAndSideRamp() {
    const hallBody = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(3.96, 0.62, 3.0)),
      this.terracottaMat,
    );
    hallBody.position.set(2.78, 0.31, 2.5);
    hallBody.castShadow = true;
    hallBody.receiveShadow = true;
    this.group.add(hallBody);

    const roofTop = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(3.76, 2.8)),
      this.concentricRoofMat,
    );
    roofTop.rotation.x = -Math.PI * 0.5;
    roofTop.position.set(2.78, 0.625, 2.5);
    roofTop.receiveShadow = true;
    this.group.add(roofTop);

    // Subtle cream trim framing the front edge of the concentric-square hall
    const frontRim = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(3.98, 0.08, 0.12)),
      this.creamMat,
    );
    frontRim.position.set(2.78, 0.65, 3.96);
    this.group.add(frontRim);

    // Lateral ramp DESCENDING left-to-right from the concentric hall (lx=4.76, y=0.62) down to ground (lx=6.4, y=0.0)
    const sideRampShape = new THREE.Shape();
    sideRampShape.moveTo(0, 0);
    sideRampShape.lineTo(1.64, 0);
    sideRampShape.lineTo(0, 0.62);
    sideRampShape.closePath();

    const sideRampGeo = this.track(
      new THREE.ExtrudeGeometry(sideRampShape, {
        depth: 1.4,
        bevelEnabled: false,
      }),
    );
    const sideRamp = new THREE.Mesh(sideRampGeo, this.stoneMat);
    sideRamp.position.set(4.76, 0, 2.6);
    sideRamp.castShadow = true;
    sideRamp.receiveShadow = true;
    this.group.add(sideRamp);
  }

  /**
   * 4. Cuadrado grande detrás con gradas cerradas a 3 caras (3 terrazas anchas jugables)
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

    const tiers = 3;
    const sideTierW = 0.82;
    const backTierD = 0.72;
    const tierH = 0.34;

    for (let t = 0; t < tiers; t++) {
      const h = (t + 1) * tierH;
      const yCenter = 1.65 + h * 0.5;
      const mat = t % 2 === 0 ? this.standStepMat : this.creamMat;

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

      const rx = 2.2 + (t + 0.5) * sideTierW;
      const rightStep = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(sideTierW + 0.01, h, sideLen)),
        mat,
      );
      rightStep.position.set(rx, yCenter, sideZCenter);
      rightStep.castShadow = true;
      rightStep.receiveShadow = true;
      this.group.add(rightStep);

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
   * 5. Nave a la derecha minimalista (lx: 4.82..7.22, lz: -2.6..2.5, y_top = 1.49)
   * Stops cleanly at lz = 2.5 to leave room for the descending lateral ramp at lz = 2.6..4.0!
   */
  buildMinimalRightHall() {
    const body = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.4, 1.42, 5.1)),
      this.terracottaMat,
    );
    body.position.set(6.02, 0.71, -0.05);
    body.castShadow = true;
    body.receiveShadow = true;
    this.group.add(body);

    const roofCap = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.48, 0.08, 5.18)),
      this.creamMat,
    );
    roofCap.position.set(6.02, 1.45, -0.05);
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
