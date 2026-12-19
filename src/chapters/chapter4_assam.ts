import * as THREE from 'three';
import type { ChapterAPI, ChapterInstance, InputState } from '../types';
import {
  addFestiveBunting,
  addGround,
  addSolidBox,
  addTree,
  createBonfire,
} from '../systems/worldBuilder';
import {
  createAssamIngredientCollectible,
  createBambooBasketCollectible,
  createGroundHalo,
} from '../systems/collectibles';
import { addCulturalGroup } from '../systems/culturalGroups';
import { attachChapterEnhancements } from '../systems/chapterCrowds';

export function buildChapter4Assam(api: ChapterAPI): ChapterInstance {
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x5c8a47, roughness: 0.94 });
  const bambooMat = new THREE.MeshStandardMaterial({ color: 0xc29b5b, roughness: 0.82 });
  const thatchMat = new THREE.MeshStandardMaterial({ color: 0x9e7d45, roughness: 0.92 });

  addGround(api, 44, 44, groundMat, 0);

  // Traditional Assamese Bamboo Stilt Houses (Chang Ghar)
  const buildStiltHouse = (x: number, z: number) => {
    for (const dx of [-2.4, 2.4]) {
      for (const dz of [-1.8, 1.8]) {
        addSolidBox(api, x + dx, 0.7, z + dz, 0.25, 1.4, 0.25, bambooMat, 'stilt', true);
      }
    }
    addSolidBox(api, x, 2.6, z, 5.8, 2.4, 4.4, bambooMat, 'house', true);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 1.8, 4), thatchMat);
    roof.position.set(x, 4.7, z);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    api.root.add(roof);
  };

  buildStiltHouse(-11, -7);
  buildStiltHouse(11, -7);
  buildStiltHouse(-12, 8); // Elderly villager's quiet cottage

  // Bamboo Groves & Green Surroundings
  const groveMat = new THREE.MeshStandardMaterial({ color: 0x4b8f44, roughness: 0.78 });
  for (let i = 0; i < 20; i++) {
    const bx = 11 + (i % 5) * 1.25;
    const bz = 3 + Math.floor(i / 5) * 1.4;
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.6, 6), groveMat);
    stalk.position.set(bx, 2.3, bz);
    stalk.castShadow = true;
    api.root.add(stalk);
  }
  addTree(api, -15, 0, 'neem', 1.15);
  addTree(api, 15, -1, 'neem', 1.1);

  // Woven Assamese Gamosa Red-and-White Festive Banners
  addFestiveBunting(api, new THREE.Vector3(-7, 3.6, -4), new THREE.Vector3(7, 3.6, -4), [0xffffff, 0xd63031, 0xffffff, 0xd63031]);

  // Tall Thatched Meji Bonfire Structure (supervised community centrepiece)
  const meji = createBonfire(1.5);
  meji.group.position.set(0, 0, -2.5);
  api.root.add(meji.group);
  api.physics.addBox(0, 0.9, -2.5, 2.0, 1.8, 2.0, 'meji');

  // Community Feast Pavilion Table
  addSolidBox(api, 0, 0.45, 3.2, 5.2, 0.9, 1.5, bambooMat, 'feast', true);

  // Rohan & Elderly Villager
  const rohan = api.assets.cloneVillager({ kurta: 0xf5f5f5, vest: 0xd63031, scarf: 0xffffff, hair: 0x181414 });
  rohan.position.set(-2.6, 0, 1.2);
  api.root.add(rohan);

  const elder = api.assets.cloneVillager({ kurta: 0xebe3d5, vest: 0x8c5a3c, scarf: 0xd63031, hair: 0xd8d8dc });
  elder.position.set(-10.5, 0, 11.2);
  api.root.add(elder);

  // === ASSAMESE BIHU FOLK DANCE TROUPE ===
  const bihuGroup = addCulturalGroup(api, {
    id: 'ch4_bihu_group',
    label: 'Join the Circle: Assamese Bihu Dance',
    circleTitle: 'Magh Bihu Folk Dance Circle',
    center: new THREE.Vector3(5.6, 0, 2.6),
    radius: 1.45,
    style: 'bihu',
    palettes: [
      { kurta: 0xf8f3e6, vest: 0xd63031, scarf: 0xffffff, hair: 0x191514 },
      { kurta: 0xf5e6c8, vest: 0xb83b3b, scarf: 0xffd166, hair: 0x191514 },
      { kurta: 0xffffff, vest: 0xd63031, scarf: 0xf6b93b, hair: 0x191514 },
      { kurta: 0xf4e4c1, vest: 0xc0392b, scarf: 0xffffff, hair: 0x191514 },
      { kurta: 0xffffff, vest: 0xd63031, scarf: 0xd63031, hair: 0x191514 },
    ],
    dialogue: [
      {
        speaker: 'Bihu Dancer (Monika)',
        text: 'Namaskar! During Magh Bihu, Assam celebrates the harvest with the joyful Bihu dance — wearing traditional woven Mekhela Sador and red-bordered Gamosa!',
      },
      {
        speaker: 'Bihu Musician (Bikram)',
        text: 'Step into our circle with the buffalo-horn Pepa, bamboo Gogona, and Bihu Dhol — clap on the beat to fill the courtyard with joy!',
      },
    ],
    toastMsg: 'Cultural Note Learned: Assamese Bihu Dance!',
  });

  const enhancements = attachChapterEnhancements(api, 'ch4_assam');

  // Quest State
  let stage: 'talk_rohan' | 'gather' | 'invite_elder' | 'feast' | 'done' = 'talk_rohan';
  let ingredients = 0;
  let basketFound = false;
  let currentTarget: THREE.Vector3 | null = new THREE.Vector3(-2.6, 0.5, 1.2);
  const remainingTargets = new Map<string, THREE.Vector3>();

  const checkGather = () => {
    const done = ingredients + (basketFound ? 1 : 0);
    if (done < 4) {
      api.setObjective(`Gather Magh Bihu feast ingredients (${ingredients}/3) & find the missing woven basket (${basketFound ? 1 : 0}/1).`, 'Feast', done, 4);
      const next = remainingTargets.values().next().value;
      if (next) {
        currentTarget = next.clone();
        api.setObjectiveTarget(currentTarget);
      }
    } else {
      stage = 'invite_elder';
      elderMarker.visible = true;
      currentTarget = new THREE.Vector3(-10.5, 0.5, 11.2);
      api.setObjectiveTarget(currentTarget);
      api.setObjective('Bring the woven basket to the elderly villager at the south-west bamboo cottage and invite them!', 'Feast', 4, 4);
    }
  };

  const spawnGatherables = () => {
    const ingList: Array<{ pos: THREE.Vector3; name: string; type: 'rice' | 'sesame' | 'jaggery' }> = [
      { pos: new THREE.Vector3(7.5, 0.04, -3.5), name: 'Sticky Bora Rice', type: 'rice' },
      { pos: new THREE.Vector3(-7.0, 0.04, -3.5), name: 'Black Sesame (Til)', type: 'sesame' },
      { pos: new THREE.Vector3(2.2, 0.04, -10.5), name: 'Sweet Jaggery (Gur)', type: 'jaggery' },
    ];
    ingList.forEach((item, idx) => {
      const id = `assam_ing_${idx}`;
      const m = createAssamIngredientCollectible(item.type);
      m.position.copy(item.pos);
      api.root.add(m);
      remainingTargets.set(id, item.pos);
      api.registerInteractable({
        id,
        label: `Collect ${item.name}`,
        position: item.pos,
        radius: 2.4,
        active: true,
        marker: m,
        onInteract: () => {
          api.root.remove(m);
          api.removeInteractable(id);
          remainingTargets.delete(id);
          ingredients++;
          api.addScore(100);
          api.audio.playSfx('collect');
          api.spawnBurst(item.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 0x1e847f, 14);
          api.ui.showToast(`Collected ${item.name}!`, 1.8);
          checkGather();
        },
      });
    });

    // Missing Woven Bamboo Basket near bamboo grove
    const bPos = new THREE.Vector3(11.8, 0.04, 5.2);
    const bM = createBambooBasketCollectible();
    bM.position.copy(bPos);
    api.root.add(bM);
    remainingTargets.set('assam_basket', bPos);
    api.registerInteractable({
      id: 'assam_basket',
      label: 'Find Elderly Villager\'s Woven Bamboo Basket',
      position: bPos,
      radius: 2.5,
      active: true,
      marker: bM,
      onInteract: () => {
        api.root.remove(bM);
        api.removeInteractable('assam_basket');
        remainingTargets.delete('assam_basket');
        basketFound = true;
        api.addScore(150);
        api.audio.playSfx('feather');
        api.spawnBurst(bPos.clone().add(new THREE.Vector3(0, 0.5, 0)), 0xffd166, 16);
        api.ui.showToast('Found the missing woven bamboo basket!', 2.2);
        checkGather();
      },
    });

    currentTarget = ingList[0].pos.clone();
    api.setObjectiveTarget(currentTarget);
    checkGather();
  };

  const elderMarker = createGroundHalo(0xffd166, 0.72);
  elderMarker.position.set(-10.5, 0.04, 11.2);
  elderMarker.visible = false;
  api.root.add(elderMarker);

  api.registerInteractable({
    id: 'ch4_elder',
    label: 'Speak with Elderly Villager',
    position: new THREE.Vector3(-10.5, 0.4, 11.2),
    radius: 2.7,
    active: true,
    onInteract: () => {
      if (stage === 'invite_elder') {
        elderMarker.visible = false;
        elder.position.set(2.4, 0, 2.2); // Walks to join the community feast!
        stage = 'feast';
        currentTarget = new THREE.Vector3(0, 0.5, 3.2);
        api.setObjectiveTarget(currentTarget);
        api.showDialogue(
          [
            { speaker: 'Elderly Villager', text: 'You found my old bamboo basket — and came all this way to invite me to the Magh Bihu community feast?' },
            { speaker: 'You', text: 'Of course! It wouldn\'t be a real feast without you. Let\'s walk over to the Meji bonfire together!' },
          ],
          () => {
            api.setObjective('Join everyone at the Community Feast Table to celebrate Magh Bihu!');
            feastInteract.active = true;
            feastMarker.visible = true;
          },
        );
      } else {
        api.showDialogue([{ speaker: 'Elderly Villager', text: 'The smell of roasting pitha fills the winter air... I wonder where my woven basket went.' }]);
      }
    },
  });

  const feastMarker = createGroundHalo(0xffd166, 0.95);
  feastMarker.position.set(0, 0.92, 3.2);
  feastMarker.visible = false;
  api.root.add(feastMarker);

  const feastInteract = api.registerInteractable({
    id: 'ch4_feast',
    label: 'Begin the Magh Bihu Community Feast',
    position: new THREE.Vector3(0, 0.6, 3.2),
    radius: 3.0,
    active: false,
    marker: feastMarker,
    onInteract: () => {
      if (stage !== 'feast') return;
      feastInteract.active = false;
      feastMarker.visible = false;
      stage = 'done';
      api.unlockPatch('togetherness');
      api.addScore(400);
      api.audio.playSfx('fanfare');
      api.spawnBurst(new THREE.Vector3(0, 1.8, -2.5), 0xffae34, 24);
      api.showDialogue(
        [
          { speaker: 'Rohan', text: 'Bihu Mubarak! Pitha, laru, warm tea, and the whole village together around the Meji!' },
          { speaker: 'Elderly Villager', text: 'A harvest is not complete simply because the fields are full. It is complete when everyone has enough to eat.' },
        ],
        () => {
          api.ui.showToast('Togetherness Patch Stitched onto Winter Quilt!', 3.8);
          api.showBaLetter('ch4_assam', () => api.goToInterlude('ch5_prayagraj'));
        },
      );
    },
  });

  api.registerInteractable({
    id: 'ch4_rohan',
    label: 'Talk to Rohan',
    position: new THREE.Vector3(-2.6, 0.4, 1.2),
    radius: 2.6,
    active: true,
    onInteract: () => {
      if (stage === 'talk_rohan') {
        api.showDialogue(
          [
            { speaker: 'Rohan', text: 'Welcome to Assam for Magh Bihu! Everyone is contributing sticky rice, sesame, and jaggery for our community feast.' },
            { speaker: 'Rohan', text: 'I also heard our elderly neighbour at the south-west cottage lost their woven basket and hasn\'t been invited yet. Let\'s gather the ingredients, find the basket, and make sure no one is left out!' },
          ],
          () => {
            stage = 'gather';
            spawnGatherables();
          },
        );
      } else if (stage === 'done') {
        api.goToInterlude('ch5_prayagraj');
      } else {
        api.showDialogue([{ speaker: 'Rohan', text: 'Check near the stilt houses and the bamboo grove on the east side!' }]);
      }
    },
  });

  api.setObjective('Speak with Rohan near the Meji bonfire in Assam.');
  api.setObjectiveTarget(currentTarget);

  return {
    id: 'ch4_assam',
    spawnPos: new THREE.Vector3(0, 0, 10.5),
    spawnYaw: 0,
    bgm: 'assam',
    skyZenith: 0x2c6e7f,
    skyHorizon: 0xf4c892,
    skyGround: 0x4c6e3c,
    fogColor: 0xdccfa8,
    fogDensity: 0.009,
    sunColor: 0xffe8bd,
    sunIntensity: 2.4,
    sunPosition: new THREE.Vector3(18, 26, 16),
    hemiSky: 0xffeac2,
    hemiGround: 0x4b6e3a,
    hemiIntensity: 1.25,
    getObjectivePos: () => currentTarget,
    update: (dt: number, elapsed: number, input: InputState) => {
      meji.update(elapsed);
      bihuGroup.update(elapsed, dt, input);
      enhancements.update(dt, elapsed);
    },
    dispose: () => {
      bihuGroup.dispose?.();
      enhancements.dispose();
    },
  };
}
