import * as THREE from 'three';
import { createArenaFloorTexture } from './TextureFactory.js';

/**
 * Clean, gameplay-first pastel pavilion built strictly from the 4 architectural parts requested:
 * 1. Entrada en rampa (wide gentle front entrance ramp climbing cleanly to the front hall)
 * 2. Nave frontal (wide flat-roofed front hall directly behind the ramp)
 * 3. Cuadrado grande detrás con gradas cerradas a 3 caras (big central square + 3-sided stepped stands: left, back, right)
 * 4. Nave a la derecha (clean architectural side hall on the right flank)
 * Styled in simple matte pastel tones matching 1796857632784.jpg (warm terracotta, cream, slate gray, soft glass).
 */
export class PalazzoTurismo {
  constructor() {
    this.group = new THREE.Group();
    this.group.position.set(0.4, 0, -0.8);
    this.disposables = [];

    this.initMaterials();
    this.buildEntranceRamp();
    this.buildFrontHall();
    this.buildCentralSquareAndThreeStands();
    this.buildRightHall();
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

    this.glassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x527a92,
        roughness: 0.28,
        metalness: 0.22,
      }),
    );
  }

  /**
   * 1. Entrada en rampa: wide, smooth walkable ramp climbing from plaza (z=5.4, y=0)
   * directly up onto the front hall deck (z=3.0, y=0.95).
   */
  buildEntranceRamp() {
    const rampShape = new THREE.Shape();
    rampShape.moveTo(0, 0);
    rampShape.lineTo(2.4, 0);
    rampShape.lineTo(0, 0.95);
    rampShape.closePath();

    const rampGeo = this.track(
      new THREE.ExtrudeGeometry(rampShape, {
        depth: 2.8,
        bevelEnabled: false,
      }),
    );
    // rotateY(-PI/2): local x (0..2.4) -> +Z (3.0..5.4), depth (0..2.8) -> -X (-2.0..0.8)
    rampGeo.rotateY(-Math.PI * 0.5);
    const ramp = new THREE.Mesh(rampGeo, this.stoneMat);
    ramp.position.set(0.8, 0, 3.0);
    ramp.castShadow = true;
    ramp.receiveShadow = true;
    this.group.add(ramp);

    // Subtle cream side curbs framing the ramp cleanly
    const curbShape = new THREE.Shape();
    curbShape.moveTo(0, 0);
    curbShape.lineTo(2.42, 0);
    curbShape.lineTo(2.42, 0.1);
    curbShape.lineTo(0, 1.04);
    curbShape.closePath();

    const curbGeo = this.track(
      new THREE.ExtrudeGeometry(curbShape, {
        depth: 0.14,
        bevelEnabled: false,
      }),
    );
    curbGeo.rotateY(-Math.PI * 0.5);

    for (const cx of [-1.98, 0.92]) {
      const curb = new THREE.Mesh(curbGeo, this.creamMat);
      curb.position.set(cx, 0, 3.0);
      curb.castShadow = true;
      curb.receiveShadow = true;
      this.group.add(curb);
    }
  }

  /**
   * 2. Nave frontal: wide, clean flat-roofed hall sitting right behind the ramp
   * (lx: -3.1..3.1, lz: 1.0..3.0, y_top = 0.95).
   */
  buildFrontHall() {
    const body = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(6.2, 0.92, 2.0)),
      this.terracottaMat,
    );
    body.position.set(0, 0.46, 2.0);
    body.castShadow = true;
    body.receiveShadow = true;
    this.group.add(body);

    const roof = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(6.3, 0.06, 2.08)),
      this.slateRoofMat,
    );
    roof.position.set(0, 0.93, 2.0);
    roof.receiveShadow = true;
    this.group.add(roof);

    // Clean minimal horizontal glass strip along the front facade beside the ramp
    const rightGlass = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(1.7, 0.38, 0.06)),
      this.glassMat,
    );
    rightGlass.position.set(1.95, 0.48, 3.01);
    this.group.add(rightGlass);

    const leftGlass = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.75, 0.38, 0.06)),
      this.glassMat,
    );
    leftGlass.position.set(-2.52, 0.48, 3.01);
    this.group.add(leftGlass);
  }

  /**
   * 3. Cuadrado grande detrás con gradas cerradas a 3 caras:
   * - Big central square arena at y = 1.65 (lx: -2.2..2.2, lz: -2.8..1.0)
   * - Stepped 4-tier stadium stands rising outward on LEFT (-X), BACK (-Z), and RIGHT (+X) up to y = 2.45
   * - Cleanly enclosed on all 3 outer faces by solid warm terracotta walls!
   */
  buildCentralSquareAndThreeStands() {
    // Solid main base block supporting the central square & 3 stands
    const base = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(7.4, 1.65, 5.2)),
      this.terracottaMat,
    );
    base.position.set(0, 0.825, -1.6);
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

    // 4 clean stepped stand tiers wrapping LEFT, BACK, and RIGHT around the central square
    const tiers = 4;
    const tierW = 0.375;
    const tierH = 0.2;

    for (let t = 0; t < tiers; t++) {
      const h = (t + 1) * tierH;
      const yCenter = 1.65 + h * 0.5;
      const mat = t % 2 === 0 ? this.standStepMat : this.creamMat;

      // Left stand tier (-X: from -2.2 outward to -3.7)
      const lx = -2.2 - (t + 0.5) * tierW;
      const sideLen = 3.8 + (t + 1) * tierW;
      const sideZCenter = 1.0 - sideLen * 0.5;
      const leftStep = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(tierW + 0.01, h, sideLen)),
        mat,
      );
      leftStep.position.set(lx, yCenter, sideZCenter);
      leftStep.castShadow = true;
      leftStep.receiveShadow = true;
      this.group.add(leftStep);

      // Right stand tier (+X: from +2.2 outward to +3.7)
      const rx = 2.2 + (t + 0.5) * tierW;
      const rightStep = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(tierW + 0.01, h, sideLen)),
        mat,
      );
      rightStep.position.set(rx, yCenter, sideZCenter);
      rightStep.castShadow = true;
      rightStep.receiveShadow = true;
      this.group.add(rightStep);

      // Back stand tier (-Z: from -2.8 backward to -4.3)
      const bz = -2.8 - (t + 0.5) * tierW;
      const backW = 4.4 + (t + 1) * tierW * 2;
      const backStep = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(backW, h, tierW + 0.01)),
        mat,
      );
      backStep.position.set(0, yCenter, bz);
      backStep.castShadow = true;
      backStep.receiveShadow = true;
      this.group.add(backStep);
    }

    // Clean warm terracotta outer enclosure walls closing the 3 outer faces of the stands!
    const wallH = tiers * tierH + 0.14; // y = 1.65 .. 2.59
    const wallY = 1.65 + wallH * 0.5;

    // Left outer enclosure wall
    const leftWall = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.18, wallH, 5.4)),
      this.terracottaShadeMat,
    );
    leftWall.position.set(-3.75, wallY, -1.62);
    leftWall.castShadow = true;
    leftWall.receiveShadow = true;
    this.group.add(leftWall);

    // Right outer enclosure wall
    const rightWall = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.18, wallH, 5.4)),
      this.terracottaShadeMat,
    );
    rightWall.position.set(3.75, wallY, -1.62);
    rightWall.castShadow = true;
    rightWall.receiveShadow = true;
    this.group.add(rightWall);

    // Back outer enclosure wall
    const backWall = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(7.68, wallH, 0.18)),
      this.terracottaShadeMat,
    );
    backWall.position.set(0, wallY, -4.32);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    this.group.add(backWall);

    // Clean cream coping trim crowning the 3-sided U-shaped outer wall
    const copingY = 1.65 + wallH + 0.03;
    const leftCap = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.24, 0.06, 5.48)),
      this.creamMat,
    );
    leftCap.position.set(-3.75, copingY, -1.62);
    this.group.add(leftCap);

    const rightCap = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.24, 0.06, 5.48)),
      this.creamMat,
    );
    rightCap.position.set(3.75, copingY, -1.62);
    this.group.add(rightCap);

    const backCap = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(7.74, 0.06, 0.24)),
      this.creamMat,
    );
    backCap.position.set(0, copingY, -4.32);
    this.group.add(backCap);
  }

  /**
   * 4. Nave a la derecha: clean wide side hall sitting right beside the right stand
   * (lx: 3.84..6.44, lz: -2.6..3.0, y_top = 1.48) with bright glass bays facing the right plaza.
   */
  buildRightHall() {
    const body = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.6, 1.42, 5.6)),
      this.terracottaMat,
    );
    body.position.set(5.14, 0.71, 0.2);
    body.castShadow = true;
    body.receiveShadow = true;
    this.group.add(body);

    // Gently rounded cream architectural barrel roof cap (clean playable surface)
    const roofCap = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.7, 0.09, 5.7)),
      this.creamMat,
    );
    roofCap.position.set(5.14, 1.45, 0.2);
    roofCap.castShadow = true;
    roofCap.receiveShadow = true;
    this.group.add(roofCap);

    // Clean tall glass facade facing the East (+X) plaza with warm terracotta pilasters
    const eastGlass = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.08, 0.96, 4.4)),
      this.glassMat,
    );
    eastGlass.position.set(6.45, 0.74, 0.2);
    this.group.add(eastGlass);

    const pilasterGeo = this.track(new THREE.BoxGeometry(0.12, 1.42, 0.22));
    for (const pz of [-1.45, -0.35, 0.75, 1.85]) {
      const p = new THREE.Mesh(pilasterGeo, this.terracottaMat);
      p.position.set(6.46, 0.71, pz);
      this.group.add(p);
    }

    // Front glass window on the +Z end of the right hall
    const frontGlass = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(1.75, 0.78, 0.08)),
      this.glassMat,
    );
    frontGlass.position.set(5.14, 0.7, 3.01);
    this.group.add(frontGlass);
  }

  setNightFactor() {
    // Crisp daylight pastel palette
  }

  dispose() {
    for (const res of this.disposables) {
      res.dispose?.();
    }
    this.disposables.length = 0;
  }
}
