import * as THREE from 'three';
import type { ChapterAPI, ChapterInstance, InputState } from '../types';
import { addGround, addSolidBox, addTree } from '../systems/worldBuilder';
import {
  createGarlandTrayProp,
  createGroundHalo,
  createKolamFlourBowlProp,
  createRiceBasketCollectible,
  createSluiceLeverProp,
  createSugarcaneBundleCollectible,
} from '../systems/collectibles';
import { addCulturalGroup } from '../systems/culturalGroups';
import { attachChapterEnhancements } from '../systems/chapterCrowds';

function createKolamCanvasTexture(completed: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Warm terracotta-earthen courtyard base
  ctx.fillStyle = '#8b5a3c';
  ctx.beginPath();
  ctx.arc(256, 256, 250, 0, Math.PI * 2);
  ctx.fill();

  // Outer traditional border ring
  ctx.strokeStyle = completed ? '#ffd166' : 'rgba(255,248,220,0.28)';
  ctx.lineWidth = completed ? 10 : 5;
  ctx.beginPath();
  ctx.arc(256, 256, 232, 0, Math.PI * 2);
  ctx.stroke();

  if (completed) {
    // Intricate glowing white rice-flour lotus petals & diamond loops
    ctx.strokeStyle = '#fffdf5';
    ctx.lineWidth = 10;
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      ctx.save();
      ctx.translate(256, 256);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, -40);
      ctx.quadraticCurveTo(64, -120, 0, -205);
      ctx.quadraticCurveTo(-64, -120, 0, -40);
      ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(256, 256, 118, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 3x3 Rice-flour pulli (dots)
  const pts = [136, 256, 376];
  for (const x of pts) {
    for (const y of pts) {
      ctx.fillStyle = completed ? '#fffdf5' : 'rgba(255,253,245,0.65)';
      ctx.beginPath();
      ctx.arc(x, y, completed ? 11 : 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildChapter3TamilNadu(api: ChapterAPI): ChapterInstance {
  const groundMat = api.assets.makeTexMaterial(api.assets.textures.cobblestone, 0xead8be, 0.92, 10, 10);
  const wallMat = api.assets.makeTexMaterial(api.assets.textures.gujaratiPlaster, 0xf8eedc, 0.88, 3, 2);
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xb84a2c, roughness: 0.78 });

  addGround(api, 44, 44, groundMat, 0);

  // Traditional South Indian courtyard houses with sloped terracotta tiled roofs
  for (const [hx, hz] of [[-11, -7], [11, -7]]) {
    addSolidBox(api, hx, 1.9, hz, 8, 3.8, 7, wallMat, 'house', true);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(6.2, 2.2, 4), roofMat);
    roof.position.set(hx, 4.9, hz);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    api.root.add(roof);
  }

  // Tall swaying Coconut Palms
  addTree(api, -14, 5, 'palm', 1.15);
  addTree(api, 14, 4, 'palm', 1.2);
  addTree(api, -8, -15, 'palm', 1.1);
  addTree(api, 9, -15, 'palm', 1.15);

  // Lush Green Rice Paddy & Sugarcane Plots
  const paddyMat = new THREE.MeshStandardMaterial({ color: 0x4ca64c, roughness: 0.85 });
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x38a3c7, roughness: 0.22, metalness: 0.15 });
  const dryChannelMat = new THREE.MeshStandardMaterial({ color: 0x9c8266, roughness: 0.92 });

  const paddy1 = new THREE.Mesh(new THREE.BoxGeometry(9, 0.18, 7), paddyMat);
  paddy1.position.set(-10, 0.09, 6.5);
  paddy1.receiveShadow = true;
  api.root.add(paddy1);

  const channelMesh = new THREE.Mesh(new THREE.BoxGeometry(10, 0.14, 1.2), dryChannelMat);
  channelMesh.position.set(0, 0.07, 6.5);
  api.root.add(channelMesh);

  // Courtyard Kolam Floor Circle with traditional rice-flour texture
  const kolamTexInitial = createKolamCanvasTexture(false);
  const kolamTexDone = createKolamCanvasTexture(true);
  const kolamMat = new THREE.MeshStandardMaterial({
    map: kolamTexInitial,
    emissive: 0xffd166,
    emissiveIntensity: 0.08,
    roughness: 0.88,
  });
  const kolamDisc = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 0.04, 28), kolamMat);
  kolamDisc.position.set(0, 0.03, 0.5);
  kolamDisc.receiveShadow = true;
  api.root.add(kolamDisc);

  // Traditional Clay Pongal Cooking Pot on Earthen Hearth
  const potGroup = new THREE.Group();
  potGroup.position.set(0, 0, -4.5);
  const hearth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.85, 0.45, 10),
    new THREE.MeshStandardMaterial({ color: 0x7c4a32, roughness: 0.9 }),
  );
  hearth.position.y = 0.22;
  potGroup.add(hearth);
  const pot = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 14, 10),
    new THREE.MeshStandardMaterial({ color: 0xb8522e, roughness: 0.72 }),
  );
  pot.position.y = 0.85;
  potGroup.add(pot);
  const froth = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 12, 8),
    new THREE.MeshStandardMaterial({ color: 0xfff8e7, emissive: 0xffeaa7, emissiveIntensity: 0.45 }),
  );
  froth.position.y = 1.22;
  froth.scale.setScalar(0.01);
  potGroup.add(froth);
  api.root.add(potGroup);

  // Decorated Bullock / Cattle (Mattu Pongal)
  const bullock = new THREE.Group();
  bullock.position.set(7.5, 0, 4.5);
  const cowMat = new THREE.MeshStandardMaterial({ color: 0xebe3d5, roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.95, 1.85), cowMat);
  body.position.y = 1.05;
  body.castShadow = true;
  bullock.add(body);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.6, 0.72), cowMat);
  head.position.set(0, 1.25, 1.15);
  bullock.add(head);
  const garland = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.08, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xf0932b }),
  );
  garland.position.set(0, 1.15, 0.8);
  garland.visible = false;
  bullock.add(garland);
  api.root.add(bullock);
  api.physics.addBox(7.5, 0.8, 4.5, 1.4, 1.6, 2.2, 'cattle');

  // Kavya
  const kavya = api.assets.cloneVillager({ kurta: 0x27ae60, vest: 0xf6b93b, scarf: 0xe74c3c, hair: 0x191514 });
  kavya.position.set(-2.5, 0, -2.5);
  api.root.add(kavya);

  // === TAMIL KOLATTAM & KUMMI FOLK DANCE GROUP ===
  const kolattamGroup = addCulturalGroup(api, {
    id: 'ch3_kolattam_group',
    label: 'Join the Circle: Tamil Kummi & Kolattam',
    circleTitle: 'Pongal Kummi & Kolattam Circle',
    center: new THREE.Vector3(6.8, 0, -1.8),
    radius: 1.45,
    style: 'kolattam',
    palettes: [
      { kurta: 0x27ae60, vest: 0xf6b93b, scarf: 0xc44536, hair: 0x191514 },
      { kurta: 0xc44536, vest: 0xffd166, scarf: 0x27ae60, hair: 0x191514 },
      { kurta: 0xf6b93b, vest: 0x8e44ad, scarf: 0xfff5d6, hair: 0x191514 },
      { kurta: 0x1e847f, vest: 0xf0932b, scarf: 0xffd166, hair: 0x191514 },
      { kurta: 0xe84393, vest: 0xffd166, scarf: 0x2ecc71, hair: 0x191514 },
    ],
    dialogue: [
      {
        speaker: 'Kolattam Dancer (Meenakshi)',
        text: 'Vanakkam! In Tamil Nadu, women celebrate the Pongal harvest with Kolattam and Kummi — joyful circular folk dances with painted sticks and crisp rhythmic claps!',
      },
      {
        speaker: 'Kummi Dancer (Anitha)',
        text: 'Step into our circle and clap along with us in gratitude to the Sun and the fertile earth!',
      },
    ],
    toastMsg: 'Cultural Note Learned: Tamil Kolattam & Kummi!',
  });

  const enhancements = attachChapterEnhancements(api, 'ch3_tamilnadu');

  // Quest State
  let stage: 'talk_kavya' | 'tasks' | 'boil_pongal' | 'done' = 'talk_kavya';
  let tasksDone = 0;
  const TOTAL_TASKS = 5; // 2 harvest crops + 1 irrigation gate + 1 kolam + 1 bullock care
  let boilingAnim = 0;
  let currentTarget: THREE.Vector3 | null = new THREE.Vector3(-2.5, 0.5, -2.5);
  const remainingTargets = new Map<string, THREE.Vector3>();

  const checkTasks = () => {
    if (tasksDone < TOTAL_TASKS) {
      api.setObjective(
        'Complete Pongal preparations: Harvest sugarcane & rice, open irrigation gate, draw Kolam & care for the bullock.',
        'Tasks',
        tasksDone,
        TOTAL_TASKS,
      );
      const next = remainingTargets.values().next().value;
      if (next) {
        currentTarget = next.clone();
        api.setObjectiveTarget(currentTarget);
      }
    } else {
      stage = 'boil_pongal';
      potInteract.active = true;
      potMarker.visible = true;
      currentTarget = new THREE.Vector3(0, 0.8, -4.5);
      api.setObjectiveTarget(currentTarget);
      api.setObjective('All preparations ready! Cook the traditional Pongal pot in the courtyard!', 'Tasks', TOTAL_TASKS, TOTAL_TASKS);
    }
  };

  const spawnTasks = () => {
    // 1. Harvest Sugarcane Bundle (real 3D sugarcane bundle!)
    const canePos = new THREE.Vector3(-8.5, 0.18, 4.2);
    const caneProp = createSugarcaneBundleCollectible();
    caneProp.position.copy(canePos);
    api.root.add(caneProp);
    remainingTargets.set('tn_crop_0', canePos);
    api.registerInteractable({
      id: 'tn_crop_0',
      label: 'Harvest Sugarcane Bundle',
      position: canePos,
      radius: 2.5,
      active: true,
      marker: caneProp,
      onInteract: () => {
        api.root.remove(caneProp);
        api.removeInteractable('tn_crop_0');
        remainingTargets.delete('tn_crop_0');
        tasksDone++;
        api.addScore(100);
        api.audio.playSfx('collect');
        api.spawnBurst(canePos.clone().add(new THREE.Vector3(0, 0.6, 0)), 0x2ecc71, 14);
        api.ui.showToast('Sweet Sugarcane Harvested!', 1.8);
        checkTasks();
      },
    });

    // 2. Fresh Rice Grains Basket (real 3D woven rice basket!)
    const ricePos = new THREE.Vector3(-11.5, 0.18, 8.2);
    const riceProp = createRiceBasketCollectible();
    riceProp.position.copy(ricePos);
    api.root.add(riceProp);
    remainingTargets.set('tn_crop_1', ricePos);
    api.registerInteractable({
      id: 'tn_crop_1',
      label: 'Collect Fresh Harvest Rice Basket',
      position: ricePos,
      radius: 2.5,
      active: true,
      marker: riceProp,
      onInteract: () => {
        api.root.remove(riceProp);
        api.removeInteractable('tn_crop_1');
        remainingTargets.delete('tn_crop_1');
        tasksDone++;
        api.addScore(100);
        api.audio.playSfx('collect');
        api.spawnBurst(ricePos.clone().add(new THREE.Vector3(0, 0.5, 0)), 0xf6b93b, 14);
        api.ui.showToast('Fresh Harvest Rice Collected!', 1.8);
        checkTasks();
      },
    });

    // 3. Irrigation Sluice Gate (real 3D wooden sluice lever!)
    const irrPos = new THREE.Vector3(2.5, 0.08, 6.5);
    const irrProp = createSluiceLeverProp();
    irrProp.position.copy(irrPos);
    api.root.add(irrProp);
    remainingTargets.set('tn_irrigation', irrPos);
    api.registerInteractable({
      id: 'tn_irrigation',
      label: 'Open Irrigation Channel Sluice',
      position: irrPos,
      radius: 2.5,
      active: true,
      marker: irrProp,
      onInteract: () => {
        api.root.remove(irrProp);
        api.removeInteractable('tn_irrigation');
        remainingTargets.delete('tn_irrigation');
        channelMesh.material = waterMat;
        tasksDone++;
        api.addScore(120);
        api.audio.playSfx('collect');
        api.spawnBurst(irrPos.clone().add(new THREE.Vector3(0, 0.5, 0)), 0x38a3c7, 16);
        api.ui.showToast('Water flows smoothly into the paddy field!', 2.2);
        checkTasks();
      },
    });

    // 4. Kolam Pattern Mini-Game (real 3D brass bowl of white rice flour!)
    const kolPos = new THREE.Vector3(0, 0.06, 0.5);
    const kolProp = createKolamFlourBowlProp();
    kolProp.position.set(1.65, 0.04, 1.55);
    api.root.add(kolProp);
    remainingTargets.set('tn_kolam', kolPos);
    api.registerInteractable({
      id: 'tn_kolam',
      label: 'Draw Traditional Pongal Kolam',
      position: kolPos,
      radius: 2.8,
      active: true,
      marker: kolProp,
      onInteract: () => {
        api.ui.openKolamMinigame(
          () => {
            api.root.remove(kolProp);
            api.removeInteractable('tn_kolam');
            remainingTargets.delete('tn_kolam');
            kolamMat.map = kolamTexDone;
            kolamMat.emissiveIntensity = 0.42;
            kolamMat.needsUpdate = true;
            tasksDone++;
            api.addScore(150);
            api.audio.playSfx('feather');
            api.spawnBurst(kolPos.clone().add(new THREE.Vector3(0, 0.4, 0)), 0xffd166, 18);
            api.ui.showToast('Beautiful Pongal Kolam Complete!', 2.4);
            checkTasks();
          },
          () => api.audio.playSfx('ui_click'),
        );
      },
    });

    // 5. Mattu Pongal Bullock Care (real 3D marigold garland tray!)
    const cowPos = new THREE.Vector3(6.2, 0.05, 4.5);
    const cowProp = createGarlandTrayProp();
    cowProp.position.copy(cowPos);
    api.root.add(cowProp);
    remainingTargets.set('tn_cattle', cowPos);
    api.registerInteractable({
      id: 'tn_cattle',
      label: 'Decorate & Feed Bullock (Mattu Pongal)',
      position: cowPos,
      radius: 2.8,
      active: true,
      marker: cowProp,
      onInteract: () => {
        api.root.remove(cowProp);
        api.removeInteractable('tn_cattle');
        remainingTargets.delete('tn_cattle');
        garland.visible = true;
        tasksDone++;
        api.addScore(120);
        api.audio.playSfx('collect');
        api.spawnBurst(new THREE.Vector3(7.5, 1.4, 4.5), 0xf0932b, 14);
        api.ui.showToast('Bullock honoured with marigold garland & sweet sugarcane!', 2.2);
        checkTasks();
      },
    });

    currentTarget = kolPos.clone();
    api.setObjectiveTarget(currentTarget);
    checkTasks();
  };

  const potMarker = createGroundHalo(0xffd166, 1.05);
  potMarker.position.set(0, 0.05, -4.5);
  potMarker.visible = false;
  api.root.add(potMarker);

  const potInteract = api.registerInteractable({
    id: 'tn_pot',
    label: 'Boil Traditional Pongal Pot',
    position: new THREE.Vector3(0, 0.8, -4.5),
    radius: 2.7,
    active: false,
    marker: potMarker,
    onInteract: () => {
      if (stage !== 'boil_pongal') return;
      potInteract.active = false;
      potMarker.visible = false;
      boilingAnim = 1.0;
      api.audio.playSfx('fanfare');
      api.spawnBurst(new THREE.Vector3(0, 1.5, -4.5), 0xfff8e7, 22);
      stage = 'done';
      api.unlockPatch('gratitude');
      api.addScore(400);
      api.showDialogue(
        [
          { speaker: 'Kavya', text: 'Pongalo Pongal! Look at the sweet rice milk boiling over — a wish for abundance and gratitude!' },
          { speaker: 'Kavya\'s Grandfather', text: 'When you eat a meal, remember that someone has worked in the fields, someone has cared for the soil and someone has brought that food to your plate.' },
        ],
        () => {
          api.ui.showToast('Gratitude Patch Stitched onto Winter Quilt!', 3.8);
          api.showBaLetter('ch3_tamilnadu', () => api.goToInterlude('ch4_assam'));
        },
      );
    },
  });

  api.registerInteractable({
    id: 'ch3_kavya',
    label: 'Talk to Kavya',
    position: new THREE.Vector3(-2.5, 0.4, -2.5),
    radius: 2.6,
    active: true,
    onInteract: () => {
      if (stage === 'talk_kavya') {
        api.showDialogue(
          [
            { speaker: 'Kavya', text: 'Vanakkam! Welcome to Tamil Nadu for Pongal — our harvest festival of gratitude to the Sun, the earth, farmers, and cattle!' },
            { speaker: 'Kavya', text: 'Help us gather sugarcane & rice, open the field irrigation sluice, draw the courtyard Kolam, and garland our gentle bullock before we boil the Pongal pot!' },
          ],
          () => {
            stage = 'tasks';
            spawnTasks();
          },
        );
      } else if (stage === 'done') {
        api.goToInterlude('ch4_assam');
      } else {
        api.showDialogue([{ speaker: 'Kavya', text: 'Everything is right here in our sunny courtyard and fields!' }]);
      }
    },
  });

  api.setObjective('Speak with Kavya in the Tamil Nadu village courtyard.');
  api.setObjectiveTarget(currentTarget);

  return {
    id: 'ch3_tamilnadu',
    spawnPos: new THREE.Vector3(0, 0, 10.5),
    spawnYaw: 0,
    bgm: 'tamilnadu',
    skyZenith: 0x2b85d3,
    skyHorizon: 0xf7e1a8,
    skyGround: 0x8a9c5c,
    fogColor: 0xede0c2,
    fogDensity: 0.007,
    sunColor: 0xfff4d6,
    sunIntensity: 2.7,
    sunPosition: new THREE.Vector3(20, 36, 14),
    hemiSky: 0xfff2cc,
    hemiGround: 0x6b7c48,
    hemiIntensity: 1.3,
    getObjectivePos: () => currentTarget,

    update: (dt: number, elapsed: number, input: InputState) => {
      kolattamGroup.update(elapsed, dt, input);
      enhancements.update(dt, elapsed);
      if (boilingAnim > 0) {
        boilingAnim = Math.min(2.5, boilingAnim + dt * 1.2);
        const s = Math.min(1.15, boilingAnim * 0.7) + Math.sin(elapsed * 8) * 0.08;
        froth.scale.setScalar(s);
      }
    },
    dispose: () => {
      kolattamGroup.dispose?.();
      enhancements.dispose();
    },
  };
}
