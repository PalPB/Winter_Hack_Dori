import * as THREE from 'three';
import type { ChapterAPI, ChapterInstance, InputState } from '../types';
import {
  addFestiveBunting,
  addGround,
  addPolHouse,
  addSolidBox,
  addStaircase,
} from '../systems/worldBuilder';
import { createExhibitionStationProp, createGroundHalo } from '../systems/collectibles';
import { addCulturalGroup } from '../systems/culturalGroups';
import { attachChapterEnhancements } from '../systems/chapterCrowds';

function createTricolourFlagTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 340;
  const ctx = canvas.getContext('2d')!;

  const bandH = canvas.height / 3;
  // Deep Saffron
  ctx.fillStyle = '#FF9933';
  ctx.fillRect(0, 0, canvas.width, bandH);
  // Pure White
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, bandH, canvas.width, bandH);
  // India Green
  ctx.fillStyle = '#138808';
  ctx.fillRect(0, bandH * 2, canvas.width, bandH);

  // Navy Blue Ashoka Chakra (24 spokes)
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const r = bandH * 0.4;
  ctx.strokeStyle = '#000080';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#000080';
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineWidth = 2.2;
  for (let i = 0; i < 24; i++) {
    const ang = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildChapter6Finale(api: ChapterAPI): ChapterInstance {
  const streetMat = api.assets.makeTexMaterial(api.assets.textures.cobblestone, 0xf2e4cf, 0.92, 10, 10);
  const woodMat = api.assets.makeTexMaterial(api.assets.textures.carvedWood, 0x8d5b3a, 0.78, 2, 1);

  addGround(api, 40, 40, streetMat, 0);

  // Old Ahmedabad Pol decorated for Republic Day (26 January)
  addPolHouse(api, {
    x: -9,
    z: 0,
    w: 8.5,
    d: 10,
    h: 4.2,
    wallTint: 0xf3d2a6,
    doorTint: 0x138808,
    jharokhaSide: 'east',
    openParapetSides: ['south'],
  });
  addPolHouse(api, {
    x: 9,
    z: 0,
    w: 8.5,
    d: 10,
    h: 4.2,
    wallTint: 0xeac498,
    doorTint: 0xff9933,
    jharokhaSide: 'west',
  });

  // Staircase up to Ba's Rooftop for the Final Unity Kite Cinematic!
  addStaircase(api, {
    minX: -10.4,
    maxX: -7.6,
    minZ: 5.1,
    maxZ: 10.5,
    yStart: 4.2,
    yEnd: 0,
    axis: 'z',
    steps: 12,
  });

  // Central Chabutra adorned with Indian Tricolour buntings
  const chabutra = api.assets.cloneChabutra();
  chabutra.position.set(0, 0, -10.2);
  api.root.add(chabutra);
  api.physics.addBox(0, 1.6, -10.2, 2.2, 3.2, 2.2, 'chabutra');

  const tricolour = [0xff9933, 0xffffff, 0x138808];
  addFestiveBunting(api, new THREE.Vector3(-4.6, 4.4, 3.8), new THREE.Vector3(4.6, 4.4, 3.8), tricolour);
  addFestiveBunting(api, new THREE.Vector3(-4.6, 4.4, -1.2), new THREE.Vector3(4.6, 4.4, -1.2), tricolour);
  addFestiveBunting(api, new THREE.Vector3(-4.6, 4.4, -6.4), new THREE.Vector3(4.6, 4.4, -6.4), tricolour);

  // === CEREMONIAL REPUBLIC DAY FLAGPOLE IN THE HEART OF THE POL COURTYARD ===
  const flagBasePos = new THREE.Vector3(0, 0, -1.2);
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0xf7efe1, roughness: 0.72 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.72, roughness: 0.28 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf6c93b, metalness: 0.75, roughness: 0.25 });

  const plinth1 = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.32, 0.24, 16), plinthMat);
  plinth1.position.set(flagBasePos.x, 0.12, flagBasePos.z);
  plinth1.receiveShadow = true;
  api.root.add(plinth1);

  const plinth2 = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.9, 0.22, 16), plinthMat);
  plinth2.position.set(flagBasePos.x, 0.35, flagBasePos.z);
  api.root.add(plinth2);

  // Marigold ring around the flagpole plinth
  const flowerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.065, 8, 22),
    new THREE.MeshStandardMaterial({ color: 0xf0932b, roughness: 0.7 }),
  );
  flowerRing.rotation.x = Math.PI / 2;
  flowerRing.position.set(flagBasePos.x, 0.28, flagBasePos.z);
  api.root.add(flowerRing);

  const poleHeight = 7.4;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.095, poleHeight, 12), poleMat);
  pole.position.set(flagBasePos.x, 0.44 + poleHeight * 0.5, flagBasePos.z);
  pole.castShadow = true;
  api.root.add(pole);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), goldMat);
  finial.position.set(flagBasePos.x, 0.44 + poleHeight + 0.08, flagBasePos.z);
  api.root.add(finial);
  api.physics.addBox(flagBasePos.x, 0.8, flagBasePos.z, 1.6, 1.6, 1.6, 'flagpole');

  // Indian National Flag (Tiranga) mesh with gentle wave animation
  const flagTex = createTricolourFlagTexture();
  const flagGeo = new THREE.PlaneGeometry(2.4, 1.6, 14, 4);
  flagGeo.translate(1.2, 0, 0); // Pivot at left edge attached to mast
  const flagBaseZ = new Float32Array(flagGeo.attributes.position.count);
  for (let i = 0; i < flagBaseZ.length; i++) {
    flagBaseZ[i] = flagGeo.attributes.position.getZ(i);
  }
  const flagMesh = new THREE.Mesh(
    flagGeo,
    new THREE.MeshStandardMaterial({
      map: flagTex,
      side: THREE.DoubleSide,
      roughness: 0.55,
    }),
  );
  const FLAG_LOW_Y = 2.3;
  const FLAG_HIGH_Y = 6.9;
  flagMesh.position.set(flagBasePos.x + 0.06, FLAG_LOW_Y, flagBasePos.z);
  flagMesh.scale.set(0.32, 0.45, 1); // Folded/bundled before hoisting
  api.root.add(flagMesh);

  let flagHoisted = false;
  let flagProgress = 0;

  // === REUNION OF FRIENDS FROM ALL PREVIOUS CHAPTERS FOR REPUBLIC DAY ===
  // 1. Ba (Gujarat — stands beside flagpole for ceremony, then moves to rooftop)
  const ba = api.assets.cloneVillager({ kurta: 0x9b2c2c, vest: 0xd98a36, scarf: 0xf6e2a7, hair: 0xd8d8dc });
  ba.position.set(-1.7, 0, -2.6);
  ba.rotation.y = Math.PI * 0.2;
  api.root.add(ba);

  // 2. Simran (Chapter 2 — Punjab)
  const simran = api.assets.cloneVillager({ kurta: 0xe84393, vest: 0xf6b93b, scarf: 0x00b894, hair: 0x1a1514 });
  simran.position.set(-2.9, 0, -1.6);
  simran.rotation.y = Math.PI * 0.42;
  api.root.add(simran);

  // 3. Kavya (Chapter 3 — Tamil Nadu)
  const kavya = api.assets.cloneVillager({ kurta: 0x27ae60, vest: 0xf6b93b, scarf: 0xe74c3c, hair: 0x191514 });
  kavya.position.set(2.9, 0, -1.6);
  kavya.rotation.y = -Math.PI * 0.42;
  api.root.add(kavya);

  // 4. Rohan (Chapter 4 — Assam)
  const rohan = api.assets.cloneVillager({ kurta: 0xf5f5f5, vest: 0xd63031, scarf: 0xffffff, hair: 0x181414 });
  rohan.position.set(1.8, 0, -2.7);
  rohan.rotation.y = -Math.PI * 0.22;
  api.root.add(rohan);

  // 5. Elder Kalpvasi (Chapter 5 — Prayagraj)
  const kalpvasi = api.assets.cloneVillager({ kurta: 0xe07a24, vest: 0xf5e6c8, scarf: 0xffd166, hair: 0xe0e0e4 });
  kalpvasi.position.set(0.0, 0, -3.5);
  kalpvasi.rotation.y = 0;
  api.root.add(kalpvasi);

  // 6. Local Ahmedabad Neighbours (Rameshbhai & Pol residents)
  const neighbour1 = api.assets.cloneVillager({ kurta: 0xff9933, vest: 0x1e847f, scarf: 0xffffff, hair: 0x1a1514 });
  neighbour1.position.set(2.4, 0, 5.2);
  neighbour1.rotation.y = Math.PI * 0.85;
  api.root.add(neighbour1);

  const neighbour2 = api.assets.cloneVillager({ kurta: 0x138808, vest: 0xf6b93b, scarf: 0xffffff, hair: 0x1a1514 });
  neighbour2.position.set(-2.4, 0, 5.2);
  neighbour2.rotation.y = -Math.PI * 0.85;
  api.root.add(neighbour2);

  const gatheredFriends = [ba, simran, kavya, rohan, kalpvasi, neighbour1, neighbour2];

  // === REPUBLIC DAY CULTURAL EVENING: AUTHENTIC CONCENTRIC GARBA & DANDIYA RAAS ===
  // Performed in two concentric circles around a lit earthen Garbo lamp (chaniya choli & kediyu)
  const garbaShowcase = addCulturalGroup(api, {
    id: 'ch6_garba_evening',
    label: 'Join the Cultural Evening: Garba & Dandiya Raas',
    circleTitle: 'Republic Day Cultural Evening — Garba & Dandiya Raas',
    center: new THREE.Vector3(0, 0, -7.8),
    radius: 1.45,
    style: 'garba',
    palettes: [
      { kurta: 0xe84393, vest: 0xffd166, scarf: 0x1e847f, hair: 0x1a1514 },
      { kurta: 0xf0932b, vest: 0xc44536, scarf: 0xffd166, hair: 0x1a1514 },
      { kurta: 0x1e847f, vest: 0xf6b93b, scarf: 0xe84393, hair: 0x1a1514 },
      { kurta: 0xd63031, vest: 0xffd166, scarf: 0x2ecc71, hair: 0x1a1514 },
      { kurta: 0x8e44ad, vest: 0xf6c90e, scarf: 0xf0932b, hair: 0x1a1514 },
      { kurta: 0x2ecc71, vest: 0xe84393, scarf: 0xffd166, hair: 0x1a1514 },
      { kurta: 0xf6b93b, vest: 0x1e847f, scarf: 0xd63031, hair: 0x1a1514 },
      { kurta: 0x2980b9, vest: 0xf0932b, scarf: 0xffd166, hair: 0x1a1514 },
    ],
    dialogue: [
      {
        speaker: 'Garba Dancer (Nisha)',
        text: 'Welcome to our Republic Day Cultural Evening! Tonight we honour Gujarat’s Navratri heritage with concentric Garba circles around the lit earthen garbo lamp and paired Dandiya Raas!',
      },
      {
        speaker: 'Dandiya Dancer (Kiran)',
        text: 'Three claps, a graceful turn, and bright mirror-worked chaniya choli and kediyu! Step into the circle and clap on the beat with us!',
      },
    ],
    toastMsg: 'Cultural Showcase: Authentic Concentric Garba & Dandiya Raas!',
  });

  const enhancements = attachChapterEnhancements(api, 'ch6_finale');

  // Friendly Reunion Dialogues for each friend from previous chapters
  api.registerInteractable({
    id: 'ch6_simran',
    label: 'Talk to Simran (Punjab)',
    position: simran.position.clone().add(new THREE.Vector3(0, 0.4, 0)),
    radius: 2.3,
    active: true,
    onInteract: () => {
      api.showDialogue([
        { speaker: 'Simran (Punjab)', text: 'Sat Sri Akal! I brought a bundle of warm Lohri rewri and Phulkari embroidery all the way from Punjab for your Republic Day celebration!' },
        { speaker: 'Simran (Punjab)', text: 'Standing under one Tricolour with friends from Gujarat, Tamil Nadu, Assam, and Prayagraj — this is the real warmth of India!' },
      ]);
    },
  });

  api.registerInteractable({
    id: 'ch6_kavya',
    label: 'Talk to Kavya (Tamil Nadu)',
    position: kavya.position.clone().add(new THREE.Vector3(0, 0.4, 0)),
    radius: 2.3,
    active: true,
    onInteract: () => {
      api.showDialogue([
        { speaker: 'Kavya (Tamil Nadu)', text: 'Vanakkam! My grandfather sent sweet Pongal jaggery and freshly drawn Kolam patterns for Old Ahmedabad!' },
        { speaker: 'Kavya (Tamil Nadu)', text: 'From the rice paddies of the south to these sunlit rooftops, we all share the same gratitude for our land.' },
      ]);
    },
  });

  api.registerInteractable({
    id: 'ch6_rohan',
    label: 'Talk to Rohan (Assam)',
    position: rohan.position.clone().add(new THREE.Vector3(0, 0.4, 0)),
    radius: 2.3,
    active: true,
    onInteract: () => {
      api.showDialogue([
        { speaker: 'Rohan (Assam)', text: 'Namaskar! I brought our handwoven red-and-white Assamese Gamosa and Magh Bihu pitha to share with everyone here!' },
        { speaker: 'Rohan (Assam)', text: 'When we hoist the National Flag together today, it feels like the biggest Bihu gathering of all — one whole nation standing together!' },
      ]);
    },
  });

  api.registerInteractable({
    id: 'ch6_kalpvasi',
    label: 'Talk to Elder Kalpvasi (Prayagraj)',
    position: kalpvasi.position.clone().add(new THREE.Vector3(0, 0.4, 0)),
    radius: 2.3,
    active: true,
    onInteract: () => {
      api.showDialogue([
        { speaker: 'Elder Kalpvasi (Prayagraj)', text: 'Peace be with you, young traveller. Just as the rivers meet at the Triveni Sangam, today people from every corner of India meet in one courtyard.' },
      ]);
    },
  });

  // === 4 CULTURAL EXHIBITION TABLES ("WINTER STORIES OF INDIA") ===
  const stations: Array<{
    id: string;
    x: number;
    z: number;
    label: string;
    color: number;
    type: 'photos' | 'objects' | 'quilt' | 'kite';
  }> = [
    { id: 'ex_photos', x: -3.5, z: 2.6, label: 'Arrange Festival Photographs', color: 0xff9933, type: 'photos' },
    { id: 'ex_objects', x: 3.5, z: 2.6, label: 'Display Regional Keepsakes', color: 0xffffff, type: 'objects' },
    { id: 'ex_quilt', x: -3.5, z: -5.4, label: 'Unfold Completed 5-Patch Winter Quilt', color: 0x138808, type: 'quilt' },
    { id: 'ex_kite', x: 3.5, z: -5.4, label: 'Prepare Multi-Region Unity Kite', color: 0xffd166, type: 'kite' },
  ];

  let arranged = 0;
  let stage: 'exhibition' | 'flag_hoisting' | 'rooftop_finale' | 'done' = 'exhibition';
  let currentTarget: THREE.Vector3 | null = new THREE.Vector3(-3.5, 0.8, 2.6);
  const remainingStations = new Map<string, THREE.Vector3>();

  // === FLAG HOISTING CEREMONY INTERACTABLE ===
  const flagMarker = createGroundHalo(0xff9933, 1.35);
  flagMarker.position.set(flagBasePos.x, 0.05, flagBasePos.z);
  flagMarker.visible = false;
  api.root.add(flagMarker);

  const flagInteract = api.registerInteractable({
    id: 'ch6_hoist_flag',
    label: 'Hoist the National Tricolour Flag Together',
    position: new THREE.Vector3(flagBasePos.x, 0.8, flagBasePos.z + 1.0),
    radius: 3.2,
    active: false,
    marker: flagMarker,
    onInteract: () => {
      if (stage !== 'flag_hoisting') return;
      flagInteract.active = false;
      flagMarker.visible = false;
      flagHoisted = true;
      api.audio.playSfx('fanfare');
      api.addScore(500);

      // Shower tricolour flower petals into the morning sky
      api.spawnBurst(new THREE.Vector3(0, 6.2, -1.2), 0xff9933, 22);
      api.spawnBurst(new THREE.Vector3(0, 6.6, -1.2), 0xffffff, 22);
      api.spawnBurst(new THREE.Vector3(0, 6.0, -1.2), 0x138808, 22);
      api.ui.showToast('Jai Hind! Happy Republic Day!', 4.0);

      // Scenic camera framing the rising Tricolour and all gathered friends
      api.setCameraOverride({
        position: new THREE.Vector3(0.4, 3.6, 6.8),
        lookAt: new THREE.Vector3(0, 4.4, -1.5),
        lerpSpeed: 2.8,
      });

      api.showDialogue(
        [
          {
            speaker: 'Ba',
            text: 'Look at the Tricolour unfurling against the winter sky! On 26 January 1950, our Constitution bound every region, language, and tradition into one republic.',
          },
          {
            speaker: 'Simran (Punjab)',
            text: 'From the Lohri bonfires of Punjab — we stand together in courage!',
          },
          {
            speaker: 'Kavya (Tamil Nadu)',
            text: 'From the Pongal courtyards of Tamil Nadu — we stand together in gratitude!',
          },
          {
            speaker: 'Rohan (Assam)',
            text: 'From the Magh Bihu feasts of Assam — we stand together in togetherness!',
          },
          {
            speaker: 'Elder Kalpvasi (Prayagraj)',
            text: 'From the peaceful Sangam of Prayagraj — we stand together in quiet discipline!',
          },
          {
            speaker: 'Ba',
            text: 'Now come up to the West Rooftop with me, beta! Let us fly our Multi-Region Unity Kite above everyone gathered here!',
          },
        ],
        () => {
          api.setCameraOverride(null);
          stage = 'rooftop_finale';
          // Ba heads up to the West Rooftop for the Unity Kite finale
          ba.position.set(-8.5, 4.2, -1.2);
          ba.rotation.y = 0;
          roofInteract.active = true;
          roofMarker.visible = true;
          currentTarget = new THREE.Vector3(-8.5, 4.3, -1.2);
          api.setObjectiveTarget(currentTarget);
          api.setObjective('The Tricolour flies high! Climb the stairs to the West Rooftop to fly the Unity Kite with Ba!', 'Ceremony', 1, 1);
        },
      );
    },
  });

  // === ROOFTOP UNITY KITE FINALE ===
  const unityKite = api.assets.cloneKite(0xff9933, 0x138808);
  unityKite.scale.setScalar(1.35);
  unityKite.position.set(-8.5, 9.5, -6.0);
  unityKite.visible = false;
  api.root.add(unityKite);

  const roofMarker = createGroundHalo(0xffd166, 0.95);
  roofMarker.position.set(-8.5, 4.24, -1.2);
  roofMarker.visible = false;
  api.root.add(roofMarker);

  const roofInteract = api.registerInteractable({
    id: 'ch6_rooftop_ba',
    label: 'Fly the Unity Kite with Ba',
    position: new THREE.Vector3(-8.5, 4.3, -1.2),
    radius: 3.0,
    active: false,
    marker: roofMarker,
    onInteract: () => {
      if (stage !== 'rooftop_finale') return;
      stage = 'done';
      roofInteract.active = false;
      roofMarker.visible = false;
      unityKite.visible = true;
      api.audio.playSfx('fanfare');
      api.addScore(1000);

      api.setCameraOverride({
        position: new THREE.Vector3(-4.5, 8.2, 8.5),
        lookAt: new THREE.Vector3(-8.5, 8.5, -5.0),
        lerpSpeed: 2.5,
      });

      api.ui.showEndingSequence(
        [
          {
            kicker: '26 January • Republic Day in Old Ahmedabad',
            title: 'The Multi-Region Unity Kite Rises',
            text: 'As the Tricolour waves in the courtyard below and the Unity Kite climbs above the golden rooftops, friends from Ahmedabad, Punjab, Tamil Nadu, Assam, and Prayagraj cheer together under one winter sky.',
          },
          {
            kicker: 'Ba',
            title: 'One Thread, Many Hearts',
            text: '"Different languages, different traditions, different ways of celebrating. But somewhere in all these stories, the same values keep finding their way into our hearts."',
          },
          {
            kicker: 'You',
            title: 'Remembering How to Live',
            text: '"I thought festivals were about celebrating one day. Now I understand that they\'re about remembering how to live every day."',
          },
          {
            kicker: 'DORI – THREADS OF WINTER',
            title: 'One Kite. Many Stories. One India.',
            text: 'INDIA IS WOVEN FROM MILLIONS OF STORIES. EVERY ACT OF KINDNESS ADDS ANOTHER THREAD.',
          },
        ],
        () => {
          api.setCameraOverride(null);
          api.showBaLetter('ch6_finale', () => api.goToChapter('ch1_ahmedabad'));
        },
      );
    },
  });

  stations.forEach((st) => {
    addSolidBox(api, st.x, 0.45, st.z, 2.0, 0.9, 1.2, woodMat, 'table', true);
    const halo = createGroundHalo(st.color, 0.72);
    halo.position.set(st.x, 0.92, st.z);
    api.root.add(halo);
    const stPos = new THREE.Vector3(st.x, 0.8, st.z);
    remainingStations.set(st.id, stPos);

    api.registerInteractable({
      id: st.id,
      label: st.label,
      position: stPos,
      radius: 2.6,
      active: true,
      marker: halo,
      onInteract: () => {
        api.root.remove(halo);
        api.removeInteractable(st.id);
        remainingStations.delete(st.id);

        // Place actual recognizable 3D exhibition display piece on the table!
        const display = createExhibitionStationProp(st.type);
        display.position.set(st.x, 0.92, st.z);
        api.root.add(display);

        arranged++;
        api.addScore(150);
        api.audio.playSfx('collect');
        api.spawnBurst(new THREE.Vector3(st.x, 1.3, st.z), st.color, 16);
        api.ui.showToast(`${st.label} — Ready! (${arranged}/4)`, 2.0);

        if (arranged < 4) {
          api.setObjective('Republic Day Exhibition: Arrange all 4 "Winter Stories of India" displays.', 'Exhibition', arranged, 4);
          const next = remainingStations.values().next().value;
          if (next) {
            currentTarget = next.clone();
            api.setObjectiveTarget(currentTarget);
          }
        } else {
          stage = 'flag_hoisting';
          flagInteract.active = true;
          flagMarker.visible = true;
          currentTarget = new THREE.Vector3(flagBasePos.x, 0.8, flagBasePos.z + 1.0);
          api.setObjectiveTarget(currentTarget);
          api.setObjective('Everyone from across India has gathered! Step up to the flagpole to hoist the National Flag together!', 'Exhibition', 4, 4);
          api.showDialogue([
            {
              speaker: 'Ba',
              text: 'Our "Winter Stories of India" exhibition is ready — and look who travelled to celebrate Republic Day with us: Simran, Kavya, Rohan, and the Elder Kalpvasi!',
            },
            {
              speaker: 'Ba',
              text: 'Come to the centre flagpole, beta — let us hoist the National Tricolour together for the nation!',
            },
          ]);
        }
      },
    });
  });

  api.setObjective('Republic Day (26 Jan): Arrange all 4 "Winter Stories of India" displays, then join everyone for the Flag Hoisting!', 'Exhibition', 0, 4);
  api.setObjectiveTarget(currentTarget);

  return {
    id: 'ch6_finale',
    spawnPos: new THREE.Vector3(0, 0, 9.2),
    spawnYaw: 0,
    bgm: 'finale',
    skyZenith: 0x2c78c4,
    skyHorizon: 0xf7cfa0,
    skyGround: 0xc2956e,
    fogColor: 0xf2cfa4,
    fogDensity: 0.008,
    sunColor: 0xfff0d4,
    sunIntensity: 2.65,
    sunPosition: new THREE.Vector3(24, 32, 18),
    hemiSky: 0xffe8c2,
    hemiGround: 0x8a6445,
    hemiIntensity: 1.3,
    getObjectivePos: () => currentTarget,
    update: (dt: number, elapsed: number, input: InputState) => {
      garbaShowcase.update(elapsed, dt, input);
      enhancements.update(dt, elapsed);

      // Animate rising & waving Tricolour Flag
      if (flagHoisted) {
        flagProgress = Math.min(1, flagProgress + dt * 0.42);
        const eased = 1 - Math.pow(1 - flagProgress, 3);
        flagMesh.position.y = THREE.MathUtils.lerp(FLAG_LOW_Y, FLAG_HIGH_Y, eased);
        flagMesh.scale.set(
          THREE.MathUtils.lerp(0.32, 1.0, Math.min(1, eased * 1.4)),
          THREE.MathUtils.lerp(0.45, 1.0, Math.min(1, eased * 1.4)),
          1,
        );

        // Gentle wind ripple across the unfurled flag vertices
        const posAttr = flagGeo.attributes.position;
        for (let i = 0; i < posAttr.count; i++) {
          const x = posAttr.getX(i);
          const wave = Math.sin(x * 2.8 - elapsed * 4.5) * 0.12 * (x / 2.4) * eased;
          posAttr.setZ(i, flagBaseZ[i] + wave);
        }
        posAttr.needsUpdate = true;

        // Subtle celebratory cheer bounce among gathered friends
        gatheredFriends.forEach((f, idx) => {
          if (f === ba && stage === 'rooftop_finale') return;
          f.position.y = Math.abs(Math.sin(elapsed * 4.2 + idx * 0.8)) * 0.07;
        });
      }

      if (unityKite.visible) {
        unityKite.position.y = 9.5 + Math.sin(elapsed * 1.6) * 0.85;
        unityKite.position.x = -8.5 + Math.cos(elapsed * 1.1) * 1.2;
        unityKite.rotation.z = Math.sin(elapsed * 2.2) * 0.18;
      }
    },
    dispose: () => {
      garbaShowcase.dispose?.();
      enhancements.dispose();
    },
  };
}
