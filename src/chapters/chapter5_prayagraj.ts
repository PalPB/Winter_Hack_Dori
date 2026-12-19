import * as THREE from 'three';
import type { ChapterAPI, ChapterInstance, InputState } from '../types';
import { addGround, addSolidBox } from '../systems/worldBuilder';
import {
  createBrassKalashCollectible,
  createCampBroomCollectible,
  createGroundHalo,
  createKitchenThaliProp,
} from '../systems/collectibles';
import { addCulturalGroup } from '../systems/culturalGroups';
import { attachChapterEnhancements } from '../systems/chapterCrowds';

export function buildChapter5Prayagraj(api: ChapterAPI): ChapterInstance {
  const sandMat = api.assets.makeTexMaterial(api.assets.textures.cobblestone, 0xeadac0, 0.95, 10, 10);
  addGround(api, 44, 44, sandMat, 0);

  // Shimmering Triveni Sangam River along the North Edge
  const riverMat = new THREE.MeshStandardMaterial({
    color: 0x2f7ea1,
    roughness: 0.18,
    metalness: 0.35,
    emissive: 0x163d52,
    emissiveIntensity: 0.3,
  });
  const river = new THREE.Mesh(new THREE.PlaneGeometry(54, 16), riverMat);
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, 0.04, -15.5);
  api.root.add(river);
  // Keep player safely on the riverbank
  api.physics.minZ = -7.2;

  // Orderly White & Saffron Pilgrim Tents (Kalpvas Camp)
  const tentMat = new THREE.MeshStandardMaterial({ color: 0xf7efe1, roughness: 0.85 });
  const saffronMat = new THREE.MeshStandardMaterial({ color: 0xe07a24, roughness: 0.8 });
  const buildTent = (x: number, z: number, accent = false) => {
    addSolidBox(api, x, 1.0, z, 3.8, 2.0, 3.4, accent ? saffronMat : tentMat, 'tent', true);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.8, 1.4, 4), accent ? tentMat : saffronMat);
    roof.position.set(x, 2.7, z);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    api.root.add(roof);
  };

  buildTent(-11, -3, false);
  buildTent(-11, 5, true);
  buildTent(11, -3, true);
  buildTent(11, 5, false);

  // Warm glowing earthen Diyas (lamps) lining the peaceful riverbank
  const diyaMat = new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xff9f1a, emissiveIntensity: 1.8 });
  for (let i = -4; i <= 4; i++) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), diyaMat);
    lamp.position.set(i * 3.2, 0.22, -7.4);
    api.root.add(lamp);
  }

  // Community Kitchen (Bhandara) Table
  const woodMat = api.assets.makeTexMaterial(api.assets.textures.carvedWood, 0x8b5a34, 0.8, 2, 1);
  addSolidBox(api, 0, 0.45, 3.2, 4.6, 0.9, 1.4, woodMat, 'kitchen', true);

  // Elder Kalpvasi & Lost Elderly Pilgrim
  const kalpvasi = api.assets.cloneVillager({ kurta: 0xe07a24, vest: 0xf5e6c8, scarf: 0xffd166, hair: 0xe0e0e4 });
  kalpvasi.position.set(-2.5, 0, -2.5);
  api.root.add(kalpvasi);

  const lostPilgrim = api.assets.cloneVillager({ kurta: 0xf5f0e6, vest: 0xd49a2a, scarf: 0xe07a24, hair: 0xd8d8dc });
  lostPilgrim.position.set(7.5, 0, 8.2);
  api.root.add(lostPilgrim);

  // === PEACEFUL RIVERBANK BHAJAN, KIRTAN & AARTI CIRCLE (NO DANCING) ===
  const aartiGroup = addCulturalGroup(api, {
    id: 'ch5_aarti_group',
    label: 'Join the Bhajan & Bell Circle (Sangam Aarti)',
    circleTitle: 'Sangam Bhajan & Temple Bell Circle',
    center: new THREE.Vector3(-5.5, 0, -5.4),
    radius: 1.45,
    style: 'aarti',
    palettes: [
      { kurta: 0xf0932b, vest: 0xf5e6c8, scarf: 0xffd166, hair: 0x221d1a },
      { kurta: 0xf7efe1, vest: 0xe07a24, scarf: 0xf6b93b, hair: 0xd8d8dc },
      { kurta: 0xd98a36, vest: 0xf5e6c8, scarf: 0xe07a24, hair: 0x1c1816 },
      { kurta: 0xf5e6c8, vest: 0xd49a2a, scarf: 0xffd166, hair: 0xd8d8dc },
      { kurta: 0xf7efe1, vest: 0xd49a2a, scarf: 0xe07a24, hair: 0x221d1a },
    ],
    dialogue: [
      {
        speaker: 'Pilgrim Devotee (Shanti Devi)',
        text: 'At dawn and dusk during Magh Mela, we do not dance — instead we gather quietly in bhajan and kirtan circles along the Triveni Sangam, ringing brass bells and sounding conch shells.',
      },
      {
        speaker: 'Pilgrim Devotee (Raghav)',
        text: 'Join our peaceful circle and ring the brass bell gently on the beat as the river diyas drift by.',
      },
    ],
    toastMsg: 'Cultural Note Learned: Sangam Bhajan & Kirtan!',
  });

  const enhancements = attachChapterEnhancements(api, 'ch5_prayagraj');

  let stage: 'talk_elder' | 'tasks' | 'return_elder' | 'done' = 'talk_elder';
  let tasksDone = 0;
  const TOTAL_TASKS = 4; // Cleanliness + Missing Water Kalash + Guide Pilgrim + Serve Food
  let currentTarget: THREE.Vector3 | null = new THREE.Vector3(-2.5, 0.5, -2.5);
  const remainingTargets = new Map<string, THREE.Vector3>();

  const checkTasks = () => {
    if (tasksDone < TOTAL_TASKS) {
      api.setObjective('A Day with the Kalpvasis: Tidy camp, find brass water vessel, guide pilgrim & serve at community kitchen.', 'Seva', tasksDone, TOTAL_TASKS);
      const next = remainingTargets.values().next().value;
      if (next) {
        currentTarget = next.clone();
        api.setObjectiveTarget(currentTarget);
      }
    } else {
      stage = 'return_elder';
      currentTarget = new THREE.Vector3(-2.5, 0.5, -2.5);
      api.setObjectiveTarget(currentTarget);
      api.setObjective('Return to the Elder Kalpvasi beside the Triveni Sangam riverbank.', 'Seva', TOTAL_TASKS, TOTAL_TASKS);
    }
  };

  const spawnTasks = () => {
    const items: Array<{
      id: string;
      pos: THREE.Vector3;
      label: string;
      toast: string;
      mesh: THREE.Group;
    }> = [
      {
        id: 'pr_clean',
        pos: new THREE.Vector3(-7.2, 0.04, 1.0),
        label: 'Tidy Camp & Keep Riverbank Clean',
        toast: 'Camp area tidied and sparkling clean!',
        mesh: createCampBroomCollectible(),
      },
      {
        id: 'pr_kalash',
        pos: new THREE.Vector3(7.2, 0.04, -4.5),
        label: 'Find Missing Brass Water Vessel (Kalash)',
        toast: 'Found the gleaming brass water vessel (Kalash)!',
        mesh: createBrassKalashCollectible(),
      },
      {
        id: 'pr_pilgrim',
        pos: new THREE.Vector3(7.5, 0.04, 8.2),
        label: 'Guide Elderly Pilgrim to Saffron Tent',
        toast: 'Guided the elderly pilgrim safely to their tent!',
        mesh: createGroundHalo(0xffd166, 0.72),
      },
      {
        id: 'pr_kitchen',
        pos: new THREE.Vector3(0, 0.92, 3.2),
        label: 'Serve Warm Meals at Community Kitchen',
        toast: 'Served warm meals with quiet care!',
        mesh: createKitchenThaliProp(),
      },
    ];
    items.forEach((it) => {
      it.mesh.position.copy(it.pos);
      api.root.add(it.mesh);
      remainingTargets.set(it.id, it.pos);
      api.registerInteractable({
        id: it.id,
        label: it.label,
        position: it.pos,
        radius: 2.7,
        active: true,
        marker: it.mesh,
        onInteract: () => {
          api.root.remove(it.mesh);
          api.removeInteractable(it.id);
          remainingTargets.delete(it.id);
          if (it.id === 'pr_pilgrim') {
            lostPilgrim.position.set(-8.2, 0, 5.0);
          }
          tasksDone++;
          api.addScore(110);
          api.audio.playSfx('collect');
          api.spawnBurst(it.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 0xffd166, 14);
          api.ui.showToast(it.toast, 2.2);
          checkTasks();
        },
      });
    });
    currentTarget = items[0].pos.clone();
    api.setObjectiveTarget(currentTarget);
    checkTasks();
  };

  api.registerInteractable({
    id: 'ch5_kalpvasi',
    label: 'Talk to Elder Kalpvasi',
    position: new THREE.Vector3(-2.5, 0.4, -2.5),
    radius: 2.7,
    active: true,
    onInteract: () => {
      if (stage === 'talk_elder') {
        api.showDialogue(
          [
            { speaker: 'Elder Kalpvasi', text: 'Peace be with you by the Triveni Sangam. During Magh Mela, Kalpvasis live simply in temporary camps with patience and care for others.' },
            { speaker: 'Elder Kalpvasi', text: 'Would you join our morning seva? Help tidy the camp, find a misplaced brass water vessel, guide a pilgrim to their tent, and serve at the community kitchen.' },
          ],
          () => {
            stage = 'tasks';
            spawnTasks();
          },
        );
      } else if (stage === 'return_elder') {
        stage = 'done';
        api.unlockPatch('discipline');
        api.addScore(400);
        api.audio.playSfx('fanfare');
        api.showDialogue(
          [
            { speaker: 'Elder Kalpvasi', text: 'Look how calm the riverbank feels when every small duty is done with mindfulness.' },
            { speaker: 'Elder Kalpvasi', text: 'Discipline is not about giving up everything. It is about understanding what truly matters and learning to control what does not.' },
          ],
          () => {
            api.ui.showToast('Discipline Patch Stitched! All 5 Quilt Patches Complete!', 4.0);
            api.showBaLetter('ch5_prayagraj', () => api.goToInterlude('ch6_finale'));
          },
        );
      } else if (stage === 'done') {
        api.goToInterlude('ch6_finale');
      } else {
        api.showDialogue([{ speaker: 'Elder Kalpvasi', text: 'Take your time — calm focus turns every small task into service.' }]);
      }
    },
  });

  api.setObjective('Speak with the Elder Kalpvasi beside the misty riverbank.');
  api.setObjectiveTarget(currentTarget);

  return {
    id: 'ch5_prayagraj',
    spawnPos: new THREE.Vector3(0, 0, 9.5),
    spawnYaw: 0,
    bgm: 'prayagraj',
    skyZenith: 0x5c7ea3,
    skyHorizon: 0xf4dcc2,
    skyGround: 0xb8a38c,
    fogColor: 0xe6d6c3,
    fogDensity: 0.018, // Peaceful winter morning mist
    sunColor: 0xffe4b8,
    sunIntensity: 2.1,
    sunPosition: new THREE.Vector3(16, 16, -24),
    hemiSky: 0xf6e6d4,
    hemiGround: 0x8a7968,
    hemiIntensity: 1.35,
    getObjectivePos: () => currentTarget,
    update: (dt: number, elapsed: number, input: InputState) => {
      aartiGroup.update(elapsed, dt, input);
      enhancements.update(dt, elapsed);
      riverMat.emissiveIntensity = 0.28 + Math.sin(elapsed * 1.6) * 0.08;
    },
    dispose: () => {
      aartiGroup.dispose?.();
      enhancements.dispose();
    },
  };
}
