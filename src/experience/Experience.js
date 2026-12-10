import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { JesoloDiorama } from './JesoloDiorama.js';
import { KaratekaCrowd, getSurfaceNormal, MAGNET_CAPTAIN_MODE } from './KaratekaCrowd.js';
import { Atmosphere } from './Atmosphere.js';
import { SoundEngine } from './SoundEngine.js';

// Clean front-right 3/4 view showcasing the full 36x36 architectural maquette
const FIXED_VIEW_DIR = new THREE.Vector3(0.38, 0.48, 0.79).normalize();
const BASE_TARGET = new THREE.Vector3(0.0, 1.4, -0.5);
const INTRO_TARGET = new THREE.Vector3(0.0, 0.38, 14.3);

// Ground-plane pan basis aligned with screen left/right & up/down
const WORLD_UP = new THREE.Vector3(0, 1, 0);
const CAM_RIGHT = new THREE.Vector3().crossVectors(WORLD_UP, FIXED_VIEW_DIR).normalize();
const CAM_FORWARD = new THREE.Vector3(-FIXED_VIEW_DIR.x, 0, -FIXED_VIEW_DIR.z).normalize();

// Full pan limits for the 36x36 architectural maquette
const PAN_BOUNDS = { minX: -16.5, maxX: 16.5, minZ: -15.5, maxZ: 15.5 };
const GRAB_MACRO_ZOOM = 18.0;

export class Experience {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.sound = new SoundEngine();

    this.scene = new THREE.Scene();

    // Narrow 25° telephoto FOV for authentic miniature maquette / orthographic-feel compression
    this.camera = new THREE.PerspectiveCamera(
      25,
      window.innerWidth / window.innerHeight,
      0.2,
      260,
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

    this.crowd = new KaratekaCrowd(140, this.diorama.wheel, {
      onConvert: (x, y, z, isAo) => {
        this.diorama.spawnConfetti(x, y, z, isAo, 12);
        const prox = this.getAudioProximity(x, z);
        if (prox > 0.15) this.sound.playConvert(isAo, prox);
      },
      onHit: (x, z) => {
        const prox = this.getAudioProximity(x, z);
        if (prox > 0.2) this.sound.playHit(prox);
      },
      onBlock: (x, z) => {
        const prox = this.getAudioProximity(x, z);
        if (prox > 0.2) this.sound.playBlock(prox);
      },
      onHurt: (x, z, isCaptain) => {
        if (isCaptain) {
          this.sound.playHurt(1.0, true);
        } else {
          const prox = this.getAudioProximity(x, z);
          if (prox > 0.22) this.sound.playHurt(prox, false);
        }
      },
      onJump: (x, z, isUp) => {
        const prox = this.getAudioProximity(x, z);
        if (prox > 0.2) this.sound.playJump(isUp, prox);
      },
      onFootstep: (x, z) => {
        const prox = this.getAudioProximity(x, z);
        if (prox > 0.3) this.sound.playFootstep(prox);
      },
      onCaptainConverted: (idx, x, y, z) => {
        // Selected leader fell -> GTA "BUSTED"-style Kumite YAME! Game Over!
        this.isGameOver = true;
        this.isMagnetDragging = false;
        this.isPanningCamera = false;
        this.followedIndex = -1;
        this.pendingFollowIndex = -1;
        this.isCameraFollowing = false;
        this.diorama.setMagnetIndicator(false);
        this.canvas.classList.add('is-busted');
        this.sound.playYameLose();

        // Dramatic close-up zoom onto the fallen leader in slow-motion
        const isPortrait = this.camera.aspect < 1;
        this.panTarget.set(x, Math.max(0.42, y + 0.35), z);
        this.clampPanTarget(true);
        this.zoomTarget = isPortrait ? 13.5 : 10.5;

        const scoringTeam = this.crowd.teamArray[idx] > 0.5 ? 'blue' : 'red';
        this.callbacks.onGameOver?.(scoringTeam);
      },
      onVictoryStart: () => {
        this.isGrabbingKarateka = false;
        this.isMagnetDragging = false;
        this.shouldReturnZoom = false;
        this.followedIndex = -1;
        this.pendingFollowIndex = -1;
        this.isCameraFollowing = false;
        this.introZoomOutTimer = 0;
        this.diorama.setMagnetIndicator(false);
        const isPortrait = this.camera.aspect < 1;
        this.panTarget.set(0.0, 0.85, 11.8);
        this.zoomTarget = isPortrait ? 52.0 : 40.0;
        this.preGrabZoom = this.zoomTarget;
      },
      onVictoryTada: (isBlue, isEncore) => {
        this.diorama.spawnSuperTada(isBlue, isEncore);
        this.sound.playVictoryFanfare(isEncore);
        if (!isEncore) {
          this.callbacks.onVictoryTada?.(isBlue ? 'blue' : 'red');
        }
      },
      onBalanceChange: (balance) => {
        this.callbacks.onBalanceChange?.(balance);
      },
    });
    this.scene.add(this.crowd.mesh);

    // Subtle floor ring right under the followed / Magnet Captain karateka tinted in their exact team color
    this.beaconDisposables = [];
    const ringGeo = new THREE.RingGeometry(0.22, 0.31, 32);
    ringGeo.rotateX(-Math.PI * 0.5);

    this.followBeaconMat = new THREE.MeshBasicMaterial({
      color: 0xe62028,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });

    this.followBeacon = new THREE.Mesh(ringGeo, this.followBeaconMat);
    this.followBeacon.visible = false;
    this.scene.add(this.followBeacon);

    // Secondary inward-contracting magnetic pulse ring for MAGNET_CAPTAIN_MODE
    const waveGeo = new THREE.RingGeometry(0.92, 1.0, 40);
    waveGeo.rotateX(-Math.PI * 0.5);
    this.magnetWaveMat = new THREE.MeshBasicMaterial({
      color: 0xe62028,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    this.magnetWaveRing = new THREE.Mesh(waveGeo, this.magnetWaveMat);
    this.magnetWaveRing.visible = false;
    this.scene.add(this.magnetWaveRing);

    this.beaconDisposables.push(ringGeo, this.followBeaconMat, waveGeo, this.magnetWaveMat);
    this._surfaceNormal = new THREE.Vector3(0, 1, 0);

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
    this.isCameraFollowing = false;
    this.introZoomOutTimer = 0;
    this.introSweepElapsed = 0;
    this.introSweepDuration = 1.75;
    this.introStartZoom = 58.0;
    this.introEndZoom = 10.2;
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
    this.isMagnetDragging = false;
    this.isPanningCamera = false;
    this.isGameOver = false;
    this.timeScale = 1.0;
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
    if (planeHit && Math.abs(planeHit.x) <= 18.5 && Math.abs(planeHit.z) <= 18.5) {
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
    getSurfaceNormal(landing.x, landing.z, this._surfaceNormal);
    this.diorama.setMagnetIndicator(
      true,
      landing.x,
      landing.z,
      this.grabbedColor,
      landing.y,
      this._surfaceNormal,
    );
  }

  updateFingerMagnet(clientX, clientY) {
    if (this.followedIndex < 0) return;
    // Offset slightly upward on screen so the user's finger never covers the selected karateka!
    const fingerOffsetPx = Math.min(68, Math.max(46, window.innerHeight * 0.068));
    const surfaceHit = this.raycastLandingSurface(clientX, clientY - fingerOffsetPx);
    if (!surfaceHit) return;
    this.crowd.setMagnet(true, surfaceHit.x, surfaceHit.z);
  }

  getAudioProximity(x, z) {
    if (!this.panCurrent) return 0;
    const d = Math.hypot(x - this.panCurrent.x, z - this.panCurrent.z);
    return THREE.MathUtils.clamp(1 - d / 15.0, 0, 1);
  }

  toggleMute() {
    return this.sound.toggleMute();
  }

  isMuted() {
    return this.sound.isMuted();
  }

  selectIntroTeam(team) {
    if (this.crowd.mode !== 'INTRO_PICK') return;
    const chosenIdx = team === 'blue' ? 1 : 0;
    const info = this.crowd.startFromIntro(chosenIdx);

    this.sound.playTeamPick(info.isAo);
    this.diorama.spawnConfetti(info.x, info.y, info.z, info.isAo, 22);
    this.callbacks.onIntroHajime?.(info.isAo ? 'blue' : 'red');

    const isPortrait = this.camera.aspect < 1;
    this.followZoom = isPortrait ? 23.5 : 19.0;
    this.preGrabZoom = this.followZoom;
    // Slight smooth zoom-out while staying locked onto the chosen karateka the entire time!
    this.followedIndex = info.index;
    this.pendingFollowIndex = -1;
    this.isCameraFollowing = true;
    this.introZoomOutTimer = 0;
    this.zoomTarget = this.followZoom;
    this.panTarget.set(info.x, Math.max(0.42, info.y + 0.36), info.z);
    this.clampPanTarget(true);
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
      this.sound.unlock();
      if (this.isGameOver) return;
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

      // 2-finger pinch cancels grab / finger-magnet & auto-return zoom
      if (this.activePointers.size === 2) {
        if (this.isGrabbingKarateka) {
          this.isGrabbingKarateka = false;
          this.crowd.releaseGrabbedKarateka();
          this.diorama.setMagnetIndicator(false);
        }
        if (this.isMagnetDragging) {
          this.isMagnetDragging = false;
          this.crowd.setMagnet(false);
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

      this.setPointerNDC(event.clientX, event.clientY);
      this.dragNDC.x = this.pointer.x;
      this.dragNDC.y = this.pointer.y;

      // 1. Finger-Magnet mode: press & drag leads the selected karateka (edge-pan follows your finger!)
      if (MAGNET_CAPTAIN_MODE) {
        if (this.followedIndex >= 0) {
          this.isMagnetDragging = true;
          this.isPanningCamera = false;
          this.introZoomOutTimer = 0;
          this.pendingFollowIndex = -1;
          this.sound.playMagnetStart();
          this.updateFingerMagnet(event.clientX, event.clientY);
          return;
        }

        // If selected karateka was converted, pressing directly on another teammate selects & leads them immediately!
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const pickedIdx = this.crowd.pickKarateka(this.raycaster.ray, 0.98);
        if (pickedIdx !== -1) {
          const captain = this.crowd.selectMagnetCaptain(pickedIdx);
          if (captain) {
            this.followedIndex = captain.index;
            this.isCameraFollowing = true;
            this.isMagnetDragging = true;
            this.isPanningCamera = false;
            this.introZoomOutTimer = 0;
            this.pendingFollowIndex = -1;
            this.updateFingerMagnet(event.clientX, event.clientY);
            return;
          }
        }

        // Otherwise drag to pan the camera and find another teammate of your color
        this.isPanningCamera = true;
        return;
      }

      // 2. Classic Grab-and-Drop mode: touching a teammate picks them up into macro zoom
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const pickedIdx = this.crowd.pickKarateka(this.raycaster.ray, 0.85);

      if (pickedIdx !== -1) {
        this.isGrabbingKarateka = true;
        this.isPanningCamera = false;
        this.introZoomOutTimer = 0;
        this.pendingFollowIndex = -1;
        this.followedIndex = -1;
        this.isCameraFollowing = false;
        this.shouldReturnZoom = false;

        const grabInfo = this.crowd.grabKarateka(pickedIdx);
        this.grabbedColor = grabInfo.isAo ? 0x2463d8 : 0xd93838;
        getSurfaceNormal(grabInfo.x, grabInfo.z, this._surfaceNormal);
        this.diorama.setMagnetIndicator(
          true,
          grabInfo.x,
          grabInfo.z,
          this.grabbedColor,
          grabInfo.y,
          this._surfaceNormal,
        );

        // Swoop into macro close-up centered smoothly around the grabbed karateka for precision placement!
        this.zoomTarget = GRAB_MACRO_ZOOM;
        this.panTarget.x = THREE.MathUtils.lerp(this.panTarget.x, grabInfo.x, 0.72);
        this.panTarget.z = THREE.MathUtils.lerp(this.panTarget.z, grabInfo.z, 0.72);
        this.clampPanTarget();
        return;
      }

      // Dragging empty space smoothly pans the fixed camera across Piazza Brescia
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

      if (this.isMagnetDragging) {
        this.lastDragClient.x = event.clientX;
        this.lastDragClient.y = event.clientY;
        this.setPointerNDC(event.clientX, event.clientY);
        this.dragNDC.x = this.pointer.x;
        this.dragNDC.y = this.pointer.y;
        this.updateFingerMagnet(event.clientX, event.clientY);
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
        // Manual drag releases camera auto-follow so you can scout freely
        if (
          Math.hypot(
            event.clientX - this.pointerDownPos.x,
            event.clientY - this.pointerDownPos.y,
          ) > 10
        ) {
          this.isCameraFollowing = false;
          if (!MAGNET_CAPTAIN_MODE) {
            this.followedIndex = -1;
          }
          this.pendingFollowIndex = -1;
          this.introZoomOutTimer = 0;
        }
        this.applyScreenPanDelta(dx, dy);
      }
    };

    this.onPointerUp = (event) => {
      this.activePointers.delete(event.pointerId);

      if (this.isMagnetDragging && this.activePointers.size === 0) {
        this.isMagnetDragging = false;
        this.crowd.setMagnet(false);
        this.diorama.setMagnetIndicator(false);

        // Quick tap on ANOTHER teammate of your color switches selection to them!
        const dx = event.clientX - this.pointerDownPos.x;
        const dy = event.clientY - this.pointerDownPos.y;
        const elapsedTap = performance.now() - this.pointerDownTime;
        if (Math.hypot(dx, dy) <= 12 && elapsedTap <= 320) {
          this.setPointerNDC(event.clientX, event.clientY);
          this.raycaster.setFromCamera(this.pointer, this.camera);
          const pickedIdx = this.crowd.pickKarateka(this.raycaster.ray, 0.98);
          if (pickedIdx !== -1 && pickedIdx !== this.followedIndex) {
            const captain = this.crowd.selectMagnetCaptain(pickedIdx);
            if (captain) {
              this.followedIndex = captain.index;
              this.sound.playCaptainSwitch();
            }
          }
        }
        this.isCameraFollowing = true;
        return;
      }

      if (this.isGrabbingKarateka && this.activePointers.size === 0) {
        this.isGrabbingKarateka = false;
        const dropped = this.crowd.releaseGrabbedKarateka();
        this.diorama.setMagnetIndicator(false);
        if (dropped) {
          // Lock camera & overhead beacon to follow this karateka until you pick another!
          this.followedIndex = dropped.index;
          this.isCameraFollowing = true;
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

        // In MAGNET_CAPTAIN_MODE when no karateka is selected, tapping a teammate selects them!
        if (MAGNET_CAPTAIN_MODE) {
          const pickedIdx = this.crowd.pickKarateka(this.raycaster.ray, 0.98);
          if (pickedIdx !== -1) {
            const captain = this.crowd.selectMagnetCaptain(pickedIdx);
            if (captain) {
              this.followedIndex = captain.index;
              this.isCameraFollowing = true;
              this.introZoomOutTimer = 0;
              this.pendingFollowIndex = -1;
              this.sound.playCaptainSwitch();
              if (this.zoomTarget > this.followZoom + 4) {
                this.zoomTarget = this.followZoom;
              }
              return;
            }
          }
        }

        const wheelHits = this.raycaster.intersectObject(
          this.diorama.wheel.hitMesh,
          false,
        );
        if (wheelHits.length > 0) {
          this.diorama.wheel.triggerSpinBoost();
          this.sound.playWheelBoost();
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
    this.maxZoom = isPortrait ? 96 : 82;
    this.followZoom = isPortrait ? 25.0 : 20.5;

    if (applyImmediately) {
      if (this.crowd.mode === 'INTRO_PICK') {
        // Start from a wide establishing view with all karatekas visible, then accelerate smoothly into the 2 fighters!
        this.introSweepElapsed = 0;
        this.introStartZoom = isPortrait ? 60.0 : 48.0;
        this.introEndZoom = isPortrait ? 10.2 : 7.8;
        this.panCurrent.copy(BASE_TARGET);
        this.zoomCurrent = this.introStartZoom;
        this.zoomTarget = this.introEndZoom;
        this.panTarget.copy(INTRO_TARGET);
      } else {
        this.zoomTarget = isPortrait ? 68.0 : 56.0;
        this.panTarget.copy(BASE_TARGET);
        this.zoomCurrent = this.zoomTarget;
        this.panCurrent.copy(this.panTarget);
      }
      this.preGrabZoom = this.followZoom;
      this.syncCameraTransform();
    }
  }

  resetMatch() {
    this.isGrabbingKarateka = false;
    this.isMagnetDragging = false;
    this.isPanningCamera = false;
    this.isGameOver = false;
    this.timeScale = 1.0;
    this.canvas.classList.remove('is-busted');
    this.shouldReturnZoom = false;
    this.followedIndex = -1;
    this.pendingFollowIndex = -1;
    this.isCameraFollowing = false;
    this.introZoomOutTimer = 0;
    this.introSweepElapsed = 0;
    this.diorama.setMagnetIndicator(false);
    this.crowd.resetMatch();

    const isPortrait = this.camera.aspect < 1;
    this.followZoom = isPortrait ? 23.5 : 19.0;
    this.preGrabZoom = this.followZoom;
    // Sweep in slow-to-fast from wide overview (all karatekas visible) down to the 2 intro fighters
    this.introStartZoom = isPortrait ? 58.0 : 46.0;
    this.introEndZoom = isPortrait ? 10.2 : 7.8;
    this.panCurrent.copy(BASE_TARGET);
    this.zoomCurrent = this.introStartZoom;
    this.zoomTarget = this.introEndZoom;
    this.panTarget.copy(INTRO_TARGET);
  }

  syncCameraTransform() {
    this.camera.position
      .copy(this.panCurrent)
      .addScaledVector(FIXED_VIEW_DIR, this.zoomCurrent);
    this.camera.lookAt(this.panCurrent);
  }

  updateEdgePan(delta) {
    if (!this.isGrabbingKarateka && !this.isMagnetDragging) return;

    // Responsive edge-panning so dragging toward any edge smoothly pans the camera with your finger!
    const deadzoneX = this.isMagnetDragging ? 0.44 : 0.52;
    const deadzoneY = this.isMagnetDragging ? 0.46 : 0.56;
    let panRight = 0;
    let panFwd = 0;

    if (Math.abs(this.dragNDC.x) > deadzoneX) {
      const sign = Math.sign(this.dragNDC.x);
      const strength = (Math.abs(this.dragNDC.x) - deadzoneX) / (1 - deadzoneX);
      panRight = sign * Math.min(strength, 1.35);
    }
    if (Math.abs(this.dragNDC.y) > deadzoneY) {
      const sign = Math.sign(this.dragNDC.y);
      const strength = (Math.abs(this.dragNDC.y) - deadzoneY) / (1 - deadzoneY);
      panFwd = sign * Math.min(strength, 1.35);
    }

    if (panRight !== 0 || panFwd !== 0) {
      const panSpeed = (6.2 + this.zoomCurrent * 0.16) * delta;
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
        this.isCameraFollowing = true;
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

    // Steadycam follow on the chosen or last-selected karateka
    this.crowd.followedIndex =
      this.followedIndex >= 0 && !this.crowd.winner ? this.followedIndex : -1;

    const showFollowBeacon =
      this.followedIndex >= 0 &&
      !this.isGrabbingKarateka &&
      !this.crowd.winner &&
      this.crowd.mode !== 'INTRO_PICK' &&
      this.crowd.getAgentPosition(this.followedIndex, this._followPos);

    if (showFollowBeacon) {
      const isAo = this.crowd.teamArray[this.followedIndex] > 0.5;
      const teamHex = isAo ? 0x246ef0 : 0xe62028;
      this.followBeaconMat.color.setHex(teamHex);
      this.followBeacon.visible = true;
      const n = getSurfaceNormal(
        this._followPos.x,
        this._followPos.z,
        this._surfaceNormal,
      );
      this.followBeacon.position.set(
        this._followPos.x + n.x * 0.04,
        this._followPos.y + n.y * 0.04,
        this._followPos.z + n.z * 0.04,
      );
      this.followBeacon.quaternion.setFromUnitVectors(WORLD_UP, n);
      const pulse = 1 + Math.sin(this.elapsed * 5.0) * 0.05;
      this.followBeacon.scale.setScalar(pulse);

      // Show a crisp inward-contracting flock-magnet aura around the leader while leading the flock!
      if (MAGNET_CAPTAIN_MODE && this.isMagnetDragging) {
        const waveT = (this.elapsed * 1.25) % 1;
        const radius = THREE.MathUtils.lerp(1.85, 0.32, waveT);
        const fade = Math.sin(waveT * Math.PI);
        this.magnetWaveMat.color.setHex(teamHex);
        this.magnetWaveMat.opacity = 0.5 * fade;
        this.magnetWaveRing.visible = true;
        this.magnetWaveRing.position.set(
          this._followPos.x + n.x * 0.045,
          this._followPos.y + n.y * 0.045,
          this._followPos.z + n.z * 0.045,
        );
        this.magnetWaveRing.quaternion.setFromUnitVectors(WORLD_UP, n);
        this.magnetWaveRing.scale.setScalar(radius);
      } else {
        this.magnetWaveRing.visible = false;
      }

      // Follow the selected karateka when not manually panning or edge-panning with the finger magnet
      if (this.isCameraFollowing && !this.isPanningCamera && !this.isMagnetDragging) {
        this.panTarget.set(
          this._followPos.x,
          Math.max(0.42, this._followPos.y + 0.36),
          this._followPos.z,
        );
        this.clampPanTarget(true);
      }
    } else {
      this.followBeacon.visible = false;
      this.magnetWaveRing.visible = false;
    }

    this.updateEdgePan(delta);

    const isIntroSweep = this.crowd.mode === 'INTRO_PICK';
    if (isIntroSweep) {
      this.introSweepElapsed = Math.min(
        this.introSweepDuration,
        this.introSweepElapsed + delta,
      );
      const u = this.introSweepElapsed / this.introSweepDuration;
      // Slow-to-fast ease-in curve: lingers on full diorama, then accelerates smoothly down onto the 2 fighters!
      const ease = Math.pow(u, 2.35);
      this.panCurrent.lerpVectors(BASE_TARGET, INTRO_TARGET, ease);
      this.zoomCurrent = THREE.MathUtils.lerp(this.introStartZoom, this.introEndZoom, ease);
      // Keep all 140 karatekas visible during the wide view, then smoothly hide the other 138 as we arrive!
      this.crowd.crowdReveal = u < 0.7 ? 1.0 : Math.max(0, 1.0 - (u - 0.7) / 0.3);
      this.syncCameraTransform();
    } else {
      const isFollowing =
        this.isCameraFollowing &&
        this.followedIndex >= 0 &&
        !this.isGrabbingKarateka &&
        !this.isMagnetDragging;
      const panRate = this.isGameOver ? 3.0 : isFollowing ? 5.2 : 9.0;
      const zoomRate = this.isGameOver
        ? 2.4
        : this.isGrabbingKarateka
          ? 7.5
          : 3.4;
      const panT = 1 - Math.exp(-panRate * delta);
      const zoomT = 1 - Math.exp(-zoomRate * delta);
      const prevPanX = this.panCurrent.x;
      const prevPanZ = this.panCurrent.z;
      const prevZoom = this.zoomCurrent;

      this.panCurrent.lerp(this.panTarget, panT);
      this.zoomCurrent = THREE.MathUtils.lerp(this.zoomCurrent, this.zoomTarget, zoomT);
      this.syncCameraTransform();

      // Keep landing / finger-magnet ring locked directly under the finger whenever camera pans or zooms!
      const cameraMoved =
        Math.abs(this.panCurrent.x - prevPanX) > 0.0005 ||
        Math.abs(this.panCurrent.z - prevPanZ) > 0.0005 ||
        Math.abs(this.zoomCurrent - prevZoom) > 0.001;
      if (this.isGrabbingKarateka && cameraMoved) {
        this.updateGrabbedUnderFinger(this.lastDragClient.x, this.lastDragClient.y);
      } else if (this.isMagnetDragging && cameraMoved) {
        this.updateFingerMagnet(this.lastDragClient.x, this.lastDragClient.y);
      }
    }

    // Smooth GTA-style slow-motion on IPPON game over
    const targetScale = this.isGameOver ? 0.16 : 1.0;
    this.timeScale = THREE.MathUtils.lerp(this.timeScale, targetScale, 1 - Math.exp(-6 * delta));
    const simDelta = delta * this.timeScale;

    this.diorama.update(simDelta, this.elapsed);
    this.crowd.update(simDelta);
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
    this.sound.dispose();
    this.diorama.dispose();
    this.crowd.dispose();
    this.envRenderTarget.dispose();
    this.renderer.dispose();
  }
}
