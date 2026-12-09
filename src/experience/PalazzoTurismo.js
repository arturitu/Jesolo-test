import * as THREE from 'three';
import { createCorrugatedVaultTexture } from './TextureFactory.js';

/**
 * Classic iconic Palazzo del Turismo (PalaInvent) silhouette from the first model:
 * - Arched roof shell with 7 sculptural structural ribs
 * - Recessed front glass curtain wall showing the glowing arena floor & Aka/Ao tatami mats
 * - Cantilevered entrance canopy & broad low entrance steps
 * Styled in the current warm terracotta, cream travertine, dark slate & turquoise palette.
 */
export class PalazzoTurismo {
  constructor() {
    this.group = new THREE.Group();
    this.group.position.set(0.45, 0, -1.05);

    this.disposables = [];

    const vaultTex = this.track(createCorrugatedVaultTexture());

    // Current warm maquette palette applied to the classic streamlined architecture
    this.wallMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xdca082,
        roughness: 0.88,
        metalness: 0.02,
      }),
    );
    this.ribMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xf4eee3,
        roughness: 0.78,
        metalness: 0.04,
      }),
    );
    this.roofShellMat = this.track(
      new THREE.MeshStandardMaterial({
        map: vaultTex,
        color: 0xe6ddd0,
        roughness: 0.62,
        metalness: 0.14,
      }),
    );
    this.mullionMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x454d58,
        roughness: 0.65,
        metalness: 0.18,
      }),
    );
    this.glassMat = this.track(
      new THREE.MeshPhysicalMaterial({
        color: 0x5c859e,
        roughness: 0.16,
        metalness: 0.15,
        transparent: true,
        opacity: 0.44,
      }),
    );
    this.interiorGlowMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xfff0d4,
        emissive: new THREE.Color(0xffca7a),
        emissiveIntensity: 0.52,
        roughness: 0.85,
      }),
    );
    this.turquoiseAccentMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x46c2cb,
        roughness: 0.45,
        metalness: 0.1,
      }),
    );
    this.travertineMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xe6ded0,
        roughness: 0.88,
        metalness: 0.02,
      }),
    );

    this.buildArenaHall();
    this.buildGlassFacadeAndInterior();
    this.buildVaultedRoofRibs();
    this.buildCanopyAndSteps();
  }

  track(resource) {
    this.disposables.push(resource);
    return resource;
  }

  buildArenaHall() {
    // Rear & side architectural enclosure leaving front (+Z) open for glass & interior glow
    const backWall = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(6.3, 2.35, 0.32)),
      this.wallMat,
    );
    backWall.position.set(0, 1.175, -1.94);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    this.group.add(backWall);

    const sideWallGeo = this.track(new THREE.BoxGeometry(0.35, 2.35, 4.1));
    for (const xSign of [-1, 1]) {
      const side = new THREE.Mesh(sideWallGeo, this.wallMat);
      side.position.set(xSign * 2.98, 1.175, 0);
      side.castShadow = true;
      side.receiveShadow = true;
      this.group.add(side);
    }

    // Subtle dark slate architectural base plinth band
    const plinth = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(6.36, 0.24, 4.22)),
      this.mullionMat,
    );
    plinth.position.set(0, 0.12, 0);
    plinth.receiveShadow = true;
    this.group.add(plinth);
  }

  buildGlassFacadeAndInterior() {
    // Warm illuminated interior backdrop visible through the glass facade
    const backGlow = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(5.6, 2.05)),
      this.interiorGlowMat,
    );
    backGlow.position.set(0, 1.18, -1.72);
    this.group.add(backGlow);

    // Interior arena floor + miniature competition tatami mats glowing warmly inside
    const interiorFloor = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(5.6, 3.6)),
      this.interiorGlowMat,
    );
    interiorFloor.rotation.x = -Math.PI * 0.5;
    interiorFloor.position.set(0, 0.25, 0);
    this.group.add(interiorFloor);

    const matRed = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xe6353d,
        emissive: new THREE.Color(0xc22b2b),
        emissiveIntensity: 0.22,
        roughness: 0.72,
      }),
    );
    const matBlue = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x266df0,
        emissive: new THREE.Color(0x1b4fb8),
        emissiveIntensity: 0.22,
        roughness: 0.72,
      }),
    );
    const tatamiGeo = this.track(new THREE.BoxGeometry(1.15, 0.04, 1.15));
    for (let i = -1; i <= 1; i++) {
      const mat = new THREE.Mesh(tatamiGeo, i % 2 === 0 ? matBlue : matRed);
      mat.position.set(i * 1.55, 0.28, 0.35);
      this.group.add(mat);
    }

    // Recessed glass curtain wall across the front facade
    const glassPane = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(5.64, 2.08)),
      this.glassMat,
    );
    glassPane.position.set(0, 1.24, 1.96);
    this.group.add(glassPane);

    // Slim vertical slate mullions & horizontal transom bars
    const mullionGeo = this.track(new THREE.BoxGeometry(0.055, 2.12, 0.08));
    for (let i = -3; i <= 3; i++) {
      const m = new THREE.Mesh(mullionGeo, this.mullionMat);
      m.position.set(i * 0.92, 1.26, 1.98);
      m.castShadow = true;
      this.group.add(m);
    }

    const transomGeo = this.track(new THREE.BoxGeometry(5.72, 0.055, 0.09));
    for (const yPos of [1.18, 2.26]) {
      const t = new THREE.Mesh(transomGeo, this.mullionMat);
      t.position.set(0, yPos, 1.98);
      this.group.add(t);
    }
  }

  buildVaultedRoofRibs() {
    // Gently arched architectural roof shell spanning the arena
    const archSpan = 6.55;
    const archRise = 0.62;
    const roofDepth = 4.42;

    const shape = new THREE.Shape();
    shape.moveTo(-archSpan * 0.5, 0);
    shape.quadraticCurveTo(0, archRise * 2, archSpan * 0.5, 0);
    shape.lineTo(archSpan * 0.5, 0.14);
    shape.quadraticCurveTo(0, archRise * 2 + 0.14, -archSpan * 0.5, 0.14);
    shape.closePath();

    const roofGeo = this.track(
      new THREE.ExtrudeGeometry(shape, {
        depth: roofDepth,
        bevelEnabled: false,
        curveSegments: 24,
      }),
    );
    roofGeo.translate(0, 2.32, -roofDepth * 0.5);

    const roofMesh = new THREE.Mesh(roofGeo, this.roofShellMat);
    roofMesh.castShadow = true;
    roofMesh.receiveShadow = true;
    this.group.add(roofMesh);

    // 7 exposed sculptural cream architectural ribs arching over the roof
    const ribGeo = this.track(
      new THREE.ExtrudeGeometry(shape, {
        depth: 0.11,
        bevelEnabled: false,
        curveSegments: 24,
      }),
    );
    ribGeo.scale(1.015, 1.12, 1);

    for (let i = 0; i < 7; i++) {
      const z = THREE.MathUtils.lerp(-2.12, 2.12, i / 6);
      const rib = new THREE.Mesh(ribGeo, this.ribMat);
      rib.position.set(0, 2.33, z - 0.055);
      rib.castShadow = true;
      rib.receiveShadow = true;
      this.group.add(rib);
    }
  }

  buildCanopyAndSteps() {
    // Modern cantilevered entrance canopy projecting cleanly over Piazza Brescia
    const canopy = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(3.5, 0.12, 1.05)),
      this.ribMat,
    );
    canopy.position.set(0, 1.28, 2.48);
    canopy.castShadow = true;
    canopy.receiveShadow = true;
    this.group.add(canopy);

    // Signature turquoise accent trim along the canopy edge
    const trim = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(3.54, 0.045, 0.06)),
      this.turquoiseAccentMat,
    );
    trim.position.set(0, 1.28, 3.01);
    this.group.add(trim);

    // Two slim columns under the canopy
    const colGeo = this.track(new THREE.CylinderGeometry(0.045, 0.045, 1.24, 8));
    for (const xSign of [-1, 1]) {
      const col = new THREE.Mesh(colGeo, this.mullionMat);
      col.position.set(xSign * 1.55, 0.62, 2.86);
      col.castShadow = true;
      this.group.add(col);
    }

    // Broad low warm travertine entrance steps
    const step1 = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(3.9, 0.08, 0.72)),
      this.travertineMat,
    );
    step1.position.set(0, 0.04, 2.36);
    step1.receiveShadow = true;
    this.group.add(step1);

    const step2 = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(3.4, 0.08, 0.44)),
      this.travertineMat,
    );
    step2.position.set(0, 0.12, 2.22);
    step2.receiveShadow = true;
    this.group.add(step2);
  }

  setNightFactor(factor) {
    if (this.interiorGlowMat) {
      this.interiorGlowMat.emissiveIntensity = THREE.MathUtils.lerp(0.52, 1.35, factor);
    }
  }

  dispose() {
    for (const res of this.disposables) {
      res.dispose?.();
    }
    this.disposables.length = 0;
  }
}
