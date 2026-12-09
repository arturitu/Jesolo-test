import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { JesoloDiorama } from './JesoloDiorama.js';
import { KaratekaCrowd } from './KaratekaCrowd.js';
import { Atmosphere } from './Atmosphere.js';

// Fixed iconic aerial 3/4 direction matching the real Piazza Brescia view
const FIXED_VIEW_DIR = new THREE.Vector3(-0.22, 0.56, 0.8).normalize();
const BASE_TARGET = new THREE.Vector3(-0.3, 1.15, 0.65);

// Ground-plane pan basis aligned with screen left/right & up/down
const WORLD_UP = new THREE.Vector3(0, 1, 0);
const CAM_RIGHT = new THREE.Vector3().crossVectors(WORLD_UP, FIXED_VIEW_DIR).normalize();
const CAM_FORWARD = new THREE.Vector3(-FIXED_VIEW_DIR.x, 0, -FIXED_VIEW_DIR.z).normalize();

// Safe pan limits covering the full 18.4 x 13.8 maquette (Wheel, Palazzo, lawns & roofs)
const PAN_BOUNDS = { minX: -6.4, maxX: 6.4, minZ: -3.2, maxZ: 4.2 };

export class Experience {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();

    // Narrow 32° FOV for crisp miniature maquette / tilt-shift feeling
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
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    this.scene.environmentIntensity = 0.38;
    pmremGenerator.dispose();

    this.diorama = new JesoloDiorama();
    this.scene.add(this.diorama.group);

    this.crowd = new KaratekaCrowd(240, this.diorama.wheel);
    this.scene.add(this.crowd.mesh);

    this.atmosphere = new Atmosphere(this.scene, this.renderer, this.diorama);

    // Fixed-angle tabletop camera state (smooth pan + optional pinch/wheel zoom, zero confusing rotation!)
    this.panTarget = BASE_TARGET.clone();
    this.panCurrent = BASE_TARGET.clone();
    this.zoomTarget = 26;
    this.zoomCurrent = 26;
    this.minZoom = 11.5;
    this.maxZoom = 38;

    // Raycasting helpers
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.hitPoint = new THREE.Vector3();

    // Multi-touch & drag states
    this.activePointers = new Map(); // pointerId -> { x, y }
    this.isGrabbingKarateka = false;
    this.isPanningCamera = false;
    this.grabbedColor = 0xd93838;
    this.lastDragClient = { x: 0, y: 0 };
    this.dragNDC = { x: 0, y: 0 };
    this.pointerDownPos = { x: 0, y: 0 };
    this.pointerDownTime = 0;
    this.prevPinchDist = 0;
    this.prevPinchMid = { x: 0, y: 0 };

    this.lastTime = performance.now();
    this.elapsed = 0;
    this.fpsFrames = 0;
    this.fpsLastSample = this.lastTime;
    this.rafId = null;

    this.bindEvents();
    this.updateCameraForViewport(true);
    this.animate();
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

  applyScreenPanDelta(dxPixels, dyPixels) {
    // Convert pixel drag into smooth 1:1 tabletop world pan proportional to current zoom
    const scale = this.zoomCurrent * 0.00145;
    this.panTarget.addScaledVector(CAM_RIGHT, -dxPixels * scale);
    this.panTarget.addScaledVector(CAM_FORWARD, dyPixels * scale);
    this.clampPanTarget();
  }

  clampPanTarget() {
    this.panTarget.x = THREE.MathUtils.clamp(
      this.panTarget.x,
      PAN_BOUNDS.minX,
      PAN_BOUNDS.maxX,
    );
    this.panTarget.z = THREE.MathUtils.clamp(
      this.panTarget.z,
      PAN_BOUNDS.minZ,
      PAN_BOUNDS.maxZ,
    );
    this.panTarget.y = BASE_TARGET.y;
  }

  updateGrabbedUnderFinger(clientX, clientY) {
    const surfaceHit = this.raycastLandingSurface(clientX, clientY);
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
  }

  bindEvents() {
    this.onResize = () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.updateCameraForViewport(false);
    };

    this.onPointerDown = (event) => {
      this.activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      this.callbacks.onFirstInteraction?.();

      // 2-finger pinch zoom + pan
      if (this.activePointers.size === 2) {
        if (this.isGrabbingKarateka) {
          this.isGrabbingKarateka = false;
          this.crowd.releaseGrabbedKarateka();
          this.diorama.setMagnetIndicator(false);
        }
        this.isPanningCamera = false;
        const pts = Array.from(this.activePointers.values());
        this.prevPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        this.prevPinchMid.x = (pts[0].x + pts[1].x) * 0.5;
        this.prevPinchMid.y = (pts[0].y + pts[1].y) * 0.5;
        return;
      }

      if (this.activePointers.size > 2) return;

      this.pointerDownPos.x = event.clientX;
      this.pointerDownPos.y = event.clientY;
      this.lastDragClient.x = event.clientX;
      this.lastDragClient.y = event.clientY;
      this.pointerDownTime = performance.now();

      // 1. Check if user touched ANY karateka -> pick them up immediately!
      this.setPointerNDC(event.clientX, event.clientY);
      this.dragNDC.x = this.pointer.x;
      this.dragNDC.y = this.pointer.y;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const pickedIdx = this.crowd.pickKarateka(this.raycaster.ray, 0.82);

      if (pickedIdx !== -1) {
        this.isGrabbingKarateka = true;
        this.isPanningCamera = false;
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

      // 2. Otherwise dragging empty space smoothly pans the fixed camera across the maquette!
      this.isPanningCamera = true;
    };

    this.onPointerMove = (event) => {
      if (!this.activePointers.has(event.pointerId)) return;
      const prev = this.activePointers.get(event.pointerId);
      const dx = event.clientX - prev.x;
      const dy = event.clientY - prev.y;
      this.activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

      // Two-finger pinch zoom + pan
      if (this.activePointers.size === 2) {
        const pts = Array.from(this.activePointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const midX = (pts[0].x + pts[1].x) * 0.5;
        const midY = (pts[0].y + pts[1].y) * 0.5;

        if (this.prevPinchDist > 10) {
          const zoomDelta = (this.prevPinchDist - dist) * 0.055;
          this.zoomTarget = THREE.MathUtils.clamp(
            this.zoomTarget + zoomDelta,
            this.minZoom,
            this.maxZoom,
          );
        }
        this.applyScreenPanDelta(midX - this.prevPinchMid.x, midY - this.prevPinchMid.y);

        this.prevPinchDist = dist;
        this.prevPinchMid.x = midX;
        this.prevPinchMid.y = midY;
        return;
      }

      if (this.isGrabbingKarateka) {
        this.lastDragClient.x = event.clientX;
        this.lastDragClient.y = event.clientY;
        this.setPointerNDC(event.clientX, event.clientY);
        this.dragNDC.x = this.pointer.x;
        this.dragNDC.y = this.pointer.y;
        this.updateGrabbedUnderFinger(event.clientX, event.clientY);
        return;
      }

      if (this.isPanningCamera) {
        this.applyScreenPanDelta(dx, dy);
      }
    };

    this.onPointerUp = (event) => {
      this.activePointers.delete(event.pointerId);

      if (this.isGrabbingKarateka && this.activePointers.size === 0) {
        this.isGrabbingKarateka = false;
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

      if (this.activePointers.size === 0) {
        this.isPanningCamera = false;

        const dx = event.clientX - this.pointerDownPos.x;
        const dy = event.clientY - this.pointerDownPos.y;
        const elapsedTap = performance.now() - this.pointerDownTime;
        if (Math.hypot(dx, dy) > 12 || elapsedTap > 360) return;

        // Tapping The Wheel of Venice gives it a playful spin boost!
        this.setPointerNDC(event.clientX, event.clientY);
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const wheelHits = this.raycaster.intersectObject(
          this.diorama.wheel.hitMesh,
          false,
        );
        if (wheelHits.length > 0) {
          this.diorama.wheel.triggerSpinBoost();
          this.diorama.spawnRipple(-5.55, -1.65, 3.0, 0xffd57a, 0.25);
        }
      }
    };

    this.onWheel = (event) => {
      event.preventDefault();
      this.zoomTarget = THREE.MathUtils.clamp(
        this.zoomTarget + event.deltaY * 0.015,
        this.minZoom,
        this.maxZoom,
      );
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
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  updateCameraForViewport(applyImmediately = false) {
    const isPortrait = this.camera.aspect < 1;
    // Start cozy and close enough on mobile that chibis are big, charming & effortless to grab,
    // while edge-panning glides smoothly to every corner of Piazza Brescia!
    this.minZoom = 11.5;
    this.maxZoom = isPortrait ? 44 : 36;

    if (applyImmediately) {
      this.zoomTarget = isPortrait ? 27.5 : 23.5;
      this.zoomCurrent = this.zoomTarget;
      this.panTarget.copy(BASE_TARGET);
      this.panCurrent.copy(BASE_TARGET);
      this.syncCameraTransform();
    }
  }

  syncCameraTransform() {
    this.camera.position
      .copy(this.panCurrent)
      .addScaledVector(FIXED_VIEW_DIR, this.zoomCurrent);
    this.camera.lookAt(this.panCurrent);
  }

  updateEdgePan(delta) {
    if (!this.isGrabbingKarateka) return;

    // Smooth auto-pan when carrying a karateka near any edge of the screen!
    const deadzoneX = 0.62;
    const deadzoneY = 0.66;
    let panRight = 0;
    let panFwd = 0;

    if (Math.abs(this.dragNDC.x) > deadzoneX) {
      const sign = Math.sign(this.dragNDC.x);
      const strength = (Math.abs(this.dragNDC.x) - deadzoneX) / (1 - deadzoneX);
      panRight = sign * Math.min(strength, 1.2);
    }
    if (Math.abs(this.dragNDC.y) > deadzoneY) {
      const sign = Math.sign(this.dragNDC.y);
      const strength = (Math.abs(this.dragNDC.y) - deadzoneY) / (1 - deadzoneY);
      panFwd = sign * Math.min(strength, 1.2);
    }

    if (panRight !== 0 || panFwd !== 0) {
      const panSpeed = 7.8 * delta;
      this.panTarget.addScaledVector(CAM_RIGHT, panRight * panSpeed);
      this.panTarget.addScaledVector(CAM_FORWARD, panFwd * panSpeed);
      this.clampPanTarget();
    }
  }

  animate = () => {
    this.rafId = requestAnimationFrame(this.animate);

    const now = performance.now();
    const delta = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsed += delta;

    this.updateEdgePan(delta);

    const camT = 1 - Math.exp(-10 * delta);
    const prevPanX = this.panCurrent.x;
    const prevPanZ = this.panCurrent.z;
    this.panCurrent.lerp(this.panTarget, camT);
    this.zoomCurrent = THREE.MathUtils.lerp(this.zoomCurrent, this.zoomTarget, camT);
    this.syncCameraTransform();

    // If the camera panned while carrying a karateka, keep the landing target locked under the finger!
    if (
      this.isGrabbingKarateka &&
      (Math.abs(this.panCurrent.x - prevPanX) > 0.0005 ||
        Math.abs(this.panCurrent.z - prevPanZ) > 0.0005)
    ) {
      this.updateGrabbedUnderFinger(this.lastDragClient.x, this.lastDragClient.y);
    }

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
    this.canvas.removeEventListener('wheel', this.onWheel);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.diorama.dispose();
    this.crowd.dispose();
    this.envRenderTarget.dispose();
    this.renderer.dispose();
  }
}
