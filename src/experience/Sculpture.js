import * as THREE from 'three';

const MATERIAL_PRESETS = [
  {
    name: 'Latón',
    create: () =>
      new THREE.MeshStandardMaterial({
        color: 0xd9a85b,
        metalness: 0.92,
        roughness: 0.22,
        envMapIntensity: 1.25,
      }),
  },
  {
    name: 'Cerámica',
    create: () =>
      new THREE.MeshPhysicalMaterial({
        color: 0x1c1e22,
        metalness: 0.08,
        roughness: 0.16,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        envMapIntensity: 1.4,
      }),
  },
  {
    name: 'Vidrio',
    create: () =>
      new THREE.MeshPhysicalMaterial({
        color: 0xeaf1f5,
        metalness: 0.0,
        roughness: 0.06,
        transmission: 0.92,
        thickness: 1.4,
        ior: 1.48,
        envMapIntensity: 1.5,
      }),
  },
];

export class Sculpture {
  constructor() {
    this.group = new THREE.Group();
    this.presetIndex = 0;
    this.wireframe = false;

    // Impulse physics state triggered when the user taps/clicks the sculpture
    this.spinVelocity = 0;
    this.pulseAmount = 0;

    this.materials = MATERIAL_PRESETS.map((preset) => preset.create());

    // Primary sculptural form
    const knotGeometry = new THREE.TorusKnotGeometry(0.95, 0.3, 220, 42, 2, 3);
    this.coreMesh = new THREE.Mesh(knotGeometry, this.materials[0]);
    this.coreMesh.castShadow = true;
    this.coreMesh.receiveShadow = true;
    this.group.add(this.coreMesh);

    // Subtle concentric orbital ring
    const ringGeometry = new THREE.TorusGeometry(1.75, 0.016, 16, 128);
    this.ringMaterial = new THREE.MeshStandardMaterial({
      color: 0xbeb7aa,
      metalness: 0.85,
      roughness: 0.28,
    });
    this.ringMesh = new THREE.Mesh(ringGeometry, this.ringMaterial);
    this.ringMesh.rotation.x = Math.PI * 0.42;
    this.ringMesh.rotation.y = Math.PI * 0.12;
    this.group.add(this.ringMesh);

    // Orbiting satellite nodes
    const satelliteGeometry = new THREE.SphereGeometry(0.065, 24, 24);
    this.satelliteMaterial = new THREE.MeshStandardMaterial({
      color: 0xe6bf7a,
      metalness: 0.9,
      roughness: 0.2,
    });
    this.satellites = new THREE.Group();
    const satelliteCount = 3;
    for (let i = 0; i < satelliteCount; i++) {
      const angle = (i / satelliteCount) * Math.PI * 2;
      const node = new THREE.Mesh(satelliteGeometry, this.satelliteMaterial);
      node.position.set(Math.cos(angle) * 1.75, Math.sin(angle) * 1.75, 0);
      node.castShadow = true;
      this.satellites.add(node);
    }
    this.ringMesh.add(this.satellites);
  }

  get interactiveMeshes() {
    return [this.coreMesh];
  }

  get currentMaterialName() {
    return MATERIAL_PRESETS[this.presetIndex].name;
  }

  triggerImpulse() {
    this.spinVelocity = Math.min(this.spinVelocity + 4.8, 9.5);
    this.pulseAmount = 1;
  }

  cycleMaterial() {
    this.presetIndex = (this.presetIndex + 1) % this.materials.length;
    const nextMaterial = this.materials[this.presetIndex];
    nextMaterial.wireframe = this.wireframe;
    this.coreMesh.material = nextMaterial;
    this.triggerImpulse();
    return this.currentMaterialName;
  }

  setWireframe(enabled) {
    this.wireframe = enabled;
    for (const mat of this.materials) {
      mat.wireframe = enabled;
    }
    this.ringMaterial.wireframe = enabled;
  }

  update(delta, elapsed) {
    // Decay tap impulse smoothly
    this.spinVelocity = THREE.MathUtils.damp(this.spinVelocity, 0, 3.2, delta);
    this.pulseAmount = THREE.MathUtils.damp(this.pulseAmount, 0, 6.5, delta);

    const scale = 1 + Math.sin(this.pulseAmount * Math.PI) * 0.08;
    this.coreMesh.scale.setScalar(scale);

    // Gentle living float + impulse rotation
    this.coreMesh.rotation.y += (0.28 + this.spinVelocity) * delta;
    this.coreMesh.rotation.x = Math.sin(elapsed * 0.55) * 0.18;
    this.group.position.y = 0.25 + Math.sin(elapsed * 1.1) * 0.09;

    // Counter-rotating orbital ring & satellites
    this.satellites.rotation.z -= (0.45 + this.spinVelocity * 0.35) * delta;
    this.ringMesh.rotation.y = Math.PI * 0.12 + Math.sin(elapsed * 0.4) * 0.14;
  }

  dispose() {
    this.coreMesh.geometry.dispose();
    this.ringMesh.geometry.dispose();
    this.satellites.children[0]?.geometry.dispose();
    for (const mat of this.materials) {
      mat.dispose();
    }
    this.ringMaterial.dispose();
    this.satelliteMaterial.dispose();
  }
}
