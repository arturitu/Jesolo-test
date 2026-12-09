import * as THREE from 'three';
import {
  createCorrugatedVaultTexture,
  createPalazzoFacadeTexture,
  createPalazzoSignTexture,
} from './TextureFactory.js';

/**
 * Faithful stylized toy-maquette model of the real Palazzo del Turismo (PalaInvent)
 * matched 1:1 to Google Maps & the clean diorama reference:
 * - Centered at world (0.45, 0, -1.05)
 * - Central flat dark hall framed in cream
 * - 3 North-South corrugated barrel vaults on each flank + 2 East-West vaults at the rear
 * - 4 corner towers topped with signature pale-cyan glass crowns
 * - Front dark foyer + PALAZZO DEL TURISMO sign + grand travertine stairs + mosaic terrace
 * - Reddish-terracotta Tropicarium annex tucked on the front-left flank
 */
export class PalazzoTurismo {
  constructor() {
    this.group = new THREE.Group();
    this.group.position.set(0.45, 0, -1.05);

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
    this.tropicariumMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xc26c58,
        roughness: 0.9,
        metalness: 0.0,
      }),
    );
    this.roofVaultMat = this.track(
      new THREE.MeshStandardMaterial({
        map: vaultTex,
        color: 0xe8ecee,
        roughness: 0.62,
        metalness: 0.14,
      }),
    );
    this.darkRoofMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x454c54,
        roughness: 0.88,
        metalness: 0.04,
      }),
    );
    this.glassMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x3b586c,
        emissive: new THREE.Color(0xffc978),
        emissiveIntensity: 0.2,
        roughness: 0.28,
        metalness: 0.16,
      }),
    );
    this.towerCrownMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x9cd8e6,
        emissive: new THREE.Color(0x69b8cc),
        emissiveIntensity: 0.18,
        roughness: 0.32,
        metalness: 0.08,
      }),
    );
    this.entranceGlowMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xe2f5ff,
        emissive: new THREE.Color(0x9ee0ff),
        emissiveIntensity: 0.4,
        roughness: 0.3,
      }),
    );
    this.travertineMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xeee7da,
        roughness: 0.94,
        metalness: 0.0,
      }),
    );
    this.steelCrownMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xebeef0,
        roughness: 0.78,
        metalness: 0.08,
      }),
    );

    this.buildMainArenaAndVaults();
    this.buildSlopedWingsAndTowers();
    this.buildFrontFoyerAndGrandStairs();
    this.buildConcentricSquareTerrace();
    this.buildTropicariumAnnex();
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
    // Central main arena volume (matches Google Maps 6.8 x 4.0 core)
    const core = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(6.8, 1.88, 3.9)),
      this.terracottaMat,
    );
    core.position.set(0, 0.94, -0.35);
    core.castShadow = true;
    core.receiveShadow = true;
    this.group.add(core);

    // Cream frame surrounding the central square dark hall roof
    const centerFrame = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.85, 0.14, 2.35)),
      this.steelCrownMat,
    );
    centerFrame.position.set(0, 1.92, -0.2);
    centerFrame.receiveShadow = true;
    this.group.add(centerFrame);

    const centerHall = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.35, 0.16, 1.85)),
      this.darkRoofMat,
    );
    centerHall.position.set(0, 1.93, -0.2);
    centerHall.receiveShadow = true;
    this.group.add(centerHall);

    // 3 Parallel NORTH-SOUTH corrugated barrel vaults on LEFT & RIGHT wings (exact Google Maps orientation!)
    const sideVaultGeo = this.track(
      new THREE.CylinderGeometry(0.32, 0.32, 2.75, 16, 1, false, 0, Math.PI),
    );
    sideVaultGeo.rotateZ(Math.PI * 0.5);
    sideVaultGeo.rotateY(Math.PI * 0.5);
    sideVaultGeo.scale(1, 0.72, 1);

    const sideXs = [-2.95, -2.28, -1.61, 1.61, 2.28, 2.95];
    for (const vx of sideXs) {
      const vault = new THREE.Mesh(sideVaultGeo, this.roofVaultMat);
      vault.position.set(vx, 1.88, -0.3);
      vault.castShadow = true;
      vault.receiveShadow = true;
      this.group.add(vault);
    }

    // 2 Parallel EAST-WEST barrel vaults at the REAR (North) matching Google Maps!
    const rearVaultGeo = this.track(
      new THREE.CylinderGeometry(0.34, 0.34, 2.68, 16, 1, false, 0, Math.PI),
    );
    rearVaultGeo.rotateZ(Math.PI * 0.5);
    rearVaultGeo.scale(1, 0.74, 1);

    for (const vz of [-1.98, -1.45]) {
      const vault = new THREE.Mesh(rearVaultGeo, this.roofVaultMat);
      vault.position.set(0, 1.88, vz);
      vault.castShadow = true;
      vault.receiveShadow = true;
      this.group.add(vault);
    }
  }

  buildSlopedWingsAndTowers() {
    // Signature diagonal sloped side buttress wings along east & west flanks
    const wingShape = new THREE.Shape();
    wingShape.moveTo(-1.35, 0);
    wingShape.lineTo(1.75, 0);
    wingShape.lineTo(1.75, 0.72);
    wingShape.lineTo(-1.1, 1.88);
    wingShape.lineTo(-1.35, 1.88);
    wingShape.closePath();

    const wingGeo = this.track(
      new THREE.ExtrudeGeometry(wingShape, { depth: 0.38, bevelEnabled: false }),
    );
    wingGeo.rotateY(-Math.PI * 0.5);

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(wingGeo, this.terracottaLightMat);
      wing.position.set(side === -1 ? -3.32 : 3.7, 0, -0.35);
      wing.castShadow = true;
      wing.receiveShadow = true;
      this.group.add(wing);
    }

    // Rear diagonal corner wings (exact triangular cuts visible in Google Maps north corners!)
    const rearWingGeo = this.track(new THREE.BoxGeometry(1.55, 1.25, 0.95));
    for (const side of [-1, 1]) {
      const rw = new THREE.Mesh(rearWingGeo, this.terracottaLightMat);
      rw.position.set(side * 2.45, 0.625, -2.05);
      rw.rotation.y = side * -0.45;
      rw.castShadow = true;
      rw.receiveShadow = true;
      this.group.add(rw);
    }

    // 4 Corner towers flanking the central courtyard & foyer, topped with cyan glass crowns!
    const towerCoords = [
      [-1.58, 1.25], // Front-left entrance tower
      [0.72, 1.25],  // Front-right foyer tower
      [-1.48, -1.35], // Rear-left tower
      [1.48, -1.35],  // Rear-right tower
    ];

    const towerGeo = this.track(new THREE.BoxGeometry(0.76, 2.28, 0.76));
    const towerGlassGeo = this.track(new THREE.BoxGeometry(0.8, 1.25, 0.42));
    const crownGlassGeo = this.track(new THREE.BoxGeometry(0.68, 0.24, 0.68));
    const crownTrimGeo = this.track(new THREE.BoxGeometry(0.82, 0.06, 0.82));

    for (const [tx, tz] of towerCoords) {
      const tower = new THREE.Mesh(towerGeo, this.terracottaLightMat);
      tower.position.set(tx, 1.14, tz);
      tower.castShadow = true;
      tower.receiveShadow = true;
      this.group.add(tower);

      const glassBand = new THREE.Mesh(towerGlassGeo, this.glassMat);
      glassBand.position.set(tx, 0.98, tz);
      this.group.add(glassBand);

      const crownGlass = new THREE.Mesh(crownGlassGeo, this.towerCrownMat);
      crownGlass.position.set(tx, 2.4, tz);
      this.group.add(crownGlass);

      const crownTop = new THREE.Mesh(crownTrimGeo, this.steelCrownMat);
      crownTop.position.set(tx, 2.54, tz);
      crownTop.castShadow = true;
      this.group.add(crownTop);
    }
  }

  buildFrontFoyerAndGrandStairs() {
    // Front lower dark-roofed entrance foyer block
    const foyer = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(3.85, 1.18, 1.35)),
      this.terracottaMat,
    );
    foyer.position.set(-0.95, 0.59, 1.85);
    foyer.castShadow = true;
    foyer.receiveShadow = true;
    this.group.add(foyer);

    const foyerRoof = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(3.95, 0.1, 1.42)),
      this.darkRoofMat,
    );
    foyerRoof.position.set(-0.95, 1.21, 1.85);
    foyerRoof.receiveShadow = true;
    this.group.add(foyerRoof);

    // Entrance glass portal + PALAZZO DEL TURISMO sign header
    const entranceGlass = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(1.4, 0.68, 0.08)),
      this.entranceGlowMat,
    );
    entranceGlass.position.set(-1.3, 0.6, 2.54);
    this.group.add(entranceGlass);

    const signMat = this.track(
      new THREE.MeshStandardMaterial({
        map: this.signTex,
        roughness: 0.7,
        metalness: 0.0,
      }),
    );
    const signBoard = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(1.48, 0.26, 0.06)),
      signMat,
    );
    signBoard.position.set(-1.3, 1.02, 2.58);
    signBoard.castShadow = true;
    this.group.add(signBoard);

    // Grand white-travertine entrance staircase descending to Piazza Brescia
    const stairSteps = 6;
    for (let s = 0; s < stairSteps; s++) {
      const t = s / (stairSteps - 1);
      const stepH = THREE.MathUtils.lerp(0.54, 0.09, t);
      const stepZ = 2.68 + s * 0.22;
      const step = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(1.58, stepH, 0.25)),
        this.travertineMat,
      );
      step.position.set(-1.3, stepH * 0.5, stepZ);
      step.castShadow = true;
      step.receiveShadow = true;
      this.group.add(step);
    }

    const railShape = new THREE.Shape();
    railShape.moveTo(0, 0);
    railShape.lineTo(1.38, 0);
    railShape.lineTo(0, 0.6);
    railShape.closePath();
    const railGeo = this.track(
      new THREE.ExtrudeGeometry(railShape, { depth: 0.11, bevelEnabled: false }),
    );
    railGeo.rotateY(-Math.PI * 0.5);

    for (const xOff of [-0.88, 0.77]) {
      const rail = new THREE.Mesh(railGeo, this.travertineMat);
      rail.position.set(-1.3 + xOff, 0, 2.55);
      rail.castShadow = true;
      this.group.add(rail);
    }
  }

  buildConcentricSquareTerrace() {
    const terraceTex = this.createConcentricTerraceTexture();
    const topMat = this.track(
      new THREE.MeshStandardMaterial({
        map: terraceTex,
        roughness: 0.92,
        metalness: 0.0,
      }),
    );

    const terrace = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(2.35, 0.68, 1.85)),
      [
        this.terracottaLightMat,
        this.terracottaLightMat,
        topMat,
        this.terracottaLightMat,
        this.terracottaLightMat,
        this.terracottaLightMat,
      ],
    );
    terrace.position.set(2.22, 0.34, 1.82);
    terrace.castShadow = true;
    terrace.receiveShadow = true;
    this.group.add(terrace);

    const planter = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.85, 0.26, 0.58)),
      this.track(
        new THREE.MeshStandardMaterial({ color: 0x628446, roughness: 0.94 }),
      ),
    );
    planter.position.set(3.45, 0.2, 2.35);
    planter.castShadow = true;
    planter.receiveShadow = true;
    this.group.add(planter);
  }

  buildTropicariumAnnex() {
    // Low reddish-terracotta Tropicarium wing tucked on the left side between Palazzo & Wheel
    const body = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(1.45, 0.88, 2.15)),
      this.tropicariumMat,
    );
    body.position.set(-3.55, 0.44, 0.95);
    body.castShadow = true;
    body.receiveShadow = true;
    this.group.add(body);

    const trim = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(1.52, 0.1, 2.22)),
      this.darkRoofMat,
    );
    trim.position.set(-3.55, 0.92, 0.95);
    trim.receiveShadow = true;
    this.group.add(trim);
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
