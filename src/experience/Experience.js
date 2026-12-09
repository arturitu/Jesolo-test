import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Sculpture } from './Sculpture.js';

const DEFAULT_CAMERA_POSITION = new THREE.Vector3(0, 0.85, 5.2);
const DEFAULT_TARGET = new THREE.Vector3(0, 0.2, 0);

export class Experience {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();

    // Camera
    this.camera = new THREE.PerspectiveCamera(
      42,
      window.innerWidth / window.innerHeight,
      0.1,
      100,
    );
    this.camera.position.copy(DEFAULT_CAMERA_POSITION);

    // Renderer tuned for sharp, smooth 60fps rendering on mobile GPUs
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

    // Procedural studio environment map (no external HDRI download required)
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    pmremGenerator.dispose();

    // Controls with smooth touch damping
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.target.copy(DEFAULT_TARGET);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.9;
    this.controls.minDistance = 2.6;
    this.controls.maxDistance = 18;
    this.controls.maxPolarAngle = Math.PI * 0.62;
    this.controls.minPolarAngle = Math.PI * 0.22;

    // Studio lighting + soft ground shadow catcher
    this.setupLights();
    this.setupGround();

    // Main 3D assembly
    this.sculpture = new Sculpture();
    this.scene.add(this.sculpture.group);

    // Pointer / tap detection (distinguishes tap from orbit drag)
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };
    this.pointerDownTime = 0;

    // Camera reset animation state
    this.isResettingCamera = false;
    this.hasUserMovedCamera = false;

    // Timing & FPS telemetry
    this.lastTime = performance.now();
    this.elapsed = 0;
    this.fpsFrames = 0;
    this.fpsLastSample = this.lastTime;
    this.rafId = null;

    this.bindEvents();
    this.updateCameraForViewport(true);
    this.animate();
  }

  setupLights() {
    const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.2);
    keyLight.position.set(4, 6, 4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.camera.left = -3.2;
    keyLight.shadow.camera.right = 3.2;
    keyLight.shadow.camera.top = 3.2;
    keyLight.shadow.camera.bottom = -3.2;
    keyLight.shadow.bias = -0.0005;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xcbd9eb, 1.15);
    rimLight.position.set(-4.5, 2.5, -4);
    this.scene.add(rimLight);
  }

  setupGround() {
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 14),
      new THREE.ShadowMaterial({ opacity: 0.28 }),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.65;
    shadowPlane.receiveShadow = true;
    this.scene.add(shadowPlane);
    this.shadowPlane = shadowPlane;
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
      this.isResettingCamera = false;
      this.hasUserMovedCamera = true;
      this.pointerDownPos.x = event.clientX;
      this.pointerDownPos.y = event.clientY;
      this.pointerDownTime = performance.now();
      this.callbacks.onFirstInteraction?.();
    };

    this.onPointerUp = (event) => {
      const dx = event.clientX - this.pointerDownPos.x;
      const dy = event.clientY - this.pointerDownPos.y;
      const elapsedTap = performance.now() - this.pointerDownTime;

      // Only count as a tap if movement was minimal and quick
      if (Math.hypot(dx, dy) > 10 || elapsedTap > 350) return;

      const rect = this.canvas.getBoundingClientRect();
      this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(
        this.sculpture.interactiveMeshes,
        false,
      );

      if (hits.length > 0) {
        const materialName = this.sculpture.cycleMaterial();
        this.callbacks.onMaterialChange?.(materialName);
      }
    };

    this.onVisibilityChange = () => {
      if (!document.hidden) {
        this.lastTime = performance.now();
      }
    };

    window.addEventListener('resize', this.onResize);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  updateCameraForViewport(applyImmediately = false) {
    // Frame the full assembly (ring + satellites radius ~1.9) across any aspect ratio
    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const tanHalfV = Math.tan(vFov / 2);
    const tanHalfH = tanHalfV * this.camera.aspect;
    const limitingTan = Math.min(tanHalfV, tanHalfH);

    const boundingRadius = 1.9;
    const framingPadding = this.camera.aspect < 1 ? 1.12 : 1.18;
    this.defaultDistance = (boundingRadius / limitingTan) * framingPadding;
    this.controls.maxDistance = Math.max(12, this.defaultDistance * 1.75);

    if (applyImmediately) {
      this.camera.position
        .copy(DEFAULT_CAMERA_POSITION)
        .setLength(this.defaultDistance);
    }
  }

  cycleMaterial() {
    return this.sculpture.cycleMaterial();
  }

  toggleAutoRotate() {
    this.controls.autoRotate = !this.controls.autoRotate;
    return this.controls.autoRotate;
  }

  toggleWireframe() {
    const next = !this.sculpture.wireframe;
    this.sculpture.setWireframe(next);
    return next;
  }

  resetCamera() {
    this.isResettingCamera = true;
  }

  animate = () => {
    this.rafId = requestAnimationFrame(this.animate);

    const now = performance.now();
    const delta = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsed += delta;

    // Smooth camera reset interpolation
    if (this.isResettingCamera) {
      const targetPos = DEFAULT_CAMERA_POSITION.clone().setLength(
        this.defaultDistance || 5.2,
      );
      this.camera.position.lerp(targetPos, 1 - Math.exp(-6 * delta));
      this.controls.target.lerp(DEFAULT_TARGET, 1 - Math.exp(-6 * delta));

      if (
        this.camera.position.distanceTo(targetPos) < 0.02 &&
        this.controls.target.distanceTo(DEFAULT_TARGET) < 0.01
      ) {
        this.camera.position.copy(targetPos);
        this.controls.target.copy(DEFAULT_TARGET);
        this.isResettingCamera = false;
      }
    }

    this.controls.update();
    this.sculpture.update(delta, this.elapsed);
    this.renderer.render(this.scene, this.camera);

    // Throttled FPS readout
    this.fpsFrames += 1;
    if (now - this.fpsLastSample >= 400) {
      const fps = Math.round((this.fpsFrames * 1000) / (now - this.fpsLastSample));
      this.callbacks.onFpsUpdate?.(fps);
      this.fpsFrames = 0;
      this.fpsLastSample = now;
    }
  };

  dispose() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.controls.dispose();
    this.sculpture.dispose();
    this.shadowPlane.geometry.dispose();
    this.shadowPlane.material.dispose();
    this.envRenderTarget.dispose();
    this.renderer.dispose();
  }
}
