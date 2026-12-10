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

    this.towerGlassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x4c746e,
        roughness: 0.28,
        metalness: 0.22,
      }),
    );

    this.windowDarkMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x434d54,
        roughness: 0.36,
        metalness: 0.16,
      }),
    );

    this.foyerRoofGrayMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x7e848a,
        roughness: 0.88,
        metalness: 0.04,
      }),
    );

    this.facadeGrayMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xc9c0b5,
        roughness: 0.88,
        metalness: 0.0,
      }),
    );

    this.cheekSandMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd6b08e,
        roughness: 0.88,
        metalness: 0.0,
      }),
    );

    this.railMetalMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x8a9199,
        roughness: 0.42,
        metalness: 0.52,
      }),
    );

    this.vestibuleWhiteMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xf6f3ee,
        roughness: 0.72,
        metalness: 0.02,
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

  addRailSegment(x1, y1, z1, x2, y2, z2, radius = 0.022) {
    const p1 = new THREE.Vector3(x1, y1, z1);
    const p2 = new THREE.Vector3(x2, y2, z2);
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    if (len < 0.001) return;
    const mesh = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(radius, radius, len, 6)),
      this.railMetalMat,
    );
    mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mesh.castShadow = true;
    this.group.add(mesh);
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
    // 1. Wide Front Foyer Volume (x: -7.2..7.2, z: 2.4..8.2, y_top = 2.05)
    // Warm stone-gray facade body + smooth cool-gray roof membrane + crisp cream parapet rim
    this.addBox(14.4, 2.02, 5.8, 0, 1.01, 5.3, this.facadeGrayMat);
    this.addBox(14.1, 0.04, 5.5, 0, 2.04, 5.3, this.foyerRoofGrayMat);

    // Crisp light-cream parapet rim around all 4 edges of the foyer roof
    this.addBox(14.44, 0.14, 0.18, 0, 2.1, 8.13, this.creamMat);
    this.addBox(14.44, 0.14, 0.18, 0, 2.1, 2.47, this.creamMat);
    this.addBox(0.18, 0.14, 5.8, -7.13, 2.1, 5.3, this.creamMat);
    this.addBox(0.18, 0.14, 5.8, 7.13, 2.1, 5.3, this.creamMat);

    // Subtle peach-terracotta architectural pilaster bands on the front facade
    for (const px of [-6.95, -1.6, 1.6, 6.95]) {
      this.addBox(0.42, 2.02, 0.08, px, 1.01, 8.21, this.terracottaPeachMat);
    }
    this.addBox(14.4, 0.08, 0.09, 0, 1.05, 8.21, this.terracottaPeachMat);

    // Paired dark 2x2 mullioned upper-story windows on front foyer facade (z = 8.22)
    const winXs = [-6.2, -5.45, -2.95, -2.25, 2.25, 2.95, 5.45, 6.2];
    for (const wx of winXs) {
      for (const wy of [1.56, 1.12]) {
        // Skip lower row right behind the entrance landing
        if (wy < 1.2 && Math.abs(wx) < 3.4) continue;
        this.addBox(0.46, 0.34, 0.04, wx, wy, 8.22, this.windowDarkMat);
        // Thin cream cross-mullions (2x2 panes)
        this.addBox(0.03, 0.35, 0.05, wx, wy, 8.225, this.creamMat);
        this.addBox(0.47, 0.03, 0.05, wx, wy, 8.225, this.creamMat);
      }
    }

    // Continuous dark ground-floor moat window strip visible underneath the side bridges
    for (const [sx, sw] of [[-4.8, 4.4], [4.8, 4.4]]) {
      this.addBox(sw, 0.68, 0.04, sx, 0.42, 8.22, this.windowDarkMat);
      const count = 9;
      for (let i = 0; i <= count; i++) {
        const mx = sx - sw * 0.5 + (i / count) * sw;
        this.addBox(0.035, 0.7, 0.055, mx, 0.42, 8.225, this.creamMat);
      }
      this.addBox(sw, 0.035, 0.055, sx, 0.44, 8.225, this.creamMat);
    }

    // Central white HVAC penthouse directly in front of the central square
    this.addBox(2.7, 0.56, 1.55, 0, 2.33, 2.55, this.creamMat);

    // 2. Two Symmetrical Front Foyer Towers (x = -4.2 and x = +4.2)
    for (const fx of [-4.2, 4.2]) {
      // Peach-terracotta plaster tower shaft
      this.addBox(1.56, 2.86, 2.76, fx, 1.43, 6.82, this.terracottaPeachMat);
      // Recessed gray rooftop deck + crisp white parapet rim + neat HVAC box
      this.addBox(1.36, 0.05, 2.52, fx, 2.86, 6.82, this.foyerRoofGrayMat);
      this.addBox(1.6, 0.14, 0.14, fx, 2.93, 8.14, this.creamMat);
      this.addBox(1.6, 0.14, 0.14, fx, 2.93, 5.5, this.creamMat);
      this.addBox(0.14, 0.14, 2.76, fx - 0.73, 2.93, 6.82, this.creamMat);
      this.addBox(0.14, 0.14, 2.76, fx + 0.73, 2.93, 6.82, this.creamMat);
      this.addBox(0.76, 0.2, 1.55, fx, 2.98, 6.82, this.foyerRoofGrayMat);

      // Tall gridded teal-slate curtain-wall window on the front face (z = 8.22)
      const gw = 1.04;
      const gh = 1.58;
      const gy = 1.72;
      this.addBox(gw, gh, 0.05, fx, gy, 8.21, this.towerGlassMat);
      // 4 vertical & 6 horizontal slim cream mullions
      for (let c = -1.5; c <= 1.5; c += 1) {
        this.addBox(0.03, gh + 0.02, 0.06, fx + c * (gw / 4), gy, 8.22, this.creamMat);
      }
      for (let r = 0; r <= 5; r++) {
        const my = gy - gh * 0.5 + (r / 5) * gh;
        this.addBox(gw + 0.02, 0.03, 0.06, fx, my, 8.22, this.creamMat);
      }
    }

    // 3. Sleek Low Flush Entrance Vestibule (NO overhanging roof blocking karatekas!)
    // Sits neatly flush against the foyer wall (z: 8.2..8.68, y: 1.05..1.78)
    const vestW = 2.36;
    const vestD = 0.48;
    const vestZ = 8.44;
    this.addBox(vestW - 0.12, 0.66, vestD - 0.08, 0, 1.38, vestZ, this.windowDarkMat);
    // Crisp white rectangular header frame + dark recessed flat cap
    this.addBox(vestW, 0.14, vestD, 0, 1.74, vestZ, this.vestibuleWhiteMat);
    this.addBox(vestW - 0.14, 0.03, vestD - 0.14, 0, 1.82, vestZ, this.foyerRoofGrayMat);
    // Slim white vertical door mullions framing the glazed entrance bays
    for (const mx of [-1.14, -0.76, -0.38, 0.0, 0.38, 0.76, 1.14]) {
      this.addBox(0.055, 0.66, 0.06, mx, 1.38, 8.66, this.vestibuleWhiteMat);
    }
    this.addBox(0.06, 0.66, vestD, -1.14, 1.38, vestZ, this.vestibuleWhiteMat);
    this.addBox(0.06, 0.66, vestD, 1.14, 1.38, vestZ, this.vestibuleWhiteMat);

    // 4. Elevated Entrance Landing (x: -2.05..2.05, z: 8.2..10.45, y = 1.05)
    this.addBox(4.1, 0.16, 2.25, 0, 0.97, 9.325, this.stoneMat);
    this.addBox(3.96, 0.89, 2.15, 0, 0.445, 9.325, this.cheekSandMat);

    // 5. Monumental 2-Flight Grand Staircase with Mid-Landing (z: 10.45..13.55, y: 1.05 -> 0.0)
    // Upper flight: 5 crisp steps (z: 10.45..11.65, y: 1.05 -> 0.55)
    const upperSteps = 5;
    const uStartZ = 10.45;
    const uDepth = 1.2;
    const uStepD = uDepth / upperSteps;
    for (let i = 0; i < upperSteps; i++) {
      const h = THREE.MathUtils.lerp(1.05, 0.55, (i + 1) / upperSteps);
      this.addBox(3.92, h, uStepD + 0.02, 0, h * 0.5, uStartZ + (i + 0.5) * uStepD, this.stoneMat);
    }
    // Mid-landing (z: 11.65..12.25, y = 0.55)
    this.addBox(3.92, 0.55, 0.62, 0, 0.275, 11.95, this.stoneMat);
    // Lower flight: 5 crisp steps (z: 12.25..13.55, y: 0.55 -> 0.0)
    const lowerSteps = 5;
    const lStartZ = 12.25;
    const lDepth = 1.3;
    const lStepD = lDepth / lowerSteps;
    for (let i = 0; i < lowerSteps; i++) {
      const h = THREE.MathUtils.lerp(0.55, 0.0, (i + 1) / lowerSteps);
      if (h > 0.01) {
        this.addBox(3.92, h, lStepD + 0.02, 0, h * 0.5, lStartZ + (i + 0.5) * lStepD, this.stoneMat);
      }
    }

    // Sloping warm-sand side cheek walls flanking the staircase (x = ±2.0)
    const cheekShape = new THREE.Shape();
    cheekShape.moveTo(0, 0);
    cheekShape.lineTo(3.15, 0);
    cheekShape.lineTo(0, 1.05);
    cheekShape.closePath();
    const cheekGeo = this.track(
      new THREE.ExtrudeGeometry(cheekShape, { depth: 0.14, bevelEnabled: false }),
    );
    cheekGeo.rotateY(-Math.PI * 0.5); // maps shape +X -> world +Z
    for (const cx of [-1.96, 2.1]) {
      const cheek = new THREE.Mesh(cheekGeo, this.cheekSandMat);
      cheek.position.set(cx, 0, 10.45);
      cheek.castShadow = true;
      cheek.receiveShadow = true;
      this.group.add(cheek);
    }

    // 4 Slim Architectural Metallic Handrails (outer left/right + 2 inner lane dividers)
    const railH = 0.28;
    const stairY = (z) => {
      if (z <= 10.45) return 1.05;
      if (z <= 11.65) return THREE.MathUtils.lerp(1.05, 0.55, (z - 10.45) / 1.2);
      if (z <= 12.25) return 0.55;
      return THREE.MathUtils.lerp(0.55, 0.0, (z - 12.25) / 1.3);
    };
    const railXs = [-2.0, -0.68, 0.68, 2.0];
    for (const rx of railXs) {
      const isOuter = Math.abs(rx) > 1.5;
      const pts = isOuter
        ? [9.85, 10.45, 11.65, 12.25, 13.5]
        : [10.45, 11.65, 12.25, 13.5];
      for (let i = 0; i < pts.length - 1; i++) {
        const z1 = pts[i];
        const z2 = pts[i + 1];
        this.addRailSegment(rx, stairY(z1) + railH, z1, rx, stairY(z2) + railH, z2, 0.02);
      }
      // Vertical balusters
      const postCount = isOuter ? 8 : 6;
      const zMin = pts[0];
      const zMax = pts[pts.length - 1];
      for (let p = 0; p <= postCount; p++) {
        const pz = THREE.MathUtils.lerp(zMin, zMax, p / postCount);
        const py = stairY(pz);
        this.addRailSegment(rx, py, pz, rx, py + railH, pz, 0.015);
      }
    }

    // 6. Elevated Side Walkways / Bridges off the Upper Entrance Landing (over recessed moat!)
    // Right (East) bridge: connects entrance landing (x = 2.05) -> Concentric Terrace (x = 7.2) at y = 1.05
    // Leaves crisp open moat gap (z: 8.2..8.95) in front of the foyer ground-floor windows!
    this.addBox(5.15, 0.1, 0.82, 4.625, 1.0, 9.36, this.stoneMat);
    this.addBox(5.15, 0.16, 0.78, 4.625, 0.87, 9.36, this.cheekSandMat);
    // Corner connector linking the right bridge smoothly into the concentric-square terrace (x: 7.2..8.1, z: 8.2..9.77)
    this.addBox(0.95, 0.1, 1.58, 7.65, 1.0, 8.98, this.stoneMat);
    this.addBox(0.95, 0.95, 1.52, 7.65, 0.475, 8.98, this.cheekSandMat);

    // Left (West) bridge: connects entrance landing (x = -2.05) -> left retaining terrace (x = -7.2) at y = 1.05
    this.addBox(5.15, 0.1, 0.82, -4.625, 1.0, 9.36, this.stoneMat);
    this.addBox(5.15, 0.16, 0.78, -4.625, 0.87, 9.36, this.cheekSandMat);
    // Sloping sand retaining wall under the left end connecting cleanly down to the left lawn edge
    this.addBox(4.6, 0.24, 0.62, -9.5, 0.52, 9.36, this.cheekSandMat);

    // Slim metallic moat guardrails along the building-side inner edge (z = 8.98) of both side bridges
    for (const [bx1, bx2] of [[-7.1, -2.05], [2.05, 7.15]]) {
      this.addRailSegment(bx1, 1.05 + railH, 8.98, bx2, 1.05 + railH, 8.98, 0.018);
      const bPosts = 8;
      for (let i = 0; i <= bPosts; i++) {
        const px = THREE.MathUtils.lerp(bx1, bx2, i / bPosts);
        this.addRailSegment(px, 1.05, 8.98, px, 1.05 + railH, 8.98, 0.013);
      }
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
