import * as THREE from 'three';
import type { ChapterAPI, DialogueLine, InputState } from '../types';
import type { VillagerPalette } from './assets';
import { createGroundHalo } from './collectibles';

export type CulturalActivityStyle = 'garba' | 'bhangra' | 'kolattam' | 'bihu' | 'aarti' | 'kite_circle';

export interface CulturalGroupConfig {
  id: string;
  label: string;
  center: THREE.Vector3;
  radius: number;
  style: CulturalActivityStyle;
  palettes: VillagerPalette[];
  dialogue: DialogueLine[];
  toastMsg: string;
  circleTitle?: string;
}

export interface CulturalGroupHandle {
  group: THREE.Group;
  update: (elapsed: number, dt?: number, input?: InputState) => void;
  dispose?: () => void;
}

interface RhythmNote {
  x: number;
  hit: boolean;
  el?: HTMLDivElement;
}

/**
 * Spawns an authentic traditional dance or devotional circle:
 * - garba: Concentric circles around a lit earthen garbo lamp, 3 claps + turn, dandiya raas pairs, drummer & singer
 * - bhangra: Men doing Bhangra & women doing Gidda around the fire with a dhol player
 * - kolattam: Women performing Kummi / Kolattam in a circle with clapping & painted sticks
 * - bihu: Bihu dance with fast hip/arm movements + dhol, pepa & gogona musicians
 * - aarti: NO dancing — peaceful bhajan & kirtan circle with bells & conch shells
 * - kite_circle: Uttarayan Pol neighbours cheering "Kai po che!" & clapping with firkis
 *
 * Player can press Use (E / TAP) to JOIN the circle in a short beat-clapping rhythm mini-game
 * with a Joy meter, bonus score, cheering dancers, and brighter glowing lights!
 */
export function addCulturalGroup(api: ChapterAPI, cfg: CulturalGroupConfig): CulturalGroupHandle {
  const root = new THREE.Group();
  root.position.copy(cfg.center);
  api.root.add(root);

  api.registerCrowdCenter(cfg.center, 0.8);

  const ringColors: Record<CulturalActivityStyle, number> = {
    garba: 0xf0932b,
    bhangra: 0xe84393,
    kolattam: 0x2ecc71,
    bihu: 0xd63031,
    aarti: 0xffd166,
    kite_circle: 0x1e847f,
  };
  const halo = createGroundHalo(ringColors[cfg.style], cfg.radius + 0.45);
  root.add(halo);

  let centerGlowMat: THREE.MeshStandardMaterial | null = null;

  // Centerpiece prop depending on cultural activity
  if (cfg.style === 'aarti') {
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xe0ac38, metalness: 0.6, roughness: 0.3 });
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.72, 10), brassMat);
    stand.position.y = 0.36;
    stand.castShadow = true;
    root.add(stand);
    centerGlowMat = new THREE.MeshStandardMaterial({ color: 0xffe484, emissive: 0xff9f1a, emissiveIntensity: 2.0 });
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 8), centerGlowMat);
    flame.position.y = 0.88;
    root.add(flame);
  } else if (cfg.style === 'garba') {
    // Lit perforated earthen Garbo pot with glowing inner lamp
    centerGlowMat = new THREE.MeshStandardMaterial({
      color: 0xc44536,
      emissive: 0xff9f1a,
      emissiveIntensity: 1.1,
      roughness: 0.55,
    });
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.38, 0.35, 10),
      new THREE.MeshStandardMaterial({ color: 0x8b4513, roughness: 0.8 }),
    );
    ped.position.y = 0.175;
    root.add(ped);
    const pot = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), centerGlowMat);
    pot.position.y = 0.55;
    root.add(pot);
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, 0.2, 6),
      new THREE.MeshStandardMaterial({ color: 0xfff3b0, emissive: 0xffbe33, emissiveIntensity: 2.4 }),
    );
    flame.position.y = 0.88;
    root.add(flame);
  }

  interface DancerEntry {
    mesh: THREE.Group;
    baseAngle: number;
    ringRadius: number;
    ringDir: number;
    role: 'inner' | 'outer' | 'musician' | 'dandiya';
    propL?: THREE.Object3D;
    propR?: THREE.Object3D;
  }

  const dancers: DancerEntry[] = [];
  const count = cfg.palettes.length;

  for (let i = 0; i < count; i++) {
    const v = api.assets.cloneVillager(cfg.palettes[i]);
    const isOuterGarba = cfg.style === 'garba' && i >= Math.ceil(count / 2);
    const ringRadius = isOuterGarba ? cfg.radius + 1.15 : cfg.radius;
    const ringCount = cfg.style === 'garba'
      ? (isOuterGarba ? count - Math.ceil(count / 2) : Math.ceil(count / 2))
      : count;
    const localIdx = isOuterGarba ? i - Math.ceil(count / 2) : i;
    const ang = (localIdx / Math.max(1, ringCount)) * Math.PI * 2;
    v.position.set(Math.cos(ang) * ringRadius, 0, Math.sin(ang) * ringRadius);
    v.rotation.y = -ang - Math.PI / 2;

    let propL: THREE.Object3D | undefined;
    let propR: THREE.Object3D | undefined;

    if ((cfg.style === 'garba' && isOuterGarba) || cfg.style === 'kolattam') {
      // Painted wooden Dandiya Raas / Kolattam sticks
      const stickMat = new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? 0xffd166 : 0xe74c3c,
        roughness: 0.55,
      });
      const stickGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.48, 6);
      propL = new THREE.Mesh(stickGeo, stickMat);
      propL.position.set(-0.34, 1.05, 0.22);
      propL.rotation.x = 0.85;
      v.add(propL);

      propR = new THREE.Mesh(stickGeo, stickMat);
      propR.position.set(0.34, 1.05, 0.22);
      propR.rotation.x = 0.85;
      v.add(propR);
    } else if (cfg.style === 'aarti') {
      // Brass bell / diya / conch shell for Bhajan & Kirtan circle
      const diya = new THREE.Group();
      const plate = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.08, 0.03, 10),
        new THREE.MeshStandardMaterial({ color: 0xe0ac38, metalness: 0.55, roughness: 0.3 }),
      );
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.04, 0.11, 6),
        new THREE.MeshStandardMaterial({ color: 0xffeaa7, emissive: 0xff9f1a, emissiveIntensity: 2.2 }),
      );
      flame.position.y = 0.07;
      diya.add(plate, flame);
      diya.position.set(0.28, 1.02, 0.34);
      v.add(diya);
      propR = diya;
    } else if (cfg.style === 'kite_circle') {
      const firki = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.26, 8),
        new THREE.MeshStandardMaterial({ color: 0xe07a24, roughness: 0.65 }),
      );
      firki.rotation.z = Math.PI / 2;
      firki.position.set(0.28, 1.02, 0.28);
      v.add(firki);
      propR = firki;
    }

    root.add(v);
    dancers.push({
      mesh: v,
      baseAngle: ang,
      ringRadius,
      ringDir: isOuterGarba ? -1 : 1,
      role: isOuterGarba ? 'dandiya' : 'inner',
      propL,
      propR,
    });
  }

  // Add side drummer / singer / musician for Garba, Bhangra, and Bihu
  if (cfg.style === 'garba' || cfg.style === 'bhangra' || cfg.style === 'bihu') {
    const musPos = [
      new THREE.Vector3(cfg.radius + 1.85, 0, -0.7),
      new THREE.Vector3(cfg.radius + 1.85, 0, 0.8),
    ];
    musPos.forEach((mp, idx) => {
      const m = api.assets.cloneVillager(cfg.palettes[idx % cfg.palettes.length]);
      m.position.copy(mp);
      m.rotation.y = -Math.PI / 2;
      if (idx === 0) {
        const drum = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.16, 0.44, 8),
          new THREE.MeshStandardMaterial({ color: 0x8c421c, roughness: 0.65 }),
        );
        drum.rotation.z = Math.PI / 2;
        drum.position.set(0, 0.95, 0.34);
        m.add(drum);
      }
      root.add(m);
      dancers.push({
        mesh: m,
        baseAngle: 0,
        ringRadius: 0,
        ringDir: 1,
        role: 'musician',
      });
    });
  }

  // === JOINABLE CIRCLE RHYTHM MINI-GAME STATE ===
  let rhythmActive = false;
  let joy = 0; // 0..100
  let hits = 0;
  const GOAL_HITS = 6;
  let notes: RhythmNote[] = [];
  let spawnTimer = 0.25;
  let inputCooldown = 0;
  let zoneFlash = 0;
  let joyBoost = 0;
  let trackEl: HTMLElement | null = null;
  let zoneEl: HTMLElement | null = null;
  let joyBarEl: HTMLElement | null = null;
  let feedbackEl: HTMLElement | null = null;
  let learned = false;

  const stopRhythm = (completed: boolean) => {
    rhythmActive = false;
    api.audio.setMusicDucked(false);
    notes.forEach((n) => n.el?.remove());
    notes = [];
    api.ui.hideMinigameHud();
    api.setCameraOverride(null);

    if (completed) {
      joyBoost = 1.0;
      api.setJoyBoost(1.0);
      api.addScore(180);
      api.audio.playSfx('fanfare');
      api.spawnBurst(cfg.center.clone().add(new THREE.Vector3(0, 1.6, 0)), 0xffd166, 24);
      const cheer =
        cfg.style === 'aarti'
          ? 'Peaceful Bhajan Harmony! The riverbank diyas glow brighter! (+180)'
          : `${cfg.circleTitle ?? 'Festival Circle'} Joy 100%! The crowd cheers & lanterns glow brighter! (+180)`;
      api.ui.showToast(cheer, 3.6);
    }
  };

  const attemptClap = () => {
    if (!rhythmActive || inputCooldown > 0) return;
    inputCooldown = 0.14;
    const hitNote = notes.find((n) => !n.hit && n.x >= 11 && n.x <= 35);
    if (hitNote) {
      hitNote.hit = true;
      hitNote.el?.remove();
      hits++;
      zoneFlash = 0.22;
      const isPerfect = hitNote.x >= 17 && hitNote.x <= 29;
      joy = Math.min(100, joy + (isPerfect ? 20 : 14));
      joyBoost = Math.max(joyBoost, joy / 100);
      api.setJoyBoost(joyBoost);

      if (isPerfect) {
        api.audio.playSfx(cfg.style === 'aarti' ? 'feather' : 'dhol_perfect', { volume: 0.75 });
        api.addScore(45);
        api.spawnBurst(cfg.center.clone().add(new THREE.Vector3(0, 1.4, 0)), 0xffd166, 12);
        if (feedbackEl) feedbackEl.textContent = cfg.style === 'aarti' ? 'Serene Bell Chime! (+45)' : 'Perfect Clap! The circle cheers! (+45)';
      } else {
        api.audio.playSfx(cfg.style === 'aarti' ? 'collect' : 'dhol_hit', { volume: 0.7 });
        api.addScore(25);
        if (feedbackEl) feedbackEl.textContent = 'Good Rhythm! (+25)';
      }
      if (joyBarEl) joyBarEl.style.width = `${joy}%`;
      if (hits >= GOAL_HITS || joy >= 100) {
        stopRhythm(true);
      }
    } else {
      api.audio.playSfx('dhol_miss', { volume: 0.45 });
      if (feedbackEl) feedbackEl.textContent = 'Clap when the golden beat enters the glowing zone!';
    }
  };

  const startCircleRhythm = () => {
    rhythmActive = true;
    joy = 0;
    hits = 0;
    notes = [];
    spawnTimer = 0.3;
    inputCooldown = 0;
    api.audio.setMusicDucked(true);

    api.setCameraOverride({
      position: cfg.center.clone().add(new THREE.Vector3(0, 3.6, cfg.radius + 4.8)),
      lookAt: cfg.center.clone().add(new THREE.Vector3(0, 1.1, 0)),
      lerpSpeed: 4.0,
    });

    const title = cfg.circleTitle ?? (cfg.style === 'aarti' ? 'Join the Bhajan & Bell Circle' : 'Join the Festival Circle');
    const btnLabel = cfg.style === 'aarti' ? 'Ring Bell (SPACE / E)' : 'Clap on Beat! (SPACE / E)';

    const container = api.ui.getMinigameHudContainer();
    container.innerHTML = `
      <div style="font-family:'SpectralBold',serif;font-size:18px;color:#ffd166;">${title}</div>
      <div style="display:flex;align-items:center;gap:8px;margin-top:4px;font-size:13px;">
        <span>Joy</span>
        <div class="bar-track" style="flex:1;"><div id="circle-joy-fill" class="bar-fill" style="width:0%;"></div></div>
      </div>
      <div id="dhol-track"><div id="dhol-zone"></div></div>
      <div id="dhol-feedback">Tap or press SPACE / E on the beat!</div>
      <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
        <button id="circle-clap-btn" class="btn btn-primary btn-small" type="button">${btnLabel}</button>
        <button id="circle-exit-btn" class="btn btn-small" type="button">Step Out</button>
      </div>
    `;
    trackEl = container.querySelector('#dhol-track');
    zoneEl = container.querySelector('#dhol-zone');
    joyBarEl = container.querySelector('#circle-joy-fill');
    feedbackEl = container.querySelector('#dhol-feedback');

    container.querySelector('#circle-clap-btn')?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      attemptClap();
    });
    container.querySelector('#circle-exit-btn')?.addEventListener('click', () => {
      stopRhythm(false);
    });
  };

  api.registerInteractable({
    id: cfg.id,
    label: cfg.label,
    position: cfg.center.clone().add(new THREE.Vector3(0, 0.5, 0)),
    radius: cfg.radius + 2.4,
    active: true,
    onInteract: () => {
      if (!learned) {
        api.showDialogue(cfg.dialogue, () => {
          learned = true;
          api.addScore(80);
          api.audio.playSfx('collect');
          api.spawnBurst(cfg.center.clone().add(new THREE.Vector3(0, 1.2, 0)), ringColors[cfg.style], 14);
          api.ui.showToast(cfg.toastMsg, 2.6);
          startCircleRhythm();
        });
      } else {
        startCircleRhythm();
      }
    },
  });

  return {
    group: root,
    update: (elapsed: number, dt = 0.016, input?: InputState) => {
      if (joyBoost > 0 && !rhythmActive) {
        joyBoost = Math.max(0, joyBoost - dt * 0.08);
      }
      if (centerGlowMat) {
        centerGlowMat.emissiveIntensity = 1.2 + joyBoost * 1.4 + Math.sin(elapsed * 4.5) * 0.2;
      }

      const energy = 1 + joyBoost * 0.45;
      dancers.forEach((d, idx) => {
        const phase = elapsed + idx * 1.05;

        if (d.role === 'musician') {
          d.mesh.position.y = Math.abs(Math.sin(elapsed * 5.4 + idx)) * 0.06 * energy;
          d.mesh.rotation.z = Math.sin(elapsed * 5.4 + idx) * 0.06;
          return;
        }

        if (cfg.style === 'garba') {
          // Concentric circles: 3 rhythmic claps + graceful turn around lit Garbo lamp!
          const beatCycle = (elapsed * 1.8 + idx * 0.2) % 4;
          const isTurn = beatCycle > 3.0;
          const ang = d.baseAngle + elapsed * 0.48 * d.ringDir;
          d.mesh.position.set(
            Math.cos(ang) * d.ringRadius,
            Math.abs(Math.sin(elapsed * 4.6 + idx)) * 0.12 * energy,
            Math.sin(ang) * d.ringRadius,
          );
          d.mesh.rotation.y = -ang + (isTurn ? (beatCycle - 3.0) * Math.PI * 2 : Math.sin(elapsed * 3.6) * 0.25);
          if (d.propL && d.propR) {
            const click = Math.sin(elapsed * 5.6 + idx * 0.7) * 0.5;
            d.propL.rotation.z = -0.3 + click;
            d.propR.rotation.z = 0.3 - click;
          }
        } else if (cfg.style === 'kolattam') {
          const ang = d.baseAngle + elapsed * 0.46;
          d.mesh.position.set(
            Math.cos(ang) * d.ringRadius,
            Math.abs(Math.sin(elapsed * 4.4 + idx)) * 0.12 * energy,
            Math.sin(ang) * d.ringRadius,
          );
          d.mesh.rotation.y = -ang + Math.sin(elapsed * 2.2 + idx) * 0.35;
          if (d.propL && d.propR) {
            const clap = Math.sin(elapsed * 5.2 + idx * 0.7) * 0.45;
            d.propL.rotation.z = -0.3 + clap;
            d.propR.rotation.z = 0.3 - clap;
          }
        } else if (cfg.style === 'bhangra') {
          // Men doing energetic Bhangra hops & women doing circular Gidda claps
          const isGidda = idx % 2 === 1;
          if (isGidda) {
            const ang = d.baseAngle + elapsed * 0.36;
            d.mesh.position.set(
              Math.cos(ang) * d.ringRadius,
              Math.abs(Math.sin(elapsed * 5.2 + idx)) * 0.1 * energy,
              Math.sin(ang) * d.ringRadius,
            );
            d.mesh.rotation.y = -ang - Math.PI / 2;
          } else {
            d.mesh.position.y = Math.abs(Math.sin(elapsed * 6.2 + idx * 0.85)) * 0.24 * energy;
            d.mesh.rotation.z = Math.sin(elapsed * 3.1 + idx) * 0.14;
            d.mesh.rotation.y = -d.baseAngle - Math.PI / 2 + Math.sin(elapsed * 2.4 + idx) * 0.4;
          }
        } else if (cfg.style === 'bihu') {
          // Fast hip/waist sway & lively Bihu steps
          const ang = d.baseAngle + Math.sin(elapsed * 0.9) * 0.38;
          d.mesh.position.set(
            Math.cos(ang) * d.ringRadius,
            Math.abs(Math.sin(elapsed * 6.2 + idx * 0.9)) * 0.15 * energy,
            Math.sin(ang) * d.ringRadius,
          );
          d.mesh.rotation.z = Math.sin(elapsed * 6.2 + idx * 0.9) * 0.15;
          d.mesh.rotation.y = -ang - Math.PI / 2;
        } else if (cfg.style === 'kite_circle') {
          d.mesh.position.y = Math.abs(Math.sin(elapsed * 4.2 + idx * 0.8)) * 0.09 * energy;
          d.mesh.rotation.y = -d.baseAngle - Math.PI / 2 + Math.sin(elapsed * 2.0 + idx) * 0.25;
        } else {
          // Peaceful Bhajan & Kirtan circle (NO dancing!)
          d.mesh.position.y = Math.sin(phase * 1.4) * 0.02;
          d.mesh.rotation.y = -d.baseAngle - Math.PI / 2;
          if (d.propR) {
            d.propR.position.x = 0.26 + Math.cos(elapsed * 2.0 + idx) * 0.1;
            d.propR.position.y = 1.04 + Math.sin(elapsed * 2.0 + idx) * 0.1;
          }
        }
      });

      // Circle Rhythm Mini-game tick
      if (rhythmActive) {
        spawnTimer -= dt;
        inputCooldown = Math.max(0, inputCooldown - dt);
        if (zoneFlash > 0) {
          zoneFlash -= dt;
          zoneEl?.classList.toggle('hit-flash', zoneFlash > 0);
        }
        if (spawnTimer <= 0 && trackEl) {
          const noteEl = document.createElement('div');
          noteEl.className = 'dhol-note';
          noteEl.style.left = '100%';
          trackEl.appendChild(noteEl);
          notes.push({ x: 100, hit: false, el: noteEl });
          spawnTimer = cfg.style === 'aarti' ? 1.25 : 0.96;
        }
        for (const n of notes) {
          if (n.hit) continue;
          n.x -= dt * (cfg.style === 'aarti' ? 34 : 42);
          if (n.el) n.el.style.left = `${n.x.toFixed(1)}%`;
          if (n.x < -8) {
            n.hit = true;
            n.el?.remove();
          }
        }
        notes = notes.filter((n) => !n.hit);

        if (input && (input.jumpPressed || input.interactPressed)) {
          attemptClap();
        }
      }
    },
    dispose: () => {
      if (rhythmActive) stopRhythm(false);
    },
  };
}
