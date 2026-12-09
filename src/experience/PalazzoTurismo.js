import * as THREE from 'three';
import {
  createCorrugatedVaultTexture,
  createPalazzoFacadeTexture,
  createPalazzoSignTexture,
} from './TextureFactory.js';

/**
 * Faithful stylized architectural model of the real Palazzo del Turismo (PalaInvent)
 * in Piazza Brescia, Lido di Jesolo (inspired directly by the aerial photo):
 * - Warm peach-terracotta paneled plaster walls with recessed window grids
 * - Parallel corrugated silver-gray barrel-vaulted metal roof bays flanking a dark flat central hall
 * - Four corner stair/ventilation towers with dark corner glazing & white steel crowns
 * - Front dark-slate foyer deck + "PALAZZO DEL TURISMO" sign + grand travertine entrance staircase
 * - Front-right elevated terrace with its signature concentric geometric square mosaic
 */
export class PalazzoTurismo {
  constructor() {
    this.group = new THREE.Group();
    this.group.position.set(1.55, 0, -2.35);

    this.disposables = [];

    const facadeTex = this.track(createPalazzoFacadeTexture());
    const vaultTex = this.track(createCorrugatedVaultTexture());
    this.signTex = this.track(createPalazzoSignTexture());

    this.terracottaMat = this.track(
      new THREE.MeshStandardMaterial({
        map: facadeTex,
        color: 0xf7eee6,
        roughness: 0.9,
        metalness: 0.0,
      }),
    );
    this.terracottaLightMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xebd1bc,
        roughness: 0.92,
        metalness: 0.0,
      }),
    );
    this.roofVaultMat = this.track(
      new THREE.MeshStandardMaterial({
        map: vaultTex,
        color: 0xe6eaee,
        roughness: 0.62,
        metalness: 0.16,
      }),
    );
    this.darkRoofMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x3b424b,
        roughness: 0.88,
        metalness: 0.05,
      }),
    );
    this.glassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x365266,
        emissive: new THREE.Color(0xffc978),
        emissiveIntensity: 0.35,
        roughness: 0.25,
        metalness: 0.18,
      }),
    );
    this.entranceGlowMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xe2f5ff,
        emissive: new THREE.Color(0x9ee0ff),
        emissiveIntensity: 0.55,
        roughness: 0.3,
      }),
    );
    this.travertineMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xede6da,
        roughness: 0.94,
        metalness: 0.0,
      }),
    );
    this.steelCrownMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xe9ecee,
        roughness: 0.8,
        metalness: 0.08,
      }),
    );

    this.buildMainArenaAndVaults();
    this.buildSlopedWingsAndTowers();
    this.buildFrontFoyerAndGrandStairs();
    this.buildConcentricSquareTerrace();
  }

  track(resource) {
    this.disposables.push(resource);
    return resource;
  }

  createConcentricTerraceTexture() {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#e7dfd3';
    ctx.fillRect(0, 0, size, size);

    // Iconic concentric dark-gray stone squares seen on the front-right Palazzo terrace
    ctx.strokeStyle = '#6c6864';
    ctx.lineWidth = 7;
    for (let i = 0; i < 6; i++) {
      const inset = 20 + i * 17;
      ctx.strokeRect(inset, inset, size - inset * 2, size - inset * 2);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return this.track(tex);
  }

  buildMainArenaAndVaults() {
    // Central main arena volume
    const core = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(6.8, 1.95, 4.6)),
      this.terracottaMat,
    );
    core.position.set(0, 0.975, -0.55);
    core.castShadow = true;
    core.receiveShadow = true;
    this.group.add(core);

    // Recessed dark flat central roof skylight pad
    const centralRoof = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(3.1, 0.14, 2.9)),
      this.darkRoofMat,
    );
    centralRoof.position.set(0, 1.98, -0.6);
    centralRoof.receiveShadow = true;
    this.group.add(centralRoof);

    // Parallel silver-gray curved barrel-vaulted roof bays (4 on left flank, 4 on right flank)
    const vaultGeo = this.track(
      new THREE.CylinderGeometry(0.46, 0.46, 2.35, 14, 1, false, 0, Math.PI),
    );
    vaultGeo.rotateZ(Math.PI * 0.5);

    const bayZPositions = [-2.2, -1.22, -0.24, 0.74];
    for (const zPos of bayZPositions) {
      // Left barrel vault
      const leftVault = new THREE.Mesh(vaultGeo, this.roofVaultMat);
      leftVault.scale.set(1, 0.78, 1);
      leftVault.position.set(-2.35, 1.92, zPos);
      leftVault.castShadow = true;
      leftVault.receiveShadow = true;
      this.group.add(leftVault);

      // Right barrel vault
      const rightVault = new THREE.Mesh(vaultGeo, this.roofVaultMat);
      rightVault.scale.set(1, 0.78, 1);
      rightVault.position.set(2.35, 1.92, zPos);
      rightVault.castShadow = true;
      rightVault.receiveShadow = true;
      this.group.add(rightVault);
    }

    // Two wide rear barrel vaults spanning across the back arena roof
    const backVaultGeo = this.track(
      new THREE.CylinderGeometry(0.42, 0.42, 3.1, 14, 1, false, 0, Math.PI),
    );
    backVaultGeo.rotateZ(Math.PI * 0.5);
    const backVault = new THREE.Mesh(backVaultGeo, this.roofVaultMat);
    backVault.scale.set(1, 0.75, 1);
    backVault.position.set(0, 1.96, -2.35);
    backVault.castShadow = true;
    this.group.add(backVault);
  }

  buildSlopedWingsAndTowers() {
    // Signature diagonal sloped structural wing buttresses on outer left (-X) and right (+X)
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.lineTo(2.3, 0);
    wingShape.lineTo(2.3, 1.85);
    wingShape.lineTo(0, 1.05);
    wingShape.closePath();

    const wingGeo = this.track(
      new THREE.ExtrudeGeometry(wingShape, {
        depth: 0.48,
        bevelEnabled: false,
      }),
    );
    wingGeo.rotateY(Math.PI * 0.5);

    for (const xPos of [-3.85, 3.38]) {
      const wing = new THREE.Mesh(wingGeo, this.terracottaLightMat);
      wing.position.set(xPos, 0, 1.45);
      wing.castShadow = true;
      wing.receiveShadow = true;
      this.group.add(wing);
    }

    // Glass curtain inset on the visible right-east facade (as seen in the aerial photo)
    const eastGlass = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.08, 1.15, 2.4)),
      this.glassMat,
    );
    eastGlass.position.set(3.88, 1.02, -0.55);
    this.group.add(eastGlass);

    // 4 iconic corner stair towers with dark glass vertical bands & white crown cages
    const towerPositions = [
      [-2.85, 1.65],
      [0.45, 1.65],
      [-2.55, -2.35],
      [2.55, -2.35],
    ];
    const towerGeo = this.track(new THREE.BoxGeometry(0.95, 2.35, 0.95));
    const towerGlassGeo = this.track(new THREE.BoxGeometry(0.55, 1.65, 0.99));
    const crownGeo = this.track(new THREE.BoxGeometry(0.98, 0.24, 0.98));

    for (const [tx, tz] of towerPositions) {
      const tower = new THREE.Mesh(towerGeo, this.terracottaLightMat);
      tower.position.set(tx, 1.175, tz);
      tower.castShadow = true;
      tower.receiveShadow = true;
      this.group.add(tower);

      const glassBand = new THREE.Mesh(towerGlassGeo, this.glassMat);
      glassBand.position.set(tx, 1.02, tz);
      this.group.add(glassBand);

      const crown = new THREE.Mesh(crownGeo, this.steelCrownMat);
      crown.position.set(tx, 2.45, tz);
      this.group.add(crown);
    }
  }

  buildFrontFoyerAndGrandStairs() {
    // Front lower dark-roofed entrance foyer block
    const foyer = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(4.1, 1.22, 1.65)),
      this.terracottaMat,
    );
    foyer.position.set(-1.2, 0.61, 2.15);
    foyer.castShadow = true;
    foyer.receiveShadow = true;
    this.group.add(foyer);

    const foyerRoof = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(4.18, 0.1, 1.72)),
      this.darkRoofMat,
    );
    foyerRoof.position.set(-1.2, 1.25, 2.15);
    foyerRoof.receiveShadow = true;
    this.group.add(foyerRoof);

    // Bright glass entrance portal + "PALAZZO DEL TURISMO" sign header (matching reference!)
    const entranceGlass = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(1.45, 0.72, 0.08)),
      this.entranceGlowMat,
    );
    entranceGlass.position.set(-1.75, 0.62, 2.98);
    this.group.add(entranceGlass);

    const signMat = this.track(
      new THREE.MeshStandardMaterial({
        map: this.signTex,
        roughness: 0.7,
        metalness: 0.0,
      }),
    );
    const signBoard = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(1.52, 0.28, 0.06)),
      signMat,
    );
    signBoard.position.set(-1.75, 1.08, 3.02);
    signBoard.castShadow = true;
    this.group.add(signBoard);

    // Row of small square foyer facade windows
    const winGeo = this.track(new THREE.BoxGeometry(0.26, 0.34, 0.06));
    for (let i = 0; i < 4; i++) {
      const w = new THREE.Mesh(winGeo, this.glassMat);
      w.position.set(-0.62 + i * 0.42, 0.72, 2.98);
      this.group.add(w);
    }

    // Iconic wide white-travertine GRAND ENTRANCE STAIRCASE descending to Piazza Brescia!
    const stairSteps = 6;
    for (let s = 0; s < stairSteps; s++) {
      const t = s / (stairSteps - 1);
      const stepH = THREE.MathUtils.lerp(0.54, 0.09, t);
      const stepZ = 3.12 + s * 0.24;
      const step = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(1.65, stepH, 0.28)),
        this.travertineMat,
      );
      step.position.set(-1.75, stepH * 0.5, stepZ);
      step.castShadow = true;
      step.receiveShadow = true;
      this.group.add(step);
    }

    // Subtle side balustrade walls flanking the grand staircase
    const railShape = new THREE.Shape();
    railShape.moveTo(0, 0);
    railShape.lineTo(1.5, 0);
    railShape.lineTo(0, 0.62);
    railShape.closePath();
    const railGeo = this.track(
      new THREE.ExtrudeGeometry(railShape, { depth: 0.12, bevelEnabled: false }),
    );
    railGeo.rotateY(-Math.PI * 0.5);

    for (const xOff of [-0.92, 0.8]) {
      const rail = new THREE.Mesh(railGeo, this.travertineMat);
      rail.position.set(-1.75 + xOff, 0, 3.0);
      rail.castShadow = true;
      this.group.add(rail);
    }
  }

  buildConcentricSquareTerrace() {
    // Signature elevated front-right terrace with concentric square mosaic floor
    const terraceTex = this.createConcentricTerraceTexture();
    const topMat = this.track(
      new THREE.MeshStandardMaterial({
        map: terraceTex,
        roughness: 0.92,
        metalness: 0.0,
      }),
    );

    const terrace = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.65, 0.68, 2.15)),
      [
        this.terracottaLightMat,
        this.terracottaLightMat,
        topMat,
        this.terracottaLightMat,
        this.terracottaLightMat,
        this.terracottaLightMat,
      ],
    );
    terrace.position.set(2.15, 0.34, 2.12);
    terrace.castShadow = true;
    terrace.receiveShadow = true;
    this.group.add(terrace);

    // Subtle green planter terrace ledge on its far-right corner (just like the photo!)
    const planter = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.95, 0.28, 0.65)),
      this.track(
        new THREE.MeshStandardMaterial({ color: 0x628446, roughness: 0.94 }),
      ),
    );
    planter.position.set(3.45, 0.22, 2.65);
    planter.castShadow = true;
    planter.receiveShadow = true;
    this.group.add(planter);
  }

  setNightFactor(factor) {
    this.glassMat.emissiveIntensity = THREE.MathUtils.lerp(0.12, 1.3, factor);
    this.entranceGlowMat.emissiveIntensity = THREE.MathUtils.lerp(0.28, 1.65, factor);
  }

  dispose() {
    for (const item of this.disposables) {
      item.dispose();
    }
  }
}
