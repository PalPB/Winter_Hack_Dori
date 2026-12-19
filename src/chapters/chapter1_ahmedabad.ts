import * as THREE from 'three';
import type { ChapterAPI, ChapterInstance, InputState } from '../types';
import {
  addFestiveBunting,
  addGround,
  addLadder,
  addPolHouse,
  addSolidBox,
  addStaircase,
  addTree,
} from '../systems/worldBuilder';
import { createGroundHalo, createKiteStringCollectible } from '../systems/collectibles';
import { addCulturalGroup } from '../systems/culturalGroups';
import { attachChapterEnhancements } from '../systems/chapterCrowds';

type Ch1Stage =
  | 'talk_ba'
  | 'prep_festival'
  | 'fly_kite'
  | 'find_bird'
  | 'five_threads'
  | 'return_ba'
  | 'done';

export function buildChapter1Ahmedabad(api: ChapterAPI): ChapterInstance {
  // Ground cobblestone pol street & courtyard
  const streetMat = api.assets.makeTexMaterial(api.assets.textures.cobblestone, 0xf2e4cf, 0.92, 12, 12);
  addGround(api, 48, 48, streetMat, 0);

  const woodMat = api.assets.makeTexMaterial(api.assets.textures.carvedWood, 0xf2d9be, 0.76, 2, 1);
  const plasterCream = api.assets.makeTexMaterial(api.assets.textures.gujaratiPlaster, 0xf6e6c8, 0.88, 2, 2);
  const plankMat = new THREE.MeshStandardMaterial({ color: 0xa46c3d, roughness: 0.82 });

  // === BA'S TRADITIONAL GUJARATI HOUSE VERANDA (South End, z = 14) ===
  addPolHouse(api, {
    x: 0,
    z: 18,
    w: 14,
    d: 6,
    h: 5.0,
    wallTint: 0xf4d7b2,
    doorTint: 0x1e847f,
    jharokhaSide: 'north',
  });
  // Raised carved wooden porch (otla) in front of Ba's house
  addSolidBox(api, 0, 0.18, 13.6, 10.5, 0.36, 3.2, woodMat, 'low', true);
  // Wooden porch pillars
  for (const px of [-4.6, -1.8, 1.8, 4.6]) {
    addSolidBox(api, px, 2.0, 12.4, 0.24, 3.64, 0.24, woodMat, 'pillar', true);
  }
  // Porch overhanging eave (camera collider prevents third-person camera clipping underneath)
  addSolidBox(api, 0, 3.9, 13.7, 10.8, 0.24, 3.0, woodMat, 'roof', false);
  api.physics.addCameraBox(0, 3.9, 13.7, 10.8, 0.24, 3.0, 'roof');

  // Grandfather's wooden kite spool (Firki) & Memory Box on Ba's porch table
  addSolidBox(api, 2.8, 0.68, 13.8, 1.3, 0.65, 0.8, woodMat, 'prop', true);
  const memoryBoxMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.34, 0.44),
    new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.55 }),
  );
  memoryBoxMesh.position.set(2.6, 1.18, 13.8);
  memoryBoxMesh.castShadow = true;
  api.root.add(memoryBoxMesh);

  const firkiMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.42, 10),
    new THREE.MeshStandardMaterial({ color: 0xd98a36, roughness: 0.6 }),
  );
  firkiMesh.rotation.z = Math.PI / 2;
  firkiMesh.position.set(3.2, 1.14, 13.8);
  api.root.add(firkiMesh);

  // === FIVE INTERCONNECTED OLD AHMEDABAD POL HOUSES ===
  // 1. West Pol House A (Main Rooftop — Kite Flying Terrace)
  addPolHouse(api, {
    x: -9,
    z: 4.5,
    w: 8.5,
    d: 8.5,
    h: 4.2,
    wallTint: 0xf1cfa0,
    doorTint: 0xc44536,
    jharokhaSide: 'east',
    openParapetSides: ['south', 'north'],
  });

  // 2. West Pol House B (North-West Rooftop — Injured Bird Terrace)
  addPolHouse(api, {
    x: -9,
    z: -6.5,
    w: 8.5,
    d: 8.5,
    h: 4.2,
    wallTint: 0xe6b88a,
    doorTint: 0x2e6f95,
    jharokhaSide: 'east',
    openParapetSides: ['south', 'east'],
  });

  // 3. East Pol House A (Kite Shop Terrace)
  addPolHouse(api, {
    x: 9,
    z: 4.5,
    w: 8.5,
    d: 8.5,
    h: 4.2,
    wallTint: 0xe8c39e,
    doorTint: 0xd97a29,
    jharokhaSide: 'west',
    openParapetSides: ['south', 'north', 'west'],
  });

  // 4. East Pol House B (North-East Terrace)
  addPolHouse(api, {
    x: 9,
    z: -6.5,
    w: 8.5,
    d: 8.5,
    h: 4.2,
    wallTint: 0xf0d5b4,
    doorTint: 0x1e847f,
    jharokhaSide: 'west',
    openParapetSides: ['south', 'west', 'north'],
  });

  // 5. North Haveli (High Watch Terrace, h = 5.4)
  addPolHouse(api, {
    x: 0,
    z: -15.5,
    w: 14,
    d: 6.5,
    h: 5.4,
    wallTint: 0xdfa777,
    doorTint: 0x8b2e2e,
    jharokhaSide: 'south',
    openParapetSides: ['south'],
  });

  // === STAIRCASES, LADDERS, BALCONIES & ROOFTOP BRIDGES ===
  // Wide Staircase 1: Street -> West Main Rooftop (y 0 -> 4.2)
  addStaircase(api, {
    minX: -10.4,
    maxX: -7.6,
    minZ: 8.8,
    maxZ: 14.2,
    yStart: 4.2,
    yEnd: 0,
    axis: 'z',
    steps: 12,
  });

  // Wide Staircase 2: Street -> East Kite Shop Rooftop (y 0 -> 4.2)
  addStaircase(api, {
    minX: 7.6,
    maxX: 10.4,
    minZ: 8.8,
    maxZ: 14.2,
    yStart: 4.2,
    yEnd: 0,
    axis: 'z',
    steps: 12,
  });

  // Rooftop Wooden Plank Bridge: West A <-> West B (gap bridged at y = 4.2)
  addSolidBox(api, -8.8, 4.1, -1.0, 2.6, 0.24, 3.0, plankMat, 'bridge', true);

  // Rooftop Wooden Plank Bridge: East A <-> East B
  addSolidBox(api, 8.8, 4.1, -1.0, 2.6, 0.24, 3.0, plankMat, 'bridge', true);

  // High Pol Crossing Bridge: West B <-> East B across the Pol lane!
  addSolidBox(api, 0, 4.1, -6.5, 10.0, 0.24, 2.4, plankMat, 'bridge', true);

  // Hanging Balcony projecting from East Pol House A over the street
  addSolidBox(api, 3.9, 4.08, 4.5, 1.9, 0.22, 3.6, woodMat, 'balcony', true);

  // Climbable Ladder 1: Street near North-West corner -> West B Rooftop
  addLadder(api, -4.4, -6.5, 0, 4.2, -5.6, -6.5, Math.PI / 2);

  // Climbable Ladder 2: East B Rooftop (4.2) -> North Haveli High Watch Terrace (5.4)
  addSolidBox(api, 5.4, 4.1, -11.5, 2.4, 0.24, 2.4, plankMat, 'bridge', true);
  addLadder(api, 5.4, -12.0, 4.2, 5.4, 4.6, -13.2, 0);

  // Rooftop Water Tank on West B Rooftop + Short Ladder
  addSolidBox(api, -11.5, 4.95, -8.5, 2.0, 1.5, 2.0, plasterCream, 'prop', true);
  addLadder(api, -10.3, -8.5, 4.2, 5.7, -11.5, -8.5, Math.PI / 2);

  // === CENTRAL CHABUTRA (ICONIC OLD AHMEDABAD LANDMARK) ===
  const chabutra = api.assets.cloneChabutra();
  chabutra.position.set(0, 0, 1.2);
  api.root.add(chabutra);
  api.physics.addBox(0, 1.6, 1.2, 2.2, 3.2, 2.2, 'chabutra');

  // === KITE SHOP (East Street Front) ===
  const shopAwning = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.16, 4.6),
    new THREE.MeshStandardMaterial({ color: 0xd94e34, roughness: 0.72 }),
  );
  shopAwning.position.set(3.8, 2.55, 4.5);
  shopAwning.rotation.z = 0.14;
  shopAwning.castShadow = true;
  api.root.add(shopAwning);
  api.physics.addBox(3.8, 2.55, 4.5, 2.2, 0.2, 4.4, 'awning');
  // Kite counter
  addSolidBox(api, 4.2, 0.5, 4.5, 1.0, 1.0, 3.4, woodMat, 'shop', true);
  // Display kites on shop wall
  const shopColors: Array<[number, number]> = [
    [0xf0932b, 0x1e847f],
    [0xe74c3c, 0xf6b93b],
    [0x9b59b6, 0x3498db],
  ];
  shopColors.forEach(([c1, c2], idx) => {
    const dk = api.assets.cloneKite(c1, c2);
    dk.scale.setScalar(0.65);
    dk.position.set(4.5, 1.35, 3.3 + idx * 1.15);
    dk.rotation.y = -Math.PI / 2;
    api.root.add(dk);
  });

  // === FOOD VENDOR STALL (North Pol Lane — Undhiyu, Jalebi & Til-Gud) ===
  addSolidBox(api, -2.5, 0.52, -11.4, 3.2, 1.04, 1.1, woodMat, 'stall', true);
  const foodAwning = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.14, 1.8),
    new THREE.MeshStandardMaterial({ color: 0xf0932b, roughness: 0.75 }),
  );
  foodAwning.position.set(-2.5, 2.5, -11.4);
  api.root.add(foodAwning);
  api.physics.addCameraBox(-2.5, 2.5, -11.4, 3.6, 0.2, 1.8, 'awning');
  // Brass trays of jalebi & til-gud
  for (let i = 0; i < 3; i++) {
    const tray = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.28, 0.12, 12),
      new THREE.MeshStandardMaterial({ color: i === 1 ? 0xf6b93b : 0xd49a2a, metalness: 0.45, roughness: 0.35 }),
    );
    tray.position.set(-3.4 + i * 0.9, 1.1, -11.4);
    api.root.add(tray);
  }

  // Festive Buntings strung across the narrow Pol street
  addFestiveBunting(api, new THREE.Vector3(-4.6, 4.5, 7.5), new THREE.Vector3(4.6, 4.5, 7.5));
  addFestiveBunting(api, new THREE.Vector3(-4.6, 4.5, 1.2), new THREE.Vector3(4.6, 4.5, 1.2));
  addFestiveBunting(api, new THREE.Vector3(-4.6, 4.5, -3.5), new THREE.Vector3(4.6, 4.5, -3.5));

  // Decorative Neem trees framing outer edges
  addTree(api, -16, 12, 'neem', 1.1);
  addTree(api, 16, 12, 'neem', 1.05);
  addTree(api, -16, -14, 'neem', 1.15);
  addTree(api, 16, -14, 'neem', 1.0);

  // === COLOURFUL KITES SOARING IN THE WINTER MORNING SKY ===
  const skyKites: Array<{ mesh: THREE.Group; base: THREE.Vector3; phase: number; speed: number }> = [];
  const kitePalettes: Array<[number, number]> = [
    [0xf0932b, 0x1e847f],
    [0xe74c3c, 0xffd166],
    [0x2980b9, 0xf39c12],
    [0x27ae60, 0xe84393],
    [0x8e44ad, 0xf6b93b],
  ];
  for (let i = 0; i < 22; i++) {
    const [c1, c2] = kitePalettes[i % kitePalettes.length];
    const k = api.assets.cloneKite(c1, c2);
    k.scale.setScalar(0.85 + (i % 3) * 0.25);
    const angle = (i / 22) * Math.PI * 2;
    const rad = 10 + (i % 4) * 5.5;
    const base = new THREE.Vector3(Math.cos(angle) * rad, 11 + (i % 5) * 2.4, Math.sin(angle) * rad - 2);
    k.position.copy(base);
    k.rotation.x = -0.35;
    api.root.add(k);
    skyKites.push({ mesh: k, base, phase: i * 0.9, speed: 0.7 + (i % 3) * 0.25 });
  }

  // === NPCs ===
  const baModel = api.assets.cloneVillager({ kurta: 0x9b2c2c, vest: 0xd98a36, scarf: 0xf6e2a7, hair: 0xd8d8dc });
  baModel.position.set(-1.8, 0, 7.2);
  baModel.rotation.y = Math.PI * 0.18;
  api.root.add(baModel);

  const shopkeeper = api.assets.cloneVillager({ kurta: 0xecf0f1, vest: 0x2c3e50, scarf: 0xe07a24, hair: 0x1e1a18 });
  shopkeeper.position.set(3.2, 0, 4.5);
  shopkeeper.rotation.y = Math.PI / 2;
  api.root.add(shopkeeper);

  const foodVendor = api.assets.cloneVillager({ kurta: 0x1e847f, vest: 0xf0932b, scarf: 0xffd166, hair: 0x1c1716 });
  foodVendor.position.set(-2.5, 0, -10.3);
  foodVendor.rotation.y = Math.PI;
  api.root.add(foodVendor);

  const rooftopKid = api.assets.cloneVillager({ kurta: 0x2980b9, vest: 0xf6b93b, scarf: 0xe74c3c, hair: 0x181514 });
  rooftopKid.scale.setScalar(0.82);
  rooftopKid.position.set(-10.8, 4.2, 2.2);
  rooftopKid.rotation.y = -Math.PI / 3;
  api.root.add(rooftopKid);

  // Bird rescue volunteer (hidden until injured bird is discovered)
  const volunteer = api.assets.cloneVillager({ kurta: 0x2e8b57, vest: 0x2c3e50, scarf: 0xf6b93b, hair: 0x1b1715 });
  volunteer.position.set(-7.6, 4.2, -5.0);
  volunteer.visible = false;
  api.root.add(volunteer);

  // === UTTARAYAN POL KITE-CHEER & FOLK CLAPPING CIRCLE ===
  // (Garba belongs to Navratri — showcased in Ba's Memory Book & Republic Day cultural evening!)
  const garbaGroup = addCulturalGroup(api, {
    id: 'ch1_garba_group',
    label: 'Join the Uttarayan "Kai Po Che!" Circle',
    circleTitle: 'Uttarayan "Kai Po Che!" Folk Clap Circle',
    center: new THREE.Vector3(-1.2, 0, -3.2),
    radius: 1.35,
    style: 'kite_circle',
    palettes: [
      { kurta: 0xf0932b, vest: 0xc44536, scarf: 0xffd166, hair: 0x1a1514 },
      { kurta: 0xe84393, vest: 0xf6b93b, scarf: 0x1e847f, hair: 0x1a1514 },
      { kurta: 0x1e847f, vest: 0xf0932b, scarf: 0xfff5d6, hair: 0x1a1514 },
      { kurta: 0xd63031, vest: 0x243b6b, scarf: 0xffd166, hair: 0x1a1514 },
    ],
    dialogue: [
      {
        speaker: 'Pol Neighbour (Nisha)',
        text: 'Kem Cho! On Uttarayan, Old Ahmedabad’s Pol courtyards ring with shouts of "Kai Po Che!" and "Lapet!" while neighbours tug firkis and clap to folk dholak beats!',
      },
      {
        speaker: 'Pol Neighbour (Kiran)',
        text: 'Step into our circle and clap on the beat with us — and don’t forget to read Ba’s Navratri Memory in her Memory Book for autumn’s Garba nights!',
      },
    ],
    toastMsg: 'Cultural Note Learned: Old Ahmedabad Uttarayan Cheer!',
  });

  const enhancements = attachChapterEnhancements(api, 'ch1_ahmedabad');

  // === DECORATIVE WOODEN CRATE ON EAST ROOFTOP ===
  addSolidBox(api, 10.6, 4.75, 2.4, 1.1, 1.1, 1.1, woodMat, 'crate', true);

  // === INJURED BIRD & LUMINOUS SPIRIT BIRD ===
  const injuredBird = api.assets.cloneBird(false);
  injuredBird.position.set(-9.4, 4.25, -8.2);
  injuredBird.visible = false;
  api.root.add(injuredBird);

  const luminousBird = api.assets.cloneBird(true);
  luminousBird.scale.setScalar(1.45);
  luminousBird.visible = false;
  api.root.add(luminousBird);

  // === INTERACTIVE 3D KITE-FLYING STATE ===
  let kiteMode = false;
  let kiteRingsCaught = 0;
  const KITE_RINGS_TOTAL = 5;
  let kiteTension = 0.5;
  const playerKite = api.assets.cloneKite(0xf0932b, 0x1e847f);
  playerKite.scale.setScalar(1.15);
  playerKite.visible = false;
  api.root.add(playerKite);

  const stringGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const kiteStringLine = new THREE.Line(
    stringGeo,
    new THREE.LineBasicMaterial({ color: 0xfff8e7 }),
  );
  kiteStringLine.visible = false;
  api.root.add(kiteStringLine);

  const kitePos = new THREE.Vector3(-8.5, 11.0, -3.0);
  const windRingMesh = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.12, 10, 24),
    new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xf0932b, emissiveIntensity: 1.5 }),
  );
  windRingMesh.visible = false;
  api.root.add(windRingMesh);

  const ringTargets = [
    new THREE.Vector3(-5.5, 11.8, -3.5),
    new THREE.Vector3(-11.2, 12.6, -3.5),
    new THREE.Vector3(-7.0, 14.0, -3.5),
    new THREE.Vector3(-10.5, 11.2, -3.5),
    new THREE.Vector3(-8.5, 13.5, -3.5),
  ];

  // === QUEST STATE ===
  const TOTAL_THREADS = 5;
  const RIDDLE_THREAD_ID = 'ch1_thread_riddle';
  const RIDDLE_THREAD_POS = new THREE.Vector3(-0.7, 0.15, -10.5);
  let stage: Ch1Stage = 'talk_ba';
  let visitedFood = false;
  let visitedKiteShop = false;
  let threadsCollected = 0;
  let riddleActive = false;
  let luminousTimer = 0;
  let currentTargetPos: THREE.Vector3 | null = new THREE.Vector3(-1.8, 0.4, 7.2);

  // First 4 clearly reachable threads across the rooftops and Pol; the 5th is unlocked via an Undhiyu riddle!
  const threadPositions: Array<{ pos: THREE.Vector3; hint: string }> = [
    { pos: new THREE.Vector3(-11.2, 4.25, -4.2), hint: 'North-West Rooftop edge' },
    { pos: new THREE.Vector3(-6.2, 4.25, 6.8), hint: 'West Main Terrace parapet' },
    { pos: new THREE.Vector3(0.0, 4.25, -6.5), hint: 'High Pol rooftop bridge' },
    { pos: new THREE.Vector3(1.9, 0.15, 1.2), hint: 'Chabutra courtyard base' },
  ];

  const activeThreadMarkers = new Map<string, { marker: THREE.Group; pos: THREE.Vector3 }>();

  const updatePrepObjective = () => {
    const done = (visitedFood ? 1 : 0) + (visitedKiteShop ? 1 : 0);
    if (done < 2) {
      api.setObjective('Explore Old Ahmedabad: Visit the Food Stall & Kite Shop.', 'Preparations', done, 2);
      currentTargetPos = !visitedKiteShop ? new THREE.Vector3(3.2, 0.2, 4.5) : new THREE.Vector3(-2.5, 0.2, -10.3);
      api.setObjectiveTarget(currentTargetPos);
    } else {
      stage = 'fly_kite';
      api.setObjective('Climb the stairs to the West Rooftop and launch your Uttarayan kite!');
      currentTargetPos = new THREE.Vector3(-8.5, 4.2, 4.5);
      api.setObjectiveTarget(currentTargetPos);
      launchSpot.active = true;
      if (launchSpot.marker) launchSpot.marker.visible = true;
    }
  };

  // === INTERACTABLES ===
  // 1. Ba
  api.registerInteractable({
    id: 'ch1_ba',
    label: 'Talk to Ba',
    position: new THREE.Vector3(-1.8, 0.4, 7.2),
    radius: 2.8,
    active: true,
    onInteract: () => {
      if (stage === 'talk_ba') {
        api.showDialogue(
          [
            { speaker: 'Ba', text: 'Wake up! The whole neighbourhood is already on the rooftops for Uttarayan!' },
            { speaker: 'Ba', text: 'Here — take your grandfather\'s old wooden kite spool. He loved flying kites from these very terraces.' },
            { speaker: 'Ba', text: 'Every kite has a story. Some are about winning, some are about celebrating, and some remind us that we are all connected by a thread.' },
            { speaker: 'You', text: 'Thank you, Ba! Let me explore the Pol, taste some til-gud, and pick up a kite from Rameshbhai!' },
          ],
          () => {
            stage = 'prep_festival';
            api.addScore(50);
            api.audio.playSfx('collect');
            updatePrepObjective();
          },
        );
      } else if (stage === 'return_ba') {
        api.showDialogue(
          [
            { speaker: 'Ba', text: 'Look at that golden bird guiding you home... and Aarav just sent word that the real bird is safe and flying free again!' },
            { speaker: 'Ba', text: 'Uttarayan is about celebrating the sky. But remember, the sky belongs to everyone. Our celebrations should never take away another creature\'s freedom.' },
            { speaker: 'Ba', text: 'You\'ve earned the first patch for our winter quilt — the Compassion Patch. Come inside to open my Memory Box whenever you are ready!' },
          ],
          () => {
            stage = 'done';
            api.unlockPatch('compassion');
            api.addScore(500);
            api.audio.playSfx('fanfare');
            api.ui.showToast('Compassion Patch Stitched onto Winter Quilt!', 4.0);
            api.setObjective('Interact with Ba\'s Memory Box to continue your winter journey!');
            memoryBoxInteract.active = true;
            if (memoryBoxInteract.marker) memoryBoxInteract.marker.visible = true;
            currentTargetPos = new THREE.Vector3(2.6, 1.1, 13.8);
            api.setObjectiveTarget(currentTargetPos);
          },
        );
      } else if (stage === 'done') {
        api.showDialogue([
          { speaker: 'Ba', text: 'Open the wooden Memory Box right here on the porch to journey to our next winter festival!' },
        ]);
      } else if (stage === 'five_threads' && riddleActive) {
        api.showDialogue([
          { speaker: 'Ba', text: 'A riddle about warm Undhiyu and sweet til-gud? That must be Meenaben\'s Food Stall in the North Pol lane, beta!' },
        ]);
      } else {
        api.showDialogue([
          { speaker: 'Ba', text: 'Enjoy the sunshine and the kites, beta! Be careful on the rooftops.' },
        ]);
      }
    },
  });

  // 2. Ba's Memory Box (Chapter transition to Ba's House Interlude / Ch 2)
  const memMarker = createGroundHalo(0xffd166, 0.55);
  memMarker.position.set(2.6, 1.0, 13.8);
  memMarker.visible = false;
  api.root.add(memMarker);
  const memoryBoxInteract = api.registerInteractable({
    id: 'ch1_memory_box',
    label: 'Open Ba\'s Memory Box',
    position: new THREE.Vector3(2.6, 1.1, 13.8),
    radius: 2.5,
    active: false,
    marker: memMarker,
    onInteract: () => {
      api.audio.playSfx('ui_click');
      api.showBaLetter('ch1_ahmedabad', () => api.goToInterlude('ch2_punjab'));
    },
  });

  // 3. Kite Shopkeeper
  const shopMarker = createGroundHalo(0x1e847f, 0.65);
  shopMarker.position.set(3.2, 0.04, 4.5);
  api.root.add(shopMarker);
  api.registerInteractable({
    id: 'ch1_kite_shop',
    label: 'Visit Rameshbhai\'s Kite Shop',
    position: new THREE.Vector3(3.2, 0.2, 4.5),
    radius: 2.7,
    active: true,
    marker: shopMarker,
    onInteract: () => {
      if (!visitedKiteShop) {
        visitedKiteShop = true;
        shopMarker.visible = false;
        api.addScore(100);
        api.audio.playSfx('collect');
        api.spawnBurst(new THREE.Vector3(3.2, 1.2, 4.5), 0xf0932b, 14);
        api.showDialogue(
          [
            { speaker: 'Rameshbhai (Kite Shop)', text: 'Happy Uttarayan! Look at that antique wooden firki — only the finest cotton thread for you today!' },
            { speaker: 'Rameshbhai (Kite Shop)', text: 'Take this saffron-and-teal patang. Head up the wooden stairs to the West Rooftop — the morning breeze is perfect!' },
          ],
          () => {
            if (stage === 'prep_festival') updatePrepObjective();
          },
        );
      } else {
        api.showDialogue([{ speaker: 'Rameshbhai', text: 'Fly high and fly safe! Cotton thread is kind to the birds.' }]);
      }
    },
  });

  // 4. Food Vendor
  const foodMarker = createGroundHalo(0xf0932b, 0.65);
  foodMarker.position.set(-2.5, 0.04, -10.3);
  api.root.add(foodMarker);
  const foodStallInteract = api.registerInteractable({
    id: 'ch1_food_stall',
    label: 'Taste Til-Gud & Undhiyu',
    position: new THREE.Vector3(-2.5, 0.2, -10.3),
    radius: 2.7,
    active: true,
    marker: foodMarker,
    onInteract: () => {
      if (!visitedFood) {
        visitedFood = true;
        foodMarker.visible = false;
        api.addScore(100);
        api.audio.playSfx('collect');
        api.spawnBurst(new THREE.Vector3(-2.5, 1.2, -10.3), 0xffd166, 14);
        api.showDialogue(
          [
            { speaker: 'Meenaben (Food Stall)', text: 'Warm undhiyu, crisp jalebi, and sweet til-gud! On Makar Sankranti, the Sun begins its northward journey.' },
            { speaker: 'Meenaben (Food Stall)', text: 'We share sesame and jaggery to stay warm in winter and speak sweet words to our neighbours!' },
          ],
          () => {
            if (stage === 'prep_festival') updatePrepObjective();
          },
        );
      } else if (stage === 'five_threads' && riddleActive && activeThreadMarkers.has(RIDDLE_THREAD_ID)) {
        api.showDialogue(
          [
            { speaker: 'Meenaben (Food Stall)', text: 'Aha, you solved the riddle! A stray piece of glass-coated kite string snagged right beside my Undhiyu stall while I was serving jalebi.' },
            { speaker: 'Meenaben (Food Stall)', text: 'Here — take the final thread with your protective gloves so the sky stays safe for every bird!' },
          ],
          () => {
            collectThread(RIDDLE_THREAD_ID);
          },
        );
      } else {
        api.showDialogue([{ speaker: 'Meenaben', text: 'Have another piece of til-gud whenever you need energy for climbing rooftops!' }]);
      }
    },
  });

  // 5. Rooftop Kid (contextual flavour dialogue)
  api.registerInteractable({
    id: 'ch1_kid',
    label: 'Talk to Rooftop Child',
    position: new THREE.Vector3(-10.8, 4.2, 2.2),
    radius: 2.4,
    active: true,
    onInteract: () => {
      api.showDialogue([
        { speaker: 'Dev (Neighbour)', text: 'Kai Po Che! The whole Old Ahmedabad skyline is painted with kites today! Try launching yours from the middle of this terrace!' },
      ]);
    },
  });

  // 6. Kite-Flying Launch Spot on West Main Rooftop
  const launchMarker = createGroundHalo(0xffd166, 0.85);
  launchMarker.position.set(-8.5, 4.22, 4.5);
  launchMarker.visible = false;
  api.root.add(launchMarker);

  const launchSpot = api.registerInteractable({
    id: 'ch1_launch_kite',
    label: 'Launch Your Uttarayan Kite',
    position: new THREE.Vector3(-8.5, 4.25, 4.5),
    radius: 2.8,
    active: false,
    marker: launchMarker,
    onInteract: () => {
      if (stage !== 'fly_kite') return;
      kiteMode = true;
      kiteRingsCaught = 0;
      kiteTension = 0.5;
      kitePos.set(-8.5, 11.2, -3.5);
      playerKite.visible = true;
      kiteStringLine.visible = true;
      windRingMesh.visible = true;
      windRingMesh.position.copy(ringTargets[0]);
      launchMarker.visible = false;
      api.audio.playSfx('jump');
      api.ui.showToast('Kite Launched! Catch 5 Golden Wind Rings!', 2.6);
    },
  });

  // 7. Injured Bird on North-West Rooftop
  const birdMarker = createGroundHalo(0xff6b6b, 0.65);
  birdMarker.position.set(-9.4, 4.22, -8.2);
  birdMarker.visible = false;
  api.root.add(birdMarker);

  const injuredBirdInteract = api.registerInteractable({
    id: 'ch1_injured_bird',
    label: 'Help the Injured Bird',
    position: new THREE.Vector3(-9.4, 4.3, -8.2),
    radius: 2.8,
    active: false,
    marker: birdMarker,
    onInteract: () => {
      if (stage !== 'find_bird') return;
      injuredBirdInteract.active = false;
      birdMarker.visible = false;
      volunteer.visible = true;
      api.audio.playSfx('bird');
      api.showDialogue(
        [
          { speaker: 'You', text: 'Oh no! A little bird is tangled in sharp glass-coated synthetic kite string!' },
          { speaker: 'Aarav (Bird Rescue Volunteer)', text: 'Thank you for calling right away! I\'ll gently treat its wing so it can fly again.' },
          { speaker: 'Aarav (Bird Rescue Volunteer)', text: 'Dangerous synthetic manja snags on rooftops and ledges across the Pol. Take these protective gloves — if we gather all 5 leftover fragments, the sky will be safe!' },
        ],
        () => {
          stage = 'five_threads';
          injuredBird.visible = false;
          spawnFiveThreads();
        },
      );
    },
  });

  const spawnRiddleThread = () => {
    riddleActive = true;
    foodStallInteract.label = 'Ask Meenaben about the 5th Thread';
    const marker = createKiteStringCollectible();
    marker.position.copy(RIDDLE_THREAD_POS);
    api.root.add(marker);
    activeThreadMarkers.set(RIDDLE_THREAD_ID, { marker, pos: RIDDLE_THREAD_POS.clone() });
    api.registerInteractable({
      id: RIDDLE_THREAD_ID,
      label: 'Collect 5th Kite-String Fragment (Gloves)',
      position: RIDDLE_THREAD_POS.clone(),
      radius: 2.5,
      active: true,
      marker,
      onInteract: () => collectThread(RIDDLE_THREAD_ID),
    });

    api.setObjective(
      'Riddle (4/5): Where warm Undhiyu & sweet til-gud scent the North Pol lane, the 5th thread waits!',
      'Threads',
      4,
      TOTAL_THREADS,
    );
    currentTargetPos = RIDDLE_THREAD_POS.clone();
    api.setObjectiveTarget(currentTargetPos);

    api.showDialogue([
      {
        speaker: 'Aarav (Bird Rescue Volunteer)',
        text: 'Four threads gathered — only one final fragment remains! Solve this riddle to find where the wind carried it:',
      },
      {
        speaker: 'Aarav (Bird Rescue Volunteer)',
        text: '"Seek not the rooftops, follow the winter feast\'s warm cheer — where spiced Undhiyu and sweet til-gud are shared in the North Pol lane, the fifth thread waits near!"',
      },
    ]);
  };

  const collectThread = (id: string) => {
    const entry = activeThreadMarkers.get(id);
    if (!entry) return;
    api.root.remove(entry.marker);
    activeThreadMarkers.delete(id);
    api.removeInteractable(id);

    threadsCollected++;
    api.addScore(100);
    api.audio.playSfx('feather');
    api.spawnBurst(entry.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 0xffd166, 18);
    api.ui.showToast(`Glowing Feather Earned! (${threadsCollected}/${TOTAL_THREADS})`, 2.2);

    if (threadsCollected < TOTAL_THREADS - 1) {
      api.setObjective('Five Threads of Kindness: Collect the dangerous kite-string fragments.', 'Threads', threadsCollected, TOTAL_THREADS);
      const next = activeThreadMarkers.values().next().value;
      currentTargetPos = next ? next.pos.clone() : RIDDLE_THREAD_POS.clone();
      api.setObjectiveTarget(currentTargetPos);
    } else if (threadsCollected === TOTAL_THREADS - 1 && !riddleActive) {
      spawnRiddleThread();
    } else if (threadsCollected >= TOTAL_THREADS) {
      riddleActive = false;
      foodStallInteract.label = 'Taste Til-Gud & Undhiyu';
      stage = 'return_ba';
      luminousBird.visible = true;
      luminousTimer = 0;
      api.audio.playSfx('fanfare');
      api.ui.showToast('5/5! The five feathers unite into a Luminous Spirit Bird!', 3.6);
      api.setObjective('Follow the Luminous Bird back to Ba on her veranda!', 'Threads', TOTAL_THREADS, TOTAL_THREADS);
      currentTargetPos = new THREE.Vector3(-1.8, 0.4, 7.2);
      api.setObjectiveTarget(currentTargetPos);
    }
  };

  const spawnFiveThreads = () => {
    threadPositions.forEach((tp, idx) => {
      const id = `ch1_thread_${idx}`;
      const marker = createKiteStringCollectible();
      marker.position.copy(tp.pos);
      api.root.add(marker);
      activeThreadMarkers.set(id, { marker, pos: tp.pos });

      api.registerInteractable({
        id,
        label: 'Collect Kite-String Fragment (Gloves)',
        position: tp.pos.clone(),
        radius: 2.5,
        active: true,
        marker,
        onInteract: () => collectThread(id),
      });
    });
    api.setObjective('Five Threads of Kindness: Collect all 5 dangerous kite-string fragments.', 'Threads', 0, TOTAL_THREADS);
    currentTargetPos = threadPositions[0].pos.clone();
    api.setObjectiveTarget(currentTargetPos);
  };

  // Initial chapter prompt
  api.setObjective('Speak with Ba on her veranda to begin Uttarayan.');
  api.setObjectiveTarget(currentTargetPos);

  return {
    id: 'ch1_ahmedabad',
    spawnPos: new THREE.Vector3(0, 0, 6.2),
    spawnYaw: 0, // Looking North down Old Ahmedabad Pol toward the Chabutra & kites!
    bgm: 'ahmedabad',
    skyZenith: 0x267ce0,
    skyHorizon: 0xffe0b2,
    skyGround: 0xc99c72,
    fogColor: 0xf5d6ad,
    fogDensity: 0.0065,
    sunColor: 0xfff2d6,
    sunIntensity: 2.8,
    sunPosition: new THREE.Vector3(24, 34, 18),
    hemiSky: 0xfff0d4,
    hemiGround: 0x967252,
    hemiIntensity: 1.35,

    getObjectivePos: () => currentTargetPos,

    update: (dt: number, elapsed: number, input: InputState) => {
      garbaGroup.update(elapsed, dt, input);
      enhancements.update(dt, elapsed);

      // Animate soaring background kites
      for (const sk of skyKites) {
        sk.mesh.position.x = sk.base.x + Math.sin(elapsed * sk.speed + sk.phase) * 1.4;
        sk.mesh.position.y = sk.base.y + Math.cos(elapsed * sk.speed * 1.3 + sk.phase) * 0.7;
        sk.mesh.rotation.z = Math.sin(elapsed * 1.8 + sk.phase) * 0.22;
      }

      // Animate kite-string spool collectibles gently turning
      for (const { marker } of activeThreadMarkers.values()) {
        marker.rotation.y = elapsed * 1.6;
      }

      // Interactive 3D Kite-Flying Sequence
      if (kiteMode) {
        kitePos.x = THREE.MathUtils.clamp(kitePos.x + input.right * 6.5 * dt, -14.5, -2.5);
        kitePos.y = THREE.MathUtils.clamp(kitePos.y + input.forward * 5.2 * dt, 9.2, 16.2);

        if (input.jumpHeld) {
          kiteTension = Math.min(1, kiteTension + dt * 0.65);
        } else {
          kiteTension = Math.max(0.15, kiteTension - dt * 0.38);
        }

        playerKite.position.copy(kitePos);
        playerKite.rotation.z = -input.right * 0.35 + Math.sin(elapsed * 4) * 0.08;
        playerKite.rotation.x = -0.35 + (kiteTension - 0.5) * 0.3;

        // Update curved string from player hand to kite
        const handPos = api.player.position.clone().add(new THREE.Vector3(0.2, 1.35, 0));
        const midPos = handPos.clone().lerp(kitePos, 0.5);
        midPos.y -= (1.1 - kiteTension) * 1.6;
        const pts = [handPos, midPos, kitePos];
        kiteStringLine.geometry.setFromPoints(pts);

        windRingMesh.rotation.z = elapsed * 2.2;

        // Scenic skyline camera framing the player, kite, and Old Ahmedabad rooftops
        api.setCameraOverride({
          position: new THREE.Vector3(-8.5, 7.6, 10.6),
          lookAt: kitePos.clone().lerp(new THREE.Vector3(-8.5, 9.8, -5.0), 0.35),
          lerpSpeed: 5,
        });

        api.ui.showMinigameHud(`
          <div style="font-family:'SpectralBold',serif;font-size:18px;color:#ffd166;margin-bottom:4px;">Uttarayan Kite Flight — Rings: ${kiteRingsCaught}/${KITE_RINGS_TOTAL}</div>
          <div style="font-size:13px;opacity:0.9;">Steer with <strong>WASD</strong> into Golden Wind Rings • Hold <strong>SPACE</strong> for String Tension</div>
          <div class="bar-track"><div class="bar-fill" style="width:${Math.round(kiteTension * 100)}%"></div></div>
        `);

        // Check ring catch
        if (kitePos.distanceTo(windRingMesh.position) < 1.55) {
          kiteRingsCaught++;
          api.addScore(50);
          api.audio.playSfx('collect');
          api.spawnBurst(windRingMesh.position.clone(), 0xffd166, 16);

          if (kiteRingsCaught >= KITE_RINGS_TOTAL) {
            kiteMode = false;
            playerKite.visible = false;
            kiteStringLine.visible = false;
            windRingMesh.visible = false;
            api.setCameraOverride(null);
            api.ui.hideMinigameHud();
            api.audio.playSfx('bird');

            stage = 'find_bird';
            injuredBird.visible = true;
            birdMarker.visible = true;
            injuredBirdInteract.active = true;
            currentTargetPos = new THREE.Vector3(-9.4, 4.3, -8.2);
            api.setObjectiveTarget(currentTargetPos);
            api.setObjective('Follow the distressed chirping to the North-West Rooftop!');
            api.showDialogue([
              { speaker: 'You', text: 'What a view of Old Ahmedabad! Wait... do you hear that distressed bird chirping on the next rooftop?' },
            ]);
          } else {
            windRingMesh.position.copy(ringTargets[kiteRingsCaught]);
          }
        }
      }

      // Luminous Spirit Bird circling & guiding player back to Ba
      if (luminousBird.visible) {
        luminousTimer += dt;
        const t = Math.min(1, luminousTimer / 5.5);
        const cx = THREE.MathUtils.lerp(0, -0.6, t) + Math.cos(elapsed * 1.8) * (3.2 - t * 1.4);
        const cz = THREE.MathUtils.lerp(-2, 12.2, t) + Math.sin(elapsed * 1.8) * (3.2 - t * 1.4);
        const cy = 6.2 - t * 3.0 + Math.sin(elapsed * 3.2) * 0.35;
        luminousBird.position.set(cx, cy, cz);
        luminousBird.rotation.y = -elapsed * 1.8;
        const wl = luminousBird.getObjectByName('WingL');
        const wr = luminousBird.getObjectByName('WingR');
        if (wl) wl.rotation.z = Math.sin(elapsed * 11) * 0.55;
        if (wr) wr.rotation.z = -Math.sin(elapsed * 11) * 0.55;
      }

      // Injured bird subtle struggle animation
      if (injuredBird.visible) {
        const wl = injuredBird.getObjectByName('WingL');
        const wr = injuredBird.getObjectByName('WingR');
        if (wl) wl.rotation.z = Math.sin(elapsed * 14) * 0.35;
        if (wr) wr.rotation.z = -Math.sin(elapsed * 14) * 0.35;
      }
    },

    dispose: () => {
      garbaGroup.dispose?.();
      enhancements.dispose();
      api.setCameraOverride(null);
      api.ui.hideMinigameHud();
    },
  };
}
