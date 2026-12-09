import * as THREE from 'three';

/**
 * Bright, crisp architectural paper studio lighting sized for the full 40 x 32 Ligne-Claire panorama.
 */
export class Atmosphere {
  constructor(scene, renderer, diorama) {
    this.scene = scene;
    this.renderer = renderer;
    this.diorama = diorama;

    // Seamless crisp white architectural paper background + gentle far-horizon blend
    this.scene.background = new THREE.Color(0xfcfcfa);
    this.scene.fog = new THREE.Fog(0xfcfcfa, 52, 112);

    // Soft studio key light from front-left-top so the East (+X) hero facade & vaults read crisply
    this.sunLight = new THREE.DirectionalLight(0xffffff, 1.8);
    this.sunLight.position.set(-10.5, 22.5, 14.5);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 4;
    this.sunLight.shadow.camera.far = 70;
    this.sunLight.shadow.camera.left = -21.0;
    this.sunLight.shadow.camera.right = 21.0;
    this.sunLight.shadow.camera.top = 21.0;
    this.sunLight.shadow.camera.bottom = -21.0;
    this.sunLight.shadow.bias = -0.00045;
    this.sunLight.shadow.normalBias = 0.026;
    this.scene.add(this.sunLight);

    // Bright clean hemisphere fill keeping shadows airy like a technical illustration
    this.hemiLight = new THREE.HemisphereLight(0xffffff, 0xe8ecf2, 1.68);
    this.scene.add(this.hemiLight);

    // Gentle East rim fill so the right facade stays luminous and clean
    this.rimLight = new THREE.DirectionalLight(0xf6f9fc, 0.55);
    this.rimLight.position.set(16, 10, 6);
    this.scene.add(this.rimLight);

    this.renderer.toneMappingExposure = 1.02;
    this.diorama.setNightFactor(0.0);
    document.documentElement.dataset.theme = 'day';
  }
}
