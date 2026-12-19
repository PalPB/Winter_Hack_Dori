import * as THREE from 'three';
import type { ChapterAPI } from '../types';

export type CrowdBehavior =
  | 'eating'
  | 'dancing'
  | 'talking'
  | 'clapping'
  | 'chasing'
  | 'storyteller'
  | 'listening'
  | 'vendor'
  | 'rangoli'
  | 'drummer'
  | 'cheering'
  | 'praying';

export interface CrowdNpcSpec {
  x: number;
  y?: number;
  z: number;
  rotY?: number;
  behavior: CrowdBehavior;
  kurta: number;
  accent: number;
  scarf?: number;
  skin?: number;
  hair?: number;
  height?: number;
  turban?: number;
  prop?: 'plate' | 'leaf' | 'flag' | 'firki' | 'drum' | 'diya' | 'none';
  chatter?: string[];
  chaseRadius?: number;
}

interface AnimatedNpc {
  root: THREE.Group;
  headPivot: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  basePos: THREE.Vector3;
  baseRotY: number;
  behavior: CrowdBehavior;
  phase: number;
  chaseRadius: number;
  chatter: string[];
  cooldown: number;
}

const SKIN_TONES = [0xd8a278, 0xc6885c, 0xb07248, 0x995d38, 0xe0b088, 0xa86c44];
const HAIR_TONES = [0x1a1514, 0x241d1a, 0x302620, 0xd4d4d8];

// Shared low-poly geometries for mobile-friendly performance
const geoCache = {
  torso: new THREE.CylinderGeometry(0.18, 0.25, 0.72, 7),
  skirt: new THREE.CylinderGeometry(0.22, 0.34, 0.62, 8),
  legs: new THREE.CylinderGeometry(0.14, 0.12, 0.52, 6),
  head: new THREE.SphereGeometry(0.17, 8, 7),
  hair: new THREE.SphereGeometry(0.178, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.58),
  turban: new THREE.TorusGeometry(0.145, 0.065, 6, 10),
  arm: new THREE.CapsuleGeometry(0.052, 0.34, 3, 6),
  scarf: new THREE.BoxGeometry(0.36, 0.14, 0.34),
  plate: new THREE.CylinderGeometry(0.15, 0.12, 0.03, 8),
  flagStick: new THREE.CylinderGeometry(0.015, 0.015, 0.55, 5),
  flagCloth: new THREE.BoxGeometry(0.28, 0.18, 0.02),
  firki: new THREE.CylinderGeometry(0.08, 0.08, 0.22, 7),
  drum: new THREE.CylinderGeometry(0.14, 0.14, 0.36, 8),
  diya: new THREE.ConeGeometry(0.04, 0.1, 5),
};

const matCache = new Map<string, THREE.MeshStandardMaterial>();
function getMat(color: number, roughness = 0.78, emissive = 0, emissiveIntensity = 0): THREE.MeshStandardMaterial {
  const key = `${color}_${roughness}_${emissive}_${emissiveIntensity}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      roughness,
      emissive,
      emissiveIntensity,
    });
    matCache.set(key, m);
  }
  return m;
}

export class FestivalCrowd {
  private api: ChapterAPI;
  private npcs: AnimatedNpc[] = [];
  private group = new THREE.Group();
  private bubbleEl: HTMLDivElement | null = null;
  private activeBubbleNpc: AnimatedNpc | null = null;
  private activeBubbleTimer = 0;
  private projVec = new THREE.Vector3();

  constructor(api: ChapterAPI) {
    this.api = api;
    this.api.root.add(this.group);
    this.bubbleEl = document.getElementById('npc-speech-bubble') as HTMLDivElement | null;
  }

  public addNpc(spec: CrowdNpcSpec): THREE.Group {
    const idx = this.npcs.length;
    const height = spec.height ?? 0.9 + ((idx * 37) % 18) * 0.01;
    const skin = spec.skin ?? SKIN_TONES[idx % SKIN_TONES.length];
    const hair = spec.hair ?? HAIR_TONES[idx % HAIR_TONES.length];

    const root = new THREE.Group();
    root.position.set(spec.x, spec.y ?? 0, spec.z);
    root.rotation.y = spec.rotY ?? 0;
    root.scale.setScalar(height);

    const seated = spec.behavior === 'storyteller' || spec.behavior === 'listening' || spec.behavior === 'rangoli';

    // Lower body
    const lowerMesh = new THREE.Mesh(
      idx % 2 === 0 ? geoCache.skirt : geoCache.legs,
      getMat(idx % 2 === 0 ? spec.kurta : spec.accent, 0.82),
    );
    lowerMesh.position.y = seated ? 0.2 : 0.28;
    if (seated) lowerMesh.scale.set(1.15, 0.55, 1.15);
    lowerMesh.castShadow = false;
    lowerMesh.receiveShadow = true;
    root.add(lowerMesh);

    // Torso
    const torso = new THREE.Mesh(geoCache.torso, getMat(spec.kurta, 0.76));
    torso.position.y = seated ? 0.62 : 0.88;
    torso.castShadow = true;
    root.add(torso);

    // Scarf / Dupatta / Gamosa
    if (spec.scarf !== undefined) {
      const scarf = new THREE.Mesh(geoCache.scarf, getMat(spec.scarf, 0.72));
      scarf.position.y = seated ? 0.88 : 1.14;
      root.add(scarf);
    }

    // Head Pivot (turns toward player!)
    const headPivot = new THREE.Group();
    headPivot.position.y = seated ? 1.08 : 1.35;

    const head = new THREE.Mesh(geoCache.head, getMat(skin, 0.7));
    headPivot.add(head);

    const hairMesh = new THREE.Mesh(geoCache.hair, getMat(hair, 0.85));
    hairMesh.position.y = 0.02;
    headPivot.add(hairMesh);

    if (spec.turban !== undefined) {
      const turb = new THREE.Mesh(geoCache.turban, getMat(spec.turban, 0.72));
      turb.rotation.x = Math.PI / 2;
      turb.position.y = 0.1;
      headPivot.add(turb);
    }
    root.add(headPivot);

    // Arms
    const armY = seated ? 0.86 : 1.12;
    const armL = new THREE.Group();
    armL.position.set(-0.24, armY, 0);
    const armLMesh = new THREE.Mesh(geoCache.arm, getMat(spec.kurta, 0.78));
    armLMesh.position.y = -0.18;
    armL.add(armLMesh);
    root.add(armL);

    const armR = new THREE.Group();
    armR.position.set(0.24, armY, 0);
    const armRMesh = new THREE.Mesh(geoCache.arm, getMat(spec.kurta, 0.78));
    armRMesh.position.y = -0.18;
    armR.add(armRMesh);
    root.add(armR);

    // Contextual handheld props
    const prop = spec.prop ?? (spec.behavior === 'eating' ? 'plate' : spec.behavior === 'drummer' ? 'drum' : 'none');
    if (prop === 'plate' || prop === 'leaf') {
      const pMesh = new THREE.Mesh(geoCache.plate, getMat(prop === 'leaf' ? 0x2e8b47 : 0xe0ac38, 0.55));
      pMesh.position.set(0, -0.34, 0.18);
      armL.add(pMesh);
    } else if (prop === 'flag') {
      const stick = new THREE.Mesh(geoCache.flagStick, getMat(0x8a5a32, 0.8));
      stick.position.set(0, 0.08, 0.12);
      const cloth = new THREE.Mesh(geoCache.flagCloth, getMat(0xff9933, 0.6));
      cloth.position.set(0.14, 0.25, 0.12);
      armR.add(stick, cloth);
    } else if (prop === 'firki') {
      const sp = new THREE.Mesh(geoCache.firki, getMat(0xe07a24, 0.65));
      sp.rotation.z = Math.PI / 2;
      sp.position.set(0, -0.3, 0.18);
      armR.add(sp);
    } else if (prop === 'drum') {
      const dr = new THREE.Mesh(geoCache.drum, getMat(0x8c421c, 0.68));
      dr.rotation.z = Math.PI / 2;
      dr.position.set(0, seated ? 0.62 : 0.88, 0.34);
      root.add(dr);
    } else if (prop === 'diya') {
      const fl = new THREE.Mesh(geoCache.diya, getMat(0xffe066, 0.2, 0xff9f1a, 2.0));
      fl.position.set(0, -0.28, 0.2);
      armR.add(fl);
    }

    this.group.add(root);

    this.npcs.push({
      root,
      headPivot,
      armL,
      armR,
      basePos: new THREE.Vector3(spec.x, spec.y ?? 0, spec.z),
      baseRotY: spec.rotY ?? 0,
      behavior: spec.behavior,
      phase: idx * 1.17,
      chaseRadius: spec.chaseRadius ?? 1.4,
      chatter: spec.chatter ?? ['Happy Festival!', 'Come join us!'],
      cooldown: 1.5 + (idx % 5) * 0.7,
    });

    // Register crowd center for spatial murmur every 4th NPC
    if (idx % 4 === 0) {
      this.api.registerCrowdCenter(new THREE.Vector3(spec.x, spec.y ?? 0, spec.z), 0.35);
    }

    return root;
  }

  public addBatch(specs: CrowdNpcSpec[]): void {
    for (const s of specs) this.addNpc(s);
  }

  public getCount(): number {
    return this.npcs.length;
  }

  public update(dt: number, elapsed: number): void {
    const pPos = this.api.player.position;
    let closestChatterNpc: AnimatedNpc | null = null;
    let closestDist = 4.6;

    for (let i = 0; i < this.npcs.length; i++) {
      const n = this.npcs[i];
      const ph = elapsed + n.phase;
      n.cooldown = Math.max(0, n.cooldown - dt);

      const dx = pPos.x - n.root.position.x;
      const dz = pPos.z - n.root.position.z;
      const distSq = dx * dx + dz * dz;

      // Simple LOD: skip fine limb animation when far (> 26m)
      if (distSq > 676) continue;

      // Behavior animation loop
      switch (n.behavior) {
        case 'eating': {
          n.armL.rotation.x = -0.85;
          n.armR.rotation.x = -0.65 - Math.max(0, Math.sin(ph * 2.4)) * 0.75;
          n.armR.rotation.z = Math.max(0, Math.sin(ph * 2.4)) * 0.35;
          n.root.position.y = n.basePos.y + Math.sin(ph * 2.4) * 0.02;
          break;
        }
        case 'dancing': {
          n.root.position.y = n.basePos.y + Math.abs(Math.sin(ph * 5.2)) * 0.14;
          n.armL.rotation.x = -1.6 + Math.sin(ph * 5.2) * 0.45;
          n.armR.rotation.x = -1.6 - Math.sin(ph * 5.2) * 0.45;
          n.root.rotation.z = Math.sin(ph * 2.6) * 0.08;
          break;
        }
        case 'clapping': {
          n.armL.rotation.x = -1.1;
          n.armR.rotation.x = -1.1;
          const clap = Math.abs(Math.sin(ph * 5.5)) * 0.35;
          n.armL.rotation.z = -0.25 + clap;
          n.armR.rotation.z = 0.25 - clap;
          n.root.position.y = n.basePos.y + Math.abs(Math.sin(ph * 5.5)) * 0.05;
          break;
        }
        case 'chasing': {
          const ang = ph * 1.45;
          n.root.position.x = n.basePos.x + Math.cos(ang) * n.chaseRadius;
          n.root.position.z = n.basePos.z + Math.sin(ang) * n.chaseRadius;
          n.root.position.y = n.basePos.y + Math.abs(Math.sin(ph * 8.5)) * 0.09;
          n.root.rotation.y = -ang;
          n.armL.rotation.x = Math.sin(ph * 8.5) * 0.75;
          n.armR.rotation.x = -Math.sin(ph * 8.5) * 0.75;
          break;
        }
        case 'storyteller': {
          n.armR.rotation.x = -0.85 + Math.sin(ph * 2.2) * 0.35;
          n.armL.rotation.x = -0.5 + Math.cos(ph * 1.8) * 0.2;
          n.headPivot.rotation.x = Math.sin(ph * 2.0) * 0.1;
          break;
        }
        case 'listening': {
          n.headPivot.rotation.x = Math.sin(ph * 2.6) * 0.12;
          n.armL.rotation.x = -0.3;
          n.armR.rotation.x = -0.3;
          break;
        }
        case 'vendor': {
          n.armR.rotation.x = -1.15 + Math.sin(ph * 3.2) * 0.45;
          n.armL.rotation.x = -0.75 + Math.cos(ph * 2.4) * 0.25;
          n.root.position.y = n.basePos.y + Math.abs(Math.sin(ph * 3.2)) * 0.03;
          break;
        }
        case 'rangoli': {
          n.armR.rotation.x = -1.05 + Math.sin(ph * 2.5) * 0.25;
          n.armR.rotation.z = Math.cos(ph * 2.5) * 0.28;
          n.headPivot.rotation.x = 0.32;
          break;
        }
        case 'drummer': {
          n.armL.rotation.x = -1.1 + Math.sin(ph * 7.5) * 0.55;
          n.armR.rotation.x = -1.1 - Math.sin(ph * 7.5) * 0.55;
          n.root.position.y = n.basePos.y + Math.abs(Math.sin(ph * 3.75)) * 0.05;
          break;
        }
        case 'cheering': {
          n.armR.rotation.x = -2.35 + Math.sin(ph * 4.8) * 0.35;
          n.armL.rotation.x = -1.6 + Math.cos(ph * 4.2) * 0.28;
          n.root.position.y = n.basePos.y + Math.abs(Math.sin(ph * 4.8)) * 0.07;
          break;
        }
        case 'praying': {
          n.armL.rotation.x = -0.95;
          n.armR.rotation.x = -0.95;
          n.armL.rotation.z = -0.22;
          n.armR.rotation.z = 0.22;
          n.root.position.y = n.basePos.y + Math.sin(ph * 1.4) * 0.02;
          break;
        }
        case 'talking':
        default: {
          n.armR.rotation.x = -0.45 + Math.sin(ph * 2.8) * 0.32;
          n.armL.rotation.x = -0.25 + Math.cos(ph * 2.1) * 0.18;
          n.root.position.y = n.basePos.y + Math.sin(ph * 2.0) * 0.02;
          break;
        }
      }

      // Proximity head-turn toward player + speech bubble candidate
      if (distSq < 21.2) {
        const dist = Math.sqrt(distSq);
        const worldAngle = Math.atan2(dx, dz);
        let rel = worldAngle - n.root.rotation.y;
        while (rel > Math.PI) rel -= Math.PI * 2;
        while (rel < -Math.PI) rel += Math.PI * 2;
        const clamped = THREE.MathUtils.clamp(rel, -0.95, 0.95);
        n.headPivot.rotation.y = THREE.MathUtils.lerp(n.headPivot.rotation.y, clamped, Math.min(1, dt * 6));

        if (dist < closestDist && n.cooldown <= 0 && n.chatter.length > 0 && Math.abs(pPos.y - n.root.position.y) < 2.2) {
          closestDist = dist;
          closestChatterNpc = n;
        }
      } else {
        n.headPivot.rotation.y = THREE.MathUtils.lerp(n.headPivot.rotation.y, Math.sin(ph * 0.9) * 0.22, Math.min(1, dt * 3));
      }
    }

    // Update floating 2D screen-projected NPC speech bubble
    if (this.activeBubbleTimer > 0) {
      this.activeBubbleTimer -= dt;
      if (this.activeBubbleTimer <= 0) {
        this.activeBubbleNpc = null;
        if (this.bubbleEl) this.bubbleEl.classList.add('hidden');
      }
    } else if (closestChatterNpc && !this.api.ui.dialogueOpen && !this.api.ui.modalOpen) {
      this.activeBubbleNpc = closestChatterNpc;
      this.activeBubbleTimer = 2.8;
      closestChatterNpc.cooldown = 9.0;
      if (this.bubbleEl) {
        const line = closestChatterNpc.chatter[Math.floor(Math.random() * closestChatterNpc.chatter.length)];
        this.bubbleEl.textContent = line;
        this.bubbleEl.classList.remove('hidden');
      }
    }

    if (this.activeBubbleNpc && this.bubbleEl) {
      if (this.api.ui.dialogueOpen || this.api.ui.modalOpen) {
        this.bubbleEl.classList.add('hidden');
      } else {
        this.projVec.copy(this.activeBubbleNpc.root.position);
        this.projVec.y += 1.95 * this.activeBubbleNpc.root.scale.y;
        this.projVec.project(this.api.camera);
        if (this.projVec.z < 1 && this.projVec.z > -1) {
          const sx = (this.projVec.x * 0.5 + 0.5) * window.innerWidth;
          const sy = (-this.projVec.y * 0.5 + 0.5) * window.innerHeight;
          const padX = Math.min(130, window.innerWidth * 0.36);
          this.bubbleEl.style.left = `${Math.max(padX, Math.min(window.innerWidth - padX, sx))}px`;
          this.bubbleEl.style.top = `${Math.max(92, Math.min(window.innerHeight - 110, sy))}px`;
          this.bubbleEl.classList.remove('hidden');
        } else {
          this.bubbleEl.classList.add('hidden');
        }
      }
    }
  }

  public dispose(): void {
    if (this.bubbleEl) this.bubbleEl.classList.add('hidden');
    this.activeBubbleNpc = null;
    this.npcs.length = 0;
  }
}
