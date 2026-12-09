import * as THREE from 'three';

/**
 * Bright, crisp architectural paper studio lighting for the Ligne-Claire diorama
 * so white geometry & ink outlines stay ultra-clean while Red/Blue karatekas pop!
 */
export class Atmosphere {
  constructor(scene, renderer, diorama) {
    this.scene = scene;
    this.renderer = renderer;
    this.diorama = diorama;

    // Seamless bright white architectural studio background + subtle far horizon fog
    this.scene.background = new THREE.Color(0xfafaf8);
    this.scene.fog = new THREE.Fog(0xfafaf8, 36, 78);

    // Soft studio key light from front-left-top so the East (+X) hero facade gets crisp depth
    this.sunLight = new THREE.DirectionalLight(0xffffff, 1.85);
    this.sunLight.position.set(-7.5, 17.5, 11.5);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 4;
    this.sunLight.shadow.camera.far = 52;
    this.sunLight.shadow.camera.left = -15.0;
    this.sunLight.shadow.camera.right = 15.0;
    this.sunLight.shadow.camera.top = 15.0;
    this.sunLight.shadow.camera.bottom = -15.0;
    this.sunLight.shadow.bias = -0.00045;
    this.sunLight.shadow.normalBias = 0.024;
    this.scene.add(this.sunLight);

    // Bright clean hemisphere fill keeping shadows airy and readable like architectural paper
    this.hemiLight = new THREE.HemisphereLight(0xffffff, 0xe8ecf2, 1.65);
    this.scene.add(this.hemiLight);

    // Gentle east-side rim fill so the right facade stays bright and crisp
    this.rimLight = new THREE.DirectionalLight(0xf6f9fc, 0.55);
    this.rimLight.position.set(12, 8, 4);
    this.scene.add(this.rimLight);

    this.renderer.toneMappingExposure = 1.02;
    this.diorama.setNightFactor(0.0);
    document.documentElement.dataset.theme = 'day';
  }
}
