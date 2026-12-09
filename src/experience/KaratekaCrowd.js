import * as THREE from 'three';
import { createKaratekaGeometry } from './KaratekaGeometry.js';

// Full Piazza Brescia maquette walkable footprint
const BOUNDS = { minX: -8.55, maxX: 8.55, minZ: -6.15, maxZ: 6.15 };

// Palazzo del Turismo origin in world space (matches PalazzoTurismo.js)
const PX = 1.55;
const PZ = -2.35;

// 4 high corner stair towers (local coords relative to Palazzo origin)
const TOWERS = [
  { x: PX - 2.85, z: PZ + 1.65, half: 0.49, y: 2.57 },
  { x: PX + 0.45, z: PZ + 1.65, half: 0.49, y: 2.57 },
  { x: PX - 2.55, z: PZ - 2.35, half: 0.49, y: 2.57 },
  { x: PX + 2.55, z: PZ - 2.35, half: 0.49, y: 2.57 },
];

// Distributed combat territories spanning EVERY level: roofs, towers, terrace, stairs, lawns & plaza!
const ZONES = [
  // Rooftop & elevated territories on Palazzo del Turismo
  { name: 'roof-center', minX: PX - 1.4, maxX: PX + 1.4, minZ: PZ - 1.9, maxZ: PZ + 0.75 },
  { name: 'roof-left', minX: PX - 3.3, maxX: PX - 1.45, minZ: PZ - 2.5, maxZ: PZ + 1.0 },
  { name: 'roof-right', minX: PX + 1.45, maxX: PX + 3.3, minZ: PZ - 2.5, maxZ: PZ + 1.0 },
  { name: 'foyer-roof', minX: PX - 3.1, maxX: PX + 0.7, minZ: PZ + 1.4, maxZ: PZ + 2.85 },
  { name: 'terrace', minX: PX + 0.95, maxX: PX + 3.35, minZ: PZ + 1.15, maxZ: PZ + 3.05 },
  // Ground-level Piazza Brescia territories (wide, airy spread)
  { name: 'wheel-plaza', minX: -7.8, maxX: -2.8, minZ: 0.5, maxZ: 5.5 },
  { name: 'front-stairs-lawn', minX: -2.5, maxX: 3.4, minZ: 1.5, maxZ: 5.7 },
  { name: 'front-right-apron', minX: 3.5, maxX: 8.1, minZ: 1.8, maxZ: 5.7 },
  { name: 'east-lawn', minX: 5.9, maxX: 8.2, minZ: -3.5, maxZ: 1.6 },
  { name: 'west-promenade', minX: -7.8, maxX: -3.2, minZ: -5.4, maxZ: -3.4 },
];

export const GRAB_LIFT_Y = 0.56;

/**
 * Analytical multi-level surface height of the Piazza Brescia maquette at world (x, z).
 * Allows karatekas to walk, duel, and be dropped onto ANY surface:
 * corner towers, barrel vaults, central roof, foyer roof, mosaic terrace, grand stairs,
 * Wheel of Venice amber ramp, green lawns, and travertine plaza!
 */
export function getSurfaceHeight(x, z) {
  // 1. High corner towers (y = 2.57)
  for (let i = 0; i < TOWERS.length; i++) {
    const t = TOWERS[i];
    if (Math.abs(x - t.x) <= t.half && Math.abs(z - t.z) <= t.half) {
      return t.y;
    }
  }

  // Local coords inside Palazzo del Turismo
  const lx = x - PX;
  const lz = z - PZ;

  // 2. Central flat arena roof (y = 2.05)
  if (lx >= -1.55 && lx <= 1.55 && lz >= -2.05 && lz <= 0.85) {
    return 2.05;
  }

  // 3. Left & right parallel silver barrel vaults (y = 1.92..2.28 curved)
  if (Math.abs(lx) >= 1.2 && Math.abs(lx) <= 3.5 && lz >= -2.7 && lz <= 1.2) {
    // 4 barrel bays centered at z = -2.2, -1.22, -0.24, 0.74 (radius 0.46, yScale 0.78)
    const bays = [-2.2, -1.22, -0.24, 0.74];
    let bestH = 1.95;
    for (let b = 0; b < bays.length; b++) {
      const dz = Math.abs(lz - bays[b]);
      if (dz < 0.46) {
        const arch = Math.sqrt(Math.max(0, 0.46 * 0.46 - dz * dz)) * 0.78;
        bestH = Math.max(bestH, 1.92 + arch);
      }
    }
    return bestH;
  }

  // 4. Rear central barrel vault
  if (lx >= -1.55 && lx <= 1.55 && lz >= -2.8 && lz <= -1.9) {
    const dz = Math.abs(lz + 2.35);
    const arch = dz < 0.42 ? Math.sqrt(Math.max(0, 0.42 * 0.42 - dz * dz)) * 0.75 : 0;
    return 1.96 + arch;
  }

  // 5. Remaining main Palazzo core roof
  if (lx >= -3.4 && lx <= 3.4 && lz >= -2.85 && lz <= 1.75) {
    return 1.95;
  }

  // 6. Front dark foyer roof (y = 1.30)
  if (lx >= -3.28 && lx <= 0.88 && lz >= 1.3 && lz <= 3.0) {
    return 1.3;
  }

  // 7. Signature front-right concentric-square mosaic terrace (y = 0.68)
  if (lx >= 0.82 && lx <= 3.48 && lz >= 1.05 && lz <= 3.2) {
    return 0.68;
  }

  // 8. Grand white travertine entrance staircase (smooth slope from y=0.56 down to y=0.0)
  if (lx >= -2.62 && lx <= -0.88 && lz >= 3.0 && lz <= 4.5) {
    const t = THREE.MathUtils.clamp((lz - 3.0) / 1.5, 0, 1);
    return THREE.MathUtils.lerp(0.56, 0.0, t);
  }

  // 9. Wheel of Venice amber boarding deck & concrete pad
  const wx = x - -5.55;
  const wz = z - -1.65;
  const cosW = Math.cos(-0.36);
  const sinW = Math.sin(-0.36);
  const wlx = wx * cosW - wz * sinW;
  const wlz = wx * sinW + wz * cosW;
  if (Math.abs(wlx) <= 1.48 && wlz >= 0.24 && wlz <= 1.6) {
    return 0.32;
  }
  if (Math.abs(wlx) <= 1.7 && Math.abs(wlz) <= 1.28) {
    return 0.22;
  }

  // 10. Ground plaza & green lawns
  return 0.0;
}

const SHADER_HELPERS = /* glsl */ `
  vec2 rot2(vec2 v, float a) {
    float c = cos(a);
    float s = sin(a);
    return vec2(v.x * c - v.y * s, v.x * s + v.y * c);
  }
`;

const SHADER_VERTEX_DEFORM = /* glsl */ `
  vec4 anim = aAnim;
  float phase = anim.x;
  float walkAmp = clamp(anim.y, 0.0, 1.35);
  float action = anim.z;
  float hop = anim.w;

  // Action IDs ordered so walk (0) <-> punch (1) <-> kick (2) NEVER pass through grab (3), bow (4) or cheer (5)!
  float punchFactor = clamp(1.0 - abs(action - 1.0) * 1.8, 0.0, 1.0);
  float kickFactor  = clamp(1.0 - abs(action - 2.0) * 1.8, 0.0, 1.0);
  float grabFactor  = clamp(1.0 - abs(action - 3.0) * 1.8, 0.0, 1.0);
  float bowFactor   = clamp(1.0 - abs(action - 4.0) * 1.8, 0.0, 1.0);
  float cheerFactor = clamp(1.0 - abs(action - 5.0) * 1.8, 0.0, 1.0);
  float fightFactor = clamp(punchFactor + kickFactor, 0.0, 1.0);
  float walkMask    = (1.0 - bowFactor) * (1.0 - fightFactor) * (1.0 - grabFactor) * (1.0 - cheerFactor);

  vec3 p = transformed - aPivot;

  float legSwing = sin(phase) * 0.65 * walkAmp * walkMask;
  float armSwing = -sin(phase) * 0.55 * walkAmp * walkMask;

  float punchWave  = sin(phase * 2.5);
  float leftPunch  = max(0.0, punchWave) * punchFactor;
  float rightPunch = max(0.0, -punchWave) * punchFactor;
  float kickWave   = max(0.0, sin(phase * 1.9)) * kickFactor;
  float cheerWave  = sin(phase * 3.2) * 0.18 * cheerFactor;

  float angleX = 0.0;
  float angleZ = 0.0;

  if (aPartId > 1.8 && aPartId < 2.7) {
    angleX = legSwing - fightFactor * 0.22;
  } else if (aPartId > 2.8 && aPartId < 3.7) {
    angleX = -legSwing + fightFactor * 0.18 - kickWave * 1.5;
  } else if (aPartId > 3.8 && aPartId < 4.7) {
    angleX = armSwing - fightFactor * 0.85 - leftPunch * 0.88 - cheerFactor * 2.65;
    angleZ = -fightFactor * 0.16 - cheerFactor * 0.36 + cheerWave;
  } else if (aPartId > 4.8 && aPartId < 5.7) {
    angleX = -armSwing - fightFactor * 0.85 - rightPunch * 0.92 - cheerFactor * 2.65;
    angleZ = fightFactor * 0.16 + cheerFactor * 0.36 - cheerWave;
  }

  if (abs(angleX) > 0.001) {
    p.yz = rot2(p.yz, angleX);
  }
  if (abs(angleZ) > 0.001) {
    p.xy = rot2(p.xy, angleZ);
  }

  transformed = p + aPivot;

  // Smooth forward Rei bow: anim.y carries bowDepth (0 -> 1 -> 0) for crisp respectful bows!
  if (bowFactor > 0.001 && (aPartId < 1.5 || aPartId > 3.7)) {
    float bowDepth = clamp(anim.y, 0.0, 1.0);
    vec3 bp = transformed - vec3(0.0, 0.12, 0.0);
    bp.yz = rot2(bp.yz, bowFactor * bowDepth * 0.96);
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

  // Calm held posture with physical pendulum inertia pivoted at the sphere head (y = 0.365)
  // When grabFactor > 0, anim.x holds local pitch tilt and anim.y holds local roll tilt!
  if (grabFactor > 0.001) {
    vec3 gp = transformed - vec3(0.0, 0.365, 0.0);
    gp.yz = rot2(gp.yz, anim.x * grabFactor);
    gp.xy = rot2(gp.xy, anim.y * grabFactor);
    transformed = gp + vec3(0.0, 0.365, 0.0);
  }

  float walkBounce = abs(sin(phase)) * 0.048 * walkAmp * walkMask;
  float fightBounce = abs(sin(phase * 1.9)) * 0.038 * fightFactor;
  float waddle = sin(phase) * 0.09 * walkAmp * walkMask;
  transformed.xy = rot2(transformed.xy, waddle);
  transformed.y += walkBounce + fightBounce + hop;
`;

export class KaratekaCrowd {
  constructor(count = 240, wheel = null, callbacks = {}) {
    this.count = count % 2 === 0 ? count : count - 1;
    this.wheel = wheel;
    this.callbacks = callbacks;
    this.geometry = createKaratekaGeometry();

    this.teamArray = new Float32Array(this.count);
    this.displayTeam = new Float32Array(this.count);
    this.pressure = new Float32Array(this.count);
    this.convertCooldown = new Float32Array(this.count);
    this.heroTimer = new Float32Array(this.count);
    this.lookArray = new Float32Array(this.count * 2);
    this.animArray = new Float32Array(this.count * 4);

    // Dynamic aLook: x = smoothly morphed displayTeam [0=Aka, 1=Ao], y = outnumbered pressure [0..1]
    this.lookAttr = new THREE.InstancedBufferAttribute(this.lookArray, 2);
    this.lookAttr.setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('aLook', this.lookAttr);

    this.animAttr = new THREE.InstancedBufferAttribute(this.animArray, 4);
    this.animAttr.setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('aAnim', this.animAttr);

    this.shaderUniforms = {
      uTime: { value: 0 },
    };

    // Ultra-matte soft clay / vinyl designer-toy finish
    this.material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.16,
    });

    this.material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.shaderUniforms.uTime;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          uniform float uTime;
          attribute float aPartId;
          attribute vec3 aPivot;
          attribute vec2 aLook;
          attribute vec4 aAnim;
          ${SHADER_HELPERS}
          `,
        )
        .replace(
          '#include <color_vertex>',
          /* glsl */ `
          #include <color_vertex>
          // Tint perfect sphere head, obi belt (1.0) and WKF mitts (4.5, 5.5) with Aka Red or Ao Blue
          // + subtle diegetic pulse when outnumbered (2v1+) and about to flip!
          bool isTeamPart = (abs(aPartId - 1.0) < 0.12) || (abs(aPartId - 4.5) < 0.12) || (abs(aPartId - 5.5) < 0.12);
          if (isTeamPart) {
            vec3 akaRed = vec3(0.88, 0.19, 0.22);
            vec3 aoBlue = vec3(0.15, 0.43, 0.90);
            vec3 baseTeam = mix(akaRed, aoBlue, aLook.x);
            float press = clamp(aLook.y, 0.0, 1.0);
            float warn = smoothstep(0.22, 1.0, press);
            float pulse = (0.5 + 0.5 * sin(uTime * 15.0 + aAnim.x)) * warn;
            vec3 oppTeam = mix(aoBlue, akaRed, aLook.x);
            vColor.rgb = mix(baseTeam, mix(oppTeam, vec3(1.0), 0.35), pulse * 0.68);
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

    // Agent arrays (now full 3D: posX, posY, posZ!)
    this.posX = new Float32Array(this.count);
    this.posY = new Float32Array(this.count);
    this.posZ = new Float32Array(this.count);
    this.velX = new Float32Array(this.count);
    this.velZ = new Float32Array(this.count);
    this.heading = new Float32Array(this.count);
    this.phase = new Float32Array(this.count);
    this.baseSpeed = new Float32Array(this.count);
    this.scale = new Float32Array(this.count);
    this.zoneIdx = new Int8Array(this.count);
    this.wheelCabin = new Int8Array(this.count); // >= 0 means riding & sparring on that Ferris wheel gondola!
    this.fightStyle = new Uint8Array(this.count);
    this.hopY = new Float32Array(this.count);
    this.hopVel = new Float32Array(this.count);
    this.formTargetX = new Float32Array(this.count);
    this.formTargetZ = new Float32Array(this.count);
    this.formHeading = new Float32Array(this.count);
    this.actionState = new Float32Array(this.count);
    this.strikeCooldown = new Float32Array(this.count);

    // Spatial hash grid sized cleanly for generous airy spacing
    this.cellSize = 1.25;
    this.gridCols = Math.ceil((BOUNDS.maxX - BOUNDS.minX) / this.cellSize) + 2;
    this.gridRows = Math.ceil((BOUNDS.maxZ - BOUNDS.minZ) / this.cellSize) + 2;
    this.gridHead = new Int32Array(this.gridCols * this.gridRows);
    this.gridNext = new Int32Array(this.count);
    this.localCrowdCount = new Uint8Array(this.count);
    this.targetedCount = new Uint8Array(this.count);

    // Individual fingertip grab state
    this.grabbedIndex = -1;
    this.grabTargetX = 0;
    this.grabTargetY = 0;
    this.grabTargetZ = 0;

    // Whole-swarm magnet mode
    this.magnetActive = false;
    this.magnetPos = new THREE.Vector2(0, 3.6);

    // Global choreography state: starts in INTRO_PICK (1 Red vs 1 Blue standoff!)
    this.mode = 'INTRO_PICK';
    this.modeTimer = 0;

    // Match state for Domino 2v1 gameplay
    this.playerTeam = null; // 0 = Aka Red, 1 = Ao Blue (locked on intro pick)
    this.crowdReveal = 0; // 0 during INTRO_PICK (only 2 fighters visible) -> 1 after HAJIME!
    this.winner = null; // null | 'red' | 'blue'
    this.celebrateTimer = 0;
    this.lastReportedRed = -1;
    this.lastReportedBlue = -1;
    this.elapsedTime = 0;

    this._dummy = new THREE.Object3D();
    this._rayPoint = new THREE.Vector3();
    this._agentPos = new THREE.Vector3();
    this._cabinPos = new THREE.Vector3();

    this.initAgents();
    this.syncMatrices();
    this.reportBalance();
  }

  resetMatch() {
    this.grabbedIndex = -1;
    this.grabHoverCabin = -1;
    this.playerTeam = null;
    this.crowdReveal = 0;
    this.winner = null;
    this.celebrateTimer = 0;
    this.mode = 'INTRO_PICK';
    this.modeTimer = 0;
    this.lastReportedRed = -1;
    this.lastReportedBlue = -1;
    this.initAgents();
    this.syncMatrices();
    this.reportBalance();
  }

  initAgents() {
    this.wheelCabin.fill(-1);
    this.pressure.fill(0);
    this.convertCooldown.fill(0);
    this.heroTimer.fill(0);

    // 0. Center-stage intro standoff: index 0 (Red) vs index 1 (Blue) at (0, 0, 3.2)!
    const introFighters = 2;

    // 1. Place 8 karatekas (four clean 1v1 king-of-the-hill duels!) on top of the 4 Palazzo corner towers!
    const towerFighters = 8;

    // 2. Pre-generate clean, well-spaced 1v1 duel centers across every zone (keeping the intro center clear!)
    const remainingPairs = Math.floor((this.count - introFighters - towerFighters) / 2);
    const pairCenters = [];
    for (let p = 0; p < remainingPairs; p++) {
      const zoneIndex = p % ZONES.length;
      const zn = ZONES[zoneIndex];
      let cx = (zn.minX + zn.maxX) * 0.5;
      let cz = (zn.minZ + zn.maxZ) * 0.5;
      for (let attempt = 0; attempt < 28; attempt++) {
        const tx = THREE.MathUtils.lerp(zn.minX + 0.45, zn.maxX - 0.45, Math.random());
        const tz = THREE.MathUtils.lerp(zn.minZ + 0.45, zn.maxZ - 0.45, Math.random());
        let tooClose = Math.hypot(tx - 0, tz - 3.2) < 2.45;
        if (!tooClose) {
          for (let k = 0; k < pairCenters.length; k++) {
            if (Math.hypot(tx - pairCenters[k].x, tz - pairCenters[k].z) < 1.35) {
              tooClose = true;
              break;
            }
          }
        }
        cx = tx;
        cz = tz;
        if (!tooClose) break;
      }
      pairCenters.push({ x: cx, z: cz, zoneIndex });
    }

    for (let i = 0; i < this.count; i++) {
      const team = i % 2; // 0 = Aka Red, 1 = Ao Blue
      this.teamArray[i] = team;
      this.displayTeam[i] = team;
      this.lookArray[i * 2] = team;
      this.lookArray[i * 2 + 1] = 0;
      this.phase[i] = Math.random() * Math.PI * 2;
      this.baseSpeed[i] = 1.15 + Math.random() * 0.35;
      // Slightly chunkier, more legible designer-toy proportions on mobile!
      this.scale[i] = 1.16 + Math.random() * 0.14;
      this.fightStyle[i] = Math.random() < 0.4 ? 1 : 0;
      this.hopY[i] = 0;
      this.hopVel[i] = 0;
      this.actionState[i] = 0;
      this.strikeCooldown[i] = 0.6 + Math.random() * 1.4;

      if (i < introFighters) {
        // Star Red vs Blue standoff right in the center of Piazza Brescia!
        this.posX[i] = team === 0 ? -0.56 : 0.56;
        this.posZ[i] = 3.2;
        this.posY[i] = getSurfaceHeight(this.posX[i], this.posZ[i]);
        this.heading[i] = team === 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        this.scale[i] = 1.24;
        this.zoneIdx[i] = 6;
        this.velX[i] = 0;
        this.velZ[i] = 0;
        continue;
      }

      if (i < introFighters + towerFighters) {
        const towerIdx = Math.floor((i - introFighters) / 2);
        const tower = TOWERS[towerIdx];
        const side = team === 0 ? -0.26 : 0.26;
        this.posX[i] = tower.x + side;
        this.posZ[i] = tower.z;
        this.posY[i] = tower.y;
        this.heading[i] = team === 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        this.zoneIdx[i] = -2 - towerIdx;
        continue;
      }

      const pairIdx = Math.floor((i - introFighters - towerFighters) / 2);
      const pair = pairCenters[pairIdx % pairCenters.length];
      this.zoneIdx[i] = pair.zoneIndex;

      // Place each Aka/Ao pair cleanly face-to-face in an orderly 1v1 duel!
      const sideOffset = team === 0 ? -0.4 : 0.4;
      const xPos = THREE.MathUtils.clamp(pair.x + sideOffset, BOUNDS.minX + 0.4, BOUNDS.maxX - 0.4);
      const zPos = pair.z;

      this.posX[i] = xPos;
      this.posZ[i] = zPos;
      this.posY[i] = getSurfaceHeight(xPos, zPos);
      this.heading[i] = team === 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      this.velX[i] = 0;
      this.velZ[i] = 0;
    }

    this.lookAttr.needsUpdate = true;
  }

  reportBalance() {
    let redCount = 0;
    let blueCount = 0;
    for (let i = 0; i < this.count; i++) {
      if (this.teamArray[i] < 0.5) {
        redCount += 1;
      } else {
        blueCount += 1;
      }
    }

    if (!this.winner && (redCount === 0 || blueCount === 0)) {
      const winColor = redCount > 0 ? 'red' : 'blue';
      this.triggerVictoryCeremony(winColor);
      redCount = winColor === 'red' ? this.count : 0;
      blueCount = winColor === 'blue' ? this.count : 0;
    }

    if (redCount !== this.lastReportedRed || blueCount !== this.lastReportedBlue) {
      this.lastReportedRed = redCount;
      this.lastReportedBlue = blueCount;
      this.callbacks.onBalanceChange?.({
        redCount,
        blueCount,
        redRatio: redCount / (redCount + blueCount || 1),
        winner: this.winner,
      });
    }
  }

  /**
   * Victory Ceremony:
   * 1) All 100 karatekas stop fighting and line up cleanly in a 5x20 formation on Piazza Brescia.
   * 2) Synchronized bow to the front (Shomen ni rei).
   * 3) Turn 90° and synchronized bow to the side.
   * 4) Turn front, raise arms, jump for joy, and launch a massive team-colored SUPER TADA!
   */
  triggerVictoryCeremony(winner) {
    this.winner = winner;
    this.grabbedIndex = -1;
    this.grabHoverCabin = -1;
    this.magnetActive = false;
    this.heroTimer.fill(0);
    this.pressure.fill(0);
    this.mode = 'VICTORY_FORM';
    this.modeTimer = 0;
    this._victoryTadaFired = false;
    this._victoryEncoreFired = false;

    const winVal = winner === 'red' ? 0 : 1;
    for (let i = 0; i < this.count; i++) {
      this.teamArray[i] = winVal;
      this.wheelCabin[i] = -1;
      this.velX[i] = 0;
      this.velZ[i] = 0;
    }

    // Assign 5 rows x 20 columns in front Piazza Brescia sorted by (Z, X) so nobody crosses paths!
    const rows = 5;
    const cols = Math.ceil(this.count / rows);
    const minX = -6.1;
    const maxX = 6.1;
    const minZ = 2.05;
    const maxZ = 5.05;

    const indices = Array.from({ length: this.count }, (_, idx) => idx);
    indices.sort((a, b) => this.posZ[a] - this.posZ[b]);

    for (let r = 0; r < rows; r++) {
      const start = r * cols;
      const end = Math.min(start + cols, this.count);
      const band = indices.slice(start, end);
      band.sort((a, b) => this.posX[a] - this.posX[b]);

      const rowZ = rows > 1 ? THREE.MathUtils.lerp(minZ, maxZ, r / (rows - 1)) : (minZ + maxZ) * 0.5;
      for (let c = 0; c < band.length; c++) {
        const agentIdx = band[c];
        const colX =
          band.length > 1
            ? THREE.MathUtils.lerp(minX, maxX, c / (band.length - 1))
            : 0;
        this.formTargetX[agentIdx] = colX;
        this.formTargetZ[agentIdx] = rowZ;
        this.formHeading[agentIdx] = -0.25; // Facing directly toward the viewer

        // Give elevated rooftop/tower fighters a graceful leap down into formation!
        if (this.posY[agentIdx] > 0.45) {
          this.hopVel[agentIdx] = 2.5 + Math.random() * 0.8;
        }
      }
    }

    this.callbacks.onVictoryStart?.(winner === 'blue');
  }

  pickKarateka(ray, maxDistance = 0.72) {
    if (this.winner || this.mode === 'INTRO_PICK') return -1;
    let bestIdx = -1;
    let bestRayDist = maxDistance;
    let bestCamDist = Infinity;

    for (let i = 0; i < this.count; i++) {
      // You can only pick & drag karatekas from YOUR chosen team!
      if (this.playerTeam !== null) {
        const agentTeam = this.teamArray[i] > 0.5 ? 1 : 0;
        if (agentTeam !== this.playerTeam) continue;
      }
      this._agentPos.set(
        this.posX[i],
        this.posY[i] + 0.26 + this.hopY[i],
        this.posZ[i],
      );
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

  grabKarateka(index) {
    this.grabbedIndex = index;
    this.wheelCabin[index] = -1;
    const x = this.posX[index];
    const z = this.posZ[index];
    const surfaceY = getSurfaceHeight(x, z);
    this.posY[index] = surfaceY;
    this.grabTargetX = x;
    this.grabTargetZ = z;
    this.grabTargetY = surfaceY + GRAB_LIFT_Y;
    this.grabHoverCabin = -1;
    this.hopY[index] = GRAB_LIFT_Y;
    this.actionState[index] = 3.0;
    return {
      isAo: this.teamArray[index] > 0.5,
      x,
      y: surfaceY,
      z,
    };
  }

  /**
   * Moves the grabbed karateka so it hovers cleanly right above the EXACT (x, z)
   * landing spot under the user's finger on any walkable surface.
   */
  dragGrabbedKarateka(worldX, worldZ) {
    if (this.grabbedIndex < 0) return { x: 0, y: 0, z: 0, onWheel: false };

    this.grabHoverCabin = -1;
    const clampedX = THREE.MathUtils.clamp(worldX, BOUNDS.minX + 0.35, BOUNDS.maxX - 0.35);
    const clampedZ = THREE.MathUtils.clamp(worldZ, BOUNDS.minZ + 0.35, BOUNDS.maxZ - 0.35);
    const surfaceY = getSurfaceHeight(clampedX, clampedZ);

    this.grabTargetX = clampedX;
    this.grabTargetZ = clampedZ;
    this.grabTargetY = surfaceY + GRAB_LIFT_Y;

    return {
      x: clampedX,
      y: surfaceY,
      z: clampedZ,
      onWheel: false,
    };
  }

  releaseGrabbedKarateka() {
    if (this.grabbedIndex < 0) return null;
    const idx = this.grabbedIndex;
    this.grabbedIndex = -1;
    this.grabHoverCabin = -1;

    // Land at the EXACT (grabTargetX, grabTargetZ) under the user's finger!
    const x = this.grabTargetX;
    const z = this.grabTargetZ;
    const landingY = getSurfaceHeight(x, z);
    const currentWorldY = this.posY[idx] + this.hopY[idx];

    this.posX[idx] = x;
    this.posZ[idx] = z;
    this.posY[idx] = landingY;
    this.hopY[idx] = Math.max(0, currentWorldY - landingY);
    this.hopVel[idx] = 0.25;
    this.velX[idx] = 0;
    this.velZ[idx] = 0;

    // Player-deployed Reinforcement / Champion buff:
    // immune to enemy conversion for 5.5s, counts as 2.5 fighters, rescues allies & knocks enemies back!
    this.heroTimer[idx] = 5.5;
    this.convertCooldown[idx] = 5.5;
    this.pressure[idx] = 0;
    this.actionState[idx] = 0.0;

    const myTeam = this.teamArray[idx];
    for (let j = 0; j < this.count; j++) {
      if (j === idx || this.wheelCabin[j] >= 0) continue;
      if (Math.abs(this.posY[j] - landingY) > 0.72) continue;
      const dx = this.posX[j] - x;
      const dz = this.posZ[j] - z;
      const dist = Math.hypot(dx, dz);
      if (dist < 1.75 && dist > 0.001) {
        if (this.teamArray[j] !== myTeam) {
          const push = (1 - dist / 1.75) * 3.1;
          this.velX[j] += (dx / dist) * push;
          this.velZ[j] += (dz / dist) * push;
          if (this.hopY[j] === 0) {
            this.hopVel[j] = 1.5 + (1 - dist / 1.75) * 0.9;
          }
        } else {
          // Instant relief for nearby allies you just reinforced!
          this.pressure[j] = 0;
          this.convertCooldown[j] = Math.max(this.convertCooldown[j], 1.5);
        }
      }
    }

    // Assign them to the exact tower or zone where they landed
    let assignedTower = false;
    for (let t = 0; t < TOWERS.length; t++) {
      const tw = TOWERS[t];
      if (Math.abs(x - tw.x) <= tw.half && Math.abs(z - tw.z) <= tw.half) {
        this.zoneIdx[idx] = -2 - t;
        assignedTower = true;
        break;
      }
    }
    if (!assignedTower) {
      let bestZone = 6;
      let bestDist = Infinity;
      for (let zi = 0; zi < ZONES.length; zi++) {
        const zn = ZONES[zi];
        const cx = (zn.minX + zn.maxX) * 0.5;
        const cz = (zn.minZ + zn.maxZ) * 0.5;
        const zy = getSurfaceHeight(cx, cz);
        const d = Math.hypot(x - cx, z - cz) + Math.abs(landingY - zy) * 4.0;
        if (d < bestDist) {
          bestDist = d;
          bestZone = zi;
        }
      }
      this.zoneIdx[idx] = bestZone;
    }

    return {
      index: idx,
      x,
      y: landingY,
      z,
      isAo: this.teamArray[idx] > 0.5,
    };
  }

  /**
   * During the initial 1v1 Red vs Blue close-up, determines which fighter (0 = Red, 1 = Blue)
   * the user tapped (falling back cleanly to left/right half of the screen so taps never miss).
   */
  pickIntroChoice(ray, ndcX = 0) {
    let bestIdx = -1;
    let bestDist = 1.15;
    for (let i = 0; i < 2; i++) {
      this._agentPos.set(
        this.posX[i],
        this.posY[i] + 0.28 + this.hopY[i],
        this.posZ[i],
      );
      ray.closestPointToPoint(this._agentPos, this._rayPoint);
      const d = this._rayPoint.distanceTo(this._agentPos);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    if (bestIdx !== -1) return bestIdx;
    return ndcX < 0 ? 0 : 1;
  }

  /**
   * Starts the match right after picking AKA Red (0) or AO Blue (1) in the intro:
   * applies a randomized starting momentum (34%..66% for the chosen team) across
   * Piazza Brescia zones so every match opens either with an edge, even, or as a comeback!
   */
  startFromIntro(chosenIndex) {
    const idx = chosenIndex === 1 ? 1 : 0;
    const chosenTeam = idx; // 0 = Aka Red, 1 = Ao Blue
    const enemyTeam = chosenTeam === 0 ? 1 : 0;

    this.playerTeam = chosenTeam;
    this.crowdReveal = 0;
    this.mode = 'ROAM';
    this.modeTimer = 0;

    // Randomize how well or badly your chosen color starts (-16..+16 fighters from 50/50!)
    const shift = Math.round((Math.random() * 2 - 1) * 16);
    if (shift !== 0) {
      const fromTeam = shift > 0 ? enemyTeam : chosenTeam;
      const toTeam = shift > 0 ? chosenTeam : enemyTeam;
      const flipsNeeded = Math.abs(shift);

      // Collect eligible candidates (never flip the two center intro fighters 0 & 1)
      const candidates = [];
      for (let j = 2; j < this.count; j++) {
        if (this.teamArray[j] === fromTeam) {
          candidates.push(j);
        }
      }

      // Shuffle candidates by zone clusters so zones look organically contested/dominated
      const zonePriority = Array.from({ length: ZONES.length }, (_, z) => z).sort(
        () => Math.random() - 0.5,
      );
      candidates.sort((a, b) => {
        const za = this.zoneIdx[a] >= 0 ? zonePriority[this.zoneIdx[a]] : 99;
        const zb = this.zoneIdx[b] >= 0 ? zonePriority[this.zoneIdx[b]] : 99;
        if (za !== zb) return za - zb;
        return Math.random() - 0.5;
      });

      const flips = Math.min(flipsNeeded, candidates.length);
      for (let k = 0; k < flips; k++) {
        const agent = candidates[k];
        this.teamArray[agent] = toTeam;
        this.displayTeam[agent] = toTeam;
        this.lookArray[agent * 2] = toTeam;
      }
      this.lookAttr.needsUpdate = true;
    }

    // Pop all remaining 98 karatekas into the arena with a lively reveal hop as camera zooms out!
    for (let j = 2; j < this.count; j++) {
      this.hopVel[j] = 1.5 + Math.random() * 1.1;
    }

    // Chosen fighter leaps into action with a brief hero spark
    this.hopVel[idx] = 2.8;
    this.heroTimer[idx] = 2.6;
    this.convertCooldown[idx] = 3.0;

    const other = idx === 0 ? 1 : 0;
    this.hopVel[other] = 1.6;

    // Immediately broadcast the randomized starting balance so the top bar reflects it!
    this.lastReportedRed = -1;
    this.lastReportedBlue = -1;
    this.reportBalance();

    return {
      index: idx,
      isAo: this.teamArray[idx] > 0.5,
      x: this.posX[idx],
      y: this.posY[idx],
      z: this.posZ[idx],
    };
  }

  getAgentPosition(index, outVec) {
    if (index < 0 || index >= this.count) return false;
    outVec.set(this.posX[index], this.posY[index], this.posZ[index]);
    return true;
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
   * ¡Hajime! Multi-Level Tournament Formation:
   * - Ferris wheel riders bow & cheer right on the turning wheel!
   * - Rooftop & plaza fighters line up into crisp Red (left) vs Blue (right) ranks
   *   with generous breathing room, perform a synchronized FORWARD Rei bow, and charge!
   */
  triggerHajime(onChargeStart) {
    this.onChargeStart = onChargeStart;
    this.magnetActive = false;
    this.mode = 'FORMING';
    this.modeTimer = 0;
    this._chargeBurstFired = false;

    const rows = 7;
    const spacingX = 0.72;
    const spacingZ = 0.68;
    const centerX = 0.25;
    const centerZ = 3.9;

    let akaIdx = 0;
    let aoIdx = 0;

    for (let i = 0; i < this.count; i++) {
      if (this.wheelCabin[i] >= 0) continue; // Wheel riders perform Hajime right on the Ferris wheel!

      const isAo = this.teamArray[i] > 0.5;

      // Keep rooftop/tower fighters fighting on their rooftops during Hajime too!
      if (this.posY[i] >= 1.1) {
        const roofCenterX = PX;
        this.formTargetX[i] = isAo
          ? Math.max(this.posX[i], roofCenterX + 0.45)
          : Math.min(this.posX[i], roofCenterX - 0.45);
        this.formTargetZ[i] = this.posZ[i];
        this.formHeading[i] = isAo ? -Math.PI * 0.5 : Math.PI * 0.5;
        if (i !== this.grabbedIndex) this.hopVel[i] = 1.4;
        continue;
      }

      const idx = isAo ? aoIdx++ : akaIdx++;
      const col = Math.floor(idx / rows);
      const row = idx % rows;

      const zOffset = (row - (rows - 1) * 0.5) * spacingZ;
      const xRank = 0.95 + col * spacingX;

      this.formTargetX[i] = THREE.MathUtils.clamp(
        isAo ? centerX + xRank : centerX - xRank,
        BOUNDS.minX + 0.45,
        BOUNDS.maxX - 0.45,
      );
      this.formTargetZ[i] = THREE.MathUtils.clamp(
        centerZ + zOffset,
        1.8,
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
      if (this.wheelCabin[i] >= 0) continue;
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
    this.elapsedTime += delta;
    this.shaderUniforms.uTime.value = this.elapsedTime;

    // Intro 1v1 standoff: everyone waits calmly until the user picks Red (0) or Blue (1)!
    if (this.mode === 'INTRO_PICK') {
      for (let i = 0; i < this.count; i++) {
        this.phase[i] += delta * (i < 2 ? 4.2 : 2.0);
        const base4 = i * 4;
        this.animArray[base4] = this.phase[i];
        // Subtle expectant bounce on the two featured Red vs Blue fighters!
        this.animArray[base4 + 1] = i < 2 ? 0.16 : 0;
        this.animArray[base4 + 2] = 0;
        this.animArray[base4 + 3] = 0;
        this.lookArray[i * 2] = this.displayTeam[i];
        this.lookArray[i * 2 + 1] = 0;
      }
      this.animAttr.needsUpdate = true;
      this.lookAttr.needsUpdate = true;
      this.syncMatrices();
      return;
    }

    if (this.crowdReveal < 1) {
      this.crowdReveal = Math.min(1, this.crowdReveal + delta * 3.0);
    }

    const FRONT_HEADING = -0.25;
    const SIDE_HEADING = FRONT_HEADING + Math.PI * 0.5;

    if (this.mode !== 'ROAM') {
      this.modeTimer += delta;
      if (this.mode === 'VICTORY_FORM' && this.modeTimer >= 2.0) {
        this.mode = 'VICTORY_BOW_FRONT';
        this.modeTimer = 0;
      } else if (this.mode === 'VICTORY_BOW_FRONT' && this.modeTimer >= 1.4) {
        this.mode = 'VICTORY_BOW_SIDE';
        this.modeTimer = 0;
      } else if (this.mode === 'VICTORY_BOW_SIDE' && this.modeTimer >= 1.7) {
        this.mode = 'VICTORY_CHEER';
        this.modeTimer = 0;
        if (!this._victoryTadaFired) {
          this._victoryTadaFired = true;
          for (let i = 0; i < this.count; i++) {
            this.hopVel[i] = 2.7 + Math.random() * 1.4;
          }
          this.callbacks.onVictoryTada?.(this.winner === 'blue', false);
        }
      } else if (
        this.mode === 'VICTORY_CHEER' &&
        !this._victoryEncoreFired &&
        this.modeTimer >= 1.15
      ) {
        this._victoryEncoreFired = true;
        this.callbacks.onVictoryTada?.(this.winner === 'blue', true);
      } else if (this.mode === 'FORMING' && this.modeTimer >= 2.0) {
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
            if (this.wheelCabin[i] < 0) {
              this.velX[i] = (isAo ? -1 : 1) * 3.6;
            }
          }
          this.onChargeStart?.(0.25, 3.9);
        }
      } else if (this.mode === 'CHARGE' && this.modeTimer >= 0.85) {
        this.mode = 'ROAM';
        this.modeTimer = 0;
      }
    }

    const isVictoryMode = this.mode.startsWith('VICTORY_');
    let currentBowDepth = 0;
    if (this.mode === 'VICTORY_BOW_FRONT') {
      currentBowDepth = computeBowCurve(this.modeTimer, 0.1, 0.44, 0.96, 1.32);
    } else if (this.mode === 'VICTORY_BOW_SIDE') {
      currentBowDepth = computeBowCurve(this.modeTimer, 0.36, 0.7, 1.22, 1.6);
    } else if (this.mode === 'BOW') {
      currentBowDepth = computeBowCurve(this.modeTimer, 0.08, 0.38, 0.98, 1.3);
    }

    if (!isVictoryMode) {
      this.rebuildSpatialGrid();
      this.targetedCount.fill(0);
    }

    // Wide, super readable spacing so every duel has clear breathing room!
    const invCell = 1 / this.cellSize;
    const minSep = 0.84;
    const minSepSq = minSep * minSep;
    const engageDist = 1.2;
    const idealCombatGap = 0.88;
    const seekDistSq = 4.5 * 4.5;
    const pressureRadiusSq = 1.65 * 1.65;
    const morphT = 1 - Math.exp(-9 * delta);

    for (let i = 0; i < this.count; i++) {
      if (this.convertCooldown[i] > 0) {
        this.convertCooldown[i] = Math.max(0, this.convertCooldown[i] - delta);
      }
      if (this.heroTimer[i] > 0) {
        this.heroTimer[i] = Math.max(0, this.heroTimer[i] - delta);
      }

      // Smoothly morph displayed Red/Blue color on GPU
      this.displayTeam[i] = THREE.MathUtils.lerp(
        this.displayTeam[i],
        this.teamArray[i],
        morphT,
      );

      // --- 1. GRABBED KARATEKA (RESCUED + CALM PENDULUM DRAG INERTIA) ---
      if (i === this.grabbedIndex) {
        this.pressure[i] = 0;
        const followT = 1 - Math.exp(-36 * delta);
        const prevX = this.posX[i];
        const prevZ = this.posZ[i];
        this.posX[i] = THREE.MathUtils.lerp(this.posX[i], this.grabTargetX, followT);
        this.posZ[i] = THREE.MathUtils.lerp(this.posZ[i], this.grabTargetZ, followT);

        const instVx = (this.posX[i] - prevX) / Math.max(delta, 0.001);
        const instVz = (this.posZ[i] - prevZ) / Math.max(delta, 0.001);
        const velSmooth = 1 - Math.exp(-10 * delta);
        this.velX[i] = THREE.MathUtils.lerp(this.velX[i], instVx, velSmooth);
        this.velZ[i] = THREE.MathUtils.lerp(this.velZ[i], instVz, velSmooth);

        const targetSurfaceY = this.grabHoverCabin >= 0
          ? this.grabTargetY - 0.35
          : this.grabTargetY - GRAB_LIFT_Y;
        const targetHop = this.grabHoverCabin >= 0 ? 0.35 : GRAB_LIFT_Y;
        this.posY[i] = THREE.MathUtils.lerp(this.posY[i], targetSurfaceY, followT);
        this.hopY[i] = THREE.MathUtils.lerp(this.hopY[i], targetHop, followT);
        this.hopVel[i] = 0;
        this.actionState[i] = 3.0;

        const h = this.heading[i];
        const sinH = Math.sin(h);
        const cosH = Math.cos(h);
        const localFwd = this.velX[i] * sinH + this.velZ[i] * cosH;
        const localRight = this.velX[i] * cosH - this.velZ[i] * sinH;

        const pitchTilt = THREE.MathUtils.clamp(localFwd * 0.075, -0.42, 0.42);
        const rollTilt = THREE.MathUtils.clamp(-localRight * 0.075, -0.42, 0.42);

        const base4 = i * 4;
        this.animArray[base4] = pitchTilt;
        this.animArray[base4 + 1] = rollTilt;
        this.animArray[base4 + 2] = this.actionState[i];
        this.animArray[base4 + 3] = this.hopY[i];

        this.lookArray[i * 2] = this.displayTeam[i];
        this.lookArray[i * 2 + 1] = 0;
        continue;
      }

      // --- 2. WHEEL OF VENICE RIDERS (SAFE REINFORCEMENTS CAROUSEL) ---
      if (this.wheelCabin[i] >= 0 && this.wheel) {
        this.pressure[i] = 0;
        this.wheel.getCabinPerchWorldPosition(this.wheelCabin[i], this._cabinPos);
        this.posX[i] = this._cabinPos.x;
        this.posY[i] = this._cabinPos.y;
        this.posZ[i] = this._cabinPos.z;
        this.phase[i] += delta * 6.0;

        if (this.celebrateTimer > 0) {
          this.actionState[i] = 4.0;
        } else {
          const targetAct = this.fightStyle[i] === 1 ? 2.0 : 1.0;
          this.actionState[i] = THREE.MathUtils.lerp(
            this.actionState[i],
            targetAct,
            1 - Math.exp(-10 * delta),
          );
        }

        if (this.hopY[i] > 0 || this.hopVel[i] > 0) {
          this.hopVel[i] -= 16.5 * delta;
          this.hopY[i] = Math.max(0, this.hopY[i] + this.hopVel[i] * delta);
          if (this.hopY[i] === 0) this.hopVel[i] = 0;
        }

        const base4 = i * 4;
        this.animArray[base4] = this.phase[i];
        this.animArray[base4 + 1] = 0;
        this.animArray[base4 + 2] = this.actionState[i];
        this.animArray[base4 + 3] = this.hopY[i];

        this.lookArray[i * 2] = this.displayTeam[i];
        this.lookArray[i * 2 + 1] = 0;
        continue;
      }

      // --- 3. MULTI-LEVEL SURFACE FIGHTERS (DOMINO 2v1 COMBAT) ---
      const myTeam = this.teamArray[i];
      let x = this.posX[i];
      let y = this.posY[i];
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
      let localAllies = this.heroTimer[i] > 0 ? 2.5 : 1.0; // Includes self (Champions count as 2.5!)
      let localEnemies = 0;
      let enemyHeroNearby = false;
      const sepStrength = this.mode === 'FORMING' ? 3.5 : 13.5;

      if (!isVictoryMode && this.mode !== 'BOW') {
        for (let oz = -2; oz <= 2; oz++) {
          const nz = cz + oz;
          if (nz < 0 || nz >= this.gridRows) continue;
          for (let ox = -2; ox <= 2; ox++) {
            const nx = cx + ox;
            if (nx < 0 || nx >= this.gridCols) continue;
            let j = this.gridHead[nz * this.gridCols + nx];
            let checks = 0;
            while (j !== -1 && checks < 10) {
              if (
                j !== i &&
                j !== this.grabbedIndex &&
                Math.abs(y - this.posY[j]) < 0.72
              ) {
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
                if (d2 < pressureRadiusSq) {
                  const isHero = this.heroTimer[j] > 0;
                  const weight = isHero ? 2.5 : 1.0;
                  if (this.teamArray[j] === myTeam) {
                    localAllies += weight;
                  } else {
                    localEnemies += weight;
                    if (isHero) enemyHeroNearby = true;
                  }
                }
                if (this.teamArray[j] !== myTeam && d2 < seekDistSq) {
                  // Strongly prefer untargeted foes so normal AI stays in calm, readable 1v1 duels!
                  const crowdPenalty =
                    this.heroTimer[i] > 0
                      ? this.targetedCount[j] * 0.4
                      : this.targetedCount[j] * 3.8 + this.localCrowdCount[j] * 1.4;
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
      if (nearestEnemy !== -1) {
        this.targetedCount[nearestEnemy] += 1;
      }

      // --- DOMINO 2v1 CONVERSION MECHANIC ---
      // Unassisted background skirmishes stay calm; player-dropped Champions trigger crisp Domino flips!
      if (!this.winner && this.convertCooldown[i] <= 0 && this.mode === 'ROAM') {
        if (localEnemies >= 2 && localEnemies > localAllies) {
          const advantage = localEnemies - localAllies;
          const rate = enemyHeroNearby ? 0.68 : 0.18;
          this.pressure[i] += advantage * rate * delta;
          if (this.pressure[i] >= 1.0) {
            const newTeam = myTeam > 0.5 ? 0 : 1;
            this.teamArray[i] = newTeam;
            this.pressure[i] = 0;
            this.convertCooldown[i] = 2.4;
            this.hopVel[i] = 2.65;
            this.callbacks.onConvert?.(x, y, z, newTeam > 0.5);
          }
        } else if (this.pressure[i] > 0) {
          this.pressure[i] = Math.max(0, this.pressure[i] - 0.65 * delta);
        }
      } else {
        this.pressure[i] = Math.max(0, this.pressure[i] - 1.5 * delta);
      }

      const isStationaryCeremony =
        this.mode === 'BOW' ||
        this.mode === 'VICTORY_BOW_FRONT' ||
        this.mode === 'VICTORY_BOW_SIDE' ||
        this.mode === 'VICTORY_CHEER';

      if (this.mode === 'VICTORY_FORM') {
        // All 100 winners stop fighting and trot smoothly into crisp 5x20 formation!
        const dx = this.formTargetX[i] - x;
        const dz = this.formTargetZ[i] - z;
        const dist = Math.hypot(dx, dz);
        maxSpeed = 6.8;
        targetAction = 0.0;
        if (dist > 0.14) {
          const pull = Math.min(dist * 9.5, 16.0);
          steerX += (dx / dist) * pull;
          steerZ += (dz / dist) * pull;
        } else {
          x = THREE.MathUtils.lerp(x, this.formTargetX[i], 1 - Math.exp(-12 * delta));
          z = THREE.MathUtils.lerp(z, this.formTargetZ[i], 1 - Math.exp(-12 * delta));
          vx *= 0.72;
          vz *= 0.72;
          lockHeading = true;
          this.heading[i] = lerpAngle(
            this.heading[i],
            FRONT_HEADING,
            1 - Math.exp(-12 * delta),
          );
        }
      } else if (this.mode === 'VICTORY_BOW_FRONT') {
        // Phase 2: Synchronized bow to the front!
        x = THREE.MathUtils.lerp(x, this.formTargetX[i], 1 - Math.exp(-12 * delta));
        z = THREE.MathUtils.lerp(z, this.formTargetZ[i], 1 - Math.exp(-12 * delta));
        y = THREE.MathUtils.lerp(y, getSurfaceHeight(x, z), 1 - Math.exp(-12 * delta));
        vx = 0;
        vz = 0;
        lockHeading = true;
        this.heading[i] = lerpAngle(
          this.heading[i],
          FRONT_HEADING,
          1 - Math.exp(-14 * delta),
        );
        targetAction = 4.0;
        this.actionState[i] = 4.0;
      } else if (this.mode === 'VICTORY_BOW_SIDE') {
        // Phase 3: Crisp 90-degree turn and synchronized bow to the side!
        x = THREE.MathUtils.lerp(x, this.formTargetX[i], 1 - Math.exp(-12 * delta));
        z = THREE.MathUtils.lerp(z, this.formTargetZ[i], 1 - Math.exp(-12 * delta));
        y = THREE.MathUtils.lerp(y, getSurfaceHeight(x, z), 1 - Math.exp(-12 * delta));
        vx = 0;
        vz = 0;
        lockHeading = true;
        this.heading[i] = lerpAngle(
          this.heading[i],
          SIDE_HEADING,
          1 - Math.exp(-14 * delta),
        );
        targetAction = 4.0;
        this.actionState[i] = 4.0;
      } else if (this.mode === 'VICTORY_CHEER') {
        // Phase 4: Turn front, raise both arms in V, and jump for joy under the SUPER TADA!
        x = THREE.MathUtils.lerp(x, this.formTargetX[i], 1 - Math.exp(-12 * delta));
        z = THREE.MathUtils.lerp(z, this.formTargetZ[i], 1 - Math.exp(-12 * delta));
        y = THREE.MathUtils.lerp(y, getSurfaceHeight(x, z), 1 - Math.exp(-12 * delta));
        vx = 0;
        vz = 0;
        lockHeading = true;
        this.heading[i] = lerpAngle(
          this.heading[i],
          FRONT_HEADING,
          1 - Math.exp(-14 * delta),
        );
        targetAction = 5.0;
        this.actionState[i] = 5.0;
        if (this.hopY[i] === 0 && Math.random() < delta * 2.4) {
          this.hopVel[i] = 2.4 + Math.random() * 1.35;
        }
      } else if (this.mode === 'FORMING') {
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
        targetAction = 4.0;
        this.actionState[i] = 4.0;
      } else if (this.mode === 'CHARGE') {
        const isAo = myTeam > 0.5;
        maxSpeed = 4.2;
        steerX += (isAo ? -1 : 1) * 9.5;
      } else if (this.magnetActive && y < 0.7) {
        const dx = this.magnetPos.x - x;
        const dz = this.magnetPos.y - z;
        const dist = Math.hypot(dx, dz) || 0.001;
        maxSpeed = this.baseSpeed[i] * 2.0;
        if (dist > 0.75) {
          steerX += (dx / dist) * 6.5;
          steerZ += (dz / dist) * 6.5;
        } else {
          steerX += (-dz / dist) * 3.0;
          steerZ += (dx / dist) * 3.0;
        }
      } else {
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

            const gapDiff = edist - idealCombatGap;
            steerX += (edx / edist) * gapDiff * 7.8;
            steerZ += (edz / edist) * gapDiff * 7.8;

            const circleDir = (i % 2 === 0 ? 1 : -1) * Math.sin(this.phase[i] * 0.25);
            steerX += (-edz / edist) * circleDir * 1.15;
            steerZ += (edx / edist) * circleDir * 1.15;

            vx *= 0.84;
            vz *= 0.84;

            const kickBurst = Math.sin(this.phase[i] * 0.4 + i) > 0.45;
            targetAction = this.fightStyle[i] === 1 || kickBurst ? 2.0 : 1.0;

            this.strikeCooldown[i] -= delta;
            if (this.strikeCooldown[i] <= 0) {
              this.strikeCooldown[i] = 0.9 + Math.random() * 1.8;
              if (this.hopY[i] === 0) {
                this.hopVel[i] = 1.45 + Math.random() * 0.7;
              }
              this.velX[nearestEnemy] += (edx / edist) * 1.4;
              this.velZ[nearestEnemy] += (edz / edist) * 1.4;
            }
          } else {
            maxSpeed = this.baseSpeed[i] * 1.25;
            steerX += (edx / edist) * 3.8;
            steerZ += (edz / edist) * 3.8;
          }
        }

        // Gentle home-territory pull keeps rooftops, towers, terrace & all plaza corners populated!
        if (this.zoneIdx[i] <= -2) {
          const tower = TOWERS[-2 - this.zoneIdx[i]];
          steerX += (tower.x - x) * 3.5;
          steerZ += (tower.z - z) * 3.5;
        } else if (this.zoneIdx[i] >= 0) {
          const zn = ZONES[this.zoneIdx[i]];
          const margin = 0.22;
          if (x < zn.minX + margin) steerX += (zn.minX + margin - x) * 5.5;
          if (x > zn.maxX - margin) steerX += (zn.maxX - margin - x) * 5.5;
          if (z < zn.minZ + margin) steerZ += (zn.minZ + margin - z) * 5.5;
          if (z > zn.maxZ - margin) steerZ += (zn.maxZ - margin - z) * 5.5;
        }
      }

      if (!isStationaryCeremony) {
        vx += steerX * delta;
        vz += steerZ * delta;

        const speed = Math.hypot(vx, vz);
        if (speed > maxSpeed) {
          vx = (vx / speed) * maxSpeed;
          vz = (vz / speed) * maxSpeed;
        }

        const nextX = THREE.MathUtils.clamp(x + vx * delta, BOUNDS.minX, BOUNDS.maxX);
        const nextZ = THREE.MathUtils.clamp(z + vz * delta, BOUNDS.minZ, BOUNDS.maxZ);

        const nextY = getSurfaceHeight(nextX, nextZ);
        const dy = nextY - y;
        if (this.mode === 'VICTORY_FORM') {
          x = nextX;
          z = nextZ;
          if (dy < -0.35 && this.hopY[i] === 0) {
            this.hopVel[i] = 2.0;
          }
          y = THREE.MathUtils.lerp(y, nextY, 1 - Math.exp(-10 * delta));
        } else if (Math.abs(dy) <= 0.42 || this.hopY[i] > 0.15) {
          x = nextX;
          z = nextZ;
          y = THREE.MathUtils.lerp(y, nextY, 1 - Math.exp(-16 * delta));
        } else {
          vx *= -0.55;
          vz *= -0.55;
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

      if (!isStationaryCeremony) {
        this.actionState[i] = THREE.MathUtils.lerp(
          this.actionState[i],
          targetAction,
          1 - Math.exp(-12 * delta),
        );
      }

      const finalSpeed = Math.hypot(vx, vz);
      this.phase[i] += delta * (5.2 + finalSpeed * 5.0);

      this.posX[i] = x;
      this.posY[i] = y;
      this.posZ[i] = z;
      this.velX[i] = vx;
      this.velZ[i] = vz;

      const isBowPose =
        this.mode === 'BOW' ||
        this.mode === 'VICTORY_BOW_FRONT' ||
        this.mode === 'VICTORY_BOW_SIDE';

      const base4 = i * 4;
      this.animArray[base4] = this.phase[i];
      this.animArray[base4 + 1] = isBowPose
        ? currentBowDepth
        : Math.min(finalSpeed * 0.72, 1.3);
      this.animArray[base4 + 2] = this.actionState[i];
      this.animArray[base4 + 3] = this.hopY[i];

      this.lookArray[i * 2] = this.displayTeam[i];
      this.lookArray[i * 2 + 1] = this.pressure[i];
    }

    this.animAttr.needsUpdate = true;
    this.lookAttr.needsUpdate = true;
    this.syncMatrices();
    this.reportBalance();
  }

  syncMatrices() {
    const d = this._dummy;
    const isIntro = this.mode === 'INTRO_PICK';
    const revealEase = isIntro
      ? 0
      : 1 - Math.pow(1 - this.crowdReveal, 3);

    for (let i = 0; i < this.count; i++) {
      if (i >= 2 && isIntro) {
        d.position.set(this.posX[i], this.posY[i], this.posZ[i]);
        d.rotation.set(0, this.heading[i], 0);
        d.scale.setScalar(0);
        d.updateMatrix();
        this.mesh.setMatrixAt(i, d.matrix);
        continue;
      }

      d.position.set(this.posX[i], this.posY[i], this.posZ[i]);
      d.rotation.set(0, this.heading[i], 0);
      const heroBoost =
        this.heroTimer[i] > 0 ? 1 + Math.min(this.heroTimer[i] / 1.5, 1) * 0.22 : 1;
      const baseScale =
        i === this.grabbedIndex
          ? this.scale[i] * 1.2
          : this.scale[i] * heroBoost;
      const s = i >= 2 ? baseScale * revealEase : baseScale;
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

function smoothstep(edge0, edge1, x) {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function computeBowCurve(t, start, holdStart, holdEnd, end) {
  if (t <= start || t >= end) return 0;
  if (t < holdStart) return smoothstep(start, holdStart, t);
  if (t <= holdEnd) return 1;
  return 1 - smoothstep(holdEnd, end, t);
}
