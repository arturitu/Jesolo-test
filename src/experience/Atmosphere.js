import * as THREE from 'three';

export const ATMOSPHERE_PRESETS = [
  {
    id: 'sunset',
    label: 'Tarde',
    sunPosition: new THREE.Vector3(-9.5, 6.2, 6.5),
    sunColor: new THREE.Color(0xffb878),
    sunIntensity: 2.75,
    hemiSky: new THREE.Color(0xffd2a6),
    hemiGround: new THREE.Color(0x4a3d4f),
    hemiIntensity: 1.05,
    rimColor: new THREE.Color(0x9fb8e8),
    rimIntensity: 0.9,
    exposure: 1.08,
    nightFactor: 0.58,
    themeAttr: 'sunset',
  },
  {
    id: 'night',
    label: 'Noche',
    sunPosition: new THREE.Vector3(6.5, 9.5, -5.0),
    sunColor: new THREE.Color(0x92b4f2),
    sunIntensity: 1.15,
    hemiSky: new THREE.Color(0x3a4f7a),
    hemiGround: new THREE.Color(0x1b1e2b),
    hemiIntensity: 0.78,
    rimColor: new THREE.Color(0xffc97a),
    rimIntensity: 1.1,
    exposure: 1.02,
    nightFactor: 1.0,
    themeAttr: 'night',
  },
  {
    id: 'day',
    label: 'Día',
    sunPosition: new THREE.Vector3(8.0, 12.5, 7.5),
    sunColor: new THREE.Color(0xfff7e8),
    sunIntensity: 2.55,
    hemiSky: new THREE.Color(0xdcecff),
    hemiGround: new THREE.Color(0xb8a58e),
    hemiIntensity: 1.2,
    rimColor: new THREE.Color(0xd8e8ff),
    rimIntensity: 0.55,
    exposure: 1.04,
    nightFactor: 0.0,
    themeAttr: 'day',
  },
];

/**
 * Smoothly interpolates coastal Italian lighting (Sunset -> Night -> Day)
 * across the directional sun/moon light, hemisphere fill, rim light, exposure,
 * and diorama night glow (Ferris wheel LEDs, Palazzo interior, streetlamps).
 */
export class Atmosphere {
  constructor(scene, renderer, diorama) {
    this.scene = scene;
    this.renderer = renderer;
    this.diorama = diorama;
    this.presetIndex = 0; // Start in Venetian Golden Hour for immediate X impact

    // Key sun/moon light with soft shadow map covering the full Piazza Brescia maquette
    this.sunLight = new THREE.DirectionalLight(0xffb878, 2.75);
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

    // Coastal sky/ground bounce fill
    this.hemiLight = new THREE.HemisphereLight(0xffd2a6, 0x4a3d4f, 1.05);
    this.scene.add(this.hemiLight);

    // Subtle opposing rim light for gallery sculpture separation
    this.rimLight = new THREE.DirectionalLight(0x9fb8e8, 0.9);
    this.rimLight.position.set(7, 4.5, -7);
    this.scene.add(this.rimLight);

    // Warm local night glow near the Wheel & Palazzo
    this.piazzaGlow = new THREE.PointLight(0xffc977, 1.6, 15, 1.5);
    this.piazzaGlow.position.set(0.8, 3.2, -0.5);
    this.scene.add(this.piazzaGlow);

    this.currentNightFactor = ATMOSPHERE_PRESETS[0].nightFactor;
    this.applyImmediate(ATMOSPHERE_PRESETS[0]);
  }

  get currentPreset() {
    return ATMOSPHERE_PRESETS[this.presetIndex];
  }

  applyImmediate(preset) {
    this.sunLight.position.copy(preset.sunPosition);
    this.sunLight.color.copy(preset.sunColor);
    this.sunLight.intensity = preset.sunIntensity;
    this.hemiLight.color.copy(preset.hemiSky);
    this.hemiLight.groundColor.copy(preset.hemiGround);
    this.hemiLight.intensity = preset.hemiIntensity;
    this.rimLight.color.copy(preset.rimColor);
    this.rimLight.intensity = preset.rimIntensity;
    this.renderer.toneMappingExposure = preset.exposure;
    this.currentNightFactor = preset.nightFactor;
    this.piazzaGlow.intensity = preset.nightFactor * 4.2;
    this.diorama.setNightFactor(this.currentNightFactor);
    document.documentElement.dataset.theme = preset.themeAttr;
  }

  cyclePreset() {
    this.presetIndex = (this.presetIndex + 1) % ATMOSPHERE_PRESETS.length;
    const target = this.currentPreset;
    document.documentElement.dataset.theme = target.themeAttr;
    return target;
  }

  update(delta) {
    const target = this.currentPreset;
    const t = 1 - Math.exp(-3.4 * delta);

    this.sunLight.position.lerp(target.sunPosition, t);
    this.sunLight.color.lerp(target.sunColor, t);
    this.sunLight.intensity = THREE.MathUtils.lerp(
      this.sunLight.intensity,
      target.sunIntensity,
      t,
    );

    this.hemiLight.color.lerp(target.hemiSky, t);
    this.hemiLight.groundColor.lerp(target.hemiGround, t);
    this.hemiLight.intensity = THREE.MathUtils.lerp(
      this.hemiLight.intensity,
      target.hemiIntensity,
      t,
    );

    this.rimLight.color.lerp(target.rimColor, t);
    this.rimLight.intensity = THREE.MathUtils.lerp(
      this.rimLight.intensity,
      target.rimIntensity,
      t,
    );

    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(
      this.renderer.toneMappingExposure,
      target.exposure,
      t,
    );

    this.currentNightFactor = THREE.MathUtils.lerp(
      this.currentNightFactor,
      target.nightFactor,
      t,
    );
    this.piazzaGlow.intensity = this.currentNightFactor * 4.2;
    this.diorama.setNightFactor(this.currentNightFactor);
  }
}
