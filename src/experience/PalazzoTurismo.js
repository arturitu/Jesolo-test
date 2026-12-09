import * as THREE from 'three';
import {
  createConcentricMosaicTexture,
  createCorrugatedVaultTexture,
  createGlassGridTexture,
  createPalazzoFacadeTexture,
} from './TextureFactory.js';

/**
 * Full-scale, step-by-step Ligne-Claire 3D architectural reconstruction of Palazzo del Turismo
 * (PalaInvent) matched detail-for-detail to 1796859047627.jpg:
 * - Expanded ~1.4x footprint (core 9.6 x 2.55 x 5.6 at world 0.55, 0, -1.15)
 * - Every architectural volume outlined in crisp dark ink (EdgesGeometry)
 * - 3 ribbed barrel-vault clusters with actual 3D transverse arch ribs & glazed end-caps
 * - Full East (+X) hero facade: 4 piers, 3 multi-pane glass bays, central inset window, Warren truss & 4 flags
 * - 3 sloped diagonal buttress walls with recessed channels & framed square windows
 * - 4 courtyard towers (with rooftop mechanical fans + tall mast) & 2 tall front foyer glass-corner towers
 * - Front foyer with louvered HVAC penthouse, AC units, elevated bridge with real underpass,
 *   cantilevered canopy, split 2-lane 12-step grand staircase with 3 handrails & side embankment
 * - Front-right concentric-square-in-circle mosaic terrace, corner vestibule & East staircase
 * - Left Tropicarium annex with panoramic ribbon glass
 */
export class PalazzoTurismo {
  constructor() {
    this.group = new THREE.Group();
    this.group.position.set(0.55, 0, -1.15);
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
    const glassGridTex = this.track(createGlassGridTexture());
    const vaultTex = this.track(createCorrugatedVaultTexture());
    const mosaicTex = this.track(createConcentricMosaicTexture());

    this.paperMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xfefdfc,
        roughness: 0.92,
        metalness: 0.0,
      }),
    );

    this.paperShadeMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xf2f4f7,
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

    this.glassGridMat = this.track(
      new THREE.MeshStandardMaterial({
        map: glassGridTex,
        color: 0xffffff,
        roughness: 0.45,
        metalness: 0.05,
      }),
    );

    this.glassSoftMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xe7eff6,
        roughness: 0.42,
        metalness: 0.06,
      }),
    );

    this.vaultMat = this.track(
      new THREE.MeshStandardMaterial({
        map: vaultTex,
        color: 0xffffff,
        roughness: 0.84,
        metalness: 0.02,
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
        color: 0x1b1f27,
      }),
    );

    this.inkSoftMat = this.track(
      new THREE.LineBasicMaterial({
        color: 0x454d5a,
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

  /**
   * Builds a crisp 3D Warren diagonal-braced steel lattice truss (single LineSegments draw call).
   */
  buildLatticeTruss(length, height = 0.48, axis = 'z') {
    const truss = new THREE.Group();
    const pts = [];
    const half = length * 0.5;

    // Double top & bottom chords for crisp architectural weight
    pts.push(-half, 0, 0, half, 0, 0);
    pts.push(-half, height, 0, half, height, 0);
    pts.push(-half, height - 0.04, 0, half, height - 0.04, 0);

    const bays = Math.max(8, Math.round(length / 0.3));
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
    truss.add(new THREE.LineSegments(lineGeo, this.inkMat));

    if (axis === 'z') {
      truss.rotation.y = Math.PI * 0.5;
    }
    return truss;
  }

  /**
   * Adds a ribbed barrel vault with actual 3D ink arch ribs & vertical mullioned end-caps!
   */
  addRibbedVault({ x, y, z, radius, length, scaleY = 0.78, axis = 'x' }) {
    const vaultGeo = this.track(
      new THREE.CylinderGeometry(radius, radius, length, 18, 1, false, 0, Math.PI),
    );
    vaultGeo.rotateZ(Math.PI * 0.5);
    if (axis === 'z') {
      vaultGeo.rotateY(Math.PI * 0.5);
    }
    vaultGeo.scale(1, scaleY, 1);

    const mesh = new THREE.Mesh(vaultGeo, this.vaultMat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);

    // 3D ink transverse arch ribs every ~0.55 units + silhouette chords
    const ribPts = [];
    const ribCount = Math.max(4, Math.round(length / 0.52));
    const segs = 14;
    for (let r = 0; r <= ribCount; r++) {
      const along = -length * 0.5 + (r / ribCount) * length;
      for (let s = 0; s < segs; s++) {
        const a0 = (s / segs) * Math.PI;
        const a1 = ((s + 1) / segs) * Math.PI;
        const c0 = Math.cos(a0) * radius;
        const s0 = Math.sin(a0) * radius * scaleY;
        const c1 = Math.cos(a1) * radius;
        const s1 = Math.sin(a1) * radius * scaleY;
        if (axis === 'x') {
          ribPts.push(along, s0, c0, along, s1, c1);
        } else {
          ribPts.push(c0, s0, along, c1, s1, along);
        }
      }
      // Vertical end-cap mullions on both ends of the barrel vault
      if (r === 0 || r === ribCount) {
        for (const frac of [-0.65, -0.32, 0, 0.32, 0.65]) {
          const offset = frac * radius;
          const hEnd = Math.sqrt(Math.max(0, radius * radius - offset * offset)) * scaleY;
          if (axis === 'x') {
            ribPts.push(along, 0, offset, along, hEnd, offset);
          } else {
            ribPts.push(offset, 0, along, offset, hEnd, along);
          }
        }
      }
    }

    // Longitudinal crown & base lines
    const halfL = length * 0.5;
    if (axis === 'x') {
      ribPts.push(-halfL, radius * scaleY, 0, halfL, radius * scaleY, 0);
      ribPts.push(-halfL, 0, -radius, halfL, 0, -radius);
      ribPts.push(-halfL, 0, radius, halfL, 0, radius);
    } else {
      ribPts.push(0, radius * scaleY, -halfL, 0, radius * scaleY, halfL);
      ribPts.push(-radius, 0, -halfL, -radius, 0, halfL);
      ribPts.push(radius, 0, -halfL, radius, 0, halfL);
    }

    const lineGeo = this.track(new THREE.BufferGeometry());
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(ribPts, 3));
    const lines = new THREE.LineSegments(lineGeo, this.inkMat);
    lines.position.set(x, y, z);
    this.group.add(lines);
  }

  buildMainCoreAndCourtyard() {
    // Expansive main Palazzo core block (9.6 x 2.55 x 5.6)
    this.addBox(9.6, 2.55, 5.6, 0, 1.275, -0.45, this.paperMat);

    // Stepped central square skylight hall roof (y = 2.75)
    this.addBox(4.0, 0.2, 3.4, -0.1, 2.65, -0.4, this.paperMat);
    this.addBox(3.15, 0.08, 2.55, -0.1, 2.76, -0.4, this.paperShadeMat);

    // 4 crisp square rooftop skylight vents on the central hall corners
    for (const [vx, vz] of [
      [-0.95, -1.05],
      [0.75, -1.05],
      [-0.95, 0.25],
      [0.75, 0.25],
    ]) {
      this.addBox(0.28, 0.09, 0.28, vx, 2.83, vz, this.paperMat, { shadow: false });
    }
  }

  buildVaultClustersAndTrusses() {
    // 1. EAST (+X) WING: 3 large ribbed barrel vaults running E-W toward the East hero facade
    for (const vz of [-0.96, -0.02, 0.92]) {
      this.addRibbedVault({
        x: 3.32,
        y: 2.55,
        z: vz,
        radius: 0.44,
        length: 3.05,
        scaleY: 0.8,
        axis: 'x',
      });
    }

    // 2. NORTH-EAST REAR WING (-Z): 3 parallel ribbed barrel vaults running E-W
    for (const vz of [-2.95, -2.18, -1.45]) {
      if (vz < -1.9) {
        this.addRibbedVault({
          x: 2.15,
          y: 2.55,
          z: vz,
          radius: 0.39,
          length: 3.85,
          scaleY: 0.78,
          axis: 'x',
        });
      }
    }
    // Rear North-East steel lattice truss along far-back edge (-Z)
    const northTruss = this.buildLatticeTruss(3.85, 0.45, 'x');
    northTruss.position.set(2.15, 2.72, -3.38);
    this.group.add(northTruss);

    // 3. WEST (-X) WING: 3 parallel ribbed barrel vaults running N-S
    for (const vx of [-4.05, -3.22, -2.39]) {
      this.addRibbedVault({
        x: vx,
        y: 2.55,
        z: -0.72,
        radius: 0.41,
        length: 3.55,
        scaleY: 0.78,
        axis: 'z',
      });
    }

    // West outer open steel lattice truss + 2 rooftop antenna poles (matching drawing!)
    const westTruss = this.buildLatticeTruss(3.55, 0.48, 'z');
    westTruss.position.set(-4.62, 2.7, -0.72);
    this.group.add(westTruss);

    for (const az of [-1.85, -0.45]) {
      this.addBox(0.05, 0.75, 0.05, -4.62, 3.45, az, this.paperMat, { shadow: false });
    }
  }

  buildEastHeroFacade() {
    // Full tall East (+X) hero facade — the architectural centerpiece from the front-right camera!
    this.addBox(0.18, 2.6, 3.9, 4.82, 1.3, 0.0, this.paperMat);

    // 4 bold full-height masonry piers dividing 3 tall multi-pane glass curtain-wall bays
    for (const pz of [-1.42, -0.48, 0.48, 1.42]) {
      this.addBox(0.32, 2.68, 0.3, 4.88, 1.34, pz, this.paperMat);
    }

    // 3 recessed multi-pane glass bays
    for (const gz of [-0.95, 0.0, 0.95]) {
      this.addBox(0.12, 2.1, 0.64, 4.88, 1.34, gz, this.glassGridMat, { shadow: false });
    }

    // Signature central framed square portal window in the middle bay
    this.addBox(0.24, 0.68, 0.56, 4.94, 1.45, 0.0, this.paperMat);
    this.addBox(0.26, 0.52, 0.4, 4.95, 1.45, 0.0, this.glassSoftMat, { shadow: false });

    // Ground-level East facade doors
    this.addBox(0.2, 0.52, 0.48, 4.92, 0.45, 0.0, this.glassSoftMat, { shadow: false });

    // Full-length East Rooftop Warren Steel Lattice Truss + 4 Tall Flagpoles & Flags!
    const eastTruss = this.buildLatticeTruss(3.85, 0.54, 'z');
    eastTruss.position.set(4.92, 2.68, 0.0);
    this.group.add(eastTruss);

    const poleGeo = this.track(new THREE.CylinderGeometry(0.016, 0.016, 0.82, 6));
    const poleEdges = this.track(new THREE.EdgesGeometry(poleGeo, 20));
    const flagGeo = this.track(new THREE.BoxGeometry(0.024, 0.2, 0.34));

    for (const fz of [-1.38, -0.46, 0.46, 1.38]) {
      const pole = new THREE.Mesh(poleGeo, this.paperShadeMat);
      pole.position.set(4.95, 3.22, fz);
      this.group.add(pole);
      const pe = new THREE.LineSegments(poleEdges, this.inkMat);
      pe.position.copy(pole.position);
      this.group.add(pe);

      this.addOutlinedMesh(flagGeo, this.paperMat, 4.95, 3.5, fz + 0.17, { threshold: 20 });
    }

    // Stepped East Promenade Walkway + dedicated small East side staircase + 2 square bollards
    this.addBox(1.22, 0.24, 3.9, 5.45, 0.12, 0.0, this.paperShadeMat);
    for (let s = 0; s < 3; s++) {
      const h = 0.24 * (1 - s / 3);
      this.addBox(0.24, h, 1.15, 6.16 + s * 0.22, h * 0.5, 0.55, this.paperMat);
    }
    this.addBox(0.24, 0.24, 0.24, 6.45, 0.12, 1.48, this.paperMat);
    this.addBox(0.24, 0.24, 0.24, 6.85, 0.12, 1.48, this.paperMat);
  }

  buildSlopedButtresses() {
    // 1. HERO Front-Right Sloped Diagonal Buttress (rising from mosaic terrace to East corner!)
    const rightShape = new THREE.Shape();
    rightShape.moveTo(0, 0);
    rightShape.lineTo(1.75, 0);
    rightShape.lineTo(1.75, 1.02);
    rightShape.lineTo(0, 2.62);
    rightShape.closePath();

    const rightGeo = this.track(
      new THREE.ExtrudeGeometry(rightShape, { depth: 3.1, bevelEnabled: false }),
    );
    rightGeo.rotateY(-Math.PI * 0.5);
    this.addOutlinedMesh(rightGeo, this.paperMat, 4.86, 0, 1.38, { threshold: 20 });

    // Framed square side windows on the front-right sloped buttress (matching drawing!)
    this.addBox(0.38, 0.38, 0.06, 3.42, 1.42, 3.15, this.glassSoftMat, { shadow: false });
    this.addBox(0.34, 0.34, 0.06, 4.15, 1.18, 3.15, this.glassSoftMat, { shadow: false });

    // 2. Front-Left Sloped Diagonal Buttress (rising from Tropicarium to West vaults)
    const leftShape = new THREE.Shape();
    leftShape.moveTo(0, 0);
    leftShape.lineTo(1.75, 0);
    leftShape.lineTo(1.75, 1.05);
    leftShape.lineTo(0, 2.62);
    leftShape.closePath();

    const leftGeo = this.track(
      new THREE.ExtrudeGeometry(leftShape, { depth: 2.75, bevelEnabled: false }),
    );
    leftGeo.rotateY(-Math.PI * 0.5);
    this.addOutlinedMesh(leftGeo, this.paperMat, -2.08, 0, 1.28, { threshold: 20 });

    // 2 small square windows on outer face of front-left sloped buttress
    this.addBox(0.06, 0.34, 0.34, -4.85, 1.48, 1.95, this.glassSoftMat, { shadow: false });
    this.addBox(0.06, 0.34, 0.34, -4.85, 1.02, 2.45, this.glassSoftMat, { shadow: false });

    // 3. Back-Right Sloped Diagonal Buttress flanking the North-East rear vaults
    const rearGeo = this.track(
      new THREE.ExtrudeGeometry(rightShape, { depth: 1.95, bevelEnabled: false }),
    );
    rearGeo.rotateY(0);
    this.addOutlinedMesh(rearGeo, this.paperMat, 4.02, 0, -3.28, { threshold: 20 });
  }

  buildTowers() {
    // 4 Courtyard Corner Towers with multi-pane corner glazing, rooftop mechanical cages & fans!
    const courtyardTowers = [
      { x: -2.08, z: 1.02, h: 3.35 },
      { x: 1.38, z: 1.22, h: 3.35, mast: true },
      { x: -1.78, z: -2.28, h: 3.28 },
      { x: 1.88, z: -1.92, h: 3.28 },
    ];

    const fanGeo = this.track(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 14));
    const fanEdges = this.track(new THREE.EdgesGeometry(fanGeo, 22));

    for (const t of courtyardTowers) {
      this.addBox(1.18, t.h, 1.18, t.x, t.h * 0.5, t.z, this.paperMat);
      // Rooftop mechanical parapet rim
      this.addBox(1.24, 0.12, 1.24, t.x, t.h + 0.06, t.z, this.paperShadeMat);
      // Circular rooftop mechanical fan housing inside parapet
      const fan = new THREE.Mesh(fanGeo, this.paperMat);
      fan.position.set(t.x, t.h + 0.15, t.z);
      this.group.add(fan);
      const fe = new THREE.LineSegments(fanEdges, this.inkMat);
      fe.position.copy(fan.position);
      this.group.add(fe);

      // Multi-pane corner glass band
      this.addBox(
        0.34,
        t.h * 0.72,
        0.34,
        t.x + (t.x < 0 ? -0.45 : 0.45),
        t.h * 0.52,
        t.z + (t.z < 0 ? -0.45 : 0.45),
        this.glassGridMat,
        { shadow: false },
      );

      // Iconic tall lattice antenna mast on the front-right courtyard tower!
      if (t.mast) {
        const mastPts = [
          0, 0, 0, 0, 1.85, 0,
          -0.22, 1.48, 0, 0.22, 1.48, 0,
          0, 1.66, -0.18, 0, 1.66, 0.18,
          -0.14, 1.82, 0, 0.14, 1.82, 0,
        ];
        const mGeo = this.track(new THREE.BufferGeometry());
        mGeo.setAttribute('position', new THREE.Float32BufferAttribute(mastPts, 3));
        const mast = new THREE.LineSegments(mGeo, this.inkMat);
        mast.position.set(t.x, t.h + 0.18, t.z);
        this.group.add(mast);
      }
    }

    // 2 Tall Front Foyer Corner Towers with wraparound multi-pane vertical glass curtain walls!
    // Left Front Foyer Tower
    this.addBox(1.18, 2.78, 1.22, -2.92, 1.39, 2.68, this.paperMat);
    this.addBox(1.24, 0.12, 1.28, -2.92, 2.84, 2.68, this.paperShadeMat);
    this.addBox(0.54, 2.05, 0.54, -3.26, 1.44, 3.04, this.glassGridMat, { shadow: false });

    // Right Front Foyer Tower (tall narrow hero tower between foyer and mosaic terrace)
    this.addBox(0.96, 2.62, 1.46, 0.08, 1.31, 3.18, this.paperMat);
    this.addBox(1.02, 0.12, 1.52, 0.08, 2.68, 3.18, this.paperShadeMat);
    this.addBox(0.46, 1.92, 0.58, -0.22, 1.35, 3.64, this.glassGridMat, { shadow: false });
  }

  buildFrontFoyerAndGrandStairs() {
    // 2-story windowed Front Foyer volume connecting front towers
    this.addBox(5.05, 1.72, 1.88, -0.82, 0.86, 2.62, this.facadeMat);
    this.addBox(5.16, 0.09, 1.96, -0.82, 1.76, 2.62, this.paperShadeMat);

    // Central Rooftop HVAC Penthouse with louvered vents
    this.addBox(1.38, 0.42, 0.84, -1.02, 2.02, 2.28, this.paperMat);
    this.addBox(0.75, 0.24, 0.06, -1.02, 1.98, 2.72, this.glassGridMat, { shadow: false });

    // Small rooftop AC condenser units along the right foyer parapet (visible in drawing!)
    for (const [ax, az] of [
      [1.05, 2.95],
      [1.65, 2.95],
      [2.15, 2.35],
    ]) {
      this.addBox(0.22, 0.18, 0.18, ax, 1.88, az, this.paperMat, { shadow: false });
    }

    // Elevated Entrance Bridge Landing (y = 0.92) + Real Open Underpass Tunnel underneath!
    this.addBox(3.48, 0.26, 1.78, -1.22, 0.79, 4.18, this.paperMat);
    // Supporting bridge piers leaving open shadowed underpass
    this.addBox(0.32, 0.66, 1.7, -2.78, 0.33, 4.18, this.paperShadeMat);
    this.addBox(0.32, 0.66, 1.7, 0.34, 0.33, 4.18, this.paperShadeMat);

    // Cantilevered Rectangular Entrance Canopy + 4 slim entry columns + recessed glass lobby doors
    this.addBox(2.18, 0.22, 1.24, -1.22, 1.54, 3.88, this.paperMat);
    for (const cx of [-2.18, -1.58, -0.86, -0.26]) {
      this.addBox(0.07, 0.56, 0.07, cx, 1.2, 4.38, this.paperMat, { shadow: false });
    }
    this.addBox(1.75, 0.68, 0.08, -1.22, 1.24, 3.58, this.glassGridMat, { shadow: false });

    // Bridge walkway balustrades connecting foyer to stairs & right tower
    const balPts = [];
    // Right walkway railing along front of foyer
    balPts.push(0.45, 0.92, 4.25, 2.15, 0.92, 4.25);
    balPts.push(0.45, 1.14, 4.25, 2.15, 1.14, 4.25);
    for (let x = 0.45; x <= 2.15; x += 0.24) {
      balPts.push(x, 0.92, 4.25, x, 1.14, 4.25);
    }
    const balGeo = this.track(new THREE.BufferGeometry());
    balGeo.setAttribute('position', new THREE.Float32BufferAttribute(balPts, 3));
    this.group.add(new THREE.LineSegments(balGeo, this.inkMat));

    // === Monumental Split 2-Lane Grand South Staircase (12 steps, 3 balustrade handrails!) ===
    const stepCount = 12;
    const stairStartZ = 5.06;
    const stairDepth = 2.05;
    const stepDepth = stairDepth / stepCount;
    const totalHeight = 0.92;

    for (let i = 0; i < stepCount; i++) {
      const h = totalHeight * (1 - i / stepCount);
      this.addBox(
        3.22,
        h,
        stepDepth + 0.02,
        -1.22,
        h * 0.5,
        stairStartZ + (i + 0.5) * stepDepth,
        this.paperMat,
      );
    }

    // 3 Crisp Balustrade Handrail Dividers (left, center lane split, right) with vertical balusters!
    const railPts = [];
    for (const rx of [-2.8, -1.22, 0.36]) {
      railPts.push(rx, 0.92, stairStartZ, rx, 1.18, stairStartZ);
      railPts.push(rx, 1.18, stairStartZ, rx, 0.26, stairStartZ + stairDepth);
      railPts.push(rx, 0.0, stairStartZ + stairDepth, rx, 0.26, stairStartZ + stairDepth);
      // Vertical baluster posts along the slope
      for (let b = 1; b < 7; b++) {
        const t = b / 7;
        const bz = stairStartZ + t * stairDepth;
        const by = THREE.MathUtils.lerp(0.92, 0.0, t);
        railPts.push(rx, by, bz, rx, by + 0.26, bz);
      }
    }
    const railGeo = this.track(new THREE.BufferGeometry());
    railGeo.setAttribute('position', new THREE.Float32BufferAttribute(railPts, 3));
    this.group.add(new THREE.LineSegments(railGeo, this.inkMat));

    // Diagonal sloped ramp/embankment tucked cleanly to the right of the grand stairs
    const rampShape = new THREE.Shape();
    rampShape.moveTo(0, 0);
    rampShape.lineTo(2.05, 0);
    rampShape.lineTo(0, 0.72);
    rampShape.closePath();
    const rampGeo = this.track(
      new THREE.ExtrudeGeometry(rampShape, { depth: 0.32, bevelEnabled: false }),
    );
    rampGeo.rotateY(-Math.PI * 0.5);
    this.addOutlinedMesh(rampGeo, this.paperShadeMat, 0.68, 0, 5.06, { threshold: 20 });
  }

  buildMosaicTerraceAndEastStairs() {
    // Expansive Front-Right Elevated Terrace (y = 0.94) with Concentric-Squares-in-Circle Mosaic!
    this.addBox(3.45, 0.94, 2.75, 2.88, 0.47, 3.05, this.facadeMat);

    const mosaicTop = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(3.22, 2.52)),
      this.mosaicMat,
    );
    mosaicTop.rotation.x = -Math.PI * 0.5;
    mosaicTop.position.set(2.88, 0.945, 3.05);
    mosaicTop.receiveShadow = true;
    this.group.add(mosaicTop);

    // Low perimeter terrace parapet rim
    this.addBox(3.48, 0.18, 0.14, 2.88, 1.03, 4.38, this.paperMat);

    // Front-Right Corner Vestibule Box with crisp recessed side doorway facing the East plaza!
    this.addBox(1.12, 0.98, 1.18, 4.65, 0.49, 3.82, this.paperMat);
    this.addBox(0.32, 0.58, 0.08, 4.65, 0.29, 4.42, this.glassSoftMat, { shadow: false });

    // Dedicated East-Facing 10-Step Staircase with sloped cheek walls descending to the East Courtyard!
    const eastSteps = 10;
    const eastStartX = 4.62;
    const eastWidth = 1.32;
    const stepW = eastWidth / eastSteps;
    for (let i = 0; i < eastSteps; i++) {
      const h = 0.94 * (1 - i / eastSteps);
      this.addBox(
        stepW + 0.02,
        h,
        1.32,
        eastStartX + (i + 0.5) * stepW,
        h * 0.5,
        2.58,
        this.paperMat,
      );
    }

    // Sloped cheek walls flanking the East stairs
    const cheekShape = new THREE.Shape();
    cheekShape.moveTo(0, 0);
    cheekShape.lineTo(1.36, 0);
    cheekShape.lineTo(1.36, 0.22);
    cheekShape.lineTo(0, 1.08);
    cheekShape.closePath();
    const cheekGeo = this.track(
      new THREE.ExtrudeGeometry(cheekShape, { depth: 0.16, bevelEnabled: false }),
    );
    this.addOutlinedMesh(cheekGeo, this.paperMat, 4.6, 0, 1.84, { threshold: 20 });
    this.addOutlinedMesh(cheekGeo, this.paperMat, 4.6, 0, 3.24, { threshold: 20 });
  }

  buildLeftTropicariumAnnex() {
    // Low flat-roofed Tropicarium wing connecting left foyer toward the Ferris Wheel
    this.addBox(2.95, 1.32, 2.5, -4.85, 0.66, 1.32, this.paperMat);
    this.addBox(3.06, 0.1, 2.6, -4.85, 1.37, 1.32, this.paperShadeMat);
    // Wide panoramic horizontal ribbon display window along front facade
    this.addBox(2.35, 0.56, 0.08, -4.85, 0.82, 2.58, this.glassGridMat, { shadow: false });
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
