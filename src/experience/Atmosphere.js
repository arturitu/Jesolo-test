import * as THREE from 'three';

/**
 * Clean, warm matte studio-maquette daylight lighting matching 1796857632784.jpg.
 */
export class Atmosphere {
  constructor(scene, renderer, diorama) {
    this.scene = scene;
    this.renderer = renderer;
    this.diorama = diorama;

    // Warm sunlit studio key light casting soft crisp shadows across the pastel diorama
    this.sunLight = new THREE.DirectionalLight(0xfff6e8, 2.35);
    this.sunLight.position.set(-9.5, 18.5, 11.0);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 4;
    this.sunLight.shadow.camera.far = 56;
    this.sunLight.shadow.camera.left = -16.5;
    this.sunLight.shadow.camera.right = 16.5;
    this.sunLight.shadow.camera.top = 16.5;
    this.sunLight.shadow.camera.bottom = -16.5;
    this.sunLight.shadow.bias = -0.00045;
    this.sunLight.shadow.normalBias = 0.022;
    this.scene.add(this.sunLight);

    // Clean airy pastel sky-to-stone bounce fill
    this.hemiLight = new THREE.HemisphereLight(0xf2f7fa, 0xd8cbb8, 1.38);
    this.scene.add(this.hemiLight);

    // Gentle cool rim separation on the right facade
    this.rimLight = new THREE.DirectionalLight(0xe4f1f8, 0.5);
    this.rimLight.position.set(12, 8, -6);
    this.scene.add(this.rimLight);

    this.renderer.toneMappingExposure = 1.02;
    this.diorama.setNightFactor(0.0);
    document.documentElement.dataset.theme = 'day';
  }
}
