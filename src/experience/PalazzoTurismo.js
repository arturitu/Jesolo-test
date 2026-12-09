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
    this.buildFlushCornerBlocks();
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
  }

  buildMainCoreAndCourtyard() {
    // Clean main terracotta box core of PalaInvent (6.7 x 1.88 x 3.85)
    const core = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(6.7, 1.88, 3.85)),
      this.terracottaMat,
    );
    core.position.set(0, 0.94, -0.35);
    core.castShadow = true;
    core.receiveShadow = true;
    this.group.add(core);

    // Central courtyard slate roof framed by clean architectural trim (no protruding boxes)
    const centerRim = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.75, 0.1, 2.32)),
      this.creamTrimMat,
    );
    centerRim.position.set(-0.1, 1.92, -0.32);
    centerRim.castShadow = true;
    centerRim.receiveShadow = true;
    this.group.add(centerRim);

    const centerHall = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.2, 0.12, 1.78)),
      this.darkSlateRoofMat,
    );
    centerHall.position.set(-0.1, 1.92, -0.32);
    centerHall.receiveShadow = true;
    this.group.add(centerHall);

    // East curtain-wall facade with terracotta columns & glass glazing (+X flank)
    const eastGlass = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.12, 1.38, 2.45)),
      this.glassMat,
    );
    eastGlass.position.set(3.36, 0.98, 0.08);
    this.group.add(eastGlass);

    const pilasterGeo = this.track(new THREE.BoxGeometry(0.14, 1.84, 0.2));
    for (const pz of [-0.95, -0.32, 0.32, 0.95]) {
      const pilaster = new THREE.Mesh(pilasterGeo, this.terracottaMat);
      pilaster.position.set(3.36, 0.92, pz);
      this.group.add(pilaster);
    }
  }

  buildThreeVaultClusters() {
    // 1. WEST WING (-X): 3 smooth cream barrel vaults running N-S
    const westVaultGeo = this.track(
      new THREE.CylinderGeometry(0.31, 0.31, 2.38, 16, 1, false, 0, Math.PI),
    );
    westVaultGeo.rotateZ(Math.PI * 0.5);
    westVaultGeo.rotateY(Math.PI * 0.5);
    westVaultGeo.scale(0.95, 0.62, 1);

    for (const vx of [-2.82, -2.26, -1.7]) {
      const vault = new THREE.Mesh(westVaultGeo, this.vaultCreamMat);
      vault.position.set(vx, 1.88, -0.45);
      vault.castShadow = true;
      vault.receiveShadow = true;
      this.group.add(vault);
    }

    // 2. NORTH-EAST WING (-Z): 2 cool gray barrel vaults running E-W
    const neVaultGeo = this.track(
      new THREE.CylinderGeometry(0.32, 0.32, 2.52, 16, 1, false, 0, Math.PI),
    );
    neVaultGeo.rotateZ(Math.PI * 0.5);
    neVaultGeo.scale(1, 0.62, 1);

    for (const vz of [-1.85, -1.24]) {
      const vault = new THREE.Mesh(neVaultGeo, this.vaultCoolMat);
      vault.position.set(1.75, 1.88, vz);
      vault.castShadow = true;
      vault.receiveShadow = true;
      this.group.add(vault);
    }

    // 3. SOUTH-EAST WING (+X): 3 smooth cream barrel vaults running E-W
    const eastVaultGeo = this.track(
      new THREE.CylinderGeometry(0.31, 0.31, 2.25, 16, 1, false, 0, Math.PI),
    );
    eastVaultGeo.rotateZ(Math.PI * 0.5);
    eastVaultGeo.scale(1, 0.64, 1);

    for (const vz of [-0.55, 0.06, 0.67]) {
      const vault = new THREE.Mesh(eastVaultGeo, this.vaultCreamMat);
      vault.position.set(2.22, 1.88, vz);
      vault.castShadow = true;
      vault.receiveShadow = true;
      this.group.add(vault);
    }

    // Iconic Sloped Terracotta Wing Buttresses (cleanly integrated flanks)
    const slopeShape = new THREE.Shape();
    slopeShape.moveTo(0, 0);
    slopeShape.lineTo(0.92, 0);
    slopeShape.lineTo(0.92, 0.78);
    slopeShape.lineTo(0, 1.88);
    slopeShape.closePath();

    const slopeGeo = this.track(
      new THREE.ExtrudeGeometry(slopeShape, {
        depth: 1.85,
        bevelEnabled: false,
      }),
    );
    slopeGeo.rotateY(-Math.PI * 0.5);

    for (const endX of [-1.45, 3.35]) {
      const buttress = new THREE.Mesh(slopeGeo, this.terracottaMat);
      buttress.position.set(endX, 0, 0.88);
      buttress.castShadow = true;
      buttress.receiveShadow = true;
      this.group.add(buttress);
    }
  }

  buildFlushCornerBlocks() {
    // 4 architectural corner blocks integrated near-flush with the roof (no isolated tall spikes)
    const corners = [
      { x: -1.45, z: 0.62 },
      { x: 0.92, z: 0.78 },
      { x: -1.18, z: -1.58 },
      { x: 1.25, z: -1.35 },
    ];

    const bodyGeo = this.track(new THREE.BoxGeometry(0.76, 2.02, 0.76));
    const capGeo = this.track(new THREE.BoxGeometry(0.8, 0.05, 0.8));
    const glassGeo = this.track(new THREE.BoxGeometry(0.22, 1.56, 0.22));

    for (const c of corners) {
      const body = new THREE.Mesh(bodyGeo, this.terracottaDarkMat);
      body.position.set(c.x, 1.01, c.z);
      body.castShadow = true;
      body.receiveShadow = true;
      this.group.add(body);

      const cap = new THREE.Mesh(capGeo, this.creamTrimMat);
      cap.position.set(c.x, 2.04, c.z);
      cap.receiveShadow = true;
      this.group.add(cap);

      const glass = new THREE.Mesh(glassGeo, this.glassMat);
      glass.position.set(
        c.x + (c.x < 0 ? -0.28 : 0.28),
        1.08,
        c.z + (c.z < 0 ? -0.28 : 0.28),
      );
      this.group.add(glass);
    }
  }

  buildFrontFoyerAndBridgeEntrance() {
    // Clean wide front foyer (3.45 x 1.18 x 1.25) -> smooth flat slate roof at y = 1.2
    const foyer = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(3.45, 1.16, 1.25)),
      this.facadeMat,
    );
    foyer.position.set(-0.55, 0.58, 1.78);
    foyer.castShadow = true;
    foyer.receiveShadow = true;
    this.group.add(foyer);

    const foyerRoof = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(3.52, 0.06, 1.32)),
      this.darkSlateRoofMat,
    );
    foyerRoof.position.set(-0.55, 1.19, 1.78);
    foyerRoof.receiveShadow = true;
    this.group.add(foyerRoof);

    // Front glass portal
    const frontGlass = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(1.5, 0.68, 0.08)),
      this.glassMat,
    );
    frontGlass.position.set(-0.78, 0.82, 2.42);
    this.group.add(frontGlass);

    // === Elevated Bridge Landing (y = 0.66) + Dark Underpass Void ===
    const underpassVoid = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(1.95, 0.44, 1.15)),
      this.underpassShadowMat,
    );
    underpassVoid.position.set(-0.78, 0.22, 2.84);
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
    landingBody.position.set(-0.78, 0.55, 2.92);
    landingBody.castShadow = true;
    landingBody.receiveShadow = true;
    this.group.add(landingBody);

    const landingMosaicTop = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(2.22, 1.24)),
      this.landingMat,
    );
    landingMosaicTop.rotation.x = -Math.PI * 0.5;
    landingMosaicTop.position.set(-0.78, 0.662, 2.92);
    landingMosaicTop.receiveShadow = true;
    this.group.add(landingMosaicTop);

    // Sleek compact entrance canopy tucked cleanly against foyer wall
    const canopyRoof = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(1.52, 0.07, 0.72)),
      this.creamTrimMat,
    );
    canopyRoof.position.set(-0.78, 1.04, 2.66);
    canopyRoof.castShadow = true;
    this.group.add(canopyRoof);

    const canopyTurquoiseRim = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(1.56, 0.04, 0.76)),
      this.turquoiseAccentMat,
    );
    canopyTurquoiseRim.position.set(-0.78, 0.99, 2.66);
    this.group.add(canopyTurquoiseRim);

    // Wide smooth Grand South Travertine Staircase (y: 0.66 -> 0.0, zero protruding cheek walls)
    const stepCount = 8;
    const stairStartZ = 3.6;
    const stairDepth = 1.35;
    const stepDepth = stairDepth / stepCount;
    const totalHeight = 0.66;

    for (let i = 0; i < stepCount; i++) {
      const h = totalHeight * (1 - i / stepCount);
      const step = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(2.22, h, stepDepth + 0.02)),
        this.travertineMat,
      );
      step.position.set(-0.78, h * 0.5, stairStartZ + (i + 0.5) * stepDepth);
      step.castShadow = true;
      step.receiveShadow = true;
      this.group.add(step);
    }
  }

  buildMosaicTerraceAndEastStairs() {
    // Front-right concentric mosaic terrace matching the exact same clean y = 0.66 deck height
    const terrace = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.22, 0.66, 1.82)),
      this.travertineMat,
    );
    terrace.position.set(1.98, 0.33, 2.02);
    terrace.castShadow = true;
    terrace.receiveShadow = true;
    this.group.add(terrace);

    const mosaicTop = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(1.98, 1.62)),
      this.mosaicMat,
    );
    mosaicTop.rotation.x = -Math.PI * 0.5;
    mosaicTop.position.set(1.98, 0.662, 2.02);
    mosaicTop.receiveShadow = true;
    this.group.add(mosaicTop);

    // Clean East-facing travertine staircase descending smoothly to east courtyard (zero cheek protrusions)
    const eastSteps = 7;
    const eastStartX = 3.09;
    const eastWidth = 0.88;
    const stepW = eastWidth / eastSteps;
    for (let i = 0; i < eastSteps; i++) {
      const h = 0.66 * (1 - i / eastSteps);
      const step = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(stepW + 0.02, h, 1.32)),
        this.travertineMat,
      );
      step.position.set(eastStartX + (i + 0.5) * stepW, h * 0.5, 2.15);
      step.castShadow = true;
      step.receiveShadow = true;
      this.group.add(step);
    }
  }

  buildLeftTropicariumAnnex() {
    // Low clean Tropicarium annex wing (flat slate roof at y = 0.92, no protruding skylights)
    const annex = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.05, 0.9, 1.72)),
      this.terracottaMat,
    );
    annex.position.set(-3.38, 0.45, 0.88);
    annex.castShadow = true;
    annex.receiveShadow = true;
    this.group.add(annex);

    const annexRoof = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(1.98, 0.05, 1.66)),
      this.darkSlateRoofMat,
    );
    annexRoof.position.set(-3.38, 0.91, 0.88);
    annexRoof.receiveShadow = true;
    this.group.add(annexRoof);

    // Bright turquoise glass strip along Tropicarium facade
    const annexGlass = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(1.52, 0.36, 0.08)),
      this.turquoiseAccentMat,
    );
    annexGlass.position.set(-3.38, 0.54, 1.75);
    this.group.add(annexGlass);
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
