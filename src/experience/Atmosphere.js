import * as THREE from 'three';

/**
 * Crisp Adriatic coastal daylight lighting tailored for the matte Piazza Brescia maquette.
 */
export class Atmosphere {
  constructor(scene, renderer, diorama) {
    this.scene = scene;
    this.renderer = renderer;
    this.diorama = diorama;

    // Bright Italian morning sun with clean soft architectural shadows
    this.sunLight = new THREE.DirectionalLight(0xfff6e8, 2.65);
    this.sunLight.position.set(8.5, 13.5, 8.0);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 42;
    this.sunLight.shadow.camera.left = -13.5;
    this.sunLight.shadow.camera.right = 13.5;
    this.sunLight.shadow.camera.top = 13.5;
    this.sunLight.shadow.camera.bottom = -13.5;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);

    // Coastal sky-to-sand bounce fill for soft matte clay shading
    this.hemiLight = new THREE.HemisphereLight(0xdcecff, 0xc9b89e, 1.28);
    this.scene.add(this.hemiLight);

    // Gentle cool rim separation from the Adriatic horizon
    this.rimLight = new THREE.DirectionalLight(0xd8ebff, 0.55);
    this.rimLight.position.set(-8, 6, -7);
    this.scene.add(this.rimLight);

    this.renderer.toneMappingExposure = 1.05;
    this.diorama.setNightFactor(0.0);
    document.documentElement.dataset.theme = 'day';
  }
}
