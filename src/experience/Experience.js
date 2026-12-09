import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { JesoloDiorama } from './JesoloDiorama.js';
import { KaratekaCrowd, GRAB_LIFT_Y } from './KaratekaCrowd.js';
import { Atmosphere } from './Atmosphere.js';

// Aerial 3/4 view inspired by the real Piazza Brescia photo (Wheel on left, Palazzo center-right)
const DEFAULT_VIEW_DIR = new THREE.Vector3(-0.22, 0.56, 0.8).normalize();
const DEFAULT_TARGET = new THREE.Vector3(0.0, 1.35, 0.25);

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

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.target.copy(DEFAULT_TARGET);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.enablePan = false;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.28;
    this.controls.minDistance = 9.5;
    this.controls.maxDistance = 56;
    this.controls.minPolarAngle = Math.PI * 0.16;
    this.controls.maxPolarAngle = Math.PI * 0.47;

    this.diorama = new JesoloDiorama();
    this.scene.add(this.diorama.group);

    this.crowd = new KaratekaCrowd(240);
    this.scene.add(this.crowd.mesh);

    this.atmosphere = new Atmosphere(this.scene, this.renderer, this.diorama);

    // Raycasting planes:
    // - groundPlane (y = 0) for magnet mode
    // - grabPlane (y = GRAB_LIFT_Y + 0.23) so a lifted karateka stays glued 1:1 right under your fingertip!
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.grabPlane = new THREE.Plane(
      new THREE.Vector3(0, 1, 0),
      -(GRAB_LIFT_Y + 0.23),
    );
    this.hitPoint = new THREE.Vector3();

    this.magnetMode = false;
    this.isMagnetDragging = false;
    this.isGrabbingKarateka = false;
    this.grabbedColor = 0xe8b55d;
    this.activePointers = new Set();
    this.pointerDownPos = { x: 0, y: 0 };
    this.pointerDownTime = 0;

    this.isResettingCamera = false;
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

  setPointerNDC(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  raycastPlane(clientX, clientY, plane) {
    this.setPointerNDC(clientX, clientY);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit = this.raycaster.ray.intersectPlane(plane, this.hitPoint);
    if (!hit) return null;
    if (Math.abs(hit.x) > 9.4 || Math.abs(hit.z) > 7.2) return null;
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
        const hit = this.raycastPlane(event.clientX, event.clientY, this.groundPlane);
        if (hit) {
          this.isMagnetDragging = true;
          this.crowd.setMagnet(true, hit.x, hit.z);
          this.diorama.setMagnetIndicator(true, hit.x, hit.z, 0xebb962);
        }
        return;
      }

      // Check if user touched an individual karateka to pick them up right under their finger!
      this.setPointerNDC(event.clientX, event.clientY);
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const pickedIdx = this.crowd.pickKarateka(this.raycaster.ray, 0.72);

      if (pickedIdx !== -1) {
        const grabHit = this.raycastPlane(event.clientX, event.clientY, this.grabPlane);
        const startX = grabHit ? grabHit.x : this.crowd.posX[pickedIdx];
        const startZ = grabHit ? grabHit.z : this.crowd.posZ[pickedIdx];
        this.isGrabbingKarateka = true;
        this.controls.enabled = false;
        const isAo = this.crowd.grabKarateka(pickedIdx, startX, startZ);
        this.grabbedColor = isAo ? 0x2463d8 : 0xd93838;
        this.diorama.setMagnetIndicator(
          true,
          this.crowd.posX[pickedIdx],
          this.crowd.posZ[pickedIdx],
          this.grabbedColor,
        );
        return;
      }

      this.hasUserMovedCamera = true;
    };

    this.onPointerMove = (event) => {
      if (this.isGrabbingKarateka && this.activePointers.size === 1) {
        // Intersect at the lifted karateka height so it stays glued 1:1 right under the user's finger!
        const hit = this.raycastPlane(event.clientX, event.clientY, this.grabPlane);
        if (hit) {
          this.crowd.dragGrabbedKarateka(hit.x, hit.z);
          this.diorama.setMagnetIndicator(
            true,
            this.crowd.grabTargetX,
            this.crowd.grabTargetZ,
            this.grabbedColor,
          );
        }
        return;
      }

      if (!this.magnetMode || !this.isMagnetDragging) return;
      const hit = this.raycastPlane(event.clientX, event.clientY, this.groundPlane);
      if (hit) {
        this.crowd.setMagnet(true, hit.x, hit.z);
        this.diorama.setMagnetIndicator(true, hit.x, hit.z, 0xebb962);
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
        this.diorama.spawnRipple(-5.55, -1.65, 3.0, 0xffd57a);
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
    const targetHalfWidth = isPortrait ? 10.6 : 10.8;
    const targetHalfHeight = isPortrait ? 7.6 : 6.8;

    const distForWidth = targetHalfWidth / tanHalfH;
    const distForHeight = targetHalfHeight / tanHalfV;
    this.defaultDistance = Math.max(distForWidth, distForHeight);
    this.controls.maxDistance = Math.max(46, this.defaultDistance * 1.65);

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
    this.diorama.spawnRipple(0.3, 3.95, 3.4, 0xd93838);
    this.crowd.triggerHajime((kx, kz) => {
      this.diorama.spawnRipple(kx - 0.8, kz, 3.8, 0xe03b3b);
      this.diorama.spawnRipple(kx + 0.8, kz, 3.8, 0x2a6df0);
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
