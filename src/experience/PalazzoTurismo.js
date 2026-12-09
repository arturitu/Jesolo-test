import * as THREE from 'three';
import {
  createConcentricMosaicTexture,
  createCorrugatedVaultTexture,
  createPalazzoFacadeTexture,
} from './TextureFactory.js';

/**
 * Architectural Ligne-Claire 3D model of Palazzo del Turismo (PalaInvent)
 * matched directly to the front-right perspective drawing (1796859047627.jpg):
 * - Crisp matte white/paper architectural primitives with dark ink EdgesGeometry outlines
 * - Prominent East (+X) curtain-wall facade with vertical piers, rooftop truss & 4 flags
 * - Three ribbed barrel-vault clusters + central square recessed skylight hall
 * - Sloped diagonal wing buttresses, 4 courtyard towers + 2 tall front foyer towers
 * - Split 2-lane grand entrance staircase with handrail dividers + entrance canopy
 * - Front-right concentric-square-in-circle mosaic terrace + east courtyard stairs
 * - Left Tropicarium low annex connecting cleanly toward the Ferris Wheel
 */
export class PalazzoTurismo {
  constructor() {
    this.group = new THREE.Group();
    this.group.position.set(0.35, 0, -0.75);
    this.disposables = [];

    this.initMaterials();
    this.buildMainCoreAndCourtyard();
    this.buildVaultClustersAndTrusses();
    this.buildEastHeroFacade();
    this.buildSlopedButtresses();
    this.buildTowers();
    this.buildFrontFoyerAndGrandStairs();
    this.buildMosaicTerraceAndEastStairs();
    this.buildLeftTropicariumAnnex();
  }

  track(resource) {
    this.disposables.push(resource);
    return resource;
  }

  initMaterials() {
    const facadeTex = this.track(createPalazzoFacadeTexture());
    const vaultTex = this.track(createCorrugatedVaultTexture());
    const mosaicTex = this.track(createConcentricMosaicTexture());

    this.paperMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xfdfcfa,
        roughness: 0.92,
        metalness: 0.0,
      }),
    );

    this.paperShadeMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xf2f3f5,
        roughness: 0.92,
        metalness: 0.0,
      }),
    );

    this.facadeMat = this.track(
      new THREE.MeshStandardMaterial({
        map: facadeTex,
        color: 0xffffff,
        roughness: 0.9,
        metalness: 0.0,
      }),
    );

    this.vaultMat = this.track(
      new THREE.MeshStandardMaterial({
        map: vaultTex,
        color: 0xfefefe,
        roughness: 0.85,
        metalness: 0.02,
      }),
    );

    this.glassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xe6edf4,
        roughness: 0.4,
        metalness: 0.08,
      }),
    );

    this.mosaicMat = this.track(
      new THREE.MeshStandardMaterial({
        map: mosaicTex,
        color: 0xffffff,
        roughness: 0.9,
        metalness: 0.0,
      }),
    );

    this.inkMat = this.track(
      new THREE.LineBasicMaterial({
        color: 0x1e2229,
      }),
    );

    this.inkSoftMat = this.track(
      new THREE.LineBasicMaterial({
        color: 0x454c58,
      }),
    );
  }

  addBox(w, h, d, x, y, z, mat = this.paperMat, { outline = true, shadow = true } = {}) {
    const geo = this.track(new THREE.BoxGeometry(w, h, d));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    this.group.add(mesh);

    if (outline) {
      const edges = this.track(new THREE.EdgesGeometry(geo, 20));
      const lines = new THREE.LineSegments(edges, this.inkMat);
      lines.position.set(x, y, z);
      this.group.add(lines);
    }
    return mesh;
  }

  addOutlinedMesh(geo, mat, x, y, z, { rotX = 0, rotY = 0, rotZ = 0, threshold = 24 } = {}) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rotX, rotY, rotZ);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);

    const edges = this.track(new THREE.EdgesGeometry(geo, threshold));
    const lines = new THREE.LineSegments(edges, this.inkMat);
    lines.position.set(x, y, z);
    lines.rotation.set(rotX, rotY, rotZ);
    this.group.add(lines);
    return mesh;
  }

  buildLatticeTruss(length, height = 0.34, axis = 'z') {
    const truss = new THREE.Group();
    const pts = [];
    const half = length * 0.5;

    // Top & bottom chords
    pts.push(-half, 0, 0, half, 0, 0);
    pts.push(-half, height, 0, half, height, 0);

    const bays = Math.max(6, Math.round(length / 0.24));
    for (let i = 0; i <= bays; i++) {
      const t = i / bays;
      const x = -half + t * length;
      pts.push(x, 0, 0, x, height, 0);
      if (i < bays) {
        const nx = -half + ((i + 1) / bays) * length;
        if (i % 2 === 0) {
          pts.push(x, 0, 0, nx, height, 0);
        } else {
          pts.push(x, height, 0, nx, 0, 0);
        }
      }
    }

    const lineGeo = this.track(new THREE.BufferGeometry());
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const lines = new THREE.LineSegments(lineGeo, this.inkMat);
    truss.add(lines);

    if (axis === 'z') {
      truss.rotation.y = Math.PI * 0.5;
    }
    return truss;
  }

  buildMainCoreAndCourtyard() {
    // Main architectural core block (6.8 x 1.88 x 4.0)
    this.addBox(6.8, 1.88, 4.0, 0, 0.94, -0.35, this.paperMat);

    // Central square skylight courtyard framed cleanly at y = 1.98
    this.addBox(2.75, 0.14, 2.38, -0.08, 1.95, -0.3, this.paperMat);
    this.addBox(2.18, 0.06, 1.82, -0.08, 2.02, -0.3, this.paperShadeMat);

    // 4 subtle square skylight vents on the central hall roof
    for (const [vx, vz] of [
      [-0.65, -0.78],
      [0.48, -0.78],
      [-0.65, 0.16],
      [0.48, 0.16],
    ]) {
      this.addBox(0.2, 0.06, 0.2, vx, 2.07, vz, this.paperMat, { shadow: false });
    }
  }

  buildVaultClustersAndTrusses() {
    // 1. EAST (+X) WING: 3 parallel ribbed barrel vaults stacked along Z, extruded E-W (toward East hero facade)
    const eastVaultGeo = this.track(
      new THREE.CylinderGeometry(0.32, 0.32, 2.15, 16, 1, false, 0, Math.PI),
    );
    eastVaultGeo.rotateZ(Math.PI * 0.5);
    eastVaultGeo.scale(1, 0.78, 1);

    for (const vz of [-0.68, -0.02, 0.64]) {
      this.addOutlinedMesh(eastVaultGeo, this.vaultMat, 2.32, 1.88, vz, { threshold: 28 });
    }

    // 2. NORTH-EAST REAR WING (-Z): 3 parallel ribbed barrel vaults running E-W
    const neVaultGeo = this.track(
      new THREE.CylinderGeometry(0.3, 0.3, 2.65, 16, 1, false, 0, Math.PI),
    );
    neVaultGeo.rotateZ(Math.PI * 0.5);
    neVaultGeo.scale(1, 0.74, 1);

    for (const vz of [-2.05, -1.48, -0.94]) {
      if (vz < -1.1) {
        this.addOutlinedMesh(neVaultGeo, this.vaultMat, 1.48, 1.88, vz, { threshold: 28 });
      }
    }

    // Rear-North open steel lattice truss crowning the back vaults
    const northTruss = this.buildLatticeTruss(2.55, 0.32, 'x');
    northTruss.position.set(1.48, 2.02, -2.35);
    this.group.add(northTruss);

    // 3. WEST (-X) WING: 3 parallel ribbed barrel vaults running N-S
    const westVaultGeo = this.track(
      new THREE.CylinderGeometry(0.31, 0.31, 2.45, 16, 1, false, 0, Math.PI),
    );
    westVaultGeo.rotateZ(Math.PI * 0.5);
    westVaultGeo.rotateY(Math.PI * 0.5);
    westVaultGeo.scale(0.96, 0.74, 1);

    for (const vx of [-2.88, -2.3, -1.72]) {
      this.addOutlinedMesh(westVaultGeo, this.vaultMat, vx, 1.88, -0.52, { threshold: 28 });
    }

    // West outer open steel lattice truss + 2 thin roof masts (visible in drawing)
    const westTruss = this.buildLatticeTruss(2.45, 0.34, 'z');
    westTruss.position.set(-3.26, 2.0, -0.52);
    this.group.add(westTruss);
  }

  buildEastHeroFacade() {
    // Prominent East (+X) curtain-wall facade showcased by the front-right camera!
    this.addBox(0.14, 1.9, 2.75, 3.42, 0.95, 0.0, this.paperMat);

    // Vertical glass bays & bold architectural piers
    for (const pz of [-0.92, -0.32, 0.32, 0.92]) {
      this.addBox(0.22, 1.96, 0.22, 3.46, 0.98, pz, this.paperMat);
    }
    this.addBox(0.1, 1.48, 2.38, 3.45, 0.98, 0.0, this.glassMat, { shadow: false });

    // Central framed inset window in the east facade (exact detail from drawing)
    this.addBox(0.16, 0.52, 0.44, 3.48, 1.08, 0.0, this.paperMat);

    // East rooftop open steel lattice truss + 4 crisp flags!
    const eastTruss = this.buildLatticeTruss(2.65, 0.38, 'z');
    eastTruss.position.set(3.48, 1.96, 0.0);
    this.group.add(eastTruss);

    const poleGeo = this.track(new THREE.CylinderGeometry(0.012, 0.012, 0.52, 6));
    const flagGeo = this.track(new THREE.BoxGeometry(0.02, 0.14, 0.22));
    for (const fz of [-0.95, -0.32, 0.32, 0.95]) {
      const pole = new THREE.Mesh(poleGeo, this.paperShadeMat);
      pole.position.set(3.5, 2.34, fz);
      this.group.add(pole);
      const poleEdge = new THREE.LineSegments(
        this.track(new THREE.EdgesGeometry(poleGeo, 20)),
        this.inkMat,
      );
      poleEdge.position.copy(pole.position);
      this.group.add(poleEdge);

      this.addOutlinedMesh(flagGeo, this.paperMat, 3.5, 2.52, fz + 0.11, { threshold: 20 });
    }

    // Stepped east side walkway & small stairs descending into the right courtyard
    this.addBox(0.85, 0.18, 2.75, 3.88, 0.09, 0.0, this.paperShadeMat);
    this.addBox(0.45, 0.1, 0.85, 4.42, 0.05, 0.45, this.paperMat);
  }

  buildSlopedButtresses() {
    // Iconic diagonal sloped side buttress walls flanking front-left and front-right!
    const slopeShape = new THREE.Shape();
    slopeShape.moveTo(0, 0);
    slopeShape.lineTo(1.25, 0);
    slopeShape.lineTo(1.25, 0.72);
    slopeShape.lineTo(0, 1.92);
    slopeShape.closePath();

    const rightSlopeGeo = this.track(
      new THREE.ExtrudeGeometry(slopeShape, { depth: 2.15, bevelEnabled: false }),
    );
    rightSlopeGeo.rotateY(-Math.PI * 0.5);
    this.addOutlinedMesh(rightSlopeGeo, this.paperMat, 3.44, 0, 0.98, { threshold: 20 });

    const leftSlopeGeo = this.track(
      new THREE.ExtrudeGeometry(slopeShape, { depth: 1.9, bevelEnabled: false }),
    );
    leftSlopeGeo.rotateY(-Math.PI * 0.5);
    this.addOutlinedMesh(leftSlopeGeo, this.paperMat, -1.48, 0, 0.92, { threshold: 20 });
  }

  buildTowers() {
    // 4 courtyard corner towers with rooftop mechanical frames
    const courtyardTowers = [
      { x: -1.48, z: 0.72, h: 2.38 },
      { x: 0.96, z: 0.86, h: 2.38, mast: true },
      { x: -1.25, z: -1.62, h: 2.34 },
      { x: 1.32, z: -1.35, h: 2.34 },
    ];

    for (const t of courtyardTowers) {
      this.addBox(0.82, t.h, 0.82, t.x, t.h * 0.5, t.z, this.paperMat);
      this.addBox(0.64, 0.14, 0.64, t.x, t.h + 0.07, t.z, this.paperShadeMat);
      // Corner glass strip
      this.addBox(
        0.22,
        t.h * 0.68,
        0.22,
        t.x + (t.x < 0 ? -0.32 : 0.32),
        t.h * 0.52,
        t.z + (t.z < 0 ? -0.32 : 0.32),
        this.glassMat,
        { shadow: false },
      );

      if (t.mast) {
        const mastGeo = this.track(new THREE.CylinderGeometry(0.015, 0.015, 0.95, 6));
        const mast = new THREE.Mesh(mastGeo, this.paperShadeMat);
        mast.position.set(t.x, t.h + 0.58, t.z);
        this.group.add(mast);
        const mastLines = new THREE.LineSegments(
          this.track(new THREE.EdgesGeometry(mastGeo, 15)),
          this.inkMat,
        );
        mastLines.position.copy(mast.position);
        this.group.add(mastLines);
      }
    }

    // 2 Tall front foyer towers with vertical corner glass grids (exact signature of drawing!)
    this.addBox(0.82, 1.98, 0.86, -2.05, 0.99, 1.88, this.paperMat);
    this.addBox(0.32, 1.48, 0.32, -2.32, 1.02, 2.18, this.glassMat, { shadow: false });

    this.addBox(0.68, 1.84, 1.02, 0.05, 0.92, 2.24, this.paperMat);
    this.addBox(0.28, 1.38, 0.36, -0.18, 0.95, 2.58, this.glassMat, { shadow: false });
  }

  buildFrontFoyerAndGrandStairs() {
    // Front foyer volume connecting front towers
    this.addBox(3.55, 1.24, 1.32, -0.58, 0.62, 1.84, this.facadeMat);
    // Flat clean foyer roof + mechanical HVAC box
    this.addBox(3.62, 0.06, 1.38, -0.58, 1.26, 1.84, this.paperShadeMat);
    this.addBox(0.95, 0.26, 0.56, -0.72, 1.42, 1.62, this.paperMat);

    // Elevated bridge landing directly outside entrance doors (y = 0.66)
    this.addBox(2.42, 0.22, 1.24, -0.85, 0.55, 2.95, this.paperMat);
    // Supporting bridge piers leaving clean underpass gap
    this.addBox(0.24, 0.44, 1.2, -1.94, 0.22, 2.95, this.paperShadeMat);
    this.addBox(0.24, 0.44, 1.2, 0.24, 0.22, 2.95, this.paperShadeMat);

    // Crisp rectangular cantilevered entrance canopy
    this.addBox(1.52, 0.14, 0.86, -0.85, 1.06, 2.74, this.paperMat);
    for (const cx of [-1.48, -0.22]) {
      this.addBox(0.06, 0.42, 0.06, cx, 0.84, 3.08, this.paperMat, { shadow: false });
    }

    // === Split 2-Lane Grand South Travertine Staircase (with 3 handrail dividers!) ===
    const stepCount = 8;
    const stairStartZ = 3.56;
    const stairDepth = 1.42;
    const stepDepth = stairDepth / stepCount;
    const totalHeight = 0.66;

    for (let i = 0; i < stepCount; i++) {
      const h = totalHeight * (1 - i / stepCount);
      this.addBox(
        2.28,
        h,
        stepDepth + 0.015,
        -0.85,
        h * 0.5,
        stairStartZ + (i + 0.5) * stepDepth,
        this.paperMat,
      );
    }

    // 3 crisp stair handrail dividers (left, center, right) matching drawing
    const railPts = [];
    for (const rx of [-1.96, -0.85, 0.26]) {
      railPts.push(rx, 0.66, stairStartZ, rx, 0.86, stairStartZ);
      railPts.push(rx, 0.86, stairStartZ, rx, 0.22, stairStartZ + stairDepth);
      railPts.push(rx, 0.0, stairStartZ + stairDepth, rx, 0.22, stairStartZ + stairDepth);
    }
    const railGeo = this.track(new THREE.BufferGeometry());
    railGeo.setAttribute('position', new THREE.Float32BufferAttribute(railPts, 3));
    this.group.add(new THREE.LineSegments(railGeo, this.inkMat));
  }

  buildMosaicTerraceAndEastStairs() {
    // Front-right elevated terrace with concentric-squares-inside-circle mosaic (y = 0.68)
    this.addBox(2.38, 0.68, 1.92, 2.02, 0.34, 2.15, this.facadeMat);

    const mosaicTop = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(2.22, 1.76)),
      this.mosaicMat,
    );
    mosaicTop.rotation.x = -Math.PI * 0.5;
    mosaicTop.position.set(2.02, 0.684, 2.15);
    mosaicTop.receiveShadow = true;
    this.group.add(mosaicTop);

    // Low perimeter terrace parapet rim
    this.addBox(2.4, 0.14, 0.1, 2.02, 0.75, 3.08, this.paperMat);

    // Corner vestibule box + East-facing staircase descending to right courtyard!
    this.addBox(0.75, 0.68, 0.85, 3.28, 0.34, 2.68, this.paperMat);

    const eastSteps = 7;
    const eastStartX = 3.22;
    const eastWidth = 0.92;
    const stepW = eastWidth / eastSteps;
    for (let i = 0; i < eastSteps; i++) {
      const h = 0.68 * (1 - i / eastSteps);
      this.addBox(
        stepW + 0.015,
        h,
        0.95,
        eastStartX + (i + 0.5) * stepW,
        h * 0.5,
        1.78,
        this.paperMat,
      );
    }
  }

  buildLeftTropicariumAnnex() {
    // Low flat-roofed annex wing connecting left foyer toward the Ferris Wheel
    this.addBox(2.05, 0.94, 1.75, -3.42, 0.47, 0.92, this.facadeMat);
    this.addBox(2.12, 0.06, 1.82, -3.42, 0.96, 0.92, this.paperShadeMat);
  }

  setNightFactor() {
    // Crisp daylight architectural ink-line style stays constant
  }

  dispose() {
    for (const res of this.disposables) {
      res.dispose?.();
    }
    this.disposables.length = 0;
  }
}
