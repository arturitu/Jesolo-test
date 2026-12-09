import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { JesoloDiorama } from './JesoloDiorama.js';
import { KaratekaCrowd } from './KaratekaCrowd.js';
import { Atmosphere } from './Atmosphere.js';

// Classic architectural maquette 3/4 direction looking across Piazza Brescia toward Palazzo & Wheel
const DEFAULT_VIEW_DIR = new THREE.Vector3(-0.34, 0.54, 0.77).normalize();
const DEFAULT_TARGET = new THREE.Vector3(0.35, 1.45, -0.1);

export class Experience {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();

    // Narrow 32° FOV creates a subtle miniature tilt-shift gallery maquette look
    this.camera = new THREE.PerspectiveCamera(
      32,
      window.innerWidth / window.innerHeight,
      0.2,
      140,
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

    // Lightweight procedural studio reflections for steel, glass & brass accents
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    this.scene.environmentIntensity = 0.48;
    pmremGenerator.dispose();

    // OrbitControls tuned for smooth mobile touch
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.target.copy(DEFAULT_TARGET);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.enablePan = false;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.35;
    this.controls.minDistance = 8.5;
    this.controls.maxDistance = 44;
    this.controls.minPolarAngle = Math.PI * 0.16;
    this.controls.maxPolarAngle = Math.PI * 0.47;

    // Scene assemblies
    this.diorama = new JesoloDiorama();
    this.scene.add(this.diorama.group);

    this.crowd = new KaratekaCrowd(400);
    this.scene.add(this.crowd.mesh);

    this.atmosphere = new Atmosphere(this.scene, this.renderer, this.diorama);

    // Raycasting & tactile interaction state
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.groundHitPoint = new THREE.Vector3();

    this.magnetMode = false;
    this.isMagnetDragging = false;
    this.isGrabbingKarateka = false;
    this.activePointers = new Set();
    this.pointerDownPos = { x: 0, y: 0 };
    this.pointerDownTime = 0;

    // Camera framing & reset state
    this.isResettingCamera = false;
    this.hasUserMovedCamera = false;

    // Loop & FPS telemetry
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

  setPointerNDC(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  raycastGround(clientX, clientY) {
    this.setPointerNDC(clientX, clientY);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit = this.raycaster.ray.intersectPlane(
      this.groundPlane,
      this.groundHitPoint,
    );
    if (!hit) return null;
    if (Math.abs(hit.x) > 7.2 || Math.abs(hit.z) > 6.0) return null;
    return hit;
  }

  bindEvents() {
    this.onResize = () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.updateCameraForViewport(!this.hasUserMovedCamera);
    };

    this.onPointerDown = (event) => {
      this.activePointers.add(event.pointerId);
      this.isResettingCamera = false;
      this.pointerDownPos.x = event.clientX;
      this.pointerDownPos.y = event.clientY;
      this.pointerDownTime = performance.now();
      this.callbacks.onFirstInteraction?.();

      // If a second finger touches down (pinch-to-zoom), release any active grab so OrbitControls takes over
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
        const hit = this.raycastGround(event.clientX, event.clientY);
        if (hit) {
          this.isMagnetDragging = true;
          this.crowd.setMagnet(true, hit.x, hit.z);
          this.diorama.setMagnetIndicator(true, hit.x, hit.z);
        }
        return;
      }

      // Check if user touched an individual karateka to pick them up and move them!
      this.setPointerNDC(event.clientX, event.clientY);
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const pickedIdx = this.crowd.pickKarateka(this.raycaster.ray, 0.56);

      if (pickedIdx !== -1) {
        const groundHit = this.raycastGround(event.clientX, event.clientY);
        const startX = groundHit ? groundHit.x : this.crowd.posX[pickedIdx];
        const startZ = groundHit ? groundHit.z : this.crowd.posZ[pickedIdx];
        this.isGrabbingKarateka = true;
        this.controls.enabled = false;
        this.crowd.grabKarateka(pickedIdx, startX, startZ);
        this.diorama.setMagnetIndicator(true, startX, startZ);
        return;
      }

      this.hasUserMovedCamera = true;
    };

    this.onPointerMove = (event) => {
      if (this.isGrabbingKarateka && this.activePointers.size === 1) {
        const hit = this.raycastGround(event.clientX, event.clientY);
        if (hit) {
          this.crowd.dragGrabbedKarateka(hit.x, hit.z);
          this.diorama.setMagnetIndicator(true, hit.x, hit.z);
        }
        return;
      }

      if (!this.magnetMode || !this.isMagnetDragging) return;
      const hit = this.raycastGround(event.clientX, event.clientY);
      if (hit) {
        this.crowd.setMagnet(true, hit.x, hit.z);
        this.diorama.setMagnetIndicator(true, hit.x, hit.z);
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

      // Distinguish quick tap from orbit gesture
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
        this.diorama.spawnRipple(3.65, -1.65, 2.8, 0xffd57a);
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
    // Fit the full Piazza Brescia island + 7.6-unit Wheel height cleanly on both 9:16 mobile and desktop
    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const tanHalfV = Math.tan(vFov / 2);
    const tanHalfH = tanHalfV * this.camera.aspect;

    const isPortrait = this.camera.aspect < 1;
    const targetHalfWidth = isPortrait ? 8.45 : 8.5;
    const targetHalfHeight = isPortrait ? 6.4 : 5.6;

    const distForWidth = targetHalfWidth / tanHalfH;
    const distForHeight = targetHalfHeight / tanHalfV;
    this.defaultDistance = Math.max(distForWidth, distForHeight);
    this.controls.maxDistance = Math.max(36, this.defaultDistance * 1.65);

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
    this.diorama.spawnRipple(-0.35, 2.45, 3.2, 0xd93838);
    this.crowd.triggerHajime((kx, kz) => {
      // Celebratory dual Aka/Ao shockwave at the synchronized Kiai peak!
      this.diorama.spawnRipple(kx - 0.55, kz, 3.4, 0xe03b3b);
      this.diorama.spawnRipple(kx + 0.55, kz, 3.4, 0x2a6df0);
      this.diorama.wheel.triggerSpinBoost();
    });
  }

  resetCamera() {
    this.isResettingCamera = true;
    this.hasUserMovedCamera = false;
  }

  animate = () => {
    this.rafId = requestAnimationFrame(this.animate);

    const now = performance.now();
    const delta = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsed += delta;

    if (this.isResettingCamera) {
      const targetPos = DEFAULT_TARGET.clone().addScaledVector(
        DEFAULT_VIEW_DIR,
        this.defaultDistance,
      );
      const t = 1 - Math.exp(-5.5 * delta);
      this.camera.position.lerp(targetPos, t);
      this.controls.target.lerp(DEFAULT_TARGET, t);

      if (
        this.camera.position.distanceTo(targetPos) < 0.05 &&
        this.controls.target.distanceTo(DEFAULT_TARGET) < 0.02
      ) {
        this.camera.position.copy(targetPos);
        this.controls.target.copy(DEFAULT_TARGET);
        this.isResettingCamera = false;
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
