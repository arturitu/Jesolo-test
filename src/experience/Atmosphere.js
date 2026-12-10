import * as THREE from 'three';

/**
 * Crisp sunlit studio-maquette daylight lighting sized for the full 36 x 36 (4x area) diorama.
 */
export class Atmosphere {
  constructor(scene, renderer, diorama) {
    this.scene = scene;
    this.renderer = renderer;
    this.diorama = diorama;

    // Warm sunlit studio key light casting crisp shadows across the entire 36 x 36 maquette
    this.sunLight = new THREE.DirectionalLight(0xfff6e8, 2.35);
    this.sunLight.position.set(-14.0, 26.0, 15.0);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 6;
    this.sunLight.shadow.camera.far = 85;
    this.sunLight.shadow.camera.left = -24.0;
    this.sunLight.shadow.camera.right = 24.0;
    this.sunLight.shadow.camera.top = 24.0;
    this.sunLight.shadow.camera.bottom = -24.0;
    this.sunLight.shadow.bias = -0.00045;
    this.sunLight.shadow.normalBias = 0.026;
    this.scene.add(this.sunLight);

    // Clean airy pastel sky-to-stone bounce fill
    this.hemiLight = new THREE.HemisphereLight(0xf0f7fc, 0xd8cbb8, 1.4);
    this.scene.add(this.hemiLight);

    // Gentle cool rim separation on the right facade
    this.rimLight = new THREE.DirectionalLight(0xe4f1f8, 0.52);
    this.rimLight.position.set(16, 11, -10);
    this.scene.add(this.rimLight);

    this.renderer.toneMappingExposure = 1.02;
    this.diorama.setNightFactor(0.0);
    document.documentElement.dataset.theme = 'day';
  }
}
