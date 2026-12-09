import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { JesoloDiorama } from './JesoloDiorama.js';
import { KaratekaCrowd } from './KaratekaCrowd.js';
import { Atmosphere } from './Atmosphere.js';

// Front-right 3/4 architectural perspective matching 1796859047627.jpg (showcasing the East +X facade & far-left Wheel!)
const FIXED_VIEW_DIR = new THREE.Vector3(0.46, 0.35, 0.82).normalize();
const BASE_TARGET = new THREE.Vector3(-0.35, 1.35, 0.25);
const INTRO_TARGET = new THREE.Vector3(0.2, 0.38, 6.2);

// Ground-plane pan basis aligned with screen left/right & up/down
const WORLD_UP = new THREE.Vector3(0, 1, 0);
const CAM_RIGHT = new THREE.Vector3().crossVectors(WORLD_UP, FIXED_VIEW_DIR).normalize();
const CAM_FORWARD = new THREE.Vector3(-FIXED_VIEW_DIR.x, 0, -FIXED_VIEW_DIR.z).normalize();

// Full pan limits so macro zoom can reach every corner of the 40x32 panorama
const PAN_BOUNDS = { minX: -12.0, maxX: 12.5, minZ: -6.5, maxZ: 8.5 };
const GRAB_MACRO_ZOOM = 18.0;

export class Experience {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();

    // Narrow 25° telephoto FOV for authentic miniature maquette / orthographic-feel compression
    this.camera = new THREE.PerspectiveCamera(
      25,
      window.innerWidth / window.innerHeight,
      0.2,
      200,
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

    this.crowd = new KaratekaCrowd(100, this.diorama.wheel, {
      onConvert: (x, y, z, isAo) => {
        this.diorama.spawnConfetti(x, y, z, isAo, 12);
      },
      onVictoryStart: () => {
        this.isGrabbingKarateka = false;
        this.shouldReturnZoom = false;
        this.followedIndex = -1;
        this.pendingFollowIndex = -1;
        this.introZoomOutTimer = 0;
        this.diorama.setMagnetIndicator(false);
        const isPortrait = this.camera.aspect < 1;
        this.panTarget.set(0, 0.75, 3.15);
        this.zoomTarget = isPortrait ? 31.0 : 25.0;
        this.preGrabZoom = this.zoomTarget;
      },
      onVictoryTada: (isBlue, isEncore) => {
        this.diorama.spawnSuperTada(isBlue, isEncore);
        if (!isEncore) {
          this.callbacks.onVictoryTada?.(isBlue ? 'blue' : 'red');
        }
      },
      onBalanceChange: (balance) => {
        this.callbacks.onBalanceChange?.(balance);
      },
    });
    this.scene.add(this.crowd.mesh);

    // Clear 3D overhead pointer hovering over whichever karateka the camera is following
    this.beaconDisposables = [];
    this.followBeacon = new THREE.Group();
    const coneGeo = new THREE.ConeGeometry(0.115, 0.22, 4);
    coneGeo.rotateX(Math.PI);
    const rimGeo = new THREE.ConeGeometry(0.138, 0.255, 4);
    rimGeo.rotateX(Math.PI);
    const gemGeo = new THREE.OctahedronGeometry(0.065, 0);

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd53d,
      emissive: 0xffb800,
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.15,
    });
    const inkOutlineMat = new THREE.MeshBasicMaterial({
      color: 0x25222a,
      side: THREE.BackSide,
    });
    const gemMat = new THREE.MeshStandardMaterial({
      color: 0xfffdf7,
      emissive: 0xfff3c4,
      emissiveIntensity: 0.4,
      roughness: 0.25,
    });

    const arrow = new THREE.Mesh(coneGeo, goldMat);
    const outline = new THREE.Mesh(rimGeo, inkOutlineMat);
    const gem = new THREE.Mesh(gemGeo, gemMat);
    gem.position.y = 0.17;
    this.followBeacon.add(outline, arrow, gem);
    this.followBeacon.visible = false;
    this.scene.add(this.followBeacon);
    this.beaconDisposables.push(
      coneGeo,
      rimGeo,
      gemGeo,
      goldMat,
      inkOutlineMat,
      gemMat,
    );

    this.atmosphere = new Atmosphere(this.scene, this.renderer, this.diorama);

    // Fixed-angle tabletop camera + character follow state
    this.panTarget = INTRO_TARGET.clone();
    this.panCurrent = INTRO_TARGET.clone();
    this.zoomTarget = 10.2;
    this.zoomCurrent = 10.2;
    this.preGrabZoom = 23.5;
    this.followZoom = 23.5;
    this.followedIndex = -1;
    this.pendingFollowIndex = -1;
    this.introZoomOutTimer = 0;
    this._followPos = new THREE.Vector3();
    this.returnZoomDelay = 0;
    this.shouldReturnZoom = false;
    this.minZoom = 7.2;
    this.maxZoom = 48;

    // Raycasting helpers
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.hitPoint = new THREE.Vector3();

    // Multi-touch & drag states
    this.activePointers = new Map();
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
    if (planeHit && Math.abs(planeHit.x) <= 20.0 && Math.abs(planeHit.z) <= 16.0) {
      return planeHit;
    }
    return null;
  }

  applyScreenPanDelta(dxPixels, dyPixels) {
    const scale = this.zoomCurrent * 0.00145;
    this.panTarget.addScaledVector(CAM_RIGHT, -dxPixels * scale);
    this.panTarget.addScaledVector(CAM_FORWARD, dyPixels * scale);
    this.clampPanTarget();
  }

  clampPanTarget(keepY = false) {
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
    if (!keepY) {
      this.panTarget.y = BASE_TARGET.y;
    }
  }

  updateGrabbedUnderFinger(clientX, clientY) {
    const surfaceHit = this.raycastLandingSurface(clientX, clientY);
    const fx = surfaceHit ? surfaceHit.x : this.crowd.grabTargetX;
    const fz = surfaceHit ? surfaceHit.z : this.crowd.grabTargetZ;

    const landing = this.crowd.dragGrabbedKarateka(fx, fz);
    this.diorama.setMagnetIndicator(
      true,
      landing.x,
      landing.z,
      this.grabbedColor,
      landing.y,
    );
  }

  selectIntroTeam(team) {
    if (this.crowd.mode !== 'INTRO_PICK') return;
    const chosenIdx = team === 'blue' ? 1 : 0;
    const info = this.crowd.startFromIntro(chosenIdx);

    this.diorama.spawnConfetti(info.x, info.y, info.z, info.isAo, 22);
    this.callbacks.onIntroHajime?.(info.isAo ? 'blue' : 'red');

    const isPortrait = this.camera.aspect < 1;
    this.panTarget.copy(BASE_TARGET);
    this.zoomTarget = isPortrait ? 52.0 : 44.5;
    this.followZoom = isPortrait ? 23.5 : 19.0;
    this.preGrabZoom = this.followZoom;
    this.introZoomOutTimer = 1.35;
    this.pendingFollowIndex = info.index;
    this.followedIndex = -1;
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
      // Fallback if the user taps the canvas directly during INTRO_PICK
      if (this.crowd.mode === 'INTRO_PICK') {
        this.setPointerNDC(event.clientX, event.clientY);
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const chosenIdx = this.crowd.pickIntroChoice(
          this.raycaster.ray,
          this.pointer.x,
        );
        this.selectIntroTeam(chosenIdx === 1 ? 'blue' : 'red');
        return;
      }

      this.activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      this.callbacks.onFirstInteraction?.();

      // 2-finger pinch cancels grab & auto-return zoom
      if (this.activePointers.size === 2) {
        if (this.isGrabbingKarateka) {
          this.isGrabbingKarateka = false;
          this.crowd.releaseGrabbedKarateka();
          this.diorama.setMagnetIndicator(false);
        }
        this.shouldReturnZoom = false;
        this.introZoomOutTimer = 0;
        this.pendingFollowIndex = -1;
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

      // 1. Check if user touched ANY karateka -> pick them up & glide into close-up macro zoom!
      this.setPointerNDC(event.clientX, event.clientY);
      this.dragNDC.x = this.pointer.x;
      this.dragNDC.y = this.pointer.y;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const pickedIdx = this.crowd.pickKarateka(this.raycaster.ray, 0.85);

      if (pickedIdx !== -1) {
        this.isGrabbingKarateka = true;
        this.isPanningCamera = false;
        this.introZoomOutTimer = 0;
        this.pendingFollowIndex = -1;
        this.followedIndex = -1;
        this.shouldReturnZoom = false;

        const grabInfo = this.crowd.grabKarateka(pickedIdx);
        this.grabbedColor = grabInfo.isAo ? 0x2463d8 : 0xd93838;
        this.diorama.setMagnetIndicator(
          true,
          grabInfo.x,
          grabInfo.z,
          this.grabbedColor,
          grabInfo.y,
        );

        // Swoop into macro close-up centered smoothly around the grabbed karateka for precision placement!
        this.zoomTarget = GRAB_MACRO_ZOOM;
        this.panTarget.x = THREE.MathUtils.lerp(this.panTarget.x, grabInfo.x, 0.72);
        this.panTarget.z = THREE.MathUtils.lerp(this.panTarget.z, grabInfo.z, 0.72);
        this.clampPanTarget();
        return;
      }

      // 2. Otherwise dragging empty space smoothly pans the fixed camera across Piazza Brescia
      this.isPanningCamera = true;
    };

    this.onPointerMove = (event) => {
      if (!this.activePointers.has(event.pointerId)) return;
      const prev = this.activePointers.get(event.pointerId);
      const dx = event.clientX - prev.x;
      const dy = event.clientY - prev.y;
      this.activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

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
          if (this.followedIndex >= 0) {
            this.followZoom = this.zoomTarget;
          }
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
        // Manual drag on empty space releases camera follow so you can freely scout Piazza Brescia
        if (
          Math.hypot(
            event.clientX - this.pointerDownPos.x,
            event.clientY - this.pointerDownPos.y,
          ) > 10
        ) {
          this.followedIndex = -1;
          this.pendingFollowIndex = -1;
          this.introZoomOutTimer = 0;
        }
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
          // Lock camera & overhead beacon to follow this karateka until you pick another!
          this.followedIndex = dropped.index;
        }
        // Hold the macro close-up for a crisp beat, then glide smoothly to followZoom!
        this.preGrabZoom = this.followZoom;
        this.shouldReturnZoom = true;
        this.returnZoomDelay = 0.55;
        return;
      }

      if (this.activePointers.size === 0) {
        this.isPanningCamera = false;

        const dx = event.clientX - this.pointerDownPos.x;
        const dy = event.clientY - this.pointerDownPos.y;
        const elapsedTap = performance.now() - this.pointerDownTime;
        if (Math.hypot(dx, dy) > 12 || elapsedTap > 360) return;

        this.setPointerNDC(event.clientX, event.clientY);
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const wheelHits = this.raycaster.intersectObject(
          this.diorama.wheel.hitMesh,
          false,
        );
        if (wheelHits.length > 0) {
          this.diorama.wheel.triggerSpinBoost();
        }
      }
    };

    this.onWheel = (event) => {
      event.preventDefault();
      if (this.crowd.mode === 'INTRO_PICK') return;
      this.shouldReturnZoom = false;
      this.introZoomOutTimer = 0;
      this.zoomTarget = THREE.MathUtils.clamp(
        this.zoomTarget + event.deltaY * 0.015,
        this.minZoom,
        this.maxZoom,
      );
      if (this.followedIndex >= 0) {
        this.followZoom = this.zoomTarget;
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
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  updateCameraForViewport(applyImmediately = false) {
    const isPortrait = this.camera.aspect < 1;
    this.minZoom = 7.2;
    this.maxZoom = isPortrait ? 78 : 66;
    this.followZoom = isPortrait ? 25.0 : 20.5;

    if (applyImmediately) {
      if (this.crowd.mode === 'INTRO_PICK') {
        this.zoomTarget = isPortrait ? 10.2 : 7.8;
        this.panTarget.copy(INTRO_TARGET);
      } else {
        this.zoomTarget = isPortrait ? 52.0 : 44.5;
        this.panTarget.copy(BASE_TARGET);
      }
      this.zoomCurrent = this.zoomTarget;
      this.preGrabZoom = this.followZoom;
      this.panCurrent.copy(this.panTarget);
      this.syncCameraTransform();
    }
  }

  resetMatch() {
    this.isGrabbingKarateka = false;
    this.isPanningCamera = false;
    this.shouldReturnZoom = false;
    this.followedIndex = -1;
    this.pendingFollowIndex = -1;
    this.introZoomOutTimer = 0;
    this.diorama.setMagnetIndicator(false);
    this.crowd.resetMatch();

    const isPortrait = this.camera.aspect < 1;
    this.followZoom = isPortrait ? 23.5 : 19.0;
    this.preGrabZoom = this.followZoom;
    this.zoomTarget = isPortrait ? 10.2 : 7.8;
    this.panTarget.copy(INTRO_TARGET);
  }

  syncCameraTransform() {
    this.camera.position
      .copy(this.panCurrent)
      .addScaledVector(FIXED_VIEW_DIR, this.zoomCurrent);
    this.camera.lookAt(this.panCurrent);
  }

  updateEdgePan(delta) {
    if (!this.isGrabbingKarateka) return;

    // Responsive edge-panning tuned for macro close-up placement across the whole diorama!
    const deadzoneX = 0.52;
    const deadzoneY = 0.56;
    let panRight = 0;
    let panFwd = 0;

    if (Math.abs(this.dragNDC.x) > deadzoneX) {
      const sign = Math.sign(this.dragNDC.x);
      const strength = (Math.abs(this.dragNDC.x) - deadzoneX) / (1 - deadzoneX);
      panRight = sign * Math.min(strength, 1.25);
    }
    if (Math.abs(this.dragNDC.y) > deadzoneY) {
      const sign = Math.sign(this.dragNDC.y);
      const strength = (Math.abs(this.dragNDC.y) - deadzoneY) / (1 - deadzoneY);
      panFwd = sign * Math.min(strength, 1.25);
    }

    if (panRight !== 0 || panFwd !== 0) {
      const panSpeed = (5.2 + this.zoomCurrent * 0.14) * delta;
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

    // After HAJIME! zoom out finishes, smoothly lock onto the chosen karateka's adventures!
    if (this.introZoomOutTimer > 0) {
      this.introZoomOutTimer -= delta;
      if (this.introZoomOutTimer <= 0 && this.pendingFollowIndex >= 0) {
        this.followedIndex = this.pendingFollowIndex;
        this.pendingFollowIndex = -1;
        this.zoomTarget = this.followZoom;
      }
    }

    // Smoothly return to follow zoom after watching a dropped karateka land
    if (this.shouldReturnZoom && !this.isGrabbingKarateka) {
      this.returnZoomDelay -= delta;
      if (this.returnZoomDelay <= 0) {
        this.zoomTarget = this.preGrabZoom;
        this.shouldReturnZoom = false;
      }
    }

    // Steadycam follow on the chosen or last-released karateka until another is grabbed or panned
    this.crowd.followedIndex =
      this.followedIndex >= 0 && !this.crowd.winner ? this.followedIndex : -1;

    const showFollowBeacon =
      this.followedIndex >= 0 &&
      !this.isGrabbingKarateka &&
      !this.crowd.winner &&
      this.crowd.mode !== 'INTRO_PICK' &&
      this.crowd.getAgentPosition(this.followedIndex, this._followPos);

    if (showFollowBeacon) {
      this.followBeacon.visible = true;
      this.followBeacon.position.set(
        this._followPos.x,
        this._followPos.y + 0.96 + Math.sin(this.elapsed * 5.2) * 0.055,
        this._followPos.z,
      );
      this.followBeacon.rotation.y = this.elapsed * 2.4;

      if (!this.isPanningCamera) {
        this.panTarget.set(
          this._followPos.x,
          Math.max(0.42, this._followPos.y + 0.36),
          this._followPos.z,
        );
        this.clampPanTarget(true);
      }
    } else {
      this.followBeacon.visible = false;
    }

    this.updateEdgePan(delta);

    const isFollowing = this.followedIndex >= 0 && !this.isGrabbingKarateka;
    const panRate = isFollowing ? 5.2 : 9.0;
    const zoomRate = this.isGrabbingKarateka
      ? 7.5
      : this.introZoomOutTimer > 0
        ? 3.2
        : 4.8;
    const panT = 1 - Math.exp(-panRate * delta);
    const zoomT = 1 - Math.exp(-zoomRate * delta);
    const prevPanX = this.panCurrent.x;
    const prevPanZ = this.panCurrent.z;
    const prevZoom = this.zoomCurrent;

    this.panCurrent.lerp(this.panTarget, panT);
    this.zoomCurrent = THREE.MathUtils.lerp(this.zoomCurrent, this.zoomTarget, zoomT);
    this.syncCameraTransform();

    // Keep landing ring & karateka locked directly under the finger whenever camera pans or zooms!
    if (
      this.isGrabbingKarateka &&
      (Math.abs(this.panCurrent.x - prevPanX) > 0.0005 ||
        Math.abs(this.panCurrent.z - prevPanZ) > 0.0005 ||
        Math.abs(this.zoomCurrent - prevZoom) > 0.001)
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
    for (const item of this.beaconDisposables) {
      item.dispose?.();
    }
    this.diorama.dispose();
    this.crowd.dispose();
    this.envRenderTarget.dispose();
    this.renderer.dispose();
  }
}
