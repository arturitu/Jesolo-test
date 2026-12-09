import * as THREE from 'three';
import { createKaratekaGeometry } from './KaratekaGeometry.js';

// Walkable Piazza Brescia boundaries & obstacle layout
const BOUNDS = { minX: -6.3, maxX: 6.3, minZ: -5.05, maxZ: 5.05 };
const PALAZZO_BOX = { minX: -5.8, maxX: 1.1, minZ: -4.85, maxZ: 0.12 };
const WHEEL_CIRCLE = { x: 3.65, z: -1.65, r: 2.02 };

// Lemming loop waypoints circulating Piazza Brescia
const WAYPOINTS = [
  { x: -2.35, z: 0.7 }, // Palazzo del Turismo entrance
  { x: 0.45, z: 1.55 }, // Center walkway
  { x: 3.1, z: 1.05 }, // Wheel of Venice boarding approach
  { x: 5.55, z: -0.6 }, // East promenade beside wheel
  { x: 4.5, z: 3.35 }, // Southeast piazza plaza
  { x: 0.9, z: 3.85 }, // Front tatami south edge
  { x: -2.15, z: 2.35 }, // Outdoor tatami west
  { x: -4.65, z: 1.65 }, // West piazza walkway
];

const SHADER_VERTEX_DEFORM = /* glsl */ `
  vec4 anim = aAnim; // x: phase, y: speed, z: action (0=walk, 1=bow, 2=kiai), w: hop
  float phase = anim.x;
  float walkAmp = clamp(anim.y, 0.0, 1.35);
  float action = anim.z;
  float hop = anim.w;

  float bowFactor = clamp(1.0 - abs(action - 1.0) * 2.0, 0.0, 1.0);
  float kiaiFactor = clamp(1.0 - abs(action - 2.0) * 2.0, 0.0, 1.0);

  // Local limb articulation around joint pivots
  vec3 p = transformed - aPivot;

  // Walking swing angles
  float legSwing = sin(phase) * 0.62 * walkAmp * (1.0 - bowFactor);
  float armSwing = -sin(phase) * 0.55 * walkAmp * (1.0 - bowFactor);

  float angleX = 0.0;
  float angleZ = 0.0;

  if (aPartId > 1.8 && aPartId < 2.7) {
    // Left leg + foot
    angleX = legSwing - kiaiFactor * 0.72;
  } else if (aPartId > 2.8 && aPartId < 3.7) {
    // Right leg + foot
    angleX = -legSwing + kiaiFactor * 0.35;
  } else if (aPartId > 3.8 && aPartId < 4.7) {
    // Left arm + mitt
    angleX = armSwing - kiaiFactor * 1.45;
    angleZ = -kiaiFactor * 0.18;
  } else if (aPartId > 4.8 && aPartId < 5.7) {
    // Right arm + mitt
    angleX = -armSwing - kiaiFactor * 0.85;
    angleZ = kiaiFactor * 0.22;
  }

  if (abs(angleX) > 0.001) {
    float c = cos(angleX);
    float s = sin(angleX);
    p.yz = mat2(c, -s, s, c) * p.yz;
  }
  if (abs(angleZ) > 0.001) {
    float c = cos(angleZ);
    float s = sin(angleZ);
    p.xy = mat2(c, -s, s, c) * p.xy;
  }

  transformed = p + aPivot;

  // Rei (bow) bends chibi upper body forward around waist y = 0.12
  if (bowFactor > 0.001 && (aPartId < 1.5 || aPartId > 3.7)) {
    vec3 bp = transformed - vec3(0.0, 0.12, 0.0);
    float bAngle = bowFactor * 0.68;
    float cb = cos(bAngle);
    float sb = sin(bAngle);
    bp.yz = mat2(cb, -sb, sb, cb) * bp.yz;
    transformed = bp + vec3(0.0, 0.12, 0.0);
  }

  // Playful chibi Lemming waddle tilt & bounce + shockwave/kiai vertical hop
  float walkBounce = abs(sin(phase)) * 0.048 * walkAmp * (1.0 - bowFactor);
  float waddle = sin(phase) * 0.095 * walkAmp * (1.0 - bowFactor);
  float cw = cos(waddle);
  float sw = sin(waddle);
  transformed.xy = mat2(cw, -sw, sw, cw) * transformed.xy;
  transformed.y += walkBounce + hop;
`;

export class KaratekaCrowd {
  constructor(count = 400) {
    this.count = count;
    this.geometry = createKaratekaGeometry();

    // Per-instance GPU attributes:
    // aLook: vec3(team [0=Aka, 1=Ao], skinTone [0..1], hairTone [0..1])
    this.teamArray = new Float32Array(count);
    this.lookArray = new Float32Array(count * 3);
    this.animArray = new Float32Array(count * 4);

    this.geometry.setAttribute(
      'aLook',
      new THREE.InstancedBufferAttribute(this.lookArray, 3),
    );
    this.animAttr = new THREE.InstancedBufferAttribute(this.animArray, 4);
    this.animAttr.setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('aAnim', this.animAttr);

    // Ultra-matte painted-clay / soft vinyl toy finish
    this.material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.22,
    });

    this.material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          attribute float aPartId;
          attribute vec3 aPivot;
          attribute vec3 aLook;
          attribute vec4 aAnim;

          vec3 sampleInclusiveSkin(float t) {
            vec3 s0 = vec3(0.96, 0.83, 0.72); // fair warm
            vec3 s1 = vec3(0.90, 0.72, 0.57); // light golden
            vec3 s2 = vec3(0.80, 0.58, 0.42); // warm olive / tan
            vec3 s3 = vec3(0.65, 0.43, 0.28); // caramel brown
            vec3 s4 = vec3(0.47, 0.28, 0.18); // rich brown
            vec3 s5 = vec3(0.30, 0.18, 0.12); // deep espresso
            float u = clamp(t, 0.0, 1.0) * 5.0;
            if (u < 1.0) return mix(s0, s1, u);
            if (u < 2.0) return mix(s1, s2, u - 1.0);
            if (u < 3.0) return mix(s2, s3, u - 2.0);
            if (u < 4.0) return mix(s3, s4, u - 3.0);
            return mix(s4, s5, u - 4.0);
          }

          vec3 sampleHairTone(float t) {
            vec3 h0 = vec3(0.17, 0.15, 0.15); // soft matte black
            vec3 h1 = vec3(0.27, 0.19, 0.15); // dark espresso
            vec3 h2 = vec3(0.44, 0.28, 0.19); // warm chestnut
            vec3 h3 = vec3(0.58, 0.34, 0.20); // auburn
            vec3 h4 = vec3(0.76, 0.59, 0.35); // honey blonde
            float u = clamp(t, 0.0, 1.0) * 4.0;
            if (u < 1.0) return mix(h0, h1, u);
            if (u < 2.0) return mix(h1, h2, u - 1.0);
            if (u < 3.0) return mix(h2, h3, u - 2.0);
            return mix(h3, h4, u - 3.0);
          }
          `,
        )
        .replace(
          '#include <color_vertex>',
          /* glsl */ `
          #include <color_vertex>
          // Tint obi belt (1.0) and WKF mitts (4.5, 5.5) with matte Aka Red or Ao Blue
          bool isTeamPart = (abs(aPartId - 1.0) < 0.12) || (abs(aPartId - 4.5) < 0.12) || (abs(aPartId - 5.5) < 0.12);
          bool isSkinPart = (abs(aPartId - 0.5) < 0.12) || (abs(aPartId - 2.5) < 0.12) || (abs(aPartId - 3.5) < 0.12);
          bool isHairPart = (abs(aPartId - 0.75) < 0.10);

          if (isTeamPart) {
            vec3 akaRed = vec3(0.88, 0.18, 0.20);
            vec3 aoBlue = vec3(0.14, 0.42, 0.90);
            vColor.rgb = mix(akaRed, aoBlue, aLook.x);
          } else if (isSkinPart) {
            vColor.rgb = sampleInclusiveSkin(aLook.y);
          } else if (isHairPart) {
            vColor.rgb = sampleHairTone(aLook.z);
          }
          `,
        )
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          #include <begin_vertex>
          ${SHADER_VERTEX_DEFORM}
          `,
        );
    };

    // Matching depth material so jumping/animated shadows stay accurately detached
    this.depthMaterial = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
    });
    this.depthMaterial.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          attribute float aPartId;
          attribute vec3 aPivot;
          attribute vec4 aAnim;
          `,
        )
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          #include <begin_vertex>
          ${SHADER_VERTEX_DEFORM}
          `,
        );
    };

    this.mesh = new THREE.InstancedMesh(this.geometry, this.material, count);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.customDepthMaterial = this.depthMaterial;
    this.mesh.frustumCulled = false;

    // Agent simulation arrays (flat typed arrays for zero GC pause on mobile)
    this.posX = new Float32Array(count);
    this.posZ = new Float32Array(count);
    this.velX = new Float32Array(count);
    this.velZ = new Float32Array(count);
    this.heading = new Float32Array(count);
    this.phase = new Float32Array(count);
    this.baseSpeed = new Float32Array(count);
    this.scale = new Float32Array(count);
    this.waypointIdx = new Uint8Array(count);
    this.dirSign = new Int8Array(count); // +1 or -1 around the plaza loop
    this.hopY = new Float32Array(count);
    this.hopVel = new Float32Array(count);
    this.formTargetX = new Float32Array(count);
    this.formTargetZ = new Float32Array(count);
    this.actionState = new Float32Array(count);

    // Spatial hash grid for fast O(N) separation
    this.cellSize = 0.55;
    this.gridCols = Math.ceil((BOUNDS.maxX - BOUNDS.minX) / this.cellSize) + 2;
    this.gridRows = Math.ceil((BOUNDS.maxZ - BOUNDS.minZ) / this.cellSize) + 2;
    this.gridHead = new Int32Array(this.gridCols * this.gridRows);
    this.gridNext = new Int32Array(count);

    // Interactive states
    this.rallyActive = false;
    this.rallyTimer = 0;
    this.rallyPos = new THREE.Vector2(0, 2.2);
    this.magnetActive = false;
    this.magnetPos = new THREE.Vector2(0, 2.2);

    // Hajime choreography state machine: 'ROAM' | 'FORMING' | 'BOW' | 'KIAI'
    this.mode = 'ROAM';
    this.modeTimer = 0;

    // Reusable dummy matrix helpers
    this._dummy = new THREE.Object3D();

    this.initAgents();
    this.syncMatrices();
  }

  initAgents() {
    for (let i = 0; i < this.count; i++) {
      // Alternate Aka (0) and Ao (1) evenly
      const team = i % 2;
      this.teamArray[i] = team;

      // Inclusive randomized skin & natural hair tone per athlete
      const skinTone = Math.random();
      const hairTone = Math.random();
      this.lookArray[i * 3] = team;
      this.lookArray[i * 3 + 1] = skinTone;
      this.lookArray[i * 3 + 2] = hairTone;

      // Spawn safely outside obstacles
      let x = 0;
      let z = 2.0;
      for (let attempt = 0; attempt < 25; attempt++) {
        x = THREE.MathUtils.lerp(BOUNDS.minX + 0.4, BOUNDS.maxX - 0.4, Math.random());
        z = THREE.MathUtils.lerp(BOUNDS.minZ + 0.4, BOUNDS.maxZ - 0.4, Math.random());
        if (!this.isInsideObstacle(x, z, 0.35)) break;
      }

      this.posX[i] = x;
      this.posZ[i] = z;
      const angle = Math.random() * Math.PI * 2;
      this.heading[i] = angle;
      this.velX[i] = Math.sin(angle) * 0.5;
      this.velZ[i] = Math.cos(angle) * 0.5;
      this.phase[i] = Math.random() * Math.PI * 2;
      this.baseSpeed[i] = 1.05 + Math.random() * 0.65;
      this.scale[i] = 0.96 + Math.random() * 0.22;
      this.waypointIdx[i] = Math.floor(Math.random() * WAYPOINTS.length);
      this.dirSign[i] = Math.random() < 0.5 ? 1 : -1;
      this.hopY[i] = 0;
      this.hopVel[i] = 0;
      this.actionState[i] = 0;
    }

    this.geometry.attributes.aLook.needsUpdate = true;
  }

  isInsideObstacle(x, z, pad = 0) {
    if (
      x > PALAZZO_BOX.minX - pad &&
      x < PALAZZO_BOX.maxX + pad &&
      z > PALAZZO_BOX.minZ - pad &&
      z < PALAZZO_BOX.maxZ + pad
    ) {
      return true;
    }
    const dx = x - WHEEL_CIRCLE.x;
    const dz = z - WHEEL_CIRCLE.z;
    const r = WHEEL_CIRCLE.r + pad;
    return dx * dx + dz * dz < r * r;
  }

  /**
   * Drop a tactile rally beacon on the plaza and send a playful hop shockwave nearby.
   */
  triggerRally(worldX, worldZ) {
    this.mode = 'ROAM';
    this.rallyActive = true;
    this.rallyTimer = 5.0;
    this.rallyPos.set(
      THREE.MathUtils.clamp(worldX, BOUNDS.minX + 0.5, BOUNDS.maxX - 0.5),
      THREE.MathUtils.clamp(worldZ, BOUNDS.minZ + 0.5, BOUNDS.maxZ - 0.5),
    );

    // Playful hop impulse for karatekas near the tap
    for (let i = 0; i < this.count; i++) {
      const dx = this.posX[i] - worldX;
      const dz = this.posZ[i] - worldZ;
      const dist = Math.hypot(dx, dz);
      if (dist < 3.6) {
        const strength = 1 - dist / 3.6;
        this.hopVel[i] = Math.max(this.hopVel[i], 2.1 + strength * 2.2);
      }
    }
  }

  setMagnet(active, worldX, worldZ) {
    this.magnetActive = active;
    if (active) {
      this.mode = 'ROAM';
      this.rallyActive = false;
      this.magnetPos.set(
        THREE.MathUtils.clamp(worldX, BOUNDS.minX + 0.4, BOUNDS.maxX - 0.4),
        THREE.MathUtils.clamp(worldZ, BOUNDS.minZ + 0.4, BOUNDS.maxZ - 0.4),
      );
    }
  }

  /**
   * Triggers the signature X-video choreography:
   * Aka (Red) & Ao (Blue) split into two opposing ranks on the tatami plaza,
   * perform a synchronized Rei (bow), then a synchronized Kiai jump-punch!
   */
  triggerHajime(onKiaiPeak) {
    this.onKiaiPeak = onKiaiPeak;
    this.rallyActive = false;
    this.magnetActive = false;
    this.mode = 'FORMING';
    this.modeTimer = 0;
    this._kiaiBurstFired = false;

    // Assign crisp grid slots on left (Aka Red) and right (Ao Blue) facing each other
    const half = Math.ceil(this.count / 2);
    const rows = 10;
    const cols = Math.ceil(half / rows);
    const spacingX = 0.34;
    const spacingZ = 0.35;
    const centerZ = 2.45;
    const centerX = -0.35;

    let akaIdx = 0;
    let aoIdx = 0;

    for (let i = 0; i < this.count; i++) {
      const isAo = this.teamArray[i] > 0.5;
      const idx = isAo ? aoIdx++ : akaIdx++;
      const col = Math.floor(idx / rows);
      const row = idx % rows;

      const zOffset = (row - (rows - 1) * 0.5) * spacingZ;
      const xRank = 0.72 + col * spacingX;

      this.formTargetX[i] = THREE.MathUtils.clamp(
        isAo ? centerX + xRank : centerX - xRank,
        BOUNDS.minX + 0.35,
        BOUNDS.maxX - 0.35,
      );
      this.formTargetZ[i] = THREE.MathUtils.clamp(
        centerZ + zOffset,
        0.55,
        BOUNDS.maxZ - 0.35,
      );

      // Small eager launch hop
      this.hopVel[i] = 1.4 + Math.random() * 0.9;
    }
  }

  rebuildSpatialGrid() {
    this.gridHead.fill(-1);
    const invCell = 1 / this.cellSize;
    for (let i = 0; i < this.count; i++) {
      const cx = Math.max(
        0,
        Math.min(this.gridCols - 1, Math.floor((this.posX[i] - BOUNDS.minX) * invCell)),
      );
      const cz = Math.max(
        0,
        Math.min(this.gridRows - 1, Math.floor((this.posZ[i] - BOUNDS.minZ) * invCell)),
      );
      const cell = cz * this.gridCols + cx;
      this.gridNext[i] = this.gridHead[cell];
      this.gridHead[cell] = i;
    }
  }

  update(delta) {
    // Advance Hajime choreography phases
    if (this.mode !== 'ROAM') {
      this.modeTimer += delta;
      if (this.mode === 'FORMING' && this.modeTimer >= 2.2) {
        this.mode = 'BOW';
        this.modeTimer = 0;
      } else if (this.mode === 'BOW' && this.modeTimer >= 1.35) {
        this.mode = 'KIAI';
        this.modeTimer = 0;
        if (!this._kiaiBurstFired) {
          this._kiaiBurstFired = true;
          for (let i = 0; i < this.count; i++) {
            this.hopVel[i] = 3.5 + Math.random() * 0.9;
          }
          this.onKiaiPeak?.(-0.35, 2.45);
        }
      } else if (this.mode === 'KIAI' && this.modeTimer >= 1.55) {
        this.mode = 'ROAM';
        this.modeTimer = 0;
      }
    }

    if (this.rallyActive) {
      this.rallyTimer -= delta;
      if (this.rallyTimer <= 0) {
        this.rallyActive = false;
      }
    }

    this.rebuildSpatialGrid();

    const invCell = 1 / this.cellSize;
    const minSep = 0.27;
    const minSepSq = minSep * minSep;

    for (let i = 0; i < this.count; i++) {
      let x = this.posX[i];
      let z = this.posZ[i];
      let vx = this.velX[i];
      let vz = this.velZ[i];

      let steerX = 0;
      let steerZ = 0;
      let targetAction = 0;
      let maxSpeed = this.baseSpeed[i];

      if (this.mode === 'ROAM') {
        if (this.magnetActive) {
          const dx = this.magnetPos.x - x;
          const dz = this.magnetPos.y - z;
          const dist = Math.hypot(dx, dz) || 0.001;
          maxSpeed = this.baseSpeed[i] * 1.95;
          if (dist > 0.35) {
            steerX += (dx / dist) * 6.8;
            steerZ += (dz / dist) * 6.8;
          } else {
            // Playful swirl right under the user's thumb
            steerX += (-dz / dist) * 3.0;
            steerZ += (dx / dist) * 3.0;
          }
        } else if (this.rallyActive) {
          const dx = this.rallyPos.x - x;
          const dz = this.rallyPos.y - z;
          const dist = Math.hypot(dx, dz) || 0.001;
          maxSpeed = this.baseSpeed[i] * 1.65;
          if (dist > 0.45) {
            steerX += (dx / dist) * 4.8;
            steerZ += (dz / dist) * 4.8;
          } else {
            // Practice quick kata punch at the rally spot
            targetAction = 2.0 * Math.max(0, Math.sin(this.phase[i] * 0.5));
          }
        } else {
          // Lemmings loop along Piazza Brescia waypoints
          const wp = WAYPOINTS[this.waypointIdx[i]];
          const dx = wp.x - x;
          const dz = wp.z - z;
          const dist = Math.hypot(dx, dz) || 0.001;
          if (dist < 0.85) {
            const next =
              (this.waypointIdx[i] + this.dirSign[i] + WAYPOINTS.length) %
              WAYPOINTS.length;
            this.waypointIdx[i] = next;
          }
          steerX += (dx / dist) * 2.4;
          steerZ += (dz / dist) * 2.4;
        }
      } else if (this.mode === 'FORMING') {
        const dx = this.formTargetX[i] - x;
        const dz = this.formTargetZ[i] - z;
        const dist = Math.hypot(dx, dz);
        maxSpeed = 3.6;
        if (dist > 0.05) {
          const pull = Math.min(dist * 7.5, 9.0);
          steerX += (dx / dist) * pull;
          steerZ += (dz / dist) * pull;
        } else {
          vx *= 0.8;
          vz *= 0.8;
        }
      } else if (this.mode === 'BOW') {
        // Snap gently into rank and bow toward opposing team
        x = THREE.MathUtils.lerp(x, this.formTargetX[i], 1 - Math.exp(-8 * delta));
        z = THREE.MathUtils.lerp(z, this.formTargetZ[i], 1 - Math.exp(-8 * delta));
        vx *= 0.75;
        vz *= 0.75;
        const desiredHeading = this.teamArray[i] > 0.5 ? -Math.PI * 0.5 : Math.PI * 0.5;
        this.heading[i] = lerpAngle(this.heading[i], desiredHeading, 1 - Math.exp(-10 * delta));
        targetAction = 1.0;
      } else if (this.mode === 'KIAI') {
        x = THREE.MathUtils.lerp(x, this.formTargetX[i], 1 - Math.exp(-8 * delta));
        z = THREE.MathUtils.lerp(z, this.formTargetZ[i], 1 - Math.exp(-8 * delta));
        vx *= 0.75;
        vz *= 0.75;
        const desiredHeading = this.teamArray[i] > 0.5 ? -Math.PI * 0.5 : Math.PI * 0.5;
        this.heading[i] = lerpAngle(this.heading[i], desiredHeading, 1 - Math.exp(-10 * delta));
        targetAction = 2.0;
      }

      // Spatial-grid neighbor separation (skip during locked BOW/KIAI)
      if (this.mode === 'ROAM' || this.mode === 'FORMING') {
        const cx = Math.max(
          0,
          Math.min(this.gridCols - 1, Math.floor((x - BOUNDS.minX) * invCell)),
        );
        const cz = Math.max(
          0,
          Math.min(this.gridRows - 1, Math.floor((z - BOUNDS.minZ) * invCell)),
        );
        const sepStrength = this.mode === 'FORMING' ? 2.2 : 6.2;

        for (let oz = -1; oz <= 1; oz++) {
          const nz = cz + oz;
          if (nz < 0 || nz >= this.gridRows) continue;
          for (let ox = -1; ox <= 1; ox++) {
            const nx = cx + ox;
            if (nx < 0 || nx >= this.gridCols) continue;
            let j = this.gridHead[nz * this.gridCols + nx];
            let checks = 0;
            while (j !== -1 && checks < 8) {
              if (j !== i) {
                const dx = x - this.posX[j];
                const dz = z - this.posZ[j];
                const d2 = dx * dx + dz * dz;
                if (d2 > 0.00001 && d2 < minSepSq) {
                  const d = Math.sqrt(d2);
                  const push = ((minSep - d) / minSep) * sepStrength;
                  steerX += (dx / d) * push;
                  steerZ += (dz / d) * push;
                }
              }
              j = this.gridNext[j];
              checks += 1;
            }
          }
        }

        // Integrate velocity
        vx += steerX * delta;
        vz += steerZ * delta;

        const speed = Math.hypot(vx, vz);
        if (speed > maxSpeed) {
          vx = (vx / speed) * maxSpeed;
          vz = (vz / speed) * maxSpeed;
        }

        x += vx * delta;
        z += vz * delta;

        // Soft boundary & obstacle resolution
        if (x < BOUNDS.minX) {
          x = BOUNDS.minX;
          vx = Math.abs(vx) * 0.5;
        } else if (x > BOUNDS.maxX) {
          x = BOUNDS.maxX;
          vx = -Math.abs(vx) * 0.5;
        }
        if (z < BOUNDS.minZ) {
          z = BOUNDS.minZ;
          vz = Math.abs(vz) * 0.5;
        } else if (z > BOUNDS.maxZ) {
          z = BOUNDS.maxZ;
          vz = -Math.abs(vz) * 0.5;
        }

        // Push out of Palazzo del Turismo AABB
        if (
          x > PALAZZO_BOX.minX &&
          x < PALAZZO_BOX.maxX &&
          z > PALAZZO_BOX.minZ &&
          z < PALAZZO_BOX.maxZ
        ) {
          const dLeft = Math.abs(x - PALAZZO_BOX.minX);
          const dRight = Math.abs(PALAZZO_BOX.maxX - x);
          const dBack = Math.abs(z - PALAZZO_BOX.minZ);
          const dFront = Math.abs(PALAZZO_BOX.maxZ - z);
          const minD = Math.min(dLeft, dRight, dBack, dFront);
          if (minD === dFront) {
            z = PALAZZO_BOX.maxZ;
            vz = Math.abs(vz) * 0.4;
          } else if (minD === dRight) {
            x = PALAZZO_BOX.maxX;
            vx = Math.abs(vx) * 0.4;
          } else if (minD === dLeft) {
            x = PALAZZO_BOX.minX;
            vx = -Math.abs(vx) * 0.4;
          } else {
            z = PALAZZO_BOX.minZ;
            vz = -Math.abs(vz) * 0.4;
          }
        }

        // Push out of Wheel of Venice base platform circle
        const wdx = x - WHEEL_CIRCLE.x;
        const wdz = z - WHEEL_CIRCLE.z;
        const wDist = Math.hypot(wdx, wdz) || 0.001;
        if (wDist < WHEEL_CIRCLE.r) {
          const nx = wdx / wDist;
          const nz = wdz / wDist;
          x = WHEEL_CIRCLE.x + nx * WHEEL_CIRCLE.r;
          z = WHEEL_CIRCLE.z + nz * WHEEL_CIRCLE.r;
          vx += nx * 0.8;
          vz += nz * 0.8;
        }

        // Face movement direction smoothly
        const curSpeed = Math.hypot(vx, vz);
        if (curSpeed > 0.12) {
          const desiredAngle = Math.atan2(vx, vz);
          this.heading[i] = lerpAngle(
            this.heading[i],
            desiredAngle,
            1 - Math.exp(-10 * delta),
          );
        }
      }

      // Vertical hop gravity
      if (this.hopY[i] > 0 || this.hopVel[i] > 0) {
        this.hopVel[i] -= 14.5 * delta;
        this.hopY[i] += this.hopVel[i] * delta;
        if (this.hopY[i] <= 0) {
          this.hopY[i] = 0;
          this.hopVel[i] = 0;
        }
      }

      // Smooth action blend for GPU shader
      this.actionState[i] = THREE.MathUtils.lerp(
        this.actionState[i],
        targetAction,
        1 - Math.exp(-12 * delta),
      );

      const finalSpeed = Math.hypot(vx, vz);
      this.phase[i] += delta * (4.5 + finalSpeed * 5.2);

      this.posX[i] = x;
      this.posZ[i] = z;
      this.velX[i] = vx;
      this.velZ[i] = vz;

      // Pack GPU anim attribute
      const base4 = i * 4;
      this.animArray[base4] = this.phase[i];
      this.animArray[base4 + 1] = Math.min(finalSpeed * 0.72, 1.3);
      this.animArray[base4 + 2] = this.actionState[i];
      this.animArray[base4 + 3] = this.hopY[i];
    }

    this.animAttr.needsUpdate = true;
    this.syncMatrices();
  }

  syncMatrices() {
    const d = this._dummy;
    for (let i = 0; i < this.count; i++) {
      d.position.set(this.posX[i], 0, this.posZ[i]);
      d.rotation.set(0, this.heading[i], 0);
      d.scale.setScalar(this.scale[i]);
      d.updateMatrix();
      this.mesh.setMatrixAt(i, d.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
    this.depthMaterial.dispose();
  }
}

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}
