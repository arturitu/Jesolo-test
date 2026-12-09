import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { JesoloDiorama } from './JesoloDiorama.js';
import { KaratekaCrowd } from './KaratekaCrowd.js';
import { Atmosphere } from './Atmosphere.js';

// Front-stage 3/4 view matching the real Piazza Brescia aerial photo
const DEFAULT_VIEW_DIR = new THREE.Vector3(-0.22, 0.56, 0.8).normalize();
const DEFAULT_TARGET = new THREE.Vector3(0.0, 1.35, 0.25);

// Curated 1-tap toy-camera viewpoints for effortless one-thumb navigation among the Lemmings!
const CAMERA_PRESETS = [
  {
    id: 'plaza',
    label: 'Plaza',
    // Dynamically uses responsive full-diorama overview distance
    useFullOverview: true,
    target: DEFAULT_TARGET.clone(),
  },
  {
    id: 'combate',
    label: 'Combate',
    // Cozy street-level view right among the Red vs Blue mini-duels on the plaza & green lawn
    target: new THREE.Vector3(-0.4, 0.35, 3.6),
    offset: new THREE.Vector3(-2.6, 4.6, 8.6),
  },
  {
    id: 'tejado',
    label: 'Tejado',
    // Close-up of the Palazzo del Turismo barrel vaults, 4 dueling towers & concentric mosaic terrace
    target: new THREE.Vector3(1.6, 1.9, -1.35),
    offset: new THREE.Vector3(-4.2, 5.8, 9.6),
  },
  {
    id: 'noria',
    label: 'Noria',
    // Close-up of the red-gondola Wheel of Venice with karateka riders sparring in the sky
    target: new THREE.Vector3(-5.2, 3.3, -1.4),
    offset: new THREE.Vector3(3.8, 2.9, 10.6),
  },
];

export class Experience {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();

    // Narrow 32° FOV for subtle architectural maquette / tilt-shift feel
    this.camera = new THREE.PerspectiveCamera(
      32,
      window.innerWidth / window.innerHeight,
      0.2,
      180,
    );

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    this.scene.environmentIntensity = 0.42;
    pmremGenerator.dispose();

    // Tight, friendly OrbitControls: stays front-facing, never flips behind or gets lost!
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.target.copy(DEFAULT_TARGET);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.autoRotate = false;
    this.controls.rotateSpeed = 0.65;
    this.controls.zoomSpeed = 0.85;
    this.controls.minAzimuthAngle = -Math.PI * 0.38;
    this.controls.maxAzimuthAngle = Math.PI * 0.38;
    this.controls.minPolarAngle = Math.PI * 0.19;
    this.controls.maxPolarAngle = Math.PI * 0.41;
    this.controls.minDistance = 8.5;
    this.controls.maxDistance = 42;

    this.diorama = new JesoloDiorama();
    this.scene.add(this.diorama.group);

    this.crowd = new KaratekaCrowd(240, this.diorama.wheel);
    this.scene.add(this.crowd.mesh);

    this.atmosphere = new Atmosphere(this.scene, this.renderer, this.diorama);

    // Raycasting helpers
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.hitPoint = new THREE.Vector3();

    this.magnetMode = false;
    this.isMagnetDragging = false;
    this.isGrabbingKarateka = false;
    this.grabbedColor = 0xe8b55d;
    this.activePointers = new Set();
    this.pointerDownPos = { x: 0, y: 0 };
    this.pointerDownTime = 0;

    // Smooth camera preset flight state
    this.viewIndex = 0;
    this.isFlyingCamera = false;
    this.flyTargetPos = new THREE.Vector3();
    this.flyTargetLook = new THREE.Vector3();
    this.hasUserMovedCamera = false;

    this.lastTime = performance.now();
    this.elapsed = 0;
    this.fpsFrames = 0;
    this.fpsLastSample = this.lastTime;
    this.rafId = null;

    this.bindEvents();
    this.updateCameraForViewport(true);
    this.animate();
  }

  get currentLightLabel() {
    return this.atmosphere.currentPreset.label;
  }

  get currentViewLabel() {
    return CAMERA_PRESETS[this.viewIndex].label;
  }

  setPointerNDC(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  /**
   * Raycasts directly onto the solid 3D diorama surfaces (plaza, lawns, stairs,
   * mosaic terrace, Palazzo roofs, corner towers) so wherever your finger points
   * is the EXACT landing spot!
   */
  raycastLandingSurface(clientX, clientY) {
    this.setPointerNDC(clientX, clientY);
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const hits = this.raycaster.intersectObjects(this.diorama.landingTargets, true);
    if (hits.length > 0) {
      return hits[0].point;
    }

    const planeHit = this.raycaster.ray.intersectPlane(
      this.groundPlane,
      this.hitPoint,
    );
    if (planeHit && Math.abs(planeHit.x) <= 9.4 && Math.abs(planeHit.z) <= 7.2) {
      return planeHit;
    }
    return null;
  }

  bindEvents() {
    this.onResize = () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.updateCameraForViewport(!this.hasUserMovedCamera && this.viewIndex === 0);
    };

    this.onPointerDown = (event) => {
      this.activePointers.add(event.pointerId);
      this.isFlyingCamera = false;
      this.pointerDownPos.x = event.clientX;
      this.pointerDownPos.y = event.clientY;
      this.pointerDownTime = performance.now();
      this.callbacks.onFirstInteraction?.();

      // If a second finger touches down (pinch-to-zoom), release any active grab cleanly
      if (this.activePointers.size > 1) {
        if (this.isGrabbingKarateka) {
          this.isGrabbingKarateka = false;
          this.crowd.releaseGrabbedKarateka();
          this.diorama.setMagnetIndicator(false);
          this.controls.enabled = !this.magnetMode;
        }
        return;
      }

      if (this.magnetMode) {
        const hit = this.raycastLandingSurface(event.clientX, event.clientY);
        if (hit) {
          this.isMagnetDragging = true;
          this.crowd.setMagnet(true, hit.x, hit.z);
          this.diorama.setMagnetIndicator(true, hit.x, hit.z, 0xebb962, hit.y);
        }
        return;
      }

      // Check if user touched ANY karateka (plaza, rooftop, tower, or moving Ferris wheel!)
      this.setPointerNDC(event.clientX, event.clientY);
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const pickedIdx = this.crowd.pickKarateka(this.raycaster.ray, 0.78);

      if (pickedIdx !== -1) {
        this.isGrabbingKarateka = true;
        this.controls.enabled = false;
        const grabInfo = this.crowd.grabKarateka(pickedIdx);
        this.grabbedColor = grabInfo.isAo ? 0x2463d8 : 0xd93838;
        this.diorama.setMagnetIndicator(
          true,
          grabInfo.x,
          grabInfo.z,
          this.grabbedColor,
          grabInfo.y,
        );
        return;
      }

      this.hasUserMovedCamera = true;
    };

    this.onPointerMove = (event) => {
      if (this.isGrabbingKarateka && this.activePointers.size === 1) {
        // Raycast directly onto the 3D diorama under the user's fingertip:
        // wherever your finger points is the EXACT landing spot!
        const surfaceHit = this.raycastLandingSurface(event.clientX, event.clientY);
        const fx = surfaceHit ? surfaceHit.x : this.crowd.grabTargetX;
        const fz = surfaceHit ? surfaceHit.z : this.crowd.grabTargetZ;

        const landing = this.crowd.dragGrabbedKarateka(fx, fz, this.raycaster.ray);
        this.diorama.setMagnetIndicator(
          true,
          landing.x,
          landing.z,
          landing.onWheel ? 0xffd57a : this.grabbedColor,
          landing.y,
        );
        return;
      }

      if (!this.magnetMode || !this.isMagnetDragging) return;
      const hit = this.raycastLandingSurface(event.clientX, event.clientY);
      if (hit) {
        this.crowd.setMagnet(true, hit.x, hit.z);
        this.diorama.setMagnetIndicator(true, hit.x, hit.z, 0xebb962, hit.y);
      }
    };

    this.onPointerUp = (event) => {
      this.activePointers.delete(event.pointerId);

      if (this.isGrabbingKarateka) {
        this.isGrabbingKarateka = false;
        this.controls.enabled = !this.magnetMode;
        const dropped = this.crowd.releaseGrabbedKarateka();
        this.diorama.setMagnetIndicator(false);
        if (dropped) {
          this.diorama.spawnRipple(
            dropped.x,
            dropped.z,
            0.95,
            dropped.isAo ? 0x2463d8 : 0xd93838,
            dropped.y,
          );
        }
        return;
      }

      if (this.isMagnetDragging) {
        this.isMagnetDragging = false;
        this.crowd.setMagnet(false, 0, 0);
        this.diorama.setMagnetIndicator(false);
        return;
      }

      const dx = event.clientX - this.pointerDownPos.x;
      const dy = event.clientY - this.pointerDownPos.y;
      const elapsedTap = performance.now() - this.pointerDownTime;

      if (Math.hypot(dx, dy) > 12 || elapsedTap > 360) return;

      this.setPointerNDC(event.clientX, event.clientY);
      this.raycaster.setFromCamera(this.pointer, this.camera);

      // Tapping The Wheel of Venice gives it a playful spin & LED wave
      const wheelHits = this.raycaster.intersectObject(
        this.diorama.wheel.hitMesh,
        false,
      );
      if (wheelHits.length > 0) {
        this.diorama.wheel.triggerSpinBoost();
        this.diorama.spawnRipple(-5.55, -1.65, 3.0, 0xffd57a, 0.25);
      }
    };

    this.onVisibilityChange = () => {
      if (!document.hidden) {
        this.lastTime = performance.now();
      }
    };

    window.addEventListener('resize', this.onResize);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  updateCameraForViewport(applyImmediately = false) {
    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const tanHalfV = Math.tan(vFov / 2);
    const tanHalfH = tanHalfV * this.camera.aspect;

    const isPortrait = this.camera.aspect < 1;
    const targetHalfWidth = isPortrait ? 10.4 : 10.6;
    const targetHalfHeight = isPortrait ? 7.4 : 6.8;

    const distForWidth = targetHalfWidth / tanHalfH;
    const distForHeight = targetHalfHeight / tanHalfV;
    this.defaultDistance = Math.max(distForWidth, distForHeight);
    this.controls.maxDistance = this.defaultDistance * 1.15;

    if (applyImmediately) {
      this.camera.position
        .copy(DEFAULT_TARGET)
        .addScaledVector(DEFAULT_VIEW_DIR, this.defaultDistance);
      this.controls.target.copy(DEFAULT_TARGET);
      this.controls.update();
    }
  }

  cycleAtmosphere() {
    const preset = this.atmosphere.cyclePreset();
    return preset.label;
  }

  toggleMagnetMode() {
    this.magnetMode = !this.magnetMode;
    this.controls.enabled = !this.magnetMode;
    if (!this.magnetMode) {
      this.isMagnetDragging = false;
      this.crowd.setMagnet(false, 0, 0);
      this.diorama.setMagnetIndicator(false);
    }
    return this.magnetMode;
  }

  triggerHajime() {
    this.diorama.spawnRipple(0.25, 3.9, 3.4, 0xd93838, 0);
    this.crowd.triggerHajime((kx, kz) => {
      this.diorama.spawnRipple(kx - 0.8, kz, 3.8, 0xe03b3b, 0);
      this.diorama.spawnRipple(kx + 0.8, kz, 3.8, 0x2a6df0, 0);
      this.diorama.wheel.triggerSpinBoost();
    });
  }

  /**
   * Cycles cleanly through 4 fun toy-camera viewpoints (Plaza -> Combate -> Tejado -> Noria)
   * so navigating among the Lemmings on a phone takes just 1 thumb tap!
   */
  cycleCameraView() {
    this.viewIndex = (this.viewIndex + 1) % CAMERA_PRESETS.length;
    const preset = CAMERA_PRESETS[this.viewIndex];
    const isPortrait = this.camera.aspect < 1;

    this.flyTargetLook.copy(preset.target);
    if (preset.useFullOverview) {
      this.flyTargetPos
        .copy(DEFAULT_TARGET)
        .addScaledVector(DEFAULT_VIEW_DIR, this.defaultDistance);
    } else {
      const portraitPull = isPortrait ? 1.28 : 1.0;
      this.flyTargetPos
        .copy(preset.target)
        .addScaledVector(preset.offset, portraitPull);
    }

    this.isFlyingCamera = true;
    this.hasUserMovedCamera = false;
    return preset.label;
  }

  animate = () => {
    this.rafId = requestAnimationFrame(this.animate);

    const now = performance.now();
    const delta = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsed += delta;

    if (this.isFlyingCamera) {
      const t = 1 - Math.exp(-5.5 * delta);
      this.camera.position.lerp(this.flyTargetPos, t);
      this.controls.target.lerp(this.flyTargetLook, t);

      if (
        this.camera.position.distanceTo(this.flyTargetPos) < 0.06 &&
        this.controls.target.distanceTo(this.flyTargetLook) < 0.03
      ) {
        this.camera.position.copy(this.flyTargetPos);
        this.controls.target.copy(this.flyTargetLook);
        this.isFlyingCamera = false;
      }
    }

    this.controls.update();
    this.atmosphere.update(delta);
    this.diorama.update(delta, this.elapsed);
    this.crowd.update(delta);
    this.renderer.render(this.scene, this.camera);

    this.fpsFrames += 1;
    if (now - this.fpsLastSample >= 400) {
      const fps = Math.round(
        (this.fpsFrames * 1000) / (now - this.fpsLastSample),
      );
      this.callbacks.onFpsUpdate?.(fps);
      this.fpsFrames = 0;
      this.fpsLastSample = now;
    }
  };

  dispose() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.controls.dispose();
    this.diorama.dispose();
    this.crowd.dispose();
    this.envRenderTarget.dispose();
    this.renderer.dispose();
  }
}
