import * as THREE from 'three';
import {
  createConcentricSquareRoofTexture,
  createTerracottaPlasterTexture,
  createVaultTexture,
} from './TextureFactory.js';

/**
 * Exact 1:1 4x-area architectural maquette of Palazzo del Turismo (PalaInvent)
 * measured directly from the top-down orthographic plan (1796880911973.jpg)
 * and isometric elevation (1796857632784.jpg), centered on the 36 x 36 board:
 * - Central square recessed terracotta court framed by chamfered cream cornice (x: -4.4..4.4, z: -6.6..1.4)
 * - North Wing: 3 cool-gray E-W barrel vaults + flanking terracotta buttresses
 * - West & East Wings: 3 warm-cream N-S barrel vaults each + flanking terracotta buttresses
 * - 4 symmetrical corner courtyard towers with crisp white square rims & cylindrical rooftop drums
 * - Wide terracotta Front Foyer + central white HVAC unit + 2 front towers + white entrance canopy
 * - Elevated entrance landing + wide monumental front staircase/ramp
 * - Front-right concentric-square mosaic terrace + East descending stairs with green planter curbs
 * - Front-left Tropicarium flat-roofed annex + West side staircase
 */
export class PalazzoTurismo {
  constructor() {
    this.group = new THREE.Group();
    this.group.position.set(0, 0, 0);
    this.disposables = [];

    this.initMaterials();
    this.buildCentralCoreAndCourt();
    this.buildThreeVaultWings();
    this.buildFourCornerTowers();
    this.buildFrontFoyerAndGrandEntrance();
    this.buildConcentricTerraceAndEastStairs();
    this.buildLeftTropicariumAndWestStairs();
  }

  track(resource) {
    this.disposables.push(resource);
    return resource;
  }

  initMaterials() {
    const terracottaTex = this.track(createTerracottaPlasterTexture());
    const creamVaultTex = this.track(createVaultTexture('#f2eae0', 0.14));
    const grayVaultTex = this.track(createVaultTexture('#a7aeb5', 0.16));
    const mosaicTex = this.track(createConcentricSquareRoofTexture());

    this.terracottaMat = this.track(
      new THREE.MeshStandardMaterial({
        map: terracottaTex,
        color: 0xffffff,
        roughness: 0.9,
        metalness: 0.0,
      }),
    );

    this.terracottaWarmMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd69274,
        roughness: 0.9,
        metalness: 0.0,
      }),
    );

    this.terracottaPeachMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xebb99e,
        roughness: 0.88,
        metalness: 0.0,
      }),
    );

    this.creamMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xf4eee4,
        roughness: 0.84,
        metalness: 0.0,
      }),
    );

    this.stoneMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xebe2d5,
        roughness: 0.88,
        metalness: 0.0,
      }),
    );

    this.creamVaultMat = this.track(
      new THREE.MeshStandardMaterial({
        map: creamVaultTex,
        color: 0xffffff,
        roughness: 0.72,
        metalness: 0.06,
      }),
    );

    this.grayVaultMat = this.track(
      new THREE.MeshStandardMaterial({
        map: grayVaultTex,
        color: 0xffffff,
        roughness: 0.74,
        metalness: 0.12,
      }),
    );

    this.mosaicMat = this.track(
      new THREE.MeshStandardMaterial({
        map: mosaicTex,
        roughness: 0.88,
        metalness: 0.0,
      }),
    );

    this.glassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x456b82,
        roughness: 0.28,
        metalness: 0.25,
      }),
    );

    this.planterGreenMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x6ea34c,
        roughness: 0.94,
        metalness: 0.0,
      }),
    );
  }

  addBox(w, h, d, x, y, z, mat) {
    const mesh = new THREE.Mesh(this.track(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    return mesh;
  }

  buildCentralCoreAndCourt() {
    // Main terracotta plinth volume under the central square & East/West wings
    // (x: -11.8..11.8, z: -8.2..3.0, height 2.85)
    this.addBox(23.6, 2.85, 11.2, 0, 1.425, -2.6, this.terracottaMat);

    // North wing base block (x: -6.2..6.2, z: -14.0..-6.6, height 2.85)
    this.addBox(12.4, 2.85, 7.4, 0, 1.425, -10.3, this.terracottaMat);

    // === Central Square Recessed Court (x: -4.4..4.4, z: -6.6..1.4) ===
    // Wide peach-apricot framed roof border around the inner terracotta square (exact match to plan!)
    this.addBox(8.8, 0.36, 8.0, 0, 3.03, -2.6, this.terracottaPeachMat);
    // Inner terracotta recessed square deck (5.4 x 4.8 at y = 3.24)
    this.addBox(5.4, 0.08, 4.8, 0, 3.22, -2.6, this.terracottaWarmMat);
  }

  buildThreeVaultWings() {
    // 1. NORTH WING (-Z): 3 parallel cool-gray E-W barrel vaults (exact plan proportions!)
    const northVaultSpecs = [
      { z: -12.15, r: 1.12 },
      { z: -9.9, r: 1.12 },
      { z: -7.8, r: 0.88 },
    ];
    for (const v of northVaultSpecs) {
      const geo = this.track(
        new THREE.CylinderGeometry(v.r, v.r, 8.6, 20, 1, false, 0, Math.PI),
      );
      geo.rotateZ(Math.PI * 0.5); // axis along X, arch bulging +Y
      geo.scale(1, 0.72, 1);
      const mesh = new THREE.Mesh(geo, this.grayVaultMat);
      mesh.position.set(0, 2.85, v.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
    }

    // Flanking terracotta buttress walls along West & East sides of the North vaults
    this.addBox(1.85, 0.72, 6.8, -5.3, 3.21, -10.6, this.terracottaPeachMat);
    this.addBox(1.85, 0.72, 6.8, 5.3, 3.21, -10.6, this.terracottaPeachMat);

    // 2. WEST (-X) & EAST (+X) WINGS: 3 parallel warm-cream N-S barrel vaults on EACH side!
    const sideVaultGeo = this.track(
      new THREE.CylinderGeometry(1.12, 1.12, 8.2, 20, 1, false, 0, Math.PI),
    );
    sideVaultGeo.rotateZ(Math.PI * 0.5);
    sideVaultGeo.rotateY(Math.PI * 0.5); // axis along Z, arch along X
    sideVaultGeo.scale(1, 0.74, 1);

    const sideXs = [-10.55, -8.15, -5.75, 5.75, 8.15, 10.55];
    for (const vx of sideXs) {
      const mesh = new THREE.Mesh(sideVaultGeo, this.creamVaultMat);
      mesh.position.set(vx, 2.85, -2.6);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
    }

    // Flanking terracotta buttress borders along North & South edges of West & East vault wings
    for (const sx of [-8.85, 8.85]) {
      this.addBox(6.2, 0.68, 1.55, sx, 3.19, -7.5, this.terracottaPeachMat);
      this.addBox(6.2, 0.68, 1.55, sx, 3.19, 2.35, this.terracottaPeachMat);
    }

    // Clean East (+X) glass curtain facade strip overlooking the East green lawn
    this.addBox(0.18, 1.9, 6.4, 11.86, 1.45, -2.6, this.glassMat);
    for (const pz of [-5.2, -2.6, 0.0]) {
      this.addBox(0.28, 2.85, 0.36, 11.86, 1.425, pz, this.terracottaMat);
    }
  }

  buildFourCornerTowers() {
    // 4 exact symmetrical corner towers framing the Central Square (with crisp white rim + round drum!)
    const coords = [
      [-5.35, -7.55],
      [5.35, -7.55],
      [-5.35, 2.35],
      [5.35, 2.35],
    ];

    const drumGeo = this.track(new THREE.CylinderGeometry(0.68, 0.68, 0.24, 18));

    for (const [tx, tz] of coords) {
      this.addBox(2.05, 3.85, 2.05, tx, 1.925, tz, this.terracottaMat);
      // Signature crisp white square rim frame visible in the top-down view
      this.addBox(2.18, 0.14, 2.18, tx, 3.9, tz, this.creamMat);
      this.addBox(1.86, 0.16, 1.86, tx, 3.91, tz, this.terracottaWarmMat);

      const drum = new THREE.Mesh(drumGeo, this.terracottaPeachMat);
      drum.position.set(tx, 4.02, tz);
      drum.castShadow = true;
      drum.receiveShadow = true;
      this.group.add(drum);
    }
  }

  buildFrontFoyerAndGrandEntrance() {
    // Wide terracotta Front Foyer (x: -7.2..7.2, z: 2.4..8.2, y_top = 2.05)
    this.addBox(14.4, 2.05, 5.8, 0, 1.025, 5.3, this.terracottaWarmMat);

    // Central white HVAC penthouse directly in front of the central square
    this.addBox(2.7, 0.56, 1.55, 0, 2.33, 2.55, this.creamMat);

    // 2 symmetrical Front Foyer Towers framing the front edge (exact plan match!)
    for (const fx of [-4.2, 4.2]) {
      this.addBox(1.55, 2.85, 2.75, fx, 1.425, 6.82, this.terracottaPeachMat);
      this.addBox(0.55, 1.85, 0.25, fx, 1.25, 8.15, this.glassMat);
    }

    // Recessed entrance glass doors + crisp white cantilevered canopy
    this.addBox(2.6, 0.95, 0.12, 0, 1.48, 8.22, this.glassMat);
    this.addBox(2.2, 0.18, 1.15, 0, 1.98, 8.68, this.creamMat);

    // Elevated Entrance Bridge Landing (x: -1.75..1.75, z: 8.2..10.4, y = 1.05)
    this.addBox(3.5, 1.05, 2.2, 0, 0.525, 9.3, this.stoneMat);

    // Wide Monumental Grand Entrance Staircase / Walkable Ramp (z: 10.4 -> 13.4, y: 1.05 -> 0.0)
    const steps = 10;
    const startZ = 10.4;
    const depth = 3.0;
    const stepD = depth / steps;
    for (let i = 0; i < steps; i++) {
      const h = 1.05 * (1 - i / steps);
      this.addBox(3.5, h, stepD + 0.02, 0, h * 0.5, startZ + (i + 0.5) * stepD, this.stoneMat);
    }
  }

  buildConcentricTerraceAndEastStairs() {
    // Front-Right Concentric-Square Mosaic Terrace (x: 7.2..12.2, z: 3.3..8.2, y = 1.05)
    this.addBox(5.0, 1.05, 4.9, 9.7, 0.525, 5.75, this.stoneMat);

    const mosaicTop = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(4.76, 4.66)),
      this.mosaicMat,
    );
    mosaicTop.rotation.x = -Math.PI * 0.5;
    mosaicTop.position.set(9.7, 1.056, 5.75);
    mosaicTop.receiveShadow = true;
    this.group.add(mosaicTop);

    // East-facing descending stairs (x: 12.2 -> 14.0, z: 3.8..5.6, y: 1.05 -> 0.0)
    const eastSteps = 7;
    const startX = 12.2;
    const width = 1.8;
    const stepW = width / eastSteps;
    for (let i = 0; i < eastSteps; i++) {
      const h = 1.05 * (1 - i / eastSteps);
      this.addBox(stepW + 0.02, h, 1.8, startX + (i + 0.5) * stepW, h * 0.5, 4.7, this.terracottaPeachMat);
    }

    // Two tiny green planter curbs framing the East stairs (visible in top-down plan!)
    for (const pz of [3.55, 5.85]) {
      this.addBox(1.85, 0.36, 0.44, 13.1, 0.18, pz, this.creamMat);
      this.addBox(1.72, 0.12, 0.32, 13.1, 0.4, pz, this.planterGreenMat);
    }

    // North-East green rooftop planter pocket (x: 7.2..11.2, z: -12.0..-10.2)
    this.addBox(4.0, 0.65, 1.8, 9.2, 0.325, -11.1, this.creamMat);
    this.addBox(3.75, 0.12, 1.55, 9.2, 0.68, -11.1, this.planterGreenMat);
  }

  buildLeftTropicariumAndWestStairs() {
    // Front-Left Tropicarium flat-roofed annex (x: -12.2..-7.2, z: 4.8..8.2, y = 1.45)
    this.addBox(5.0, 1.45, 3.4, -9.7, 0.725, 6.5, this.terracottaWarmMat);

    // West side staircase descending into the West walkway (x: -11.8 -> -13.6, z: -3.8..-1.4)
    const westSteps = 6;
    const startX = -11.8;
    const width = 1.8;
    const stepW = width / westSteps;
    for (let i = 0; i < westSteps; i++) {
      const h = 0.9 * (1 - i / westSteps);
      this.addBox(stepW + 0.02, h, 2.4, startX - (i + 0.5) * stepW, h * 0.5, -2.6, this.stoneMat);
    }
  }

  setNightFactor() {}

  dispose() {
    for (const res of this.disposables) {
      res.dispose?.();
    }
    this.disposables.length = 0;
  }
}
