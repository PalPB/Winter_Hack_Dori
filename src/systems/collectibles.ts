import * as THREE from 'three';

/**
 * Subtle glowing ground halo ring so players can spot real 3D collectibles & objectives
 * without showing generic floating stars/octahedrons.
 */
export function createGroundHalo(color = 0xffd166, radius = 0.52): THREE.Group {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.032, 8, 24),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: color,
      emissiveIntensity: 1.25,
      roughness: 0.3,
    }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.06;
  g.add(ring);
  return g;
}

/**
 * Chapter 1 (Ahmedabad): Tangled Kite-String Spool (Firki) & Manja Fragment.
 */
export function createKiteStringCollectible(): THREE.Group {
  const g = new THREE.Group();
  g.add(createGroundHalo(0xffd166, 0.46));

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x9c5a2b, roughness: 0.72 });
  const stringMat = new THREE.MeshStandardMaterial({
    color: 0xff4d6d,
    emissive: 0xd62839,
    emissiveIntensity: 0.45,
    roughness: 0.45,
  });

  const spoolGroup = new THREE.Group();
  spoolGroup.position.y = 0.38;
  spoolGroup.rotation.z = 0.32;

  // Wooden axle & end flanges
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.62, 8), woodMat);
  spoolGroup.add(axle);

  for (const sy of [-0.19, 0.19]) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 12), woodMat);
    disc.position.y = sy;
    disc.castShadow = true;
    spoolGroup.add(disc);
  }

  // Wound kite string core
  const wound = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.34, 12), stringMat);
  wound.castShadow = true;
  spoolGroup.add(wound);

  // Tangled loose loops of manja thread around the spool
  for (let i = 0; i < 3; i++) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.18 + i * 0.045, 0.014, 6, 16), stringMat);
    loop.rotation.set(i * 0.9, i * 1.1, 0.5);
    spoolGroup.add(loop);
  }

  g.add(spoolGroup);
  return g;
}

/**
 * Chapter 2 (Punjab): Distinct traditional Lohri treats in gleaming brass thalis.
 */
export function createLohriTreatCollectible(type: 'peanuts' | 'popcorn' | 'rewri' | 'gajak'): THREE.Group {
  const g = new THREE.Group();
  g.add(createGroundHalo(0xffd166, 0.42));

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe0ac38, roughness: 0.32, metalness: 0.6 });
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.09, 16), brassMat);
  rim.position.y = 0.055;
  rim.castShadow = true;
  g.add(rim);

  if (type === 'peanuts') {
    const shellMat = new THREE.MeshStandardMaterial({ color: 0xd49a52, roughness: 0.85 });
    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2;
      const r = i === 0 ? 0 : 0.13;
      const nut = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.08, 4, 8), shellMat);
      nut.position.set(Math.cos(ang) * r, 0.13 + (i % 2) * 0.03, Math.sin(ang) * r);
      nut.rotation.set(Math.PI / 2, ang, 0.3);
      g.add(nut);
    }
  } else if (type === 'popcorn') {
    const puffMat = new THREE.MeshStandardMaterial({ color: 0xfff7d6, roughness: 0.9 });
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const r = (i % 3) * 0.085;
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.065, 0), puffMat);
      puff.position.set(Math.cos(ang) * r, 0.13 + (i < 4 ? 0.07 : 0), Math.sin(ang) * r);
      g.add(puff);
    }
  } else if (type === 'rewri') {
    const rewriMat = new THREE.MeshStandardMaterial({ color: 0xf4ce85, roughness: 0.72 });
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const r = i < 2 ? 0.05 : 0.14;
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.032, 10), rewriMat);
      disc.position.set(Math.cos(ang) * r, 0.12 + (i % 3) * 0.025, Math.sin(ang) * r);
      disc.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.25;
      g.add(disc);
    }
  } else {
    // Sesame Gajak brittle slabs stacked neatly
    const gajakMat = new THREE.MeshStandardMaterial({ color: 0xc68238, roughness: 0.68 });
    for (let i = 0; i < 4; i++) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.14), gajakMat);
      slab.position.set((i % 2 === 0 ? -0.05 : 0.05), 0.12 + Math.floor(i / 2) * 0.045, (i % 2 === 0 ? 0.04 : -0.04));
      slab.rotation.y = i * 0.35;
      g.add(slab);
    }
  }

  return g;
}

/**
 * Chapter 3 (Tamil Nadu): Tied Sugarcane Bundle.
 */
export function createSugarcaneBundleCollectible(): THREE.Group {
  const g = new THREE.Group();
  g.add(createGroundHalo(0x2ecc71, 0.54));

  const stalkMat = new THREE.MeshStandardMaterial({ color: 0x6ba342, roughness: 0.68 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e8b57, roughness: 0.78 });
  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xd63031, roughness: 0.6 });

  const offsets: Array<[number, number, number]> = [
    [0, 0, 0],
    [0.09, 0.04, 0.06],
    [-0.09, 0.03, -0.05],
    [0.04, -0.08, -0.04],
    [-0.05, 0.08, 0.05],
  ];
  offsets.forEach(([ox, oz, tilt]) => {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 1.35, 7), stalkMat);
    stalk.position.set(ox, 0.68, oz);
    stalk.rotation.z = tilt;
    stalk.castShadow = true;
    g.add(stalk);
  });

  // Festive red tie around the bundle
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 6, 14), ribbonMat);
  tie.rotation.x = Math.PI / 2;
  tie.position.y = 0.62;
  g.add(tie);

  // Leafy fronds at top
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.45), leafMat);
    leaf.position.set(Math.cos(ang) * 0.18, 1.32, Math.sin(ang) * 0.18);
    leaf.rotation.y = -ang + Math.PI / 2;
    leaf.rotation.x = 0.4;
    g.add(leaf);
  }

  return g;
}

/**
 * Chapter 3 (Tamil Nadu): Woven Harvest Basket of Fresh Golden Rice Grains.
 */
export function createRiceBasketCollectible(): THREE.Group {
  const g = new THREE.Group();
  g.add(createGroundHalo(0xf6b93b, 0.52));

  const basketMat = new THREE.MeshStandardMaterial({ color: 0xb88644, roughness: 0.88 });
  const riceMat = new THREE.MeshStandardMaterial({ color: 0xf6d365, roughness: 0.72 });

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.26, 0.28, 14), basketMat);
  bowl.position.y = 0.15;
  bowl.castShadow = true;
  g.add(bowl);

  const mound = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 8), riceMat);
  mound.scale.set(1, 0.48, 1);
  mound.position.y = 0.28;
  g.add(mound);

  // Decorative rice sheaves poking out
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + 0.4;
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.36, 5), riceMat);
    stalk.position.set(Math.cos(ang) * 0.16, 0.42, Math.sin(ang) * 0.16);
    stalk.rotation.z = Math.cos(ang) * 0.45;
    stalk.rotation.x = Math.sin(ang) * 0.45;
    g.add(stalk);
  }

  return g;
}

/**
 * Chapter 3 (Tamil Nadu): Wooden Irrigation Sluice Gate Lever.
 */
export function createSluiceLeverProp(): THREE.Group {
  const g = new THREE.Group();
  g.add(createGroundHalo(0x38a3c7, 0.56));

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.82 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x4a5568, metalness: 0.5, roughness: 0.5 });

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.9, 1.3), woodMat);
  frame.position.y = 0.45;
  frame.castShadow = true;
  g.add(frame);

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 8), ironMat);
  handle.position.set(0.18, 0.78, 0);
  handle.rotation.z = -0.45;
  g.add(handle);

  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshStandardMaterial({ color: 0x38a3c7, emissive: 0x1b6d8a, emissiveIntensity: 0.4 }));
  knob.position.set(0.36, 1.14, 0);
  g.add(knob);

  return g;
}

/**
 * Chapter 3 (Tamil Nadu): Brass Bowl of White Rice Flour for drawing the Kolam.
 */
export function createKolamFlourBowlProp(): THREE.Group {
  const g = new THREE.Group();
  g.add(createGroundHalo(0xffd166, 0.5));

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xdca438, metalness: 0.55, roughness: 0.35 });
  const flourMat = new THREE.MeshStandardMaterial({ color: 0xfffdf8, roughness: 0.92 });

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.18, 0.16, 14), brassMat);
  bowl.position.y = 0.09;
  bowl.castShadow = true;
  g.add(bowl);

  const flour = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 12), flourMat);
  flour.position.y = 0.22;
  g.add(flour);

  return g;
}

/**
 * Chapter 3 (Tamil Nadu): Marigold Garland & Sweet Sugarcane Tray for Mattu Pongal.
 */
export function createGarlandTrayProp(): THREE.Group {
  const g = new THREE.Group();
  g.add(createGroundHalo(0xf0932b, 0.48));

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xdca438, metalness: 0.55, roughness: 0.35 });
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.06, 16), brassMat);
  tray.position.y = 0.05;
  g.add(tray);

  const marigold = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.055, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xf0932b, emissive: 0xb85600, emissiveIntensity: 0.25, roughness: 0.7 }),
  );
  marigold.rotation.x = Math.PI / 2;
  marigold.position.y = 0.12;
  g.add(marigold);

  return g;
}

/**
 * Chapter 4 (Assam): Magh Bihu Feast Ingredients (Sticky Bora Rice, Black Sesame Til, Sweet Jaggery Gur).
 */
export function createAssamIngredientCollectible(type: 'rice' | 'sesame' | 'jaggery'): THREE.Group {
  const g = new THREE.Group();
  g.add(createGroundHalo(0x1e847f, 0.48));

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e8b47, roughness: 0.72 });
  const bananaLeaf = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.025, 16), leafMat);
  bananaLeaf.scale.set(1.15, 1, 0.85);
  bananaLeaf.position.y = 0.03;
  g.add(bananaLeaf);

  if (type === 'rice') {
    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.2, 0.18, 12),
      new THREE.MeshStandardMaterial({ color: 0x9c5a34, roughness: 0.84 }),
    );
    bowl.position.y = 0.12;
    g.add(bowl);
    const mound = new THREE.Mesh(
      new THREE.SphereGeometry(0.25, 12, 8),
      new THREE.MeshStandardMaterial({ color: 0xfbf8f1, roughness: 0.85 }),
    );
    mound.scale.set(1, 0.55, 1);
    mound.position.y = 0.22;
    g.add(mound);
  } else if (type === 'sesame') {
    const dish = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.22, 0.12, 12),
      new THREE.MeshStandardMaterial({ color: 0xb5653b, roughness: 0.85 }),
    );
    dish.position.y = 0.09;
    g.add(dish);
    const til = new THREE.Mesh(
      new THREE.ConeGeometry(0.23, 0.18, 12),
      new THREE.MeshStandardMaterial({ color: 0x26262a, roughness: 0.88 }),
    );
    til.position.y = 0.2;
    g.add(til);
  } else {
    // Sweet Jaggery (Gur) golden-brown cones/blocks
    const gurMat = new THREE.MeshStandardMaterial({ color: 0xa65b1c, roughness: 0.55 });
    for (const [gx, gz, sc] of [[-0.12, 0.05, 1.0], [0.12, 0.06, 0.9], [0, -0.1, 1.1]]) {
      const block = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * sc, 0.11 * sc, 0.18 * sc, 8), gurMat);
      block.position.set(gx, 0.12 * sc, gz);
      block.castShadow = true;
      g.add(block);
    }
  }

  return g;
}

/**
 * Chapter 4 (Assam): Traditional Woven Assamese Bamboo Basket (Khorahi).
 */
export function createBambooBasketCollectible(): THREE.Group {
  const g = new THREE.Group();
  g.add(createGroundHalo(0xffd166, 0.56));

  const bambooMat = new THREE.MeshStandardMaterial({ color: 0xd4a762, roughness: 0.82 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x9c6e32, roughness: 0.78 });
  const gamosaMat = new THREE.MeshStandardMaterial({ color: 0xd63031, roughness: 0.7 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.24, 0.34, 14, 1, false), bambooMat);
  body.position.y = 0.2;
  body.castShadow = true;
  g.add(body);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.035, 8, 18), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.37;
  g.add(rim);

  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 6, 16, Math.PI), rimMat);
  handle.position.y = 0.37;
  g.add(handle);

  // Red woven Gamosa cloth peeking over the basket rim
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.06), gamosaMat);
  cloth.position.set(0.22, 0.3, 0.22);
  cloth.rotation.y = Math.PI / 4;
  g.add(cloth);

  return g;
}

/**
 * Chapter 5 (Prayagraj): Shining Brass Water Vessel (Kalash) with Mango Leaves.
 */
export function createBrassKalashCollectible(): THREE.Group {
  const g = new THREE.Group();
  g.add(createGroundHalo(0xffd166, 0.46));

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe6b43c, metalness: 0.68, roughness: 0.28 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e8b47, roughness: 0.7 });

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), brassMat);
  belly.position.y = 0.24;
  belly.castShadow = true;
  g.add(belly);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.16, 12), brassMat);
  neck.position.y = 0.46;
  g.add(neck);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 8, 14), brassMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.54;
  g.add(rim);

  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.015, 0.18), leafMat);
    leaf.position.set(Math.cos(ang) * 0.12, 0.56, Math.sin(ang) * 0.12);
    leaf.rotation.y = -ang + Math.PI / 2;
    leaf.rotation.x = 0.45;
    g.add(leaf);
  }

  return g;
}

/**
 * Chapter 5 (Prayagraj): Traditional Grass Broom & Basket for Tidying Camp.
 */
export function createCampBroomCollectible(): THREE.Group {
  const g = new THREE.Group();
  g.add(createGroundHalo(0xffd166, 0.5));

  const basket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.2, 0.26, 12),
    new THREE.MeshStandardMaterial({ color: 0xa67c46, roughness: 0.88 }),
  );
  basket.position.set(-0.14, 0.14, 0);
  basket.castShadow = true;
  g.add(basket);

  const broomHandle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.03, 0.65, 7),
    new THREE.MeshStandardMaterial({ color: 0xc99c54, roughness: 0.85 }),
  );
  broomHandle.position.set(0.16, 0.48, 0);
  broomHandle.rotation.z = -0.35;
  g.add(broomHandle);

  const bristles = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.36, 10),
    new THREE.MeshStandardMaterial({ color: 0xd9b36c, roughness: 0.92 }),
  );
  bristles.position.set(0.28, 0.18, 0);
  bristles.rotation.z = -0.35;
  g.add(bristles);

  return g;
}

/**
 * Chapter 5 (Prayagraj): Community Kitchen Brass Handis & Leaf Plates.
 */
export function createKitchenThaliProp(): THREE.Group {
  const g = new THREE.Group();
  g.add(createGroundHalo(0xffd166, 0.55));

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xdca438, metalness: 0.58, roughness: 0.32 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f8c4a, roughness: 0.78 });

  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), brassMat);
  pot.scale.set(1, 0.82, 1);
  pot.position.set(-0.22, 0.2, 0);
  g.add(pot);

  for (let i = 0; i < 3; i++) {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.17, 0.025, 12), leafMat);
    plate.position.set(0.24, 0.04 + i * 0.03, 0);
    g.add(plate);
  }

  return g;
}

/**
 * Chapter 6 (Republic Day Finale): Recognizable 3D Exhibition Station Displays.
 */
export function createExhibitionStationProp(type: 'photos' | 'objects' | 'quilt' | 'kite'): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.72 });

  if (type === 'photos') {
    // Framed festival photo easel
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.62, 0.06), woodMat);
    frame.position.set(0, 0.34, 0);
    frame.rotation.x = -0.22;
    g.add(frame);
    const pic = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.48, 0.07),
      new THREE.MeshStandardMaterial({ color: 0xff9933, emissive: 0xd97a29, emissiveIntensity: 0.25 }),
    );
    pic.position.set(0, 0.34, 0.01);
    pic.rotation.x = -0.22;
    g.add(pic);
  } else if (type === 'objects') {
    // Regional keepsake vessels (mini brass kalash + woven basket + drum)
    const kalash = createBrassKalashCollectible();
    kalash.scale.setScalar(0.65);
    kalash.position.set(-0.32, 0, 0);
    g.add(kalash);
    const basket = createBambooBasketCollectible();
    basket.scale.setScalar(0.62);
    basket.position.set(0.32, 0, 0);
    g.add(basket);
  } else if (type === 'quilt') {
    // 5-Patch Winter Quilt unfolded on table
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.06, 0.85),
      new THREE.MeshStandardMaterial({ color: 0xf5e6c8, roughness: 0.88 }),
    );
    base.position.y = 0.04;
    g.add(base);
    const patchCols = [0xe07a24, 0xc44536, 0x2e8b57, 0x1e847f, 0xd49a2a];
    patchCols.forEach((col, i) => {
      const p = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.03, 0.56),
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.2 }),
      );
      p.position.set(-0.54 + i * 0.27, 0.08, 0);
      g.add(p);
    });
  } else {
    // Multi-Region Tricolour Unity Kite displayed on stand
    const bands = [0xff9933, 0xffffff, 0x138808];
    bands.forEach((col, i) => {
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 0.04, 0.24),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 }),
      );
      b.position.set(0, 0.14 + i * 0.01, -0.24 + i * 0.24);
      g.add(b);
    });
    const chakra = new THREE.Mesh(
      new THREE.TorusGeometry(0.08, 0.015, 6, 16),
      new THREE.MeshStandardMaterial({ color: 0x000080 }),
    );
    chakra.rotation.x = Math.PI / 2;
    chakra.position.set(0, 0.18, 0);
    g.add(chakra);
  }

  return g;
}
