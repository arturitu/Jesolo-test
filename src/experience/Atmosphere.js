import * as THREE from 'three';

/**
 * Crisp Adriatic coastal daylight lighting tailored for the matte Piazza Brescia maquette.
 */
export class Atmosphere {
  constructor(scene, renderer, diorama) {
    this.scene = scene;
    this.renderer = renderer;
    this.diorama = diorama;

    // Warm Italian studio-maquette sun from top-left-front (matching the reference photo!)
    this.sunLight = new THREE.DirectionalLight(0xfff5e4, 2.55);
    this.sunLight.position.set(-9.5, 16.5, 9.2);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 4;
    this.sunLight.shadow.camera.far = 48;
    this.sunLight.shadow.camera.left = -14.2;
    this.sunLight.shadow.camera.right = 14.2;
    this.sunLight.shadow.camera.top = 14.2;
    this.sunLight.shadow.camera.bottom = -14.2;
    this.sunLight.shadow.bias = -0.00045;
    this.sunLight.shadow.normalBias = 0.022;
    this.scene.add(this.sunLight);

    // Clean pastel sky-to-warm-travertine bounce fill
    this.hemiLight = new THREE.HemisphereLight(0xd9eff7, 0xd4c2a6, 1.32);
    this.scene.add(this.hemiLight);

    // Subtle cool rim separation from the back-right horizon
    this.rimLight = new THREE.DirectionalLight(0xdaf0fa, 0.48);
    this.rimLight.position.set(9, 7, -8);
    this.scene.add(this.rimLight);

    this.renderer.toneMappingExposure = 1.02;
    this.diorama.setNightFactor(0.0);
    document.documentElement.dataset.theme = 'day';
  }
}
