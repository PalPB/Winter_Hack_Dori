import * as THREE from 'three';
import type { ChapterAPI, ChapterInstance, InputState } from '../types';
import {
  addFestiveBunting,
  addGround,
  addSolidBox,
  addTree,
  createBonfire,
} from '../systems/worldBuilder';
import { createGroundHalo, createLohriTreatCollectible } from '../systems/collectibles';
import { addCulturalGroup } from '../systems/culturalGroups';
import { attachChapterEnhancements } from '../systems/chapterCrowds';

interface EmberParticle {
  mesh: THREE.Mesh;
  baseX: number;
  baseZ: number;
  speedY: number;
  phase: number;
  radius: number;
  maxY: number;
}

interface DholNote {
  id: number;
  x: number; // 100 -> 0 percentage across track
  hit: boolean;
  el?: HTMLDivElement;
}

export function buildChapter2Punjab(api: ChapterAPI): ChapterInstance {
  // === MATERIALS ===
  const groundMat = api.assets.makeTexMaterial(api.assets.textures.cobblestone, 0xd8a878, 0.94, 12, 12);
  const courtyardMat = api.assets.makeTexMaterial(api.assets.textures.punjabBrick, 0xc88a62, 0.9, 6, 6);
  const brickMat = api.assets.makeTexMaterial(api.assets.textures.punjabBrick, 0xe8a482, 0.88, 3, 2);
  const limeTrimMat = api.assets.makeTexMaterial(api.assets.textures.gujaratiPlaster, 0xf6e7ce, 0.86, 2, 1);
  const woodMat = api.assets.makeTexMaterial(api.assets.textures.carvedWood, 0xf0cfa8, 0.76, 2, 1);
  const phulkariMat = api.assets.makeTexMaterial(api.assets.textures.phulkari, 0xffffff, 0.68, 1, 1);
  const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xb95835, roughness: 0.85 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xdca438, roughness: 0.38, metalness: 0.55 });

  // Dynamic glowing window & diya materials (brighten as sunset shifts to evening bonfire!)
  const windowGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffd78a,
    emissive: 0xff9f38,
    emissiveIntensity: 0.35,
    roughness: 0.35,
  });
  const diyaFlameMat = new THREE.MeshStandardMaterial({
    color: 0xffe484,
    emissive: 0xff9b28,
    emissiveIntensity: 1.0,
    roughness: 0.2,
  });

  // === GROUND & RURAL LANES ===
  addGround(api, 48, 48, groundMat, 0);

  // Central brick-paved Lohri community courtyard (Chaupal)
  const chaupalFloor = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 7.9, 0.08, 24), courtyardMat);
  chaupalFloor.position.set(0, 0.02, -1.5);
  chaupalFloor.receiveShadow = true;
  api.root.add(chaupalFloor);

  // Warm textured earthen village lanes leading to the courtyard and mustard fields
  const pathMat = api.assets.makeTexMaterial(api.assets.textures.gujaratiPlaster, 0xd49c68, 0.94, 3, 8);
  const mainLane = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 15.5), pathMat);
  mainLane.rotation.x = -Math.PI / 2;
  mainLane.position.set(0, 0.015, 11.2);
  mainLane.receiveShadow = true;
  api.root.add(mainLane);

  const eastLane = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 3.2), pathMat);
  eastLane.rotation.x = -Math.PI / 2;
  eastLane.position.set(8.8, 0.015, 5.2);
  eastLane.receiveShadow = true;
  api.root.add(eastLane);

  // === HELPER: TRADITIONAL PUNJABI BRICK COURTYARD HOUSE ===
  const addPunjabiHouse = (opts: {
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    facing: 'south' | 'east' | 'west';
    hasPhulkari?: boolean;
  }) => {
    const { x, z, w, d, h, facing, hasPhulkari = true } = opts;
    // Main brick volume
    addSolidBox(api, x, h * 0.5, z, w, h, d, brickMat, 'house', true);

    // Whitewashed lime cornice & parapet rim
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.24, d + 0.24), limeTrimMat);
    cornice.position.set(x, h + 0.06, z);
    cornice.castShadow = true;
    api.root.add(cornice);

    const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.52, d + 0.08), brickMat);
    parapet.position.set(x, h + 0.38, z);
    api.root.add(parapet);

    // Front veranda facade group
    const fg = new THREE.Group();
    const frontLen = facing === 'south' ? w : d;
    const halfDepth = facing === 'south' ? d * 0.5 : w * 0.5;

    // Carved wooden doorway
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.35, 0.22), woodMat);
    doorFrame.position.set(0, 1.18, 0.08);
    fg.add(doorFrame);
    const doorPanel = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 2.1, 0.26),
      new THREE.MeshStandardMaterial({ color: 0x1e6b68, roughness: 0.72 }),
    );
    doorPanel.position.set(0, 1.08, 0.1);
    fg.add(doorPanel);

    // Glowing courtyard windows on either side of door
    for (const sx of [-frontLen * 0.28, frontLen * 0.28]) {
      const wFrame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 0.16), woodMat);
      wFrame.position.set(sx, 2.2, 0.06);
      fg.add(wFrame);
      const wPane = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.88, 0.2), windowGlowMat);
      wPane.position.set(sx, 2.2, 0.08);
      fg.add(wPane);
    }

    // Overhanging wooden veranda eave & pillars
    const eave = new THREE.Mesh(new THREE.BoxGeometry(frontLen * 0.82, 0.18, 1.55), woodMat);
    eave.position.set(0, 3.15, 0.78);
    eave.castShadow = true;
    fg.add(eave);

    for (const px of [-frontLen * 0.36, 0, frontLen * 0.36]) {
      if (Math.abs(px) < 0.2) continue;
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.1, 0.18), woodMat);
      pil.position.set(px, 1.55, 1.42);
      pil.castShadow = true;
      fg.add(pil);
    }

    // Vibrant embroidered Phulkari textile tapestry with golden tassel trim
    if (hasPhulkari) {
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(2.82, 1.48, 0.06),
        new THREE.MeshStandardMaterial({ color: 0xf6c93b, roughness: 0.6 }),
      );
      trim.position.set(0, h - 0.55, 0.1);
      fg.add(trim);
      const drape = new THREE.Mesh(new THREE.BoxGeometry(2.64, 1.32, 0.09), phulkariMat);
      drape.position.set(0, h - 0.55, 0.13);
      drape.castShadow = true;
      fg.add(drape);
    }

    if (facing === 'south') {
      fg.position.set(x, 0, z + halfDepth);
      api.physics.addCameraBox(x, 3.15, z + halfDepth + 0.78, frontLen * 0.82, 0.24, 1.55, 'eave');
    } else if (facing === 'east') {
      fg.position.set(x + halfDepth, 0, z);
      fg.rotation.y = Math.PI / 2;
      api.physics.addCameraBox(x + halfDepth + 0.78, 3.15, z, 1.55, 0.24, frontLen * 0.82, 'eave');
    } else {
      fg.position.set(x - halfDepth, 0, z);
      fg.rotation.y = -Math.PI / 2;
      api.physics.addCameraBox(x - halfDepth - 0.78, 3.15, z, 1.55, 0.24, frontLen * 0.82, 'eave');
    }
    api.root.add(fg);
  };

  // Build 4 distinctive Punjabi courtyard homes framing the village square
  addPunjabiHouse({ x: 0, z: -15.0, w: 12.6, d: 6.4, h: 4.8, facing: 'south', hasPhulkari: true });
  addPunjabiHouse({ x: -13.8, z: -4.5, w: 7.8, d: 9.6, h: 4.4, facing: 'east', hasPhulkari: true });
  addPunjabiHouse({ x: -13.8, z: 8.6, w: 7.6, d: 7.4, h: 4.0, facing: 'east', hasPhulkari: true });
  addPunjabiHouse({ x: 14.0, z: -10.5, w: 7.8, d: 7.4, h: 4.2, facing: 'west', hasPhulkari: true });

  // Low courtyard brick walls with lime coping & draped Phulkari runners
  const addCourtyardWall = (cx: number, cz: number, sx: number, sz: number, withPhulkari = false) => {
    addSolidBox(api, cx, 0.65, cz, sx, 1.3, sz, brickMat, 'wall', true);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(sx + 0.1, 0.12, sz + 0.1), limeTrimMat);
    cap.position.set(cx, 1.34, cz);
    api.root.add(cap);
    if (withPhulkari) {
      const cloth = new THREE.Mesh(
        new THREE.BoxGeometry(Math.min(sx * 0.72, 2.1), 0.85, sz + 0.14),
        phulkariMat,
      );
      cloth.position.set(cx, 0.92, cz);
      api.root.add(cloth);
    }
  };
  addCourtyardWall(-6.5, -9.8, 3.6, 0.45, true);
  addCourtyardWall(6.5, -9.8, 3.6, 0.45, true);
  addCourtyardWall(-6.6, 13.5, 4.0, 0.45, false);

  // === EARTHEN DIYAS AROUND THE COURTYARD ===
  const diyaPositions: Array<[number, number, number]> = [
    [-4.8, 0.08, -7.2],
    [4.8, 0.08, -7.2],
    [-6.6, 1.42, -9.8],
    [6.6, 1.42, -9.8],
    [-6.2, 0.08, 4.8],
    [6.2, 0.08, 4.8],
    [-2.4, 0.08, 6.2],
    [2.4, 0.08, 6.2],
  ];
  const diyaFlames: THREE.Mesh[] = [];
  for (const [dx, dy, dz] of diyaPositions) {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.09, 0.08, 8), terracottaMat);
    bowl.position.set(dx, dy + 0.04, dz);
    api.root.add(bowl);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.15, 6), diyaFlameMat);
    flame.position.set(dx, dy + 0.15, dz);
    api.root.add(flame);
    diyaFlames.push(flame);
  }

  // === TRADITIONAL WOODEN CHARPAIS (GLB) & COURTYARD TABLE ===
  const charpaiPlacements: Array<{ x: number; z: number; rotY: number }> = [
    { x: -5.6, z: 2.2, rotY: 0.25 },
    { x: 5.8, z: 3.4, rotY: -0.3 },
    { x: 3.2, z: -6.2, rotY: Math.PI * 0.08 },
  ];
  for (const cp of charpaiPlacements) {
    const mesh = api.assets.cloneCharpai();
    mesh.position.set(cp.x, 0, cp.z);
    mesh.rotation.y = cp.rotY;
    api.root.add(mesh);
    api.physics.addBox(cp.x, 0.28, cp.z, 2.0, 0.56, 1.15, 'prop');
  }
  // Courtyard wooden table for Sesame Gajak
  addSolidBox(api, -4.8, 0.35, -5.6, 1.5, 0.7, 0.95, woodMat, 'prop', true);

  // === VILLAGE WELL (KHOOH) IN SOUTH-EAST LANE ===
  const wellX = 7.6;
  const wellZ = 11.4;
  const wellRing = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.95, 16), brickMat);
  wellRing.position.set(wellX, 0.475, wellZ);
  wellRing.castShadow = true;
  wellRing.receiveShadow = true;
  api.root.add(wellRing);
  const wellWater = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 0.92, 0.06, 14),
    new THREE.MeshStandardMaterial({ color: 0x264e66, roughness: 0.2, metalness: 0.2 }),
  );
  wellWater.position.set(wellX, 0.72, wellZ);
  api.root.add(wellWater);
  for (const sx of [-1.05, 1.05]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.9, 0.14), woodMat);
    post.position.set(wellX + sx, 1.45, wellZ);
    post.castShadow = true;
    api.root.add(post);
  }
  const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 0.14), woodMat);
  crossBeam.position.set(wellX, 2.38, wellZ);
  api.root.add(crossBeam);
  // Terracotta water pots (Matkas) beside the well
  for (const [mx, mz] of [[wellX - 1.45, wellZ + 0.55], [wellX - 1.2, wellZ + 1.05]]) {
    const pot = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), terracottaMat);
    pot.position.set(mx, 0.24, mz);
    pot.castShadow = true;
    api.root.add(pot);
  }
  api.physics.addBox(wellX, 0.55, wellZ, 2.4, 1.1, 2.4, 'well');

  // === LUSH GOLDEN MUSTARD FIELDS (SARSON) USING INSTANCED MESHES ===
  const mustardCoords: Array<[number, number, number]> = [];
  for (let row = 0; row < 11; row++) {
    for (let col = 0; col < 7; col++) {
      const mx = 10.8 + col * 1.45 + ((row % 2) * 0.45);
      const mz = -3.2 + row * 1.65;
      // Leave a cozy pocket at (12.8, 5.4) for the mustard-field donation package!
      if (Math.hypot(mx - 12.8, mz - 5.4) < 1.9) continue;
      const sc = 0.85 + ((row * 7 + col * 3) % 5) * 0.08;
      mustardCoords.push([mx, mz, sc]);
    }
  }
  // Smaller golden mustard patch in south-west corner
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 5; col++) {
      mustardCoords.push([-17.5 + col * 1.5, 14.5 + row * 1.5, 0.9]);
    }
  }

  const stemGeo = new THREE.CylinderGeometry(0.05, 0.07, 1.05, 5);
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x3b7a38, roughness: 0.86 });
  const bloomGeo = new THREE.DodecahedronGeometry(0.42, 0);
  const bloomMat = new THREE.MeshStandardMaterial({ color: 0xf6c90e, roughness: 0.78 });

  const mustardStems = new THREE.InstancedMesh(stemGeo, stemMat, mustardCoords.length);
  const mustardBlooms = new THREE.InstancedMesh(bloomGeo, bloomMat, mustardCoords.length);
  const dummy = new THREE.Object3D();
  mustardCoords.forEach(([mx, mz, sc], i) => {
    dummy.position.set(mx, 0.52 * sc, mz);
    dummy.scale.set(sc, sc, sc);
    dummy.rotation.set(0, (i * 1.1) % (Math.PI * 2), 0);
    dummy.updateMatrix();
    mustardStems.setMatrixAt(i, dummy.matrix);

    dummy.position.set(mx, 1.16 * sc, mz);
    dummy.scale.set(sc * 1.08, sc * 0.85, sc * 1.08);
    dummy.updateMatrix();
    mustardBlooms.setMatrixAt(i, dummy.matrix);
  });
  mustardStems.instanceMatrix.needsUpdate = true;
  mustardBlooms.instanceMatrix.needsUpdate = true;
  api.root.add(mustardStems);
  api.root.add(mustardBlooms);

  // === TALL SUGARCANE GROVE (GANNA) ===
  const caneCoords: Array<[number, number]> = [];
  for (let i = 0; i < 24; i++) {
    const sx = -18.5 + (i % 6) * 1.25;
    const sz = -17.5 + Math.floor(i / 6) * 1.45;
    caneCoords.push([sx, sz]);
  }
  for (let i = 0; i < 16; i++) {
    const sx = 10.5 + (i % 8) * 1.2;
    const sz = -18.5 + Math.floor(i / 8) * 1.5;
    caneCoords.push([sx, sz]);
  }
  const caneGeo = new THREE.CylinderGeometry(0.055, 0.075, 2.8, 6);
  const caneMat = new THREE.MeshStandardMaterial({ color: 0x568b38, roughness: 0.8 });
  const caneMesh = new THREE.InstancedMesh(caneGeo, caneMat, caneCoords.length);
  caneCoords.forEach(([sx, sz], i) => {
    dummy.position.set(sx, 1.4, sz);
    dummy.scale.set(1, 0.9 + (i % 4) * 0.08, 1);
    dummy.rotation.set(((i % 3) - 1) * 0.04, i * 0.7, (((i + 1) % 3) - 1) * 0.04);
    dummy.updateMatrix();
    caneMesh.setMatrixAt(i, dummy.matrix);
  });
  caneMesh.instanceMatrix.needsUpdate = true;
  api.root.add(caneMesh);

  // === VILLAGE NEEM TREES & FESTIVE BUNTING ===
  addTree(api, -16.5, 1.8, 'neem', 1.25);
  addTree(api, 17.5, -4.5, 'neem', 1.2);
  addTree(api, -8.5, 16.5, 'neem', 1.15);
  addTree(api, 15.5, 16.2, 'neem', 1.15);

  const buntingPalette = [0xff6b2b, 0xffd166, 0xe84393, 0x2ecc71, 0xf39c12];
  addFestiveBunting(api, new THREE.Vector3(-9.8, 3.8, -4.5), new THREE.Vector3(-5.5, 4.1, -11.6), buntingPalette);
  addFestiveBunting(api, new THREE.Vector3(5.5, 4.1, -11.6), new THREE.Vector3(10.0, 3.7, -10.0), buntingPalette);
  addFestiveBunting(api, new THREE.Vector3(-9.8, 3.6, 5.2), new THREE.Vector3(9.8, 3.8, -6.5), buntingPalette);

  // === CENTRAL LOHRI BONFIRE, RISING EMBERS & TRADITIONAL DHOL DRUM ===
  const hearth = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.6, 0.24, 16), brickMat);
  hearth.position.set(0, 0.12, -1.5);
  hearth.receiveShadow = true;
  api.root.add(hearth);

  const bonfire = createBonfire(1.45);
  bonfire.group.position.set(0, 0.2, -1.5);
  api.root.add(bonfire.group);
  api.physics.addBox(0, 0.8, -1.5, 2.2, 1.6, 2.2, 'bonfire');

  const fireLight = new THREE.PointLight(0xff8a24, 10, 24, 1.45);
  fireLight.position.set(0, 2.4, -1.5);
  api.root.add(fireLight);

  // Rising glowing bonfire embers
  const emberGeo = new THREE.OctahedronGeometry(0.065, 0);
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xffd166,
    emissive: 0xff7b1c,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });
  const embers: EmberParticle[] = [];
  for (let i = 0; i < 24; i++) {
    const em = new THREE.Mesh(emberGeo, emberMat);
    const rad = 0.25 + (i % 7) * 0.14;
    const ang = i * 1.37;
    em.position.set(Math.cos(ang) * rad, 0.6 + (i % 5) * 0.5, -1.5 + Math.sin(ang) * rad);
    api.root.add(em);
    embers.push({
      mesh: em,
      baseX: 0,
      baseZ: -1.5,
      speedY: 0.75 + (i % 5) * 0.22,
      phase: i * 0.85,
      radius: rad,
      maxY: 4.4 + (i % 4) * 0.7,
    });
  }

  // Hero Dhol drum on wooden stand right beside the bonfire
  const dholMesh = api.assets.cloneDhol();
  dholMesh.position.set(2.35, 0, 0.85);
  dholMesh.rotation.y = -Math.PI * 0.35;
  api.root.add(dholMesh);
  api.physics.addBox(2.35, 0.48, 0.85, 1.0, 0.96, 0.8, 'prop');
  let dholPulse = 0;

  // === VILLAGE NPCS ===
  const simran = api.assets.cloneVillager({ kurta: 0xe84393, vest: 0xf6b93b, scarf: 0x00b894, hair: 0x1a1514 });
  simran.position.set(-2.3, 0, 1.3);
  simran.rotation.y = Math.PI * 0.28;
  api.root.add(simran);

  const gurpreet = api.assets.cloneVillager({ kurta: 0xf0932b, vest: 0x243b6b, scarf: 0xd63031, hair: 0x1a1614 });
  gurpreet.position.set(3.25, 0, 0.55);
  gurpreet.rotation.y = -Math.PI * 0.6;
  api.root.add(gurpreet);

  const bebeHarpreet = api.assets.cloneVillager({ kurta: 0xf5e6c8, vest: 0xb83b3b, scarf: 0xf6b93b, hair: 0xd8d8dc });
  bebeHarpreet.position.set(-3.8, 0, -2.6);
  bebeHarpreet.rotation.y = Math.PI * 0.55;
  api.root.add(bebeHarpreet);

  const friendKabir = api.assets.cloneVillager({ kurta: 0x1e847f, vest: 0xd98a36, scarf: 0xffe08a, hair: 0x191513 });
  friendKabir.position.set(2.9, 0, -3.5);
  friendKabir.rotation.y = -Math.PI * 0.78;
  api.root.add(friendKabir);

  const friendMeera = api.assets.cloneVillager({ kurta: 0xd63031, vest: 0xf6b93b, scarf: 0x2ecc71, hair: 0x1c1614 });
  friendMeera.position.set(-1.3, 0, -4.5);
  friendMeera.rotation.y = Math.PI * 0.08;
  api.root.add(friendMeera);

  const celebratingVillagers = [simran, gurpreet, bebeHarpreet, friendKabir, friendMeera];

  // === PUNJABI BHANGRA & GIDDHA CULTURAL DANCE GROUP ===
  const bhangraGroup = addCulturalGroup(api, {
    id: 'ch2_bhangra_group',
    label: 'Join the Circle: Punjabi Bhangra & Gidda',
    circleTitle: 'Lohri Bhangra & Gidda Circle',
    center: new THREE.Vector3(5.6, 0, -2.2),
    radius: 1.45,
    style: 'bhangra',
    palettes: [
      { kurta: 0xf6c90e, vest: 0xd63031, scarf: 0x2ecc71, hair: 0x1a1514 },
      { kurta: 0xe84393, vest: 0xffd166, scarf: 0x2980b9, hair: 0x1a1514 },
      { kurta: 0x2ecc71, vest: 0xf0932b, scarf: 0xe84393, hair: 0x1a1514 },
      { kurta: 0x2980b9, vest: 0xf6c90e, scarf: 0xd63031, hair: 0x1a1514 },
      { kurta: 0xd63031, vest: 0xffd166, scarf: 0x2ecc71, hair: 0x1a1514 },
      { kurta: 0xf0932b, vest: 0xe84393, scarf: 0xf6c90e, hair: 0x1a1514 },
    ],
    dialogue: [
      {
        speaker: 'Bhangra Dancer (Harjot)',
        text: 'Balle Balle! Around the Lohri fire, men burst into energetic Bhangra while women form joyful Gidda circles with rhythmic claps and the booming dhol!',
      },
      {
        speaker: 'Giddha Dancer (Navpreet)',
        text: 'Step into the circle and clap on the beat with us — every perfect clap makes the village lanterns glow brighter!',
      },
    ],
    toastMsg: 'Cultural Note Learned: Punjabi Bhangra & Gidda!',
  });

  const enhancements = attachChapterEnhancements(api, 'ch2_punjab');

  // === ATMOSPHERE TRANSITION (WARM SUNSET -> EVENING BONFIRE) ===
  let atmoProgress = 0.0;
  let atmoTarget = 0.0;

  const sunsetColors = {
    zenith: new THREE.Color(0x3a4a78),
    horizon: new THREE.Color(0xf2994a),
    ground: new THREE.Color(0x6e442c),
    fog: new THREE.Color(0xd98c54),
    sun: new THREE.Color(0xffbe6b),
    hemiSky: new THREE.Color(0xffcfa0),
    hemiGround: new THREE.Color(0x6b4530),
  };
  const eveningColors = {
    zenith: new THREE.Color(0x161b36),
    horizon: new THREE.Color(0x8c3c2e),
    ground: new THREE.Color(0x2e1c16),
    fog: new THREE.Color(0x4a2a26),
    sun: new THREE.Color(0xff7e38),
    hemiSky: new THREE.Color(0x8a75a8),
    hemiGround: new THREE.Color(0x4a2e1e),
  };
  const tmpC1 = new THREE.Color();
  const tmpC2 = new THREE.Color();
  const tmpC3 = new THREE.Color();
  const tmpFog = new THREE.Color();
  const tmpSun = new THREE.Color();
  const tmpHemiSky = new THREE.Color();
  const tmpHemiGnd = new THREE.Color();

  const applyAtmosphere = (t: number) => {
    tmpC1.copy(sunsetColors.zenith).lerp(eveningColors.zenith, t);
    tmpC2.copy(sunsetColors.horizon).lerp(eveningColors.horizon, t);
    tmpC3.copy(sunsetColors.ground).lerp(eveningColors.ground, t);
    tmpFog.copy(sunsetColors.fog).lerp(eveningColors.fog, t);
    tmpSun.copy(sunsetColors.sun).lerp(eveningColors.sun, t);
    tmpHemiSky.copy(sunsetColors.hemiSky).lerp(eveningColors.hemiSky, t);
    tmpHemiGnd.copy(sunsetColors.hemiGround).lerp(eveningColors.hemiGround, t);

    api.setAtmosphere({
      skyZenith: tmpC1.getHex(),
      skyHorizon: tmpC2.getHex(),
      skyGround: tmpC3.getHex(),
      fogColor: tmpFog.getHex(),
      fogDensity: THREE.MathUtils.lerp(0.0095, 0.0135, t),
      sunColor: tmpSun.getHex(),
      sunIntensity: THREE.MathUtils.lerp(2.2, 0.85, t),
      hemiSky: tmpHemiSky.getHex(),
      hemiGround: tmpHemiGnd.getHex(),
      // Keep hemi >= 0.90 so evening village lanes & silhouettes remain crisp and readable!
      hemiIntensity: THREE.MathUtils.lerp(1.28, 0.92, t),
    });

    windowGlowMat.emissiveIntensity = THREE.MathUtils.lerp(0.32, 1.45, t);
    diyaFlameMat.emissiveIntensity = THREE.MathUtils.lerp(0.9, 2.2, t);
  };

  // === QUEST STATE ===
  let stage: 'talk_simran' | 'gather' | 'dhol' | 'done' = 'talk_simran';
  let packagesFound = 0;
  let treatsFound = 0;
  const TOTAL_PACKAGES = 4;
  const TOTAL_TREATS = 4;
  const TOTAL_ITEMS = TOTAL_PACKAGES + TOTAL_TREATS;
  let currentTarget: THREE.Vector3 | null = new THREE.Vector3(-2.3, 0.5, 1.3);

  // Dhol Rhythm Mini-Game State
  let dholActive = false;
  let dholHits = 0;
  let dholStreak = 0;
  const DHOL_GOAL = 8;
  let dholNotes: DholNote[] = [];
  let nextNoteId = 1;
  let dholSpawnTimer = 0;
  let dholInputCooldown = 0;
  let dholZoneFlash = 0;
  let dholFeedbackText = 'Tap the beat when gold notes enter the glowing zone!';
  let dholTrackEl: HTMLElement | null = null;
  let dholZoneEl: HTMLElement | null = null;
  let dholHeaderEl: HTMLElement | null = null;
  let dholFeedbackEl: HTMLElement | null = null;

  const pkgDefs = [
    { pos: new THREE.Vector3(-8.2, 0.02, -4.5), name: 'Woollen Sweaters & Storybooks' },
    { pos: new THREE.Vector3(12.8, 0.02, 5.4), name: 'Warm Shawls & Notebooks' },
    { pos: new THREE.Vector3(-8.8, 0.02, -13.2), name: 'Winter Caps & Pencils' },
    { pos: new THREE.Vector3(6.2, 0.02, 12.6), name: 'Quilted Jackets & Picture Books' },
  ];

  const treatDefs: Array<{ pos: THREE.Vector3; name: string; type: 'peanuts' | 'popcorn' | 'rewri' | 'gajak' }> = [
    { pos: new THREE.Vector3(-5.6, 0.54, 2.2), name: 'Roasted Peanuts', type: 'peanuts' },
    { pos: new THREE.Vector3(5.8, 0.54, 3.4), name: 'Warm Popcorn', type: 'popcorn' },
    { pos: new THREE.Vector3(3.2, 0.54, -6.2), name: 'Sweet Rewri', type: 'rewri' },
    { pos: new THREE.Vector3(-4.8, 0.72, -5.6), name: 'Sesame Gajak', type: 'gajak' },
  ];

  const activeMarkers = new Map<string, { marker: THREE.Group; pos: THREE.Vector3 }>();

  const updateGatherObjective = () => {
    const totalDone = packagesFound + treatsFound;
    // Deepen sunset gradually as items are gathered (0.15 -> 0.65)
    atmoTarget = 0.15 + (totalDone / TOTAL_ITEMS) * 0.55;

    if (totalDone < TOTAL_ITEMS) {
      api.setObjective(
        `Recover donation packages (${packagesFound}/${TOTAL_PACKAGES}) & Lohri treats (${treatsFound}/${TOTAL_TREATS}).`,
        'Lohri Prep',
        totalDone,
        TOTAL_ITEMS,
      );
      const next = activeMarkers.values().next().value;
      currentTarget = next ? next.pos.clone() : new THREE.Vector3(-2.3, 0.5, 1.3);
      api.setObjectiveTarget(currentTarget);
    } else {
      stage = 'dhol';
      atmoTarget = 0.85;
      api.setObjective('Evening falls! Return to Simran or the Dhol drum to begin the Lohri celebration!', 'Lohri Prep', TOTAL_ITEMS, TOTAL_ITEMS);
      currentTarget = new THREE.Vector3(2.35, 0.6, 0.85);
      api.setObjectiveTarget(currentTarget);
      api.ui.showToast('All packages & treats ready! Meet Simran by the bonfire for the Dhol rhythm!', 3.2);
    }
  };

  const spawnGatherables = () => {
    pkgDefs.forEach((item, idx) => {
      const id = `punjab_pkg_${idx}`;
      const group = new THREE.Group();
      group.position.copy(item.pos);

      const pkgModel = api.assets.clonePackage();
      pkgModel.scale.setScalar(1.3);
      group.add(pkgModel);

      const halo = createGroundHalo(0xe74c3c, 0.58);
      group.add(halo);

      api.root.add(group);
      activeMarkers.set(id, { marker: halo, pos: item.pos });

      api.registerInteractable({
        id,
        label: `Recover Package (${item.name})`,
        position: item.pos.clone(),
        radius: 2.5,
        active: true,
        marker: group,
        onInteract: () => {
          api.root.remove(group);
          activeMarkers.delete(id);
          api.removeInteractable(id);
          packagesFound++;
          api.addScore(100);
          api.audio.playSfx('collect');
          api.spawnBurst(item.pos.clone().add(new THREE.Vector3(0, 0.65, 0)), 0xff6b2b, 14);
          api.ui.showToast(`Donation Package Recovered: ${item.name}! (${packagesFound}/${TOTAL_PACKAGES})`, 2.2);
          updateGatherObjective();
        },
      });
    });

    treatDefs.forEach((item, idx) => {
      const id = `punjab_treat_${idx}`;
      const group = createLohriTreatCollectible(item.type);
      group.position.copy(item.pos);

      api.root.add(group);
      activeMarkers.set(id, { marker: group, pos: item.pos });

      api.registerInteractable({
        id,
        label: `Collect ${item.name}`,
        position: item.pos.clone(),
        radius: 2.4,
        active: true,
        marker: group,
        onInteract: () => {
          api.root.remove(group);
          activeMarkers.delete(id);
          api.removeInteractable(id);
          treatsFound++;
          api.addScore(75);
          api.audio.playSfx('collect');
          api.spawnBurst(item.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 0xffd166, 12);
          api.ui.showToast(`Collected ${item.name}! (${treatsFound}/${TOTAL_TREATS})`, 2.0);
          updateGatherObjective();
        },
      });
    });

    updateGatherObjective();
  };

  // === DHOL RHYTHM MINI-GAME HELPERS ===
  const finishDholCelebration = () => {
    dholActive = false;
    api.audio.setMusicDucked(false);
    dholNotes.forEach((n) => n.el?.remove());
    dholNotes = [];
    api.ui.hideMinigameHud();
    stage = 'done';
    atmoTarget = 1.0;

    // Move villagers in a warm festive circle around the roaring bonfire
    simran.position.set(-2.2, 0, 0.6);
    simran.rotation.y = Math.PI * 0.35;
    gurpreet.position.set(2.6, 0, 0.3);
    gurpreet.rotation.y = -Math.PI * 0.45;
    bebeHarpreet.position.set(-2.7, 0, -2.4);
    bebeHarpreet.rotation.y = Math.PI * 0.6;
    friendKabir.position.set(2.3, 0, -3.1);
    friendKabir.rotation.y = -Math.PI * 0.75;
    friendMeera.position.set(-0.4, 0, -3.9);
    friendMeera.rotation.y = 0;

    // Scenic bonfire celebration framing
    api.setCameraOverride({
      position: new THREE.Vector3(0.4, 3.2, 6.2),
      lookAt: new THREE.Vector3(0, 1.35, -1.2),
      lerpSpeed: 3.5,
    });

    api.unlockPatch('courage');
    api.addScore(400);
    api.audio.playSfx('fanfare');
    api.spawnBurst(new THREE.Vector3(0, 1.8, -1.5), 0xffd166, 26);
    api.spawnBurst(new THREE.Vector3(-1.4, 1.6, -0.5), 0xff6b2b, 18);
    api.spawnBurst(new THREE.Vector3(1.4, 1.6, -0.5), 0xe84393, 18);

    api.showDialogue(
      [
        {
          speaker: 'Simran',
          text: 'Listen to that dhol! Every child in our village has warm winter clothes and books, and the whole courtyard is glowing together around the Lohri fire!',
        },
        {
          speaker: 'Simran',
          text: 'My grandmother tells me that courage isn\'t just about being brave for yourself. Sometimes, it means standing up when someone else needs you.',
        },
        {
          speaker: 'Ba (Memory Narration)',
          text: 'Like Dulla Bhatti in the old Lohri songs, true courage warms the coldest winter night. Let us stitch the Courage Patch onto our Winter Quilt.',
        },
      ],
      () => {
        api.setCameraOverride(null);
        api.ui.showToast('Courage Patch Stitched onto Winter Quilt!', 3.8);
        api.showBaLetter('ch2_punjab', () => api.goToInterlude('ch3_tamilnadu'));
      },
    );
  };

  const attemptDholHit = () => {
    if (!dholActive || dholInputCooldown > 0) return;
    dholInputCooldown = 0.15;

    // Hit zone is centered around x = 23% (zone CSS: left 16%, width 14% => 16..30%)
    const hitNote = dholNotes.find((n) => !n.hit && n.x >= 11 && n.x <= 35);
    if (hitNote) {
      hitNote.hit = true;
      hitNote.el?.remove();
      dholHits++;
      dholStreak++;
      dholPulse = 1.0;
      dholZoneFlash = 0.22;

      const isPerfect = hitNote.x >= 17 && hitNote.x <= 29;
      if (isPerfect) {
        api.audio.playSfx('dhol_perfect', { volume: 0.82 });
        api.addScore(75);
        dholFeedbackText = dholStreak >= 3 ? `Perfect Beat! ${dholStreak}x Rhythm Streak! (+75)` : 'Perfect Beat! (+75)';
        api.spawnBurst(new THREE.Vector3(0, 1.5, -1.5), 0xffd166, 16);
      } else {
        api.audio.playSfx('dhol_hit', { volume: 0.78 });
        api.addScore(50);
        dholFeedbackText = 'Good Beat! (+50)';
        api.spawnBurst(new THREE.Vector3(0, 1.35, -1.5), 0xff8c2b, 12);
      }

      if (dholHeaderEl) {
        dholHeaderEl.textContent = `Lohri Dhol Rhythm — Beats: ${dholHits}/${DHOL_GOAL}`;
      }
      if (dholFeedbackEl) {
        dholFeedbackEl.textContent = dholFeedbackText;
      }

      if (dholHits >= DHOL_GOAL) {
        finishDholCelebration();
      }
    } else {
      dholStreak = 0;
      api.audio.playSfx('dhol_miss', { volume: 0.6 });
      dholFeedbackText = 'Wait for the golden beat to enter the lit zone!';
      if (dholFeedbackEl) {
        dholFeedbackEl.textContent = dholFeedbackText;
      }
    }
  };

  const startDholMinigame = () => {
    dholActive = true;
    api.audio.setMusicDucked(true);
    dholHits = 0;
    dholStreak = 0;
    dholNotes = [];
    dholSpawnTimer = 0.25;
    dholInputCooldown = 0;
    atmoTarget = 1.0;

    // Frame the player, Simran, Dhol drum, and glowing evening bonfire cleanly
    api.setCameraOverride({
      position: new THREE.Vector3(0.2, 3.0, 6.4),
      lookAt: new THREE.Vector3(0.4, 1.2, -0.8),
      lerpSpeed: 4.5,
    });

    const container = api.ui.getMinigameHudContainer();
    container.innerHTML = `
      <div id="dhol-header" style="font-family:'SpectralBold',serif;font-size:19px;color:#ffd166;">Lohri Dhol Rhythm — Beats: 0/${DHOL_GOAL}</div>
      <div id="dhol-track"><div id="dhol-zone"></div></div>
      <div id="dhol-feedback">Press SPACE / E or Tap the Drum when the beat enters the lit zone!</div>
      <button id="dhol-beat-btn" class="btn btn-primary" type="button">Beat Dhol (SPACE / E)</button>
    `;
    dholHeaderEl = container.querySelector('#dhol-header');
    dholTrackEl = container.querySelector('#dhol-track');
    dholZoneEl = container.querySelector('#dhol-zone');
    dholFeedbackEl = container.querySelector('#dhol-feedback');
    const beatBtn = container.querySelector('#dhol-beat-btn') as HTMLButtonElement | null;
    if (beatBtn) {
      beatBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        attemptDholHit();
      });
    }

    api.ui.showToast('Play the Dhol around the Lohri bonfire!', 2.6);
  };

  // === INTERACTABLES ===
  api.registerInteractable({
    id: 'ch2_simran',
    label: 'Talk to Simran',
    position: new THREE.Vector3(-2.3, 0.4, 1.3),
    radius: 2.7,
    active: true,
    onInteract: () => {
      if (stage === 'talk_simran') {
        api.showDialogue(
          [
            {
              speaker: 'Ba (Memory Narration)',
              text: 'Every January in Punjab, families gather around the Lohri bonfire as the winter sun dips behind the golden mustard fields. They sing of Dulla Bhatti — a folk hero remembered for his courage, generosity, and standing up to protect vulnerable daughters when no one else would.',
            },
            {
              speaker: 'Simran',
              text: 'Sat Sri Akal! Welcome to our village for Lohri! Inspired by Dulla Bhatti\'s kindness, we are organizing a community bonfire with warm winter clothes and books for children in need.',
            },
            {
              speaker: 'Simran',
              text: 'Four donation packages got misplaced around the veranda, the golden mustard fields, the sugarcane lane, and the village well — and we still need our roasted peanuts, popcorn, rewri, and gajak!',
            },
            {
              speaker: 'Simran',
              text: 'Could you help gather them before evening falls so everyone can celebrate together?',
            },
          ],
          () => {
            stage = 'gather';
            spawnGatherables();
          },
        );
      } else if (stage === 'dhol') {
        startDholMinigame();
      } else if (stage === 'done') {
        api.goToInterlude('ch3_tamilnadu');
      } else {
        api.showDialogue([
          {
            speaker: 'Simran',
            text: `We still need ${TOTAL_PACKAGES - packagesFound} donation packages and ${TOTAL_TREATS - treatsFound} Lohri treats. Check the veranda, the golden mustard fields, the sugarcane path, the village well, and the charpais!`,
          },
        ]);
      }
    },
  });

  api.registerInteractable({
    id: 'ch2_dhol_drum',
    label: 'Play the Lohri Dhol',
    position: new THREE.Vector3(2.35, 0.5, 0.85),
    radius: 2.6,
    active: true,
    onInteract: () => {
      if (stage === 'dhol') {
        startDholMinigame();
      } else if (stage === 'talk_simran') {
        api.audio.playSfx('dhol_hit', { volume: 0.65 });
        dholPulse = 0.8;
        api.showDialogue([
          { speaker: 'Gurpreet', text: 'That dhol has a rich winter voice! Speak with Simran beside the fire first — once the packages and treats are ready, we will play together!' },
        ]);
      } else if (stage === 'gather') {
        api.audio.playSfx('dhol_hit', { volume: 0.65 });
        dholPulse = 0.8;
        api.showDialogue([
          { speaker: 'Gurpreet', text: 'Once you finish gathering the donation packages and Lohri treats, come back here and we will wake the whole village with our dhol rhythm!' },
        ]);
      }
    },
  });

  api.registerInteractable({
    id: 'ch2_bebe',
    label: 'Talk to Bebe Harpreet',
    position: new THREE.Vector3(-3.8, 0.4, -2.6),
    radius: 2.5,
    active: true,
    onInteract: () => {
      api.showDialogue([
        {
          speaker: 'Bebe Harpreet',
          text: 'Look at the bright Phulkari embroidery hanging on the courtyard walls — every stitch carries a blessing of warmth and courage for our neighbours.',
        },
        {
          speaker: 'Bebe Harpreet',
          text: 'When we share peanuts, popcorn, rewri, and gajak around the fire, we remind each other that no one faces winter alone.',
        },
      ]);
    },
  });

  api.setObjective('Speak with Simran beside the Lohri bonfire in the Punjabi village.');
  api.setObjectiveTarget(currentTarget);
  api.audio.startLohriAmbience();

  return {
    id: 'ch2_punjab',
    spawnPos: new THREE.Vector3(0, 0, 11.5),
    spawnYaw: 0,
    bgm: 'punjab',
    skyZenith: 0x3a4a78,
    skyHorizon: 0xf2994a,
    skyGround: 0x6e442c,
    fogColor: 0xd98c54,
    fogDensity: 0.0095,
    sunColor: 0xffbe6b,
    sunIntensity: 2.2,
    sunPosition: new THREE.Vector3(-24, 15, -18),
    hemiSky: 0xffcfa0,
    hemiGround: 0x6b4530,
    hemiIntensity: 1.28,
    getObjectivePos: () => currentTarget,

    update: (dt: number, elapsed: number, input: InputState) => {
      // Smoothly transition warm sunset -> cozy evening bonfire atmosphere
      if (Math.abs(atmoProgress - atmoTarget) > 0.002) {
        atmoProgress = THREE.MathUtils.lerp(atmoProgress, atmoTarget, Math.min(1, dt * 1.1));
        applyAtmosphere(atmoProgress);
      }

      // Spatial bonfire crackle & evening cricket ambiance
      api.audio.updateLohriAmbience(dt, {
        playerX: api.player.position.x,
        playerZ: api.player.position.z,
        atmoProgress,
        dholActive,
      });

      // Animate bonfire flames, flickering firelight, lanterns, living crowds & Bhangra/Gidda
      bhangraGroup.update(elapsed, dt, input);
      enhancements.update(dt, elapsed, atmoProgress);
      bonfire.update(elapsed);
      const baseFireIntensity = THREE.MathUtils.lerp(10, 22, atmoProgress);
      fireLight.intensity = baseFireIntensity + Math.sin(elapsed * 12.5) * 2.8 + Math.cos(elapsed * 19) * 1.1;

      for (const em of embers) {
        em.mesh.position.y += em.speedY * dt * (1 + atmoProgress * 0.5);
        const yFrac = Math.min(1, Math.max(0, (em.mesh.position.y - 0.5) / em.maxY));
        const swirl = elapsed * 1.4 + em.phase;
        em.mesh.position.x = em.baseX + Math.cos(swirl) * (em.radius + yFrac * 0.65);
        em.mesh.position.z = em.baseZ + Math.sin(swirl) * (em.radius + yFrac * 0.65);
        const s = Math.max(0.05, 1 - yFrac * 0.85);
        em.mesh.scale.setScalar(s);
        if (em.mesh.position.y > em.maxY) {
          em.mesh.position.y = 0.55;
        }
      }

      // Gentle diya flame flicker
      diyaFlames.forEach((f, idx) => {
        const s = 0.9 + Math.sin(elapsed * 11 + idx * 1.7) * 0.16;
        f.scale.set(1, s, 1);
      });

      // Rotate objective beacons
      for (const { marker } of activeMarkers.values()) {
        marker.rotation.y = elapsed * 2.2;
      }

      // Dhol drum elastic pulse feedback
      if (dholPulse > 0) {
        dholPulse = Math.max(0, dholPulse - dt * 4.5);
        const sc = 1 + Math.sin(dholPulse * Math.PI) * 0.14;
        dholMesh.scale.set(sc, sc, sc);
      } else {
        dholMesh.scale.set(1, 1, 1);
      }

      // Subtle joyful villager sway / bounce during dhol rhythm & celebration
      celebratingVillagers.forEach((v, idx) => {
        if (dholActive || stage === 'done') {
          const bounce = Math.abs(Math.sin(elapsed * 5.2 + idx * 0.9)) * (dholActive ? 0.14 : 0.08);
          v.position.y = bounce;
        } else {
          v.position.y = 0;
        }
      });

      // === DHOL RHYTHM MINI-GAME LOOP ===
      if (dholActive) {
        dholSpawnTimer -= dt;
        dholInputCooldown = Math.max(0, dholInputCooldown - dt);

        if (dholZoneFlash > 0) {
          dholZoneFlash -= dt;
          dholZoneEl?.classList.toggle('hit-flash', dholZoneFlash > 0);
        }

        if (dholSpawnTimer <= 0 && dholTrackEl) {
          const noteEl = document.createElement('div');
          noteEl.className = 'dhol-note';
          noteEl.style.left = '100%';
          dholTrackEl.appendChild(noteEl);
          dholNotes.push({ id: nextNoteId++, x: 100, hit: false, el: noteEl });
          dholSpawnTimer = 1.05;
        }

        for (const n of dholNotes) {
          if (n.hit) continue;
          n.x -= dt * 42;
          if (n.el) {
            n.el.style.left = `${n.x.toFixed(1)}%`;
          }
          if (n.x < -8) {
            n.hit = true;
            n.el?.remove();
          }
        }
        dholNotes = dholNotes.filter((n) => !n.hit);

        if (input.jumpPressed || input.interactPressed) {
          attemptDholHit();
        }
      }
    },

    dispose: () => {
      bhangraGroup.dispose?.();
      enhancements.dispose();
      api.audio.setMusicDucked(false);
      api.audio.stopLohriAmbience();
      dholNotes.forEach((n) => n.el?.remove());
      dholNotes = [];
      api.setCameraOverride(null);
      api.ui.hideMinigameHud();
    },
  };
}
