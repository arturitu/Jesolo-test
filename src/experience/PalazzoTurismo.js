import * as THREE from 'three';
import {
  createCorrugatedVaultTexture,
  createEntranceLandingTexture,
  createPalazzoFacadeTexture,
} from './TextureFactory.js';

function createConcentricMosaicTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#e6dfd3';
  ctx.fillRect(0, 0, size, size);

  const rings = 6;
  for (let i = 0; i < rings; i++) {
    const pad = 28 + i * 34;
    const w = size - pad * 2;
    if (w <= 0) break;
    ctx.strokeStyle = i % 2 === 0 ? '#858b94' : '#b7bcc3';
    ctx.lineWidth = 10;
    ctx.strokeRect(pad, pad, w, w);
  }

  ctx.strokeStyle = 'rgba(110, 102, 90, 0.2)';
  ctx.lineWidth = 2;
  for (let i = 64; i < size; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export class PalazzoTurismo {
  constructor() {
    this.group = new THREE.Group();
    this.group.position.set(0.65, 0, -0.85);
    this.disposables = [];

    this.initMaterials();
    this.buildMainCoreAndCourtyard();
    this.buildThreeVaultClusters();
    this.buildTowers();
    this.buildFrontFoyerAndBridgeEntrance();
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
    const landingTex = this.track(createEntranceLandingTexture());
    const mosaicTex = this.track(createConcentricMosaicTexture());

    // Warm sunlit apricot-terracotta palette matching the clean maquette aesthetic
    this.terracottaMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xdca082,
        roughness: 0.88,
        metalness: 0.02,
      }),
    );

    this.terracottaDarkMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xc48264,
        roughness: 0.9,
        metalness: 0.02,
      }),
    );

    this.facadeMat = this.track(
      new THREE.MeshStandardMaterial({
        map: facadeTex,
        color: 0xebd8cb,
        roughness: 0.85,
        metalness: 0.02,
      }),
    );

    this.creamTrimMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xf4eee3,
        roughness: 0.8,
        metalness: 0.02,
      }),
    );

    this.travertineMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xe6ded0,
        roughness: 0.88,
        metalness: 0.02,
      }),
    );

    this.darkSlateRoofMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x626770,
        roughness: 0.92,
        metalness: 0.04,
      }),
    );

    this.underpassShadowMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x262c34,
        roughness: 0.98,
        metalness: 0.0,
      }),
    );

    this.vaultCreamMat = this.track(
      new THREE.MeshStandardMaterial({
        map: vaultTex,
        color: 0xe8dfd1,
        roughness: 0.65,
        metalness: 0.14,
      }),
    );

    this.vaultCoolMat = this.track(
      new THREE.MeshStandardMaterial({
        map: vaultTex,
        color: 0xb7bcc3,
        roughness: 0.66,
        metalness: 0.18,
      }),
    );

    this.steelTrussMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xc2c8cf,
        roughness: 0.52,
        metalness: 0.35,
      }),
    );

    this.glassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x3b6378,
        emissive: 0x102836,
        emissiveIntensity: 0.25,
        roughness: 0.24,
        metalness: 0.38,
      }),
    );

    this.turquoiseAccentMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x46c2cb,
        roughness: 0.45,
        metalness: 0.1,
      }),
    );

    this.landingMat = this.track(
      new THREE.MeshStandardMaterial({
        map: landingTex,
        roughness: 0.86,
        metalness: 0.02,
      }),
    );

    this.mosaicMat = this.track(
      new THREE.MeshStandardMaterial({
        map: mosaicTex,
        roughness: 0.86,
        metalness: 0.02,
      }),
    );

    this.planterGrassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x7cb356,
        roughness: 0.94,
        metalness: 0.0,
      }),
    );
  }

  buildMainCoreAndCourtyard() {
    // Core stepped footprint matching the PalaInvent maquette
    const core = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(6.7, 1.88, 3.85)),
      this.terracottaMat,
    );
    core.position.set(0, 0.94, -0.35);
    core.castShadow = true;
    core.receiveShadow = true;
    this.group.add(core);

    // Central courtyard slate roof surrounded by wide white architectural frame
    const centerRim = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.75, 0.14, 2.32)),
      this.creamTrimMat,
    );
    centerRim.position.set(-0.1, 1.93, -0.32);
    centerRim.castShadow = true;
    centerRim.receiveShadow = true;
    this.group.add(centerRim);

    const centerHall = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.12, 0.16, 1.72)),
      this.darkSlateRoofMat,
    );
    centerHall.position.set(-0.1, 1.94, -0.32);
    centerHall.receiveShadow = true;
    this.group.add(centerHall);

    // 4 small square rooftop vents inside the central courtyard roof
    const ventGeo = this.track(new THREE.BoxGeometry(0.18, 0.07, 0.18));
    for (const [vx, vz] of [
      [-0.55, -0.68],
      [0.35, -0.68],
      [-0.55, 0.04],
      [0.35, 0.04],
    ]) {
      const vent = new THREE.Mesh(ventGeo, this.creamTrimMat);
      vent.position.set(vx, 2.04, vz);
      this.group.add(vent);
    }

    // East curtain-wall facade with terracotta columns & glass glazing (+X flank)
    const eastWall = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.12, 1.82, 2.65)),
      this.terracottaDarkMat,
    );
    eastWall.position.set(3.36, 0.91, 0.08);
    this.group.add(eastWall);

    const eastGlass = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.14, 1.38, 2.32)),
      this.glassMat,
    );
    eastGlass.position.set(3.37, 0.98, 0.08);
    this.group.add(eastGlass);

    // Terracotta vertical pilasters dividing the east glass facade
    const pilasterGeo = this.track(new THREE.BoxGeometry(0.16, 1.84, 0.2));
    for (const pz of [-0.95, -0.32, 0.32, 0.95]) {
      const pilaster = new THREE.Mesh(pilasterGeo, this.terracottaMat);
      pilaster.position.set(3.37, 0.92, pz);
      pilaster.castShadow = true;
      this.group.add(pilaster);
    }
  }

  buildLatticeTruss(length, axis = 'z') {
    const truss = new THREE.Group();
    const beamGeo = this.track(new THREE.BoxGeometry(0.05, 0.05, length));
    const postGeo = this.track(new THREE.BoxGeometry(0.04, 0.28, 0.04));

    const bottom = new THREE.Mesh(beamGeo, this.steelTrussMat);
    bottom.position.y = 0.025;
    truss.add(bottom);

    const top = new THREE.Mesh(beamGeo, this.steelTrussMat);
    top.position.y = 0.28;
    truss.add(top);

    const posts = Math.max(4, Math.floor(length / 0.26));
    for (let i = 0; i <= posts; i++) {
      const z = -length * 0.5 + (i / posts) * length;
      const post = new THREE.Mesh(postGeo, this.steelTrussMat);
      post.position.set(0, 0.15, z);
      truss.add(post);
    }

    if (axis === 'x') {
      truss.rotation.y = Math.PI * 0.5;
    }
    return truss;
  }

  buildThreeVaultClusters() {
    // 1. WEST WING (-X): 3 cream barrel vaults running N-S (extruded along Z)
    const westVaultGeo = this.track(
      new THREE.CylinderGeometry(0.31, 0.31, 2.38, 16, 1, false, 0, Math.PI),
    );
    westVaultGeo.rotateZ(Math.PI * 0.5);
    westVaultGeo.rotateY(Math.PI * 0.5); // cylinder axis now along Z, arch along X
    westVaultGeo.scale(0.95, 0.68, 1);

    for (const vx of [-2.82, -2.26, -1.7]) {
      const vault = new THREE.Mesh(westVaultGeo, this.vaultCreamMat);
      vault.position.set(vx, 1.88, -0.45);
      vault.castShadow = true;
      vault.receiveShadow = true;
      this.group.add(vault);
    }

    // West outer open steel lattice truss crown along -X edge
    const westTruss = this.buildLatticeTruss(2.38, 'z');
    westTruss.position.set(-3.18, 1.9, -0.45);
    this.group.add(westTruss);

    // 2. NORTH-EAST WING (-Z): 2 cooler gray barrel vaults running E-W (extruded along X)
    const neVaultGeo = this.track(
      new THREE.CylinderGeometry(0.32, 0.32, 2.52, 16, 1, false, 0, Math.PI),
    );
    neVaultGeo.rotateZ(Math.PI * 0.5); // axis along X, arch along Z
    neVaultGeo.scale(1, 0.68, 1);

    for (const vz of [-1.85, -1.24]) {
      const vault = new THREE.Mesh(neVaultGeo, this.vaultCoolMat);
      vault.position.set(1.75, 1.88, vz);
      vault.castShadow = true;
      vault.receiveShadow = true;
      this.group.add(vault);
    }

    // 3. SOUTH-EAST WING (+X): 3 cream barrel vaults running E-W (extruded along X)
    const eastVaultGeo = this.track(
      new THREE.CylinderGeometry(0.31, 0.31, 2.25, 16, 1, false, 0, Math.PI),
    );
    eastVaultGeo.rotateZ(Math.PI * 0.5); // axis along X, arch along Z
    eastVaultGeo.scale(1, 0.7, 1);

    for (const vz of [-0.55, 0.06, 0.67]) {
      const vault = new THREE.Mesh(eastVaultGeo, this.vaultCreamMat);
      vault.position.set(2.22, 1.88, vz);
      vault.castShadow = true;
      vault.receiveShadow = true;
      this.group.add(vault);
    }

    // Iconic East rooftop steel truss + 3 miniature flags overlooking the east lawn
    const eastTruss = this.buildLatticeTruss(2.25, 'z');
    eastTruss.position.set(3.35, 1.92, 0.06);
    this.group.add(eastTruss);

    const poleGeo = this.track(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 6));
    const flagGeo = this.track(new THREE.BoxGeometry(0.02, 0.11, 0.16));
    const flagColors = [0xd9383a, 0x2f69c9, 0xf2f4f8];
    [-0.58, 0.06, 0.7].forEach((fz, idx) => {
      const pole = new THREE.Mesh(poleGeo, this.steelTrussMat);
      pole.position.set(3.36, 2.28, fz);
      this.group.add(pole);

      const flagMat = this.track(
        new THREE.MeshStandardMaterial({ color: flagColors[idx], roughness: 0.7 }),
      );
      const flag = new THREE.Mesh(flagGeo, flagMat);
      flag.position.set(3.36, 2.42, fz + 0.08);
      this.group.add(flag);
    });

    // === Signature Sloped Diagonal Terracotta Flank Buttresses ===
    const slopeShape = new THREE.Shape();
    slopeShape.moveTo(0, 0);
    slopeShape.lineTo(0.95, 0);
    slopeShape.lineTo(0.95, 0.82);
    slopeShape.lineTo(0, 1.88);
    slopeShape.closePath();

    const slopeGeo = this.track(
      new THREE.ExtrudeGeometry(slopeShape, {
        depth: 1.85,
        bevelEnabled: false,
      }),
    );
    slopeGeo.rotateY(-Math.PI * 0.5);

    // Front-west sloped wall & Front-east sloped wall
    for (const endX of [-1.45, 3.35]) {
      const buttress = new THREE.Mesh(slopeGeo, this.terracottaMat);
      buttress.position.set(endX, 0, 0.88);
      buttress.castShadow = true;
      buttress.receiveShadow = true;
      this.group.add(buttress);
    }

    // Rear-east sloped buttress flanking NE cool vaults
    const rearSlope = new THREE.Mesh(slopeGeo, this.terracottaDarkMat);
    rearSlope.rotation.y = Math.PI * 0.5;
    rearSlope.position.set(2.85, 0, -2.18);
    rearSlope.castShadow = true;
    rearSlope.receiveShadow = true;
    this.group.add(rearSlope);
  }

  buildTowers() {
    // Corner stair towers framing the central hall and front foyer
    const towers = [
      { x: -1.45, z: 0.62, w: 0.78, h: 2.38, d: 0.78 }, // central-front-left
      { x: 0.92, z: 0.78, w: 0.78, h: 2.38, d: 0.78 },  // central-front-right
      { x: -1.18, z: -1.58, w: 0.74, h: 2.36, d: 0.74 }, // rear-left
      { x: 1.25, z: -1.35, w: 0.74, h: 2.36, d: 0.74 },  // rear-right
      { x: -2.02, z: 1.82, w: 0.78, h: 1.94, d: 0.78 },  // foyer-left
    ];

    for (const t of towers) {
      const body = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(t.w, t.h, t.d)),
        this.terracottaMat,
      );
      body.position.set(t.x, t.h * 0.5, t.z);
      body.castShadow = true;
      body.receiveShadow = true;
      this.group.add(body);

      const rim = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(t.w + 0.06, 0.07, t.d + 0.06)),
        this.creamTrimMat,
      );
      rim.position.set(t.x, t.h + 0.02, t.z);
      this.group.add(rim);

      const cap = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(t.w * 0.62, 0.08, t.d * 0.62)),
        this.darkSlateRoofMat,
      );
      cap.position.set(t.x, t.h + 0.08, t.z);
      this.group.add(cap);

      // Vertical dark corner glazing strip
      const glass = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(0.24, t.h * 0.74, 0.24)),
        this.glassMat,
      );
      glass.position.set(
        t.x + (t.x < 0 ? -t.w * 0.36 : t.w * 0.36),
        t.h * 0.54,
        t.z + (t.z < 0 ? -t.d * 0.36 : t.d * 0.36),
      );
      this.group.add(glass);
    }

    // Front-right elongated narrow foyer tower visible in maquette reference
    const frontThinTower = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.54, 1.72, 0.96)),
      this.terracottaMat,
    );
    frontThinTower.position.set(0.05, 0.86, 2.18);
    frontThinTower.castShadow = true;
    frontThinTower.receiveShadow = true;
    this.group.add(frontThinTower);

    const thinGlass = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.2, 1.32, 0.32)),
      this.glassMat,
    );
    thinGlass.position.set(0.05, 0.9, 2.52);
    this.group.add(thinGlass);

    const thinCap = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.58, 0.07, 1.0)),
      this.creamTrimMat,
    );
    thinCap.position.set(0.05, 1.74, 2.18);
    this.group.add(thinCap);
  }

  buildFrontFoyerAndBridgeEntrance() {
    // Front foyer volume connecting front towers (-2.25..1.18, z: 1.15..2.42)
    const foyer = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(3.45, 1.24, 1.25)),
      this.facadeMat,
    );
    foyer.position.set(-0.55, 0.62, 1.78);
    foyer.castShadow = true;
    foyer.receiveShadow = true;
    this.group.add(foyer);

    // Flat slate foyer roof
    const foyerRoof = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(3.52, 0.07, 1.32)),
      this.darkSlateRoofMat,
    );
    foyerRoof.position.set(-0.55, 1.26, 1.78);
    foyerRoof.receiveShadow = true;
    this.group.add(foyerRoof);

    // Cream foyer cornice rim
    const foyerTrim = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(3.56, 0.05, 1.36)),
      this.creamTrimMat,
    );
    foyerTrim.position.set(-0.55, 1.21, 1.78);
    this.group.add(foyerTrim);

    // Signature rooftop HVAC mechanical hood unit
    const hvac = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.95, 0.24, 0.56)),
      this.creamTrimMat,
    );
    hvac.position.set(-0.68, 1.4, 1.56);
    hvac.castShadow = true;
    this.group.add(hvac);

    const hvacLouver = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.42, 0.14, 0.06)),
      this.underpassShadowMat,
    );
    hvacLouver.position.set(-0.68, 1.38, 1.84);
    this.group.add(hvacLouver);

    // Front glass portal
    const frontGlass = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(1.45, 0.72, 0.08)),
      this.glassMat,
    );
    frontGlass.position.set(-0.78, 0.84, 2.42);
    this.group.add(frontGlass);

    // === Signature Elevated Bridge Landing + Dark Underpass Tunnel ===
    const underpassVoid = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(1.95, 0.42, 1.15)),
      this.underpassShadowMat,
    );
    underpassVoid.position.set(-0.78, 0.21, 2.84);
    this.group.add(underpassVoid);

    const pierGeo = this.track(new THREE.BoxGeometry(0.24, 0.44, 1.32));
    for (const px of [-1.85, 0.28]) {
      const pier = new THREE.Mesh(pierGeo, this.travertineMat);
      pier.position.set(px, 0.22, 2.92);
      pier.castShadow = true;
      pier.receiveShadow = true;
      this.group.add(pier);
    }

    const landingBody = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.38, 0.22, 1.36)),
      this.travertineMat,
    );
    landingBody.position.set(-0.78, 0.53, 2.92);
    landingBody.castShadow = true;
    landingBody.receiveShadow = true;
    this.group.add(landingBody);

    const landingMosaicTop = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(2.22, 1.24)),
      this.landingMat,
    );
    landingMosaicTop.rotation.x = -Math.PI * 0.5;
    landingMosaicTop.position.set(-0.78, 0.642, 2.92);
    landingMosaicTop.receiveShadow = true;
    this.group.add(landingMosaicTop);

    // === White & Turquoise Entrance Canopy ===
    const canopyRoof = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(1.56, 0.09, 0.92)),
      this.creamTrimMat,
    );
    canopyRoof.position.set(-0.78, 1.08, 2.68);
    canopyRoof.castShadow = true;
    canopyRoof.receiveShadow = true;
    this.group.add(canopyRoof);

    const canopyTurquoiseRim = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(1.6, 0.045, 0.96)),
      this.turquoiseAccentMat,
    );
    canopyTurquoiseRim.position.set(-0.78, 1.02, 2.68);
    this.group.add(canopyTurquoiseRim);

    const canopyColGeo = this.track(new THREE.CylinderGeometry(0.032, 0.032, 0.4, 8));
    for (const cx of [-1.42, -0.14]) {
      const col = new THREE.Mesh(canopyColGeo, this.creamTrimMat);
      col.position.set(cx, 0.84, 3.04);
      col.castShadow = true;
      this.group.add(col);
    }

    // === Grand South Travertine Staircase (descending z: 3.60 -> 4.95, y: 0.64 -> 0) ===
    const stepCount = 8;
    const stairStartZ = 3.6;
    const stairDepth = 1.35;
    const stepDepth = stairDepth / stepCount;
    const totalHeight = 0.64;

    for (let i = 0; i < stepCount; i++) {
      const h = totalHeight * (1 - i / stepCount);
      const step = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(2.12, h, stepDepth + 0.02)),
        this.travertineMat,
      );
      step.position.set(-0.78, h * 0.5, stairStartZ + (i + 0.5) * stepDepth);
      step.castShadow = true;
      step.receiveShadow = true;
      this.group.add(step);
    }

    const cheekShape = new THREE.Shape();
    cheekShape.moveTo(0, 0);
    cheekShape.lineTo(1.38, 0);
    cheekShape.lineTo(1.38, 0.12);
    cheekShape.lineTo(0, 0.72);
    cheekShape.closePath();

    const cheekGeo = this.track(
      new THREE.ExtrudeGeometry(cheekShape, {
        depth: 0.14,
        bevelEnabled: false,
      }),
    );
    cheekGeo.rotateY(-Math.PI * 0.5);

    for (const cheekX of [-1.88, 0.42]) {
      const cheek = new THREE.Mesh(cheekGeo, this.travertineMat);
      cheek.position.set(cheekX, 0, 3.58);
      cheek.castShadow = true;
      cheek.receiveShadow = true;
      this.group.add(cheek);
    }
  }

  buildMosaicTerraceAndEastStairs() {
    // Front-right raised terrace with 6 concentric square rings (y = 0.68)
    const terrace = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.22, 0.68, 1.82)),
      this.travertineMat,
    );
    terrace.position.set(1.98, 0.34, 2.02);
    terrace.castShadow = true;
    terrace.receiveShadow = true;
    this.group.add(terrace);

    // Subtle dark glass under-terrace door visible from east courtyard
    const underDoor = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.14, 0.46, 0.52)),
      this.underpassShadowMat,
    );
    underDoor.position.set(3.08, 0.24, 1.45);
    this.group.add(underDoor);

    const mosaicTop = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(1.96, 1.62)),
      this.mosaicMat,
    );
    mosaicTop.rotation.x = -Math.PI * 0.5;
    mosaicTop.position.set(1.94, 0.682, 2.02);
    mosaicTop.receiveShadow = true;
    this.group.add(mosaicTop);

    // Signature green planter ledge on east rim of the terrace
    const planterBase = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.28, 0.16, 1.76)),
      this.travertineMat,
    );
    planterBase.position.set(2.96, 0.72, 2.02);
    this.group.add(planterBase);

    const planterGreen = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.24, 0.12, 1.68)),
      this.planterGrassMat,
    );
    planterGreen.position.set(2.96, 0.8, 2.02);
    planterGreen.castShadow = true;
    planterGreen.receiveShadow = true;
    this.group.add(planterGreen);

    // East-facing travertine staircase descending from terrace (x: 3.09 -> 3.98, y: 0.68 -> 0)
    const eastSteps = 7;
    const eastStartX = 3.09;
    const eastWidth = 0.88;
    const stepW = eastWidth / eastSteps;
    for (let i = 0; i < eastSteps; i++) {
      const h = 0.68 * (1 - i / eastSteps);
      const step = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(stepW + 0.02, h, 1.18)),
        this.travertineMat,
      );
      step.position.set(eastStartX + (i + 0.5) * stepW, h * 0.5, 2.15);
      step.castShadow = true;
      step.receiveShadow = true;
      this.group.add(step);
    }

    // Cheek walls along east stairs
    const eastCheekGeo = this.track(new THREE.BoxGeometry(0.92, 0.24, 0.14));
    for (const cz of [1.52, 2.78]) {
      const cheek = new THREE.Mesh(eastCheekGeo, this.terracottaMat);
      cheek.position.set(3.52, 0.34, cz);
      cheek.rotation.z = -0.35;
      cheek.castShadow = true;
      this.group.add(cheek);
    }
  }

  buildLeftTropicariumAnnex() {
    // Low terracotta/brick annex wing on front-left flank facing the Wheel plaza
    const annex = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.05, 0.94, 1.72)),
      this.terracottaMat,
    );
    annex.position.set(-3.38, 0.47, 0.88);
    annex.castShadow = true;
    annex.receiveShadow = true;
    this.group.add(annex);

    const annexTrim = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.12, 0.08, 1.78)),
      this.creamTrimMat,
    );
    annexTrim.position.set(-3.38, 0.94, 0.88);
    this.group.add(annexTrim);

    const annexRoof = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(1.94, 0.06, 1.62)),
      this.darkSlateRoofMat,
    );
    annexRoof.position.set(-3.38, 0.96, 0.88);
    annexRoof.receiveShadow = true;
    this.group.add(annexRoof);

    // Signature bright turquoise glass strip along Tropicarium facade
    const annexGlass = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(1.52, 0.36, 0.08)),
      this.turquoiseAccentMat,
    );
    annexGlass.position.set(-3.38, 0.56, 1.75);
    this.group.add(annexGlass);

    // Small roof skylights matching the maquette
    const skyGeo = this.track(new THREE.BoxGeometry(0.14, 0.05, 0.14));
    for (const sx of [-3.85, -3.38, -2.9]) {
      const sky = new THREE.Mesh(skyGeo, this.creamTrimMat);
      sky.position.set(sx, 1.0, 0.88);
      this.group.add(sky);
    }
  }

  setNightFactor(factor) {
    if (this.glassMat) {
      this.glassMat.emissiveIntensity = THREE.MathUtils.lerp(0.25, 0.9, factor);
    }
  }

  dispose() {
    for (const res of this.disposables) {
      res.dispose?.();
    }
    this.disposables.length = 0;
  }
}
