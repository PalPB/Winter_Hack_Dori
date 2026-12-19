import * as THREE from 'three';
import type { ChapterAPI, ChapterId, DialogueLine, MoralChoiceOption } from '../types';
import { createGroundHalo } from './collectibles';

export interface AnimatedDecor {
  update: (dt: number, elapsed: number, glowBoost?: number) => void;
}

/**
 * Warm glowing festive paper/glass lanterns strung in a catenary arc across courtyards & rooftops.
 */
export function addLanternGarland(
  api: ChapterAPI,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  count = 7,
  colors: number[] = [0xffae34, 0xff6b2b, 0xffe066, 0xe84393, 0xff9f43],
  sag = 0.72,
): AnimatedDecor {
  const curvePts: THREE.Vector3[] = [];
  const lanternBodyGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.26, 8);
  const lanternCapGeo = new THREE.CylinderGeometry(0.08, 0.11, 0.05, 8);
  const capMat = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.75 });
  const lanterns: Array<{ mesh: THREE.Group; mat: THREE.MeshStandardMaterial; baseRot: number; phase: number }> = [];

  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const p = new THREE.Vector3().lerpVectors(p1, p2, t);
    p.y -= Math.sin(t * Math.PI) * sag;
    curvePts.push(p);

    if (i > 0 && i < count) {
      const col = colors[(i - 1) % colors.length];
      const mat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 1.35,
        roughness: 0.35,
      });

      const g = new THREE.Group();
      g.position.copy(p);

      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 4), capMat);
      cord.position.y = -0.08;
      g.add(cord);

      const capTop = new THREE.Mesh(lanternCapGeo, capMat);
      capTop.position.y = -0.17;
      g.add(capTop);

      const body = new THREE.Mesh(lanternBodyGeo, mat);
      body.position.y = -0.31;
      g.add(body);

      const capBot = new THREE.Mesh(lanternCapGeo, capMat);
      capBot.position.y = -0.45;
      g.add(capBot);

      // Soft warm glow halo sphere around each lantern (no extra GPU PointLights!)
      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 8, 6),
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.2,
          depthWrite: false,
        }),
      );
      halo.position.y = -0.31;
      g.add(halo);

      api.root.add(g);
      lanterns.push({ mesh: g, mat, baseRot: i * 0.5, phase: i * 0.9 });
    }
  }

  const lineGeo = new THREE.BufferGeometry().setFromPoints(curvePts);
  const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0x3b2416 }));
  api.root.add(line);

  return {
    update: (_dt, elapsed, glowBoost = 0) => {
      for (const l of lanterns) {
        l.mesh.rotation.z = Math.sin(elapsed * 1.8 + l.phase) * 0.08;
        l.mesh.rotation.x = Math.cos(elapsed * 1.4 + l.phase) * 0.05;
        l.mat.emissiveIntensity = 1.25 + glowBoost * 0.85 + Math.sin(elapsed * 3.2 + l.phase) * 0.18;
      }
    },
  };
}

/**
 * Marigold & mango-leaf toran draped over doorways or festival arches.
 */
export function addMarigoldToran(api: ChapterAPI, pos: THREE.Vector3, width = 2.0, rotY = 0): void {
  const g = new THREE.Group();
  g.position.copy(pos);
  g.rotation.y = rotY;
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.8 });
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf0932b, roughness: 0.72 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.72 });
  const beadGeo = new THREE.SphereGeometry(0.08, 6, 5);
  const leafGeo = new THREE.ConeGeometry(0.06, 0.18, 4);

  const count = 9;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const x = (t - 0.5) * width;
    const dip = -Math.sin(t * Math.PI) * 0.22;
    const bead = new THREE.Mesh(beadGeo, i % 2 === 0 ? orangeMat : yellowMat);
    bead.position.set(x, dip, 0);
    g.add(bead);

    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.rotation.x = Math.PI;
    leaf.position.set(x, dip - 0.13, 0);
    g.add(leaf);
  }
  api.root.add(g);
}

/**
 * Ground Rangoli / Kolam decorative medallion.
 */
export function addRangoli(
  api: ChapterAPI,
  x: number,
  z: number,
  radius = 1.1,
  colors: [number, number, number] = [0xf0932b, 0xe84393, 0xffd166],
): void {
  const g = new THREE.Group();
  g.position.set(x, 0.03, z);

  const outer = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.62, radius, 16),
    new THREE.MeshStandardMaterial({ color: colors[0], roughness: 0.9, side: THREE.DoubleSide }),
  );
  outer.rotation.x = -Math.PI / 2;
  g.add(outer);

  const mid = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.28, radius * 0.62, 12),
    new THREE.MeshStandardMaterial({ color: colors[1], roughness: 0.9, side: THREE.DoubleSide }),
  );
  mid.rotation.x = -Math.PI / 2;
  mid.position.y = 0.005;
  g.add(mid);

  const core = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.28, 10),
    new THREE.MeshStandardMaterial({ color: colors[2], roughness: 0.85 }),
  );
  core.rotation.x = -Math.PI / 2;
  core.position.y = 0.01;
  g.add(core);

  api.root.add(g);
}

/**
 * Capped, mobile-friendly ambient festival particles using InstancedMesh.
 */
export function addFestivalParticles(
  api: ChapterAPI,
  kind: 'petals' | 'embers' | 'mist' | 'fireflies',
  center: THREE.Vector3,
  radius = 14,
  count = 26,
): AnimatedDecor {
  const capped = Math.min(34, count);
  let geo: THREE.BufferGeometry;
  let mat: THREE.Material;

  if (kind === 'petals') {
    geo = new THREE.PlaneGeometry(0.16, 0.12);
    mat = new THREE.MeshBasicMaterial({ color: 0xffa834, side: THREE.DoubleSide });
  } else if (kind === 'embers') {
    geo = new THREE.OctahedronGeometry(0.06, 0);
    mat = new THREE.MeshBasicMaterial({ color: 0xffbe44 });
  } else if (kind === 'mist') {
    geo = new THREE.SphereGeometry(0.55, 6, 5);
    mat = new THREE.MeshBasicMaterial({ color: 0xeef5fa, transparent: true, opacity: 0.18, depthWrite: false });
  } else {
    geo = new THREE.OctahedronGeometry(0.055, 0);
    mat = new THREE.MeshBasicMaterial({ color: 0xffeaa7 });
  }

  const inst = new THREE.InstancedMesh(geo, mat, capped);
  inst.frustumCulled = false;
  api.root.add(inst);

  const seeds = Array.from({ length: capped }, (_, i) => ({
    angle: (i / capped) * Math.PI * 2 + (i % 3) * 0.4,
    dist: (0.2 + ((i * 29) % 100) / 125) * radius,
    yBase: kind === 'mist' ? 0.45 + (i % 4) * 0.35 : 0.8 + (i % 7) * 0.75,
    speed: 0.35 + (i % 5) * 0.14,
    phase: i * 1.13,
  }));

  const dummy = new THREE.Object3D();

  return {
    update: (_dt, elapsed) => {
      for (let i = 0; i < capped; i++) {
        const s = seeds[i];
        let x = center.x + Math.cos(s.angle + elapsed * 0.08 * s.speed) * s.dist;
        let z = center.z + Math.sin(s.angle + elapsed * 0.08 * s.speed) * s.dist;
        let y = s.yBase;

        if (kind === 'petals') {
          y = 6.5 - ((elapsed * s.speed * 0.9 + s.phase) % 6.2);
          x += Math.sin(elapsed * 1.5 + s.phase) * 0.7;
          dummy.rotation.set(elapsed * 1.8 + s.phase, elapsed * 1.4, s.phase);
          dummy.scale.setScalar(1);
        } else if (kind === 'embers') {
          y = 0.5 + ((elapsed * s.speed * 1.6 + s.phase) % 5.2);
          x = center.x + Math.cos(elapsed * 1.3 + s.phase) * (0.4 + y * 0.32);
          z = center.z + Math.sin(elapsed * 1.3 + s.phase) * (0.4 + y * 0.32);
          dummy.rotation.set(0, elapsed, 0);
          dummy.scale.setScalar(Math.max(0.15, 1.1 - y / 5.5));
        } else if (kind === 'mist') {
          x += Math.sin(elapsed * 0.25 + s.phase) * 2.2;
          y = s.yBase + Math.sin(elapsed * 0.5 + s.phase) * 0.18;
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(2.2, 0.55, 1.8);
        } else {
          // fireflies
          y = 1.1 + Math.sin(elapsed * 1.4 + s.phase) * 0.85 + (i % 3) * 0.5;
          x += Math.cos(elapsed * 0.9 + s.phase) * 0.9;
          z += Math.sin(elapsed * 0.8 + s.phase) * 0.9;
          const pulse = 0.45 + 0.65 * Math.abs(Math.sin(elapsed * 2.6 + s.phase));
          dummy.rotation.set(0, elapsed, 0);
          dummy.scale.setScalar(pulse);
        }

        dummy.position.set(x, y, z);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
    },
  };
}

/**
 * Mysterious shimmering golden thread of light leading to a hidden Memory Feather (1 per chapter, 6 total).
 */
export function addGoldenThreadAndFeather(
  api: ChapterAPI,
  chapterId: ChapterId,
  pathPoints: THREE.Vector3[],
  featherTitle: string,
): AnimatedDecor {
  const alreadyCollected = api.save.feathers.includes(chapterId);
  const featherPos = pathPoints[pathPoints.length - 1];

  // Golden thread ribbon curve
  const curve = new THREE.CatmullRomCurve3(pathPoints);
  const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.035, 6, false);
  const tubeMat = new THREE.MeshStandardMaterial({
    color: 0xffeaa7,
    emissive: 0xffb142,
    emissiveIntensity: alreadyCollected ? 0.35 : 1.5,
    transparent: true,
    opacity: alreadyCollected ? 0.25 : 0.72,
  });
  const threadMesh = new THREE.Mesh(tubeGeo, tubeMat);
  api.root.add(threadMesh);

  // Floating Golden Memory Feather
  const featherGroup = new THREE.Group();
  featherGroup.position.copy(featherPos);

  const quill = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.75, 5),
    new THREE.MeshStandardMaterial({
      color: 0xfff3b0,
      emissive: 0xffb703,
      emissiveIntensity: 1.9,
      roughness: 0.2,
    }),
  );
  quill.rotation.z = 0.35;
  quill.position.y = 0.72;
  featherGroup.add(quill);

  const halo = createGroundHalo(0xffd166, 0.55);
  featherGroup.add(halo);
  featherGroup.visible = !alreadyCollected;
  api.root.add(featherGroup);

  const interactId = `golden_feather_${chapterId}`;
  if (!alreadyCollected) {
    api.registerInteractable({
      id: interactId,
      label: `Collect Hidden Memory Feather (${featherTitle})`,
      position: featherPos.clone().add(new THREE.Vector3(0, 0.4, 0)),
      radius: 2.5,
      active: true,
      marker: featherGroup,
      onInteract: () => {
        featherGroup.visible = false;
        tubeMat.opacity = 0.22;
        tubeMat.emissiveIntensity = 0.35;
        api.removeInteractable(interactId);
        api.collectFeather(chapterId, featherTitle);
        api.spawnBurst(featherPos.clone().add(new THREE.Vector3(0, 0.7, 0)), 0xffe066, 22);
      },
    });
  }

  return {
    update: (_dt, elapsed) => {
      if (featherGroup.visible) {
        quill.position.y = 0.75 + Math.sin(elapsed * 2.8) * 0.14;
        quill.rotation.y = elapsed * 1.9;
        tubeMat.emissiveIntensity = 1.25 + Math.sin(elapsed * 3.0) * 0.35;
      }
    },
  };
}

/**
 * The Golden Bird returns in every chapter, gliding gently overhead and chiming when noticed!
 */
export function addGoldenBirdMoment(
  api: ChapterAPI,
  anchorPos: THREE.Vector3,
  orbitRadius = 6.5,
): AnimatedDecor {
  const bird = api.assets.cloneBird(true);
  bird.scale.setScalar(1.35);
  bird.position.copy(anchorPos);
  api.root.add(bird);

  let chimed = false;
  return {
    update: (_dt, elapsed) => {
      const ang = elapsed * 0.55;
      bird.position.set(
        anchorPos.x + Math.cos(ang) * orbitRadius,
        anchorPos.y + Math.sin(elapsed * 1.6) * 0.55,
        anchorPos.z + Math.sin(ang) * orbitRadius,
      );
      bird.rotation.y = -ang;
      bird.rotation.z = Math.sin(elapsed * 4.5) * 0.14;

      if (!chimed && api.player.position.distanceTo(anchorPos) < orbitRadius + 5.5) {
        chimed = true;
        api.audio.playGoldenBirdChime();
      }
    },
  };
}

/**
 * Quiet emotional pause moment (e.g., sunset rooftop, riverbank reflection — no objective, just feeling).
 */
export function addQuietMomentSpot(
  api: ChapterAPI,
  cfg: {
    id: string;
    label: string;
    pos: THREE.Vector3;
    lookAt: THREE.Vector3;
    camOffset?: THREE.Vector3;
    lines: DialogueLine[];
  },
): void {
  const halo = createGroundHalo(0x9ec5fe, 0.62);
  halo.position.copy(cfg.pos);
  api.root.add(halo);

  let experienced = false;
  api.registerInteractable({
    id: cfg.id,
    label: cfg.label,
    position: cfg.pos.clone().add(new THREE.Vector3(0, 0.3, 0)),
    radius: 2.5,
    active: true,
    marker: halo,
    onInteract: () => {
      api.audio.setMusicDucked(true);
      api.audio.playGoldenBirdChime();
      const camPos = cfg.pos.clone().add(cfg.camOffset ?? new THREE.Vector3(0, 2.2, 3.8));
      api.setCameraOverride({ position: camPos, lookAt: cfg.lookAt, lerpSpeed: 2.2 });
      api.showDialogue(cfg.lines, () => {
        api.setCameraOverride(null);
        api.audio.setMusicDucked(false);
        if (!experienced) {
          experienced = true;
          api.addScore(60);
          api.ui.showToast('A Quiet Moment Remembered ✨', 2.6);
        }
      });
    },
  });
}

/**
 * Small moral choice encounter (no timers, no punishment) that awards a visible Warmth Star
 * and changes one line of Ba's Letter at the end of the chapter.
 */
export function addMoralChoiceNPC(
  api: ChapterAPI,
  cfg: {
    id: string;
    chapterKey: string;
    label: string;
    pos: THREE.Vector3;
    speaker: string;
    promptText: string;
    options: [MoralChoiceOption, MoralChoiceOption];
    palette: { kurta: number; vest: number; scarf: number; hair?: number };
    rotY?: number;
  },
): THREE.Group {
  const npc = api.assets.cloneVillager(cfg.palette);
  npc.position.copy(cfg.pos);
  npc.rotation.y = cfg.rotY ?? 0;
  api.root.add(npc);

  const halo = createGroundHalo(0xffd166, 0.55);
  halo.position.copy(cfg.pos);
  api.root.add(halo);

  const alreadyChosen = Boolean(api.save.moralChoices[cfg.chapterKey]);
  if (alreadyChosen) halo.visible = false;

  api.registerInteractable({
    id: cfg.id,
    label: cfg.label,
    position: cfg.pos.clone().add(new THREE.Vector3(0, 0.4, 0)),
    radius: 2.6,
    active: true,
    marker: halo,
    onInteract: () => {
      if (api.save.moralChoices[cfg.chapterKey]) {
        api.showDialogue([
          { speaker: cfg.speaker, text: 'Thank you for stopping to share a moment with me today. Happy festival!' },
        ]);
        return;
      }

      api.ui.showMoralChoice(
        cfg.speaker,
        cfg.promptText,
        cfg.options[0].label,
        cfg.options[1].label,
        (pickedIdx) => {
          const opt = cfg.options[pickedIdx];
          halo.visible = false;
          if (opt.choice === 'kind') {
            api.awardWarmth(cfg.chapterKey, 'kind', '★ Warmth Star Earned! Ba’s Letter will remember this.');
            api.addHelpComboScore(120, 'Act of Kindness');
            api.audio.playGoldenBirdChime();
            api.spawnBurst(cfg.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), 0xffd166, 18);
          } else {
            api.awardWarmth(cfg.chapterKey, 'kept');
          }
          api.showDialogue(opt.response);
        },
      );
    },
  });

  return npc;
}
