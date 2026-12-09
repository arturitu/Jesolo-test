import * as THREE from 'three';
import { createKaratekaGeometry } from './KaratekaGeometry.js';

// Spacious faithful Piazza Brescia walkable boundaries & real landmark obstacles
const BOUNDS = { minX: -8.55, maxX: 8.55, minZ: -6.15, maxZ: 6.15 };
const PALAZZO_BOX = { minX: -2.65, maxX: 5.8, minZ: -5.35, maxZ: 1.72 };
const WHEEL_CIRCLE = { x: -5.55, z: -1.65, r: 2.4 };
const BACK_WOODS_BOX = { minX: 1.2, maxX: 8.8, minZ: -6.4, maxZ: -4.1 };

// Open skirmish zones spread across the real Piazza Brescia plaza, lawns, & east flank
const ARENA_CENTERS = [
  { x: -3.2, z: 3.4 },  // Forecourt between Wheel & grand staircase
  { x: 0.9, z: 4.35 },  // Iconic front green wedge lawn
  { x: 5.2, z: 4.1 },   // Front-right piazza apron
  { x: 7.25, z: 0.2 },  // East green lawn flank
  { x: -6.4, z: 2.8 },  // Left promenade near Wheel of Venice
];

export const GRAB_LIFT_Y = 0.72; // Feet elevation while carried (center sits at ~0.95)

const SHADER_HELPERS = /* glsl */ `
  vec2 rot2(vec2 v, float a) {
    float c = cos(a);
    float s = sin(a);
    return vec2(v.x * c - v.y * s, v.x * s + v.y * c);
  }
`;

/**
 * GPU vertex animation (explicit right-handed rot2 so +Z is strictly forward):
 *  - aAnim.x: phase
 *  - aAnim.y: walk amplitude [0..1.35]
 *  - aAnim.z: action state
 *      0 = walk / charge
 *      1 = Rei (forward bow leaning torso & head toward +Z)
 *      2 = Kumite rapid punches (alternating forward jabs along +Z)
 *      3 = Mae-geri front kick (forward kick along +Z + guard)
 *      4 = Grabbed midair wiggle (playful kicking & waving arms when lifted by finger)
 *  - aAnim.w: vertical elevation / hop height
 */
const SHADER_VERTEX_DEFORM = /* glsl */ `
  vec4 anim = aAnim;
  float phase = anim.x;
  float walkAmp = clamp(anim.y, 0.0, 1.35);
  float action = anim.z;
  float hop = anim.w;

  float bowFactor   = clamp(1.0 - abs(action - 1.0) * 1.8, 0.0, 1.0);
  float punchFactor = clamp(1.0 - abs(action - 2.0) * 1.8, 0.0, 1.0);
  float kickFactor  = clamp(1.0 - abs(action - 3.0) * 1.8, 0.0, 1.0);
  float grabFactor  = clamp(1.0 - abs(action - 4.0) * 1.8, 0.0, 1.0);
  float fightFactor = clamp(punchFactor + kickFactor, 0.0, 1.0);
  float walkMask    = (1.0 - bowFactor) * (1.0 - fightFactor) * (1.0 - grabFactor);

  vec3 p = transformed - aPivot;

  float legSwing = sin(phase) * 0.65 * walkAmp * walkMask;
  float armSwing = -sin(phase) * 0.55 * walkAmp * walkMask;

  float punchWave  = sin(phase * 2.5);
  float leftPunch  = max(0.0, punchWave) * punchFactor;
  float rightPunch = max(0.0, -punchWave) * punchFactor;
  float kickWave   = max(0.0, sin(phase * 1.9)) * kickFactor;
  float wiggle     = sin(phase * 3.2) * grabFactor;

  float angleX = 0.0;
  float angleZ = 0.0;

  if (aPartId > 1.8 && aPartId < 2.7) {
    angleX = legSwing - fightFactor * 0.22 + wiggle * 0.72;
  } else if (aPartId > 2.8 && aPartId < 3.7) {
    angleX = -legSwing + fightFactor * 0.18 - kickWave * 1.5 - wiggle * 0.72;
  } else if (aPartId > 3.8 && aPartId < 4.7) {
    angleX = armSwing - fightFactor * 0.85 - leftPunch * 0.88 - grabFactor * 1.1;
    angleZ = -fightFactor * 0.16 - grabFactor * (0.45 + wiggle * 0.35);
  } else if (aPartId > 4.8 && aPartId < 5.7) {
    angleX = -armSwing - fightFactor * 0.85 - rightPunch * 0.92 - grabFactor * 1.1;
    angleZ = fightFactor * 0.16 + grabFactor * (0.45 - wiggle * 0.35);
  }

  if (abs(angleX) > 0.001) {
    p.yz = rot2(p.yz, angleX);
  }
  if (abs(angleZ) > 0.001) {
    p.xy = rot2(p.xy, angleZ);
  }

  transformed = p + aPivot;

  // Forward Rei bow: positive angle rotates +Y head/torso FORWARD toward +Z
  if (bowFactor > 0.001 && (aPartId < 1.5 || aPartId > 3.7)) {
    vec3 bp = transformed - vec3(0.0, 0.12, 0.0);
    bp.yz = rot2(bp.yz, bowFactor * 0.94);
    transformed = bp + vec3(0.0, 0.12, 0.0);
  }

  // Dynamic torso lean & twist during combat punches/kicks
  if (fightFactor > 0.001 && (aPartId < 1.5 || aPartId > 3.7)) {
    vec3 fp = transformed - vec3(0.0, 0.12, 0.0);
    float leanX = (punchFactor * 0.16) - (kickWave * 0.22);
    fp.yz = rot2(fp.yz, leanX);
    float twistY = punchWave * 0.24 * punchFactor;
    fp.xz = rot2(fp.xz, twistY);
    transformed = fp + vec3(0.0, 0.12, 0.0);
  }

  float walkBounce = abs(sin(phase)) * 0.048 * walkAmp * walkMask;
  float fightBounce = abs(sin(phase * 1.9)) * 0.038 * fightFactor;
  float waddle = sin(phase) * 0.09 * walkAmp * walkMask + wiggle * 0.14;
  transformed.xy = rot2(transformed.xy, waddle);
  transformed.y += walkBounce + fightBounce + hop;
`;

export class KaratekaCrowd {
  constructor(count = 240) {
    this.count = count % 2 === 0 ? count : count - 1;
    this.geometry = createKaratekaGeometry();

    this.teamArray = new Float32Array(this.count);
    this.lookArray = new Float32Array(this.count * 2);
    this.animArray = new Float32Array(this.count * 4);

    this.geometry.setAttribute(
      'aLook',
      new THREE.InstancedBufferAttribute(this.lookArray, 2),
    );
    this.animAttr = new THREE.InstancedBufferAttribute(this.animArray, 4);
    this.animAttr.setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('aAnim', this.animAttr);

    // Ultra-matte soft clay / vinyl designer-toy finish
    this.material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.95,
      metalness: 0.0,
      envMapIntensity: 0.18,
    });

    this.material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          attribute float aPartId;
          attribute vec3 aPivot;
          attribute vec2 aLook;
          attribute vec4 aAnim;
          ${SHADER_HELPERS}

          vec3 sampleCapsuleTone(float t) {
            vec3 s0 = vec3(0.95, 0.85, 0.76);
            vec3 s1 = vec3(0.89, 0.74, 0.61);
            vec3 s2 = vec3(0.79, 0.60, 0.45);
            vec3 s3 = vec3(0.65, 0.45, 0.31);
            vec3 s4 = vec3(0.49, 0.31, 0.21);
            vec3 s5 = vec3(0.34, 0.21, 0.15);
            float u = clamp(t, 0.0, 1.0) * 5.0;
            if (u < 1.0) return mix(s0, s1, u);
            if (u < 2.0) return mix(s1, s2, u - 1.0);
            if (u < 3.0) return mix(s2, s3, u - 2.0);
            if (u < 4.0) return mix(s3, s4, u - 3.0);
            return mix(s4, s5, u - 4.0);
          }
          `,
        )
        .replace(
          '#include <color_vertex>',
          /* glsl */ `
          #include <color_vertex>
          bool isTeamPart = (abs(aPartId - 1.0) < 0.12) || (abs(aPartId - 4.5) < 0.12) || (abs(aPartId - 5.5) < 0.12);
          bool isCapsulePart = (abs(aPartId - 0.5) < 0.12) || (abs(aPartId - 2.5) < 0.12) || (abs(aPartId - 3.5) < 0.12);

          if (isTeamPart) {
            vec3 akaRed = vec3(0.88, 0.18, 0.20);
            vec3 aoBlue = vec3(0.14, 0.42, 0.90);
            vColor.rgb = mix(akaRed, aoBlue, aLook.x);
          } else if (isCapsulePart) {
            vColor.rgb = sampleCapsuleTone(aLook.y);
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
          ${SHADER_HELPERS}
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

    this.mesh = new THREE.InstancedMesh(this.geometry, this.material, this.count);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.customDepthMaterial = this.depthMaterial;
    this.mesh.frustumCulled = false;

    // Agent arrays
    this.posX = new Float32Array(this.count);
    this.posZ = new Float32Array(this.count);
    this.velX = new Float32Array(this.count);
    this.velZ = new Float32Array(this.count);
    this.heading = new Float32Array(this.count);
    this.phase = new Float32Array(this.count);
    this.baseSpeed = new Float32Array(this.count);
    this.scale = new Float32Array(this.count);
    this.homeZone = new Uint8Array(this.count);
    this.fightStyle = new Uint8Array(this.count);
    this.hopY = new Float32Array(this.count);
    this.hopVel = new Float32Array(this.count);
    this.formTargetX = new Float32Array(this.count);
    this.formTargetZ = new Float32Array(this.count);
    this.formHeading = new Float32Array(this.count);
    this.actionState = new Float32Array(this.count);
    this.strikeCooldown = new Float32Array(this.count);

    // Spatial hash grid sized cleanly for breathable combat spacing
    this.cellSize = 0.95;
    this.gridCols = Math.ceil((BOUNDS.maxX - BOUNDS.minX) / this.cellSize) + 2;
    this.gridRows = Math.ceil((BOUNDS.maxZ - BOUNDS.minZ) / this.cellSize) + 2;
    this.gridHead = new Int32Array(this.gridCols * this.gridRows);
    this.gridNext = new Int32Array(this.count);
    this.localCrowdCount = new Uint8Array(this.count);

    // Individual fingertip grab state
    this.grabbedIndex = -1;
    this.grabTargetX = 0;
    this.grabTargetZ = 0;

    // Optional whole-swarm magnet mode
    this.magnetActive = false;
    this.magnetPos = new THREE.Vector2(0, 3.6);

    // Global Hajime tournament choreography: 'ROAM' | 'FORMING' | 'BOW' | 'CHARGE'
    this.mode = 'ROAM';
    this.modeTimer = 0;

    this._dummy = new THREE.Object3D();
    this._rayPoint = new THREE.Vector3();
    this._agentPos = new THREE.Vector3();

    this.initAgents();
    this.syncMatrices();
  }

  initAgents() {
    for (let i = 0; i < this.count; i++) {
      const team = i % 2; // 0 = Aka Red, 1 = Ao Blue
      this.teamArray[i] = team;
      this.lookArray[i * 2] = team;
      this.lookArray[i * 2 + 1] = Math.random();

      // Distribute generously across the whole open plaza, lawns & east flank
      let x = 0;
      let z = 3.6;
      for (let attempt = 0; attempt < 35; attempt++) {
        const minX = team === 0 ? BOUNDS.minX + 0.6 : -2.6;
        const maxX = team === 0 ? 3.2 : BOUNDS.maxX - 0.6;
        x = THREE.MathUtils.lerp(minX, maxX, Math.random());
        z = THREE.MathUtils.lerp(-2.5, BOUNDS.maxZ - 0.55, Math.random());
        if (!this.isInsideObstacle(x, z, 0.5)) break;
      }

      this.posX[i] = x;
      this.posZ[i] = z;
      this.heading[i] = team === 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      this.velX[i] = (team === 0 ? 1 : -1) * 0.45;
      this.velZ[i] = (Math.random() - 0.5) * 0.45;
      this.phase[i] = Math.random() * Math.PI * 2;
      this.baseSpeed[i] = 1.2 + Math.random() * 0.55;
      this.scale[i] = 1.0 + Math.random() * 0.2;
      this.homeZone[i] = Math.floor(Math.random() * ARENA_CENTERS.length);
      this.fightStyle[i] = Math.random() < 0.38 ? 1 : 0;
      this.hopY[i] = 0;
      this.hopVel[i] = 0;
      this.actionState[i] = 0;
      this.strikeCooldown[i] = 0.5 + Math.random() * 1.5;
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
    if (
      x > BACK_WOODS_BOX.minX - pad &&
      x < BACK_WOODS_BOX.maxX + pad &&
      z > BACK_WOODS_BOX.minZ - pad &&
      z < BACK_WOODS_BOX.maxZ + pad
    ) {
      return true;
    }
    const dx = x - WHEEL_CIRCLE.x;
    const dz = z - WHEEL_CIRCLE.z;
    const r = WHEEL_CIRCLE.r + pad;
    return dx * dx + dz * dz < r * r;
  }

  pickKarateka(ray, maxDistance = 0.72) {
    let bestIdx = -1;
    let bestRayDist = maxDistance;
    let bestCamDist = Infinity;

    for (let i = 0; i < this.count; i++) {
      this._agentPos.set(this.posX[i], 0.26 + this.hopY[i], this.posZ[i]);
      ray.closestPointToPoint(this._agentPos, this._rayPoint);
      const distToRay = this._rayPoint.distanceTo(this._agentPos);
      if (distToRay < bestRayDist) {
        const camDist = ray.origin.distanceTo(this._agentPos);
        if (distToRay < bestRayDist - 0.1 || camDist < bestCamDist) {
          bestRayDist = distToRay;
          bestCamDist = camDist;
          bestIdx = i;
        }
      }
    }

    return bestIdx;
  }

  grabKarateka(index, worldX, worldZ) {
    this.grabbedIndex = index;
    this.dragGrabbedKarateka(worldX, worldZ);
    // Snap smoothly right onto fingertip immediately so grab feels locked-in!
    this.posX[index] = this.grabTargetX;
    this.posZ[index] = this.grabTargetZ;
    this.hopY[index] = GRAB_LIFT_Y;
    return this.teamArray[index] > 0.5;
  }

  dragGrabbedKarateka(worldX, worldZ) {
    if (this.grabbedIndex < 0) return;
    this.grabTargetX = THREE.MathUtils.clamp(worldX, BOUNDS.minX + 0.35, BOUNDS.maxX - 0.35);
    this.grabTargetZ = THREE.MathUtils.clamp(worldZ, BOUNDS.minZ + 0.35, BOUNDS.maxZ - 0.35);
  }

  releaseGrabbedKarateka() {
    if (this.grabbedIndex < 0) return null;
    const idx = this.grabbedIndex;
    this.grabbedIndex = -1;

    // If dropped over a building/wheel, nudge safely to the nearest walkable edge
    let x = this.posX[idx];
    let z = this.posZ[idx];
    if (this.isInsideObstacle(x, z, 0.25)) {
      z = Math.max(z, PALAZZO_BOX.maxZ + 0.35);
      this.posZ[idx] = THREE.MathUtils.clamp(z, BOUNDS.minZ + 0.4, BOUNDS.maxZ - 0.4);
    }

    // Update their home skirmish zone to wherever the user dropped them!
    let closestZone = 0;
    let closestDist = Infinity;
    for (let zIdx = 0; zIdx < ARENA_CENTERS.length; zIdx++) {
      const d = Math.hypot(
        this.posX[idx] - ARENA_CENTERS[zIdx].x,
        this.posZ[idx] - ARENA_CENTERS[zIdx].z,
      );
      if (d < closestDist) {
        closestDist = d;
        closestZone = zIdx;
      }
    }
    this.homeZone[idx] = closestZone;
    this.hopVel[idx] = 0.6;

    return {
      x: this.posX[idx],
      z: this.posZ[idx],
      isAo: this.teamArray[idx] > 0.5,
    };
  }

  setMagnet(active, worldX, worldZ) {
    this.magnetActive = active;
    if (active) {
      this.mode = 'ROAM';
      this.magnetPos.set(
        THREE.MathUtils.clamp(worldX, BOUNDS.minX + 0.4, BOUNDS.maxX - 0.4),
        THREE.MathUtils.clamp(worldZ, BOUNDS.minZ + 0.4, BOUNDS.maxZ - 0.4),
      );
    }
  }

  /**
   * ¡Hajime! Spacious Red vs Blue Tournament Formation across Piazza Brescia:
   * 1. FORMING: Red Team lines up cleanly on the left, Blue Team on the right (generous spacing!).
   * 2. BOW: Synchronized crisp FORWARD Rei bow toward opposing team.
   * 3. CHARGE: Both armies sprint into the middle for a lively, airy Red vs Blue clash!
   */
  triggerHajime(onChargeStart) {
    this.onChargeStart = onChargeStart;
    this.magnetActive = false;
    this.mode = 'FORMING';
    this.modeTimer = 0;
    this._chargeBurstFired = false;

    const rows = 8;
    const spacingX = 0.58;
    const spacingZ = 0.56;
    const centerX = 0.3;
    const centerZ = 3.95;

    let akaIdx = 0;
    let aoIdx = 0;

    for (let i = 0; i < this.count; i++) {
      const isAo = this.teamArray[i] > 0.5;
      const idx = isAo ? aoIdx++ : akaIdx++;
      const col = Math.floor(idx / rows);
      const row = idx % rows;

      const zOffset = (row - (rows - 1) * 0.5) * spacingZ;
      const xRank = 0.85 + col * spacingX;

      this.formTargetX[i] = THREE.MathUtils.clamp(
        isAo ? centerX + xRank : centerX - xRank,
        BOUNDS.minX + 0.45,
        BOUNDS.maxX - 0.45,
      );
      this.formTargetZ[i] = THREE.MathUtils.clamp(
        centerZ + zOffset,
        2.0,
        BOUNDS.maxZ - 0.45,
      );
      this.formHeading[i] = isAo ? -Math.PI * 0.5 : Math.PI * 0.5;

      if (i !== this.grabbedIndex) {
        this.hopVel[i] = 1.2 + Math.random() * 0.7;
      }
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
    if (this.mode !== 'ROAM') {
      this.modeTimer += delta;
      if (this.mode === 'FORMING' && this.modeTimer >= 2.0) {
        this.mode = 'BOW';
        this.modeTimer = 0;
      } else if (this.mode === 'BOW' && this.modeTimer >= 1.35) {
        this.mode = 'CHARGE';
        this.modeTimer = 0;
        if (!this._chargeBurstFired) {
          this._chargeBurstFired = true;
          for (let i = 0; i < this.count; i++) {
            if (i === this.grabbedIndex) continue;
            const isAo = this.teamArray[i] > 0.5;
            this.hopVel[i] = 2.4 + Math.random() * 0.8;
            this.velX[i] = (isAo ? -1 : 1) * 3.8;
          }
          this.onChargeStart?.(0.3, 3.95);
        }
      } else if (this.mode === 'CHARGE' && this.modeTimer >= 0.85) {
        this.mode = 'ROAM';
        this.modeTimer = 0;
      }
    }

    this.rebuildSpatialGrid();

    // Generous breathable combat & personal spacing (prevents clumping!)
    const invCell = 1 / this.cellSize;
    const minSep = 0.54;
    const minSepSq = minSep * minSep;
    const engageDist = 0.96;
    const idealCombatGap = 0.68;
    const seekDistSq = 3.2 * 3.2;

    for (let i = 0; i < this.count; i++) {
      // --- GRABBED KARATEKA: GLUED 1:1 RIGHT UNDER USER'S FINGERTIP ---
      if (i === this.grabbedIndex) {
        const followT = 1 - Math.exp(-36 * delta);
        const prevX = this.posX[i];
        const prevZ = this.posZ[i];
        this.posX[i] = THREE.MathUtils.lerp(this.posX[i], this.grabTargetX, followT);
        this.posZ[i] = THREE.MathUtils.lerp(this.posZ[i], this.grabTargetZ, followT);
        this.velX[i] = (this.posX[i] - prevX) / Math.max(delta, 0.001);
        this.velZ[i] = (this.posZ[i] - prevZ) / Math.max(delta, 0.001);
        this.hopY[i] = THREE.MathUtils.lerp(
          this.hopY[i],
          GRAB_LIFT_Y,
          1 - Math.exp(-26 * delta),
        );
        this.hopVel[i] = 0;
        this.actionState[i] = THREE.MathUtils.lerp(
          this.actionState[i],
          4.0,
          1 - Math.exp(-16 * delta),
        );
        this.phase[i] += delta * 14.0;

        const dragSpeed = Math.hypot(this.velX[i], this.velZ[i]);
        if (dragSpeed > 0.35) {
          const dragDir = Math.atan2(this.velX[i], this.velZ[i]);
          this.heading[i] = lerpAngle(this.heading[i], dragDir, 1 - Math.exp(-10 * delta));
        }

        const base4 = i * 4;
        this.animArray[base4] = this.phase[i];
        this.animArray[base4 + 1] = 0;
        this.animArray[base4 + 2] = this.actionState[i];
        this.animArray[base4 + 3] = this.hopY[i];
        continue;
      }

      const myTeam = this.teamArray[i];
      let x = this.posX[i];
      let z = this.posZ[i];
      let vx = this.velX[i];
      let vz = this.velZ[i];

      let steerX = 0;
      let steerZ = 0;
      let targetAction = 0;
      let maxSpeed = this.baseSpeed[i];
      let lockHeading = false;

      const cx = Math.max(
        0,
        Math.min(this.gridCols - 1, Math.floor((x - BOUNDS.minX) * invCell)),
      );
      const cz = Math.max(
        0,
        Math.min(this.gridRows - 1, Math.floor((z - BOUNDS.minZ) * invCell)),
      );

      let nearestEnemy = -1;
      let bestEnemyScore = seekDistSq;
      let nearbyCount = 0;
      const sepStrength = this.mode === 'FORMING' ? 2.8 : 9.6;

      if (this.mode !== 'BOW') {
        for (let oz = -2; oz <= 2; oz++) {
          const nz = cz + oz;
          if (nz < 0 || nz >= this.gridRows) continue;
          for (let ox = -2; ox <= 2; ox++) {
            const nx = cx + ox;
            if (nx < 0 || nx >= this.gridCols) continue;
            let j = this.gridHead[nz * this.gridCols + nx];
            let checks = 0;
            while (j !== -1 && checks < 8) {
              if (j !== i && j !== this.grabbedIndex) {
                const dx = x - this.posX[j];
                const dz = z - this.posZ[j];
                const d2 = dx * dx + dz * dz;
                if (d2 > 0.00001 && d2 < minSepSq) {
                  const d = Math.sqrt(d2);
                  const push = ((minSep - d) / minSep) * sepStrength;
                  steerX += (dx / d) * push;
                  steerZ += (dz / d) * push;
                  nearbyCount += 1;
                }
                if (this.teamArray[j] !== myTeam && d2 < seekDistSq) {
                  // Mild penalty against already-crowded targets so skirmishes spread naturally!
                  const crowdPenalty = this.localCrowdCount[j] * 0.45;
                  const score = d2 + crowdPenalty;
                  if (score < bestEnemyScore) {
                    bestEnemyScore = score;
                    nearestEnemy = j;
                  }
                }
              }
              j = this.gridNext[j];
              checks += 1;
            }
          }
        }
      }
      this.localCrowdCount[i] = nearbyCount;

      if (this.mode === 'FORMING') {
        const dx = this.formTargetX[i] - x;
        const dz = this.formTargetZ[i] - z;
        const dist = Math.hypot(dx, dz);
        maxSpeed = 4.2;
        if (dist > 0.05) {
          const pull = Math.min(dist * 7.5, 9.5);
          steerX += (dx / dist) * pull;
          steerZ += (dz / dist) * pull;
        } else {
          vx *= 0.78;
          vz *= 0.78;
          lockHeading = true;
          this.heading[i] = lerpAngle(
            this.heading[i],
            this.formHeading[i],
            1 - Math.exp(-10 * delta),
          );
        }
      } else if (this.mode === 'BOW') {
        x = THREE.MathUtils.lerp(x, this.formTargetX[i], 1 - Math.exp(-9 * delta));
        z = THREE.MathUtils.lerp(z, this.formTargetZ[i], 1 - Math.exp(-9 * delta));
        vx *= 0.7;
        vz *= 0.7;
        lockHeading = true;
        this.heading[i] = lerpAngle(
          this.heading[i],
          this.formHeading[i],
          1 - Math.exp(-12 * delta),
        );
        targetAction = 1.0;
      } else if (this.mode === 'CHARGE') {
        const isAo = myTeam > 0.5;
        maxSpeed = 4.5;
        steerX += (isAo ? -1 : 1) * 10.5;
        steerZ += (3.95 - z) * 0.45;
      } else if (this.magnetActive) {
        const dx = this.magnetPos.x - x;
        const dz = this.magnetPos.y - z;
        const dist = Math.hypot(dx, dz) || 0.001;
        maxSpeed = this.baseSpeed[i] * 2.0;
        if (dist > 0.65) {
          steerX += (dx / dist) * 6.5;
          steerZ += (dz / dist) * 6.5;
        } else {
          steerX += (-dz / dist) * 3.0;
          steerZ += (dx / dist) * 3.0;
        }
      } else {
        // --- AIRY, READABLE RED vs BLUE KUMITE SKIRMISHES ---
        if (nearestEnemy !== -1) {
          const edx = this.posX[nearestEnemy] - x;
          const edz = this.posZ[nearestEnemy] - z;
          const edist = Math.hypot(edx, edz) || 0.001;

          if (edist < engageDist) {
            lockHeading = true;
            const faceEnemy = Math.atan2(edx, edz);
            this.heading[i] = lerpAngle(
              this.heading[i],
              faceEnemy,
              1 - Math.exp(-14 * delta),
            );

            // Keep clean readable combat distance (~0.68) so punches & kicks never clip!
            const gapDiff = edist - idealCombatGap;
            steerX += (edx / edist) * gapDiff * 7.2;
            steerZ += (edz / edist) * gapDiff * 7.2;

            // Lively circling footwork around opponent
            const circleDir = (i % 2 === 0 ? 1 : -1) * Math.sin(this.phase[i] * 0.25);
            steerX += (-edz / edist) * circleDir * 1.1;
            steerZ += (edx / edist) * circleDir * 1.1;

            vx *= 0.85;
            vz *= 0.85;

            const kickBurst = Math.sin(this.phase[i] * 0.4 + i) > 0.45;
            targetAction = this.fightStyle[i] === 1 || kickBurst ? 3.0 : 2.0;

            // Playful knockback & combat hop keeps skirmishes breathing and moving
            this.strikeCooldown[i] -= delta;
            if (this.strikeCooldown[i] <= 0) {
              this.strikeCooldown[i] = 0.85 + Math.random() * 1.7;
              if (this.hopY[i] === 0) {
                this.hopVel[i] = 1.45 + Math.random() * 0.7;
              }
              this.velX[nearestEnemy] += (edx / edist) * 1.45;
              this.velZ[nearestEnemy] += (edz / edist) * 1.45;
            }
          } else {
            maxSpeed = this.baseSpeed[i] * 1.3;
            steerX += (edx / edist) * 4.2;
            steerZ += (edz / edist) * 4.2;
          }
        } else {
          const zone = ARENA_CENTERS[this.homeZone[i]];
          const zdx = zone.x - x;
          const zdz = zone.z - z;
          const zdist = Math.hypot(zdx, zdz) || 0.001;
          if (zdist < 1.3) {
            this.homeZone[i] = Math.floor(Math.random() * ARENA_CENTERS.length);
          }
          steerX += (zdx / zdist) * 2.4;
          steerZ += (zdz / zdist) * 2.4;
        }
      }

      if (this.mode !== 'BOW') {
        vx += steerX * delta;
        vz += steerZ * delta;

        const speed = Math.hypot(vx, vz);
        if (speed > maxSpeed) {
          vx = (vx / speed) * maxSpeed;
          vz = (vz / speed) * maxSpeed;
        }

        x += vx * delta;
        z += vz * delta;

        // Plinth boundary bounce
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

        // Push out of Palazzo del Turismo footprint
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

        // Push out of back pinewood grove
        if (
          x > BACK_WOODS_BOX.minX &&
          x < BACK_WOODS_BOX.maxX &&
          z > BACK_WOODS_BOX.minZ &&
          z < BACK_WOODS_BOX.maxZ
        ) {
          z = BACK_WOODS_BOX.maxZ;
          vz = Math.abs(vz) * 0.4;
        }

        // Push out of Wheel of Venice base platform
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

        if (!lockHeading) {
          const curSpeed = Math.hypot(vx, vz);
          if (curSpeed > 0.14) {
            const desiredAngle = Math.atan2(vx, vz);
            this.heading[i] = lerpAngle(
              this.heading[i],
              desiredAngle,
              1 - Math.exp(-10 * delta),
            );
          }
        }
      }

      // Gravity & playful toy bounce on drop
      if (this.hopY[i] > 0 || this.hopVel[i] > 0) {
        this.hopVel[i] -= 16.5 * delta;
        this.hopY[i] += this.hopVel[i] * delta;
        if (this.hopY[i] <= 0) {
          this.hopY[i] = 0;
          if (this.hopVel[i] < -2.8) {
            this.hopVel[i] = -this.hopVel[i] * 0.3;
          } else {
            this.hopVel[i] = 0;
          }
        }
      }

      this.actionState[i] = THREE.MathUtils.lerp(
        this.actionState[i],
        targetAction,
        1 - Math.exp(-12 * delta),
      );

      const finalSpeed = Math.hypot(vx, vz);
      this.phase[i] += delta * (5.2 + finalSpeed * 5.0);

      this.posX[i] = x;
      this.posZ[i] = z;
      this.velX[i] = vx;
      this.velZ[i] = vz;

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
      // Slight tactile pop scale when lifted under the user's finger
      const s = i === this.grabbedIndex ? this.scale[i] * 1.18 : this.scale[i];
      d.scale.setScalar(s);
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
