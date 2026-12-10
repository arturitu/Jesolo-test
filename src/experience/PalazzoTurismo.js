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

    this.trussMetalMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xa6adb3,
        roughness: 0.44,
        metalness: 0.54,
      }),
    );

    this.lunetteGrayMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xc2c7cc,
        roughness: 0.86,
        metalness: 0.04,
      }),
    );

    this.rampConcreteMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xaab0b5,
        roughness: 0.88,
        metalness: 0.02,
      }),
    );

    this.shadowAlcoveMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x473830,
        roughness: 0.94,
        metalness: 0.0,
      }),
    );

    this.seamLineMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xc18164,
        roughness: 0.9,
        metalness: 0.0,
      }),
    );

    this.flagRedMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xd9383a,
        roughness: 0.72,
        metalness: 0.0,
        side: THREE.DoubleSide,
      }),
    );

    this.flagBlueMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x2656a8,
        roughness: 0.72,
        metalness: 0.0,
        side: THREE.DoubleSide,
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

  addRailSegment(x1, y1, z1, x2, y2, z2, radius = 0.022, mat = this.railMetalMat) {
    const p1 = new THREE.Vector3(x1, y1, z1);
    const p2 = new THREE.Vector3(x2, y2, z2);
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    if (len < 0.001) return;
    const mesh = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(radius, radius, len, 6)),
      mat,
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

    // Curved cool-gray lunette gable end caps on the East & West barrel vaults
    const lunetteShape = new THREE.Shape();
    lunetteShape.absarc(0, 0, 1.09, 0, Math.PI, false);
    lunetteShape.closePath();
    const lunetteGeo = this.track(new THREE.ShapeGeometry(lunetteShape, 18));
    lunetteGeo.scale(1, 0.72, 1);
    for (const vx of sideXs) {
      for (const lz of [1.51, -6.71]) {
        const cap = new THREE.Mesh(lunetteGeo, this.lunetteGrayMat);
        cap.position.set(vx, 2.85, lz);
        if (lz < 0) cap.rotation.y = Math.PI;
        cap.castShadow = true;
        cap.receiveShadow = true;
        this.group.add(cap);
      }
    }

    // Flanking terracotta buttress borders along North & South edges of West wing + North edge of East wing
    this.addBox(6.2, 0.68, 1.55, -8.85, 3.19, -7.5, this.terracottaPeachMat);
    this.addBox(6.2, 0.68, 1.55, -8.85, 3.19, 2.35, this.terracottaPeachMat);
    this.addBox(6.2, 0.68, 1.55, 8.85, 3.19, -7.5, this.terracottaPeachMat);

    // Sculpted South-East Sloping Terracotta Buttress Wedge connecting Foyer/SE Tower (x=6.4, y=2.05) -> East Pier (x=11.8, y=3.25)
    this.buildSouthEastSlopingButtress();

    // Full Architectural East (+X) Facade: space-frame truss, 3 flagpoles, gridded teal curtain wall, recessed loggia & East plinth/ramp
    this.buildEastArchitecturalFacade();
  }

  buildSouthEastSlopingButtress() {
    // Sloping triangular-trapezoid peach-terracotta buttress wall along z: 1.95..3.32, x: 6.35..11.82
    const x0 = 6.35;
    const x1 = 11.82;
    const y0 = 2.05;
    const y1 = 3.24;
    const depth = 1.38;

    const wedgeShape = new THREE.Shape();
    wedgeShape.moveTo(0, 1.05);
    wedgeShape.lineTo(x1 - x0, 1.05);
    wedgeShape.lineTo(x1 - x0, y1);
    wedgeShape.lineTo(0, y0);
    wedgeShape.closePath();

    const wedgeGeo = this.track(
      new THREE.ExtrudeGeometry(wedgeShape, { depth, bevelEnabled: false }),
    );
    const wedge = new THREE.Mesh(wedgeGeo, this.terracottaPeachMat);
    wedge.position.set(x0, 0, 1.94);
    wedge.castShadow = true;
    wedge.receiveShadow = true;
    this.group.add(wedge);

    // Recessed cool-gray sloping roof membrane & crisp cream parapet rim along the slope
    const slopeLen = Math.hypot(x1 - x0, y1 - y0);
    const slopeAngle = Math.atan2(y1 - y0, x1 - x0);
    const midX = (x0 + x1) * 0.5;
    const midY = (y0 + y1) * 0.5;

    const slopeRoof = this.addBox(slopeLen - 0.16, 0.05, depth - 0.24, midX, midY + 0.01, 2.63, this.foyerRoofGrayMat);
    slopeRoof.rotation.z = slopeAngle;

    for (const rz of [2.0, 3.26]) {
      const coping = this.addBox(slopeLen + 0.06, 0.1, 0.12, midX, midY + 0.06, rz, this.creamMat);
      coping.rotation.z = slopeAngle;
    }

    // 3 small crisp white rooftop skylight/vent dots perched on the sloping gray roof
    for (const t of [0.24, 0.52, 0.78]) {
      const vx = THREE.MathUtils.lerp(x0, x1, t);
      const vy = THREE.MathUtils.lerp(y0, y1, t) + 0.06;
      const vent = this.addBox(0.32, 0.09, 0.22, vx, vy, 2.63, this.creamMat);
      vent.rotation.z = slopeAngle;
    }

    // Architectural plaster reveal lines on the South face (z = 3.33) overlooking the concentric terrace
    this.addBox(x1 - x0 - 0.1, 0.03, 0.02, midX, 1.82, 3.33, this.seamLineMat);
    for (const sx of [8.25, 10.15, 11.15]) {
      const topY = THREE.MathUtils.lerp(y0, y1, (sx - x0) / (x1 - x0));
      const h = topY - 1.05;
      this.addBox(0.03, h, 0.02, sx, 1.05 + h * 0.5, 3.33, this.seamLineMat);
    }

    // Upper dark square window, lower dark doorway & corner 2x2 window on South buttress face (z = 3.34)
    this.addBox(0.46, 0.44, 0.04, 9.55, 2.22, 3.335, this.windowDarkMat);
    this.addBox(0.46, 0.58, 0.04, 9.55, 1.34, 3.335, this.windowDarkMat);
    // Corner 2x2 mullioned window near the East stairs
    this.addBox(0.44, 0.4, 0.04, 10.72, 1.32, 3.335, this.windowDarkMat);
    this.addBox(0.03, 0.42, 0.05, 10.72, 1.32, 3.34, this.creamMat);
    this.addBox(0.46, 0.03, 0.05, 10.72, 1.32, 3.34, this.creamMat);
  }

  buildEastArchitecturalFacade() {
    const fx = 11.82;

    // 1. Crisp warm-terracotta East facade piers & header framing (z: -7.55..2.35, y: 0.55..3.25)
    this.addBox(0.32, 2.72, 1.05, fx, 1.91, 1.82, this.terracottaPeachMat);
    this.addBox(0.32, 2.72, 1.05, fx, 1.91, -7.02, this.terracottaPeachMat);
    // Crisp cream top coping along the entire East roofline
    this.addBox(0.38, 0.14, 9.95, fx, 3.24, -2.6, this.creamMat);
    // Subtle plaster reveal panels across the East wall face
    for (const py of [1.35, 2.28]) {
      this.addBox(0.03, 0.03, 9.6, fx + 0.165, py, -2.6, this.seamLineMat);
    }

    // Corner small 2x2 gridded teal windows on the flanking end piers
    for (const cz of [1.82, -7.02]) {
      this.addBox(0.05, 0.62, 0.52, fx + 0.16, 2.52, cz, this.towerGlassMat);
      this.addBox(0.06, 0.64, 0.03, fx + 0.17, 2.52, cz, this.creamMat);
      this.addBox(0.06, 0.03, 0.54, fx + 0.17, 2.52, cz, this.creamMat);
    }

    // 2. Signature Portal-Shaped Gridded Teal Curtain-Wall Glazing (z: -6.35..1.15)
    // Upper continuous horizontal glazed transom band (y: 2.34..2.98)
    const bandZ0 = -6.35;
    const bandZ1 = 1.15;
    const bandLen = bandZ1 - bandZ0;
    const bandMidZ = (bandZ0 + bandZ1) * 0.5;
    this.addBox(0.06, 0.64, bandLen, fx + 0.04, 2.66, bandMidZ, this.towerGlassMat);
    // Horizontal & vertical cream mullions on upper transom band
    for (const my of [2.35, 2.66, 2.97]) {
      this.addBox(0.08, 0.035, bandLen + 0.04, fx + 0.055, my, bandMidZ, this.creamMat);
    }
    const bandCols = 18;
    for (let i = 0; i <= bandCols; i++) {
      const mz = THREE.MathUtils.lerp(bandZ0, bandZ1, i / bandCols);
      this.addBox(0.08, 0.66, 0.035, fx + 0.055, 2.66, mz, this.creamMat);
    }

    // 4 Full-Height Vertical Gridded Teal Glazing Strips framing the terracotta bays
    const vStrips = [
      { z: 0.82, w: 0.66, cols: 2 },
      { z: -0.92, w: 0.44, cols: 1 },
      { z: -4.28, w: 0.44, cols: 1 },
      { z: -6.02, w: 0.66, cols: 2 },
    ];
    for (const s of vStrips) {
      const h = 1.72;
      const cy = 1.48;
      this.addBox(0.06, h, s.w, fx + 0.04, cy, s.z, this.towerGlassMat);
      for (let r = 0; r <= 5; r++) {
        const my = cy - h * 0.5 + (r / 5) * h;
        this.addBox(0.08, 0.03, s.w + 0.04, fx + 0.055, my, s.z, this.creamMat);
      }
      for (let c = 0; c <= s.cols; c++) {
        const mz = s.z - s.w * 0.5 + (c / s.cols) * s.w;
        this.addBox(0.08, h + 0.02, 0.03, fx + 0.055, cy, mz, this.creamMat);
      }
    }

    // 3. Central Recessed Balcony / Loggia Window (z: -3.55..-1.65, y: 1.48..2.22)
    this.addBox(0.32, 0.78, 1.92, fx - 0.08, 1.85, -2.6, this.shadowAlcoveMat);
    this.addBox(0.08, 0.68, 1.76, fx - 0.16, 1.85, -2.6, this.towerGlassMat);
    // Crisp terracotta sill & lintel framing the recessed loggia
    this.addBox(0.26, 0.09, 1.96, fx + 0.02, 1.45, -2.6, this.terracottaPeachMat);
    this.addBox(0.26, 0.09, 1.96, fx + 0.02, 2.25, -2.6, this.terracottaPeachMat);

    // Lower plinth-level dark recessed entry portals along the East facade
    for (const [dz, dw, dh] of [[0.1, 0.52, 0.64], [-2.6, 0.42, 0.36], [-5.25, 0.52, 0.64]]) {
      this.addBox(0.16, dh, dw, fx + 0.02, 0.55 + dh * 0.5, dz, this.shadowAlcoveMat);
    }

    // 4. Iconic Rooftop Metallic Space-Frame Truss (z: -6.85..1.85, y: 3.30..3.94)
    const txFront = 11.92;
    const txBack = 11.42;
    const tyBot = 3.32;
    const tyTop = 3.94;
    const tzStart = -6.85;
    const tzEnd = 1.85;
    const bays = 12;

    // 4 Longitudinal truss chords
    this.addRailSegment(txFront, tyBot, tzStart, txFront, tyBot, tzEnd, 0.032, this.trussMetalMat);
    this.addRailSegment(txFront, tyTop, tzStart, txFront, tyTop, tzEnd, 0.032, this.trussMetalMat);
    this.addRailSegment(txBack, tyBot, tzStart, txBack, tyBot, tzEnd, 0.028, this.trussMetalMat);
    this.addRailSegment(txBack, tyTop, tzStart, txBack, tyTop, tzEnd, 0.028, this.trussMetalMat);

    for (let i = 0; i <= bays; i++) {
      const z = THREE.MathUtils.lerp(tzStart, tzEnd, i / bays);
      // Front & back verticals + top & bottom cross-ties
      this.addRailSegment(txFront, tyBot, z, txFront, tyTop, z, 0.024, this.trussMetalMat);
      this.addRailSegment(txBack, tyBot, z, txBack, tyTop, z, 0.022, this.trussMetalMat);
      this.addRailSegment(txBack, tyTop, z, txFront, tyTop, z, 0.022, this.trussMetalMat);
      this.addRailSegment(txBack, tyBot, z, txFront, tyBot, z, 0.022, this.trussMetalMat);

      if (i < bays) {
        const zNext = THREE.MathUtils.lerp(tzStart, tzEnd, (i + 1) / bays);
        // Alternating Warren diagonal web braces on front face & top plane
        if (i % 2 === 0) {
          this.addRailSegment(txFront, tyBot, z, txFront, tyTop, zNext, 0.02, this.trussMetalMat);
          this.addRailSegment(txBack, tyTop, z, txFront, tyTop, zNext, 0.018, this.trussMetalMat);
        } else {
          this.addRailSegment(txFront, tyTop, z, txFront, tyBot, zNext, 0.02, this.trussMetalMat);
          this.addRailSegment(txFront, tyTop, z, txBack, tyTop, zNext, 0.018, this.trussMetalMat);
        }
      }
    }

    // 3 Crisp Flagpoles on the East Space-Frame Truss (Red, Blue, Red matching reference!)
    const flags = [
      { z: 1.35, mat: this.flagRedMat },
      { z: -2.45, mat: this.flagBlueMat },
      { z: -6.35, mat: this.flagRedMat },
    ];
    for (const f of flags) {
      this.addRailSegment(txFront + 0.02, tyBot, f.z, txFront + 0.02, 4.78, f.z, 0.018, this.trussMetalMat);
      const cloth = new THREE.Mesh(
        this.track(new THREE.PlaneGeometry(0.16, 0.42)),
        f.mat,
      );
      cloth.position.set(txFront + 0.08, 4.5, f.z + 0.07);
      cloth.rotation.y = 0.55;
      cloth.rotation.z = -0.14;
      cloth.castShadow = true;
      this.group.add(cloth);
    }

    // 5. Elevated East Promenade Plinth (x: 11.8..13.25, z: -7.55..2.35, y = 0.55)
    this.addBox(1.45, 0.46, 9.9, 12.525, 0.23, -2.6, this.terracottaWarmMat);
    this.addBox(1.48, 0.09, 9.94, 12.53, 0.505, -2.6, this.terracottaPeachMat);
    // Broad central entry apron stepping out toward the East lawn (z: -3.5..-1.7)
    this.addBox(0.7, 0.3, 1.85, 13.45, 0.15, -2.6, this.terracottaPeachMat);

    // Sculpted Gray Concrete Sloping Access Ramp along the South-East plinth edge (x: 13.25..13.78, z: -1.6..2.0)
    const rampShape = new THREE.Shape();
    rampShape.moveTo(0, 0);
    rampShape.lineTo(3.6, 0);
    rampShape.lineTo(0, 0.55);
    rampShape.closePath();
    const rampGeo = this.track(
      new THREE.ExtrudeGeometry(rampShape, { depth: 0.54, bevelEnabled: false }),
    );
    rampGeo.rotateY(-Math.PI * 0.5); // shape +X -> world +Z (high at z=-1.6, slopes down to z=+2.0)
    const rampMesh = new THREE.Mesh(rampGeo, this.rampConcreteMat);
    rampMesh.position.set(13.78, 0, -1.6);
    rampMesh.castShadow = true;
    rampMesh.receiveShadow = true;
    this.group.add(rampMesh);

    // Low terracotta curb/wall along the North-East plinth edge (z: -7.5..-3.5)
    this.addBox(0.24, 0.58, 3.85, 13.22, 0.29, -5.55, this.terracottaPeachMat);

    // 6. North-East Recessed Green Pocket & Gray Service Door (x: 11.8..13.55, z: -9.55..-7.55)
    this.addBox(1.75, 0.58, 2.0, 12.68, 0.29, -8.55, this.terracottaPeachMat);
    this.addBox(1.48, 0.08, 1.72, 12.68, 0.58, -8.55, this.planterGreenMat);
    this.addBox(0.05, 0.36, 0.72, 13.56, 0.2, -8.55, this.lunetteGrayMat);
  }

  buildFourCornerTowers() {
    // 4 exact symmetrical corner towers framing the Central Square (recessed gray deck + cream parapet + gray drum!)
    const coords = [
      [-5.35, -7.55],
      [5.35, -7.55],
      [-5.35, 2.35],
      [5.35, 2.35],
    ];

    const drumGeo = this.track(new THREE.CylinderGeometry(0.56, 0.56, 0.34, 20));

    for (const [tx, tz] of coords) {
      // Lower terracotta shaft with subtle architectural seam band
      this.addBox(2.05, 3.45, 2.05, tx, 1.725, tz, this.terracottaPeachMat);
      this.addBox(2.08, 0.035, 2.08, tx, 2.55, tz, this.seamLineMat);
      // Crisp light-cream upper parapet collar enclosing a recessed cool-gray rooftop deck
      this.addBox(2.08, 0.54, 0.14, tx, 3.72, tz + 0.97, this.creamMat);
      this.addBox(2.08, 0.54, 0.14, tx, 3.72, tz - 0.97, this.creamMat);
      this.addBox(0.14, 0.54, 2.08, tx - 0.97, 3.72, tz, this.creamMat);
      this.addBox(0.14, 0.54, 2.08, tx + 0.97, 3.72, tz, this.creamMat);
      this.addBox(1.86, 0.12, 1.86, tx, 3.72, tz, this.foyerRoofGrayMat);

      // Cool-gray cylindrical rooftop drum + slim vertical mast
      const drum = new THREE.Mesh(drumGeo, this.lunetteGrayMat);
      drum.position.set(tx, 3.94, tz);
      drum.castShadow = true;
      drum.receiveShadow = true;
      this.group.add(drum);
      this.addRailSegment(tx + 0.25, 4.1, tz + 0.25, tx + 0.25, 4.42, tz + 0.25, 0.015, this.trussMetalMat);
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
    // 1. Front Foyer East Side Wall detailing (x = 7.21, z: 3.3..8.2) overlooking the concentric terrace
    for (const pz of [3.45, 5.75, 8.05]) {
      this.addBox(0.08, 1.0, 0.34, 7.21, 1.55, pz, this.terracottaPeachMat);
    }
    this.addBox(0.08, 0.08, 4.9, 7.21, 1.09, 5.75, this.terracottaPeachMat);
    // 2 pairs of 2x2 mullioned windows on the foyer East wall + recessed corner door
    for (const wz of [4.35, 4.95, 6.45, 7.05]) {
      this.addBox(0.04, 0.36, 0.42, 7.22, 1.56, wz, this.windowDarkMat);
      this.addBox(0.05, 0.38, 0.03, 7.225, 1.56, wz, this.creamMat);
      this.addBox(0.05, 0.03, 0.44, 7.225, 1.56, wz, this.creamMat);
    }
    this.addBox(0.06, 0.56, 0.36, 7.22, 1.33, 7.72, this.shadowAlcoveMat);

    // 2. Front-Right Concentric-Square Mosaic Terrace (x: 7.2..12.2, z: 3.3..8.2, y = 1.05)
    // Crisp top walking deck slab (y: 0.90..1.05)
    this.addBox(5.0, 0.15, 4.9, 9.7, 0.975, 5.75, this.stoneMat);

    // Solid architectural lower body for the West & North portions (leaving open SE corner underpass!)
    this.addBox(3.4, 0.9, 4.9, 8.9, 0.45, 5.75, this.facadeGrayMat);
    this.addBox(1.6, 0.9, 3.1, 11.4, 0.45, 4.85, this.facadeGrayMat);

    // Open Recessed South-East Corner Underpass / Shaded Alcove (x: 10.6..12.15, z: 6.4..8.2, y: 0..0.90)
    this.addBox(1.56, 0.05, 1.82, 11.38, 0.025, 7.3, this.terracottaPeachMat);
    this.addBox(0.06, 0.9, 1.82, 10.6, 0.45, 7.3, this.shadowAlcoveMat);
    this.addBox(1.56, 0.9, 0.06, 11.38, 0.45, 6.4, this.shadowAlcoveMat);
    // Warm peach-terracotta corner structural pier framing the open underpass
    this.addBox(0.32, 0.94, 0.32, 12.04, 0.47, 8.04, this.terracottaPeachMat);

    // South Facade of Concentric Terrace (z = 8.21): peach pilasters + 2 pairs of 2x2 mullioned windows
    for (const px of [7.35, 8.95, 10.55]) {
      this.addBox(0.32, 0.94, 0.08, px, 0.47, 8.21, this.terracottaPeachMat);
    }
    for (const wx of [7.88, 8.42, 9.48, 10.02]) {
      this.addBox(0.38, 0.32, 0.04, wx, 0.54, 8.22, this.windowDarkMat);
      this.addBox(0.025, 0.34, 0.05, wx, 0.54, 8.225, this.creamMat);
      this.addBox(0.4, 0.025, 0.05, wx, 0.54, 8.225, this.creamMat);
    }

    // Refined stone-gray concentric square mosaic top surface
    const mosaicTop = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(4.78, 4.68)),
      this.mosaicMat,
    );
    mosaicTop.rotation.x = -Math.PI * 0.5;
    mosaicTop.position.set(9.7, 1.056, 5.75);
    mosaicTop.receiveShadow = true;
    this.group.add(mosaicTop);

    // Slim architectural metallic parapet railings along South (z=8.15) & East (x=12.14) edges of terrace
    const rH = 0.26;
    this.addRailSegment(7.28, 1.05 + rH, 8.15, 12.14, 1.05 + rH, 8.15, 0.018);
    for (let i = 0; i <= 10; i++) {
      const rx = THREE.MathUtils.lerp(7.28, 12.14, i / 10);
      this.addRailSegment(rx, 1.05, 8.15, rx, 1.05 + rH, 8.15, 0.013);
    }
    this.addRailSegment(12.14, 1.05 + rH, 6.08, 12.14, 1.05 + rH, 8.15, 0.018);
    for (let i = 0; i <= 4; i++) {
      const rz = THREE.MathUtils.lerp(6.08, 8.15, i / 4);
      this.addRailSegment(12.14, 1.05, rz, 12.14, 1.05 + rH, rz, 0.013);
    }

    // 3. East-Facing 2-Flight Descending Stairs with Mid-Landing (x: 12.2 -> 14.0, z: 3.8..5.6, y: 1.05 -> 0.0)
    // Upper flight: 5 crisp steps (x: 12.2..12.92, y: 1.05 -> 0.52)
    const uSteps = 5;
    const uW = 0.72 / uSteps;
    for (let i = 0; i < uSteps; i++) {
      const h = THREE.MathUtils.lerp(1.05, 0.52, (i + 1) / uSteps);
      this.addBox(uW + 0.02, h, 1.8, 12.2 + (i + 0.5) * uW, h * 0.5, 4.7, this.terracottaPeachMat);
    }
    // Mid-landing (x: 12.92..13.26, y = 0.52)
    this.addBox(0.36, 0.52, 1.8, 13.09, 0.26, 4.7, this.terracottaPeachMat);
    // Lower flight: 5 crisp steps (x: 13.26..14.0, y: 0.52 -> 0.0)
    const lSteps = 5;
    const lW = 0.74 / lSteps;
    for (let i = 0; i < lSteps; i++) {
      const h = THREE.MathUtils.lerp(0.52, 0.0, (i + 1) / lSteps);
      if (h > 0.01) {
        this.addBox(lW + 0.02, h, 1.8, 13.26 + (i + 0.5) * lW, h * 0.5, 4.7, this.terracottaPeachMat);
      }
    }

    // 4. Sculpted Tall Architectural Planter Cheek Walls framing the East stairs (North z=3.54, South z=5.88)
    for (const pz of [3.54, 5.88]) {
      // Main peach-cream walled planter box with lush recessed green top hedge
      this.addBox(1.88, 0.78, 0.54, 13.12, 0.39, pz, this.terracottaPeachMat);
      this.addBox(1.9, 0.06, 0.56, 13.12, 0.81, pz, this.creamMat);
      this.addBox(1.66, 0.14, 0.34, 13.12, 0.86, pz, this.planterGreenMat);
    }
    // Small white service doorway & crisp light-gray plaque on the South planter cheek wall (z = 6.16)
    this.addBox(0.24, 0.44, 0.04, 12.88, 0.22, 6.16, this.vestibuleWhiteMat);
    this.addBox(0.34, 0.22, 0.04, 13.68, 0.26, 6.16, this.lunetteGrayMat);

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
