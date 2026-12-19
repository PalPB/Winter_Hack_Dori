import * as THREE from 'three';
import { CHAPTER_LIST, PATCHES, type ChapterAPI, type ChapterInstance } from '../types';
import { addGround, addSolidBox } from '../systems/worldBuilder';
import { createGroundHalo } from '../systems/collectibles';

export function buildBaHouseInterlude(api: ChapterAPI): ChapterInstance {
  const floorMat = api.assets.makeTexMaterial(api.assets.textures.cobblestone, 0xd8b892, 0.85, 5, 5);
  const wallMat = api.assets.makeTexMaterial(api.assets.textures.gujaratiPlaster, 0xf4dec0, 0.88, 3, 2);
  const woodMat = api.assets.makeTexMaterial(api.assets.textures.carvedWood, 0x7c4b2d, 0.78, 2, 1);

  addGround(api, 16, 16, floorMat, 0);

  // Cozy Gujarati house walls
  addSolidBox(api, 0, 2.5, -7.2, 15, 5, 0.5, wallMat, 'wall', true);
  addSolidBox(api, -7.2, 2.5, 0, 0.5, 5, 15, wallMat, 'wall', true);
  addSolidBox(api, 7.2, 2.5, 0, 0.5, 5, 15, wallMat, 'wall', true);
  addSolidBox(api, 0, 2.5, 7.2, 15, 5, 0.5, wallMat, 'wall', true);

  // Carved wooden pillars
  for (const [px, pz] of [[-4.5, -3.5], [4.5, -3.5], [-4.5, 3.5], [4.5, 3.5]]) {
    addSolidBox(api, px, 2.2, pz, 0.35, 4.4, 0.35, woodMat, 'pillar', true);
  }

  // Traditional Gujarati wooden swing (Hinchko)
  addSolidBox(api, -4.0, 0.65, 0.5, 1.8, 0.16, 1.0, woodMat, 'prop', true);
  // Warm vintage radio on side shelf
  addSolidBox(api, 5.2, 0.6, -2.5, 1.2, 1.2, 0.7, woodMat, 'prop', true);
  const radio = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.42, 0.32),
    new THREE.MeshStandardMaterial({ color: 0x5c361e, roughness: 0.55 }),
  );
  radio.position.set(5.2, 1.42, -2.5);
  api.root.add(radio);

  // Handmade Winter Quilt displayed on a central wooden frame (shows unlocked patches!)
  addSolidBox(api, -0.2, 0.45, -2.6, 3.8, 0.9, 2.0, woodMat, 'quilt_table', true);
  const quiltBase = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.08, 1.75),
    new THREE.MeshStandardMaterial({ color: 0xf5e6c8, roughness: 0.9 }),
  );
  quiltBase.position.set(-0.2, 0.94, -2.6);
  api.root.add(quiltBase);

  PATCHES.forEach((p, idx) => {
    const unlocked = api.save.patches.includes(p.id);
    const tile = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.04, 0.65),
      new THREE.MeshStandardMaterial({
        color: unlocked ? new THREE.Color(p.color) : new THREE.Color(0x55524c),
        emissive: unlocked ? new THREE.Color(p.color) : new THREE.Color(0x000000),
        emissiveIntensity: unlocked ? 0.35 : 0,
        roughness: 0.78,
      }),
    );
    tile.position.set(-1.45 + idx * 0.64, 0.99, -2.6);
    api.root.add(tile);
  });

  // Ba's wooden Memory Box
  addSolidBox(api, 3.2, 0.42, -2.6, 1.2, 0.84, 0.9, woodMat, 'table', true);
  const memBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.4, 0.52),
    new THREE.MeshStandardMaterial({ color: 0x6b3b22, roughness: 0.5 }),
  );
  memBox.position.set(3.2, 1.04, -2.6);
  api.root.add(memBox);

  // Warm sunlight beams streaming through window
  const sunBeam = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 5.2),
    new THREE.MeshBasicMaterial({ color: 0xffe4a8, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false }),
  );
  sunBeam.position.set(-2.2, 2.2, -5.8);
  sunBeam.rotation.x = 0.45;
  api.root.add(sunBeam);

  // Ba standing beside the winter quilt
  const ba = api.assets.cloneVillager({ kurta: 0x9b2c2c, vest: 0xd98a36, scarf: 0xf6e2a7, hair: 0xd8d8dc });
  ba.position.set(-2.5, 0, -1.6);
  ba.rotation.y = Math.PI * 0.75;
  api.root.add(ba);

  const nextCh = api.save.nextInterludeChapter || 'ch2_punjab';
  const nextMeta = CHAPTER_LIST.find((c) => c.id === nextCh);

  const boxMarker = createGroundHalo(0xffd166, 0.55);
  boxMarker.position.set(3.2, 0.85, -2.6);
  api.root.add(boxMarker);

  api.registerInteractable({
    id: 'interlude_ba',
    label: 'Talk to Ba',
    position: new THREE.Vector3(-2.5, 0.2, -1.6),
    radius: 2.5,
    active: true,
    onInteract: () => {
      if (nextCh === 'ch2_punjab') {
        api.showDialogue([
          { speaker: 'Ba', text: `Look at our winter quilt — ${api.save.patches.length} of 5 patches stitched so far! Every memory keeps us warm.` },
          { speaker: 'Ba', text: 'Inside the Memory Box sits a scrap of bright Phulkari embroidery from a Punjabi village on Lohri evening.' },
          { speaker: 'Ba', text: 'Around the Lohri bonfire, families still sing of Dulla Bhatti — a folk hero remembered not for fighting, but for his courage and generosity in standing up to protect vulnerable daughters.' },
          { speaker: 'Ba', text: 'Open the wooden Memory Box whenever you are ready to step into Punjab\'s warmth of Lohri.' },
        ]);
      } else {
        api.showDialogue([
          { speaker: 'Ba', text: `Look at our winter quilt — ${api.save.patches.length} of 5 patches stitched so far! Every memory keeps us warm.` },
          { speaker: 'Ba', text: `Open the wooden Memory Box whenever you are ready to visit ${nextMeta?.title ?? 'the next winter festival'}.` },
        ]);
      }
    },
  });

  api.registerInteractable({
    id: 'interlude_quilt',
    label: 'Inspect Winter Quilt',
    position: new THREE.Vector3(-0.2, 0.8, -2.6),
    radius: 2.6,
    active: true,
    onInteract: () => {
      api.audio.playSfx('ui_click');
      api.ui.openQuilt();
    },
  });

  api.registerInteractable({
    id: 'interlude_membox',
    label: `Open Memory Box (${nextMeta?.region ?? 'Next Chapter'})`,
    position: new THREE.Vector3(3.2, 0.8, -2.6),
    radius: 2.6,
    active: true,
    marker: boxMarker,
    onInteract: () => {
      api.audio.playSfx('fanfare');
      if (nextCh === 'ch2_punjab') {
        api.showDialogue(
          [
            { speaker: 'Ba', text: 'Ah, this embroidered Phulkari cloth smells faintly of woodsmoke, roasted peanuts, and golden mustard fields...' },
            { speaker: 'Ba', text: 'Close your eyes, beta. Hear the Punjabi dhol calling the village together for Lohri.' },
          ],
          () => api.goToChapter('ch2_punjab'),
        );
      } else {
        api.goToChapter(nextCh);
      }
    },
  });

  api.setObjective(`Ba's House: Inspect the Winter Quilt or open the Memory Box for ${nextMeta?.title ?? 'the next chapter'}.`);
  api.setObjectiveTarget(new THREE.Vector3(3.2, 0.8, -2.6));

  return {
    id: 'ba_house',
    spawnPos: new THREE.Vector3(0, 0, 2.2),
    spawnYaw: 0,
    bgm: 'ba_house',
    skyZenith: 0x3b6ea5,
    skyHorizon: 0xf4c488,
    skyGround: 0x7c5840,
    fogColor: 0xead2b2,
    fogDensity: 0.012,
    sunColor: 0xffe6b8,
    sunIntensity: 2.2,
    sunPosition: new THREE.Vector3(-8, 18, -12),
    hemiSky: 0xffe8c4,
    hemiGround: 0x8a6448,
    hemiIntensity: 1.45,
    getObjectivePos: () => new THREE.Vector3(3.2, 0.8, -2.6),
    update: (_dt, elapsed) => {
      boxMarker.rotation.y = elapsed * 1.4;
    },
  };
}
