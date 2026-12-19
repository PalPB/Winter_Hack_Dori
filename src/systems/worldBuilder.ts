import * as THREE from 'three';
import type { ChapterAPI } from '../types';

export function addGround(
  api: ChapterAPI,
  width: number,
  depth: number,
  mat: THREE.Material,
  y = 0,
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(width, depth);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = y;
  mesh.receiveShadow = true;
  api.root.add(mesh);
  api.physics.groundY = y;
  api.physics.minX = -width * 0.5 + 1.2;
  api.physics.maxX = width * 0.5 - 1.2;
  api.physics.minZ = -depth * 0.5 + 1.2;
  api.physics.maxZ = depth * 0.5 - 1.2;
  return mesh;
}

export function addSolidBox(
  api: ChapterAPI,
  cx: number,
  cy: number,
  cz: number,
  sx: number,
  sy: number,
  sz: number,
  mat: THREE.Material,
  tag?: string,
  collide = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
  mesh.position.set(cx, cy, cz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  api.root.add(mesh);
  if (collide) {
    api.physics.addBox(cx, cy, cz, sx, sy, sz, tag);
  }
  return mesh;
}

/**
 * Builds an authentic Old Ahmedabad Gujarati Pol House with plaster body,
 * carved dark teak wooden facade trim, projecting jharokha window,
 * colourful door, and walkable rooftop with low parapet walls!
 */
export function addPolHouse(
  api: ChapterAPI,
  opts: {
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    wallTint: number;
    doorTint?: number;
    jharokhaSide?: 'north' | 'south' | 'east' | 'west';
    openParapetSides?: Array<'north' | 'south' | 'east' | 'west'>;
  },
): void {
  const { x, z, w, d, h, wallTint, doorTint = 0x1e847f, jharokhaSide = 'south', openParapetSides = [] } = opts;
  const wallMat = api.assets.makeTexMaterial(api.assets.textures.gujaratiPlaster, wallTint, 0.86, Math.max(1, Math.round(w / 4)), Math.max(1, Math.round(h / 3)));
  const woodMat = api.assets.makeTexMaterial(api.assets.textures.carvedWood, 0xf2d9be, 0.76, 2, 1);
  const roofMat = api.assets.makeTexMaterial(api.assets.textures.cobblestone, 0xe8d5b8, 0.9, Math.max(1, Math.round(w / 3)), Math.max(1, Math.round(d / 3)));
  const doorMat = new THREE.MeshStandardMaterial({ color: doorTint, roughness: 0.7 });

  // Main building volume (walkable top at y = h)
  addSolidBox(api, x, h * 0.5, z, w, h, d, wallMat, 'building', true);

  // Rooftop floor slab accent
  const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.14, d + 0.16), roofMat);
  slab.position.set(x, h - 0.04, z);
  slab.receiveShadow = true;
  api.root.add(slab);

  // Carved wooden horizontal cornice band
  const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.32, d + 0.24), woodMat);
  band.position.set(x, h * 0.52, z);
  band.castShadow = true;
  api.root.add(band);

  // Low rooftop parapets (leaving open sides where stairs/bridges connect)
  const ph = 0.65;
  const pt = 0.26;
  if (!openParapetSides.includes('north')) {
    addSolidBox(api, x, h + ph * 0.5, z - d * 0.5 + pt * 0.5, w, ph, pt, wallMat, 'parapet', true);
  }
  if (!openParapetSides.includes('south')) {
    addSolidBox(api, x, h + ph * 0.5, z + d * 0.5 - pt * 0.5, w, ph, pt, wallMat, 'parapet', true);
  }
  if (!openParapetSides.includes('west')) {
    addSolidBox(api, x - w * 0.5 + pt * 0.5, h + ph * 0.5, z, pt, ph, d, wallMat, 'parapet', true);
  }
  if (!openParapetSides.includes('east')) {
    addSolidBox(api, x + w * 0.5 - pt * 0.5, h + ph * 0.5, z, pt, ph, d, wallMat, 'parapet', true);
  }

  // Projecting Jharokha bay window & wooden door on chosen facade
  const jhGroup = new THREE.Group();
  const winGlow = new THREE.MeshStandardMaterial({
    color: 0xffd28a,
    emissive: 0xd98a36,
    emissiveIntensity: 0.28,
    roughness: 0.4,
  });
  const jBox = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.5, 0.55), woodMat);
  jBox.position.set(0, h * 0.68, 0.25);
  jBox.castShadow = true;
  jhGroup.add(jBox);

  const jPane = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 0.08), winGlow);
  jPane.position.set(0, h * 0.68, 0.52);
  jhGroup.add(jPane);

  const jRoof = new THREE.Mesh(new THREE.ConeGeometry(1.25, 0.55, 4), woodMat);
  jRoof.rotation.y = Math.PI / 4;
  jRoof.position.set(0, h * 0.68 + 0.98, 0.26);
  jhGroup.add(jRoof);

  // Carved doorway at street level
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.3, 0.18), woodMat);
  doorFrame.position.set(0, 1.15, 0.06);
  jhGroup.add(doorFrame);
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.05, 0.22), doorMat);
  doorPanel.position.set(0, 1.05, 0.08);
  jhGroup.add(doorPanel);

  if (jharokhaSide === 'south') {
    jhGroup.position.set(x, 0, z + d * 0.5);
  } else if (jharokhaSide === 'north') {
    jhGroup.position.set(x, 0, z - d * 0.5);
    jhGroup.rotation.y = Math.PI;
  } else if (jharokhaSide === 'east') {
    jhGroup.position.set(x + w * 0.5, 0, z);
    jhGroup.rotation.y = Math.PI / 2;
  } else {
    jhGroup.position.set(x - w * 0.5, 0, z);
    jhGroup.rotation.y = -Math.PI / 2;
  }
  api.root.add(jhGroup);
}

/**
 * Builds a walkable wooden staircase with matching RampCollider so the player smoothly runs up & down!
 */
export function addStaircase(
  api: ChapterAPI,
  opts: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    yStart: number;
    yEnd: number;
    axis: 'x' | 'z';
    steps?: number;
  },
): void {
  const { minX, maxX, minZ, maxZ, yStart, yEnd, axis, steps = 10 } = opts;
  const woodMat = api.assets.makeTexMaterial(api.assets.textures.carvedWood, 0xf2d9be, 0.78, 1, 1);
  const railMat = new THREE.MeshStandardMaterial({ color: 0x8a5430, roughness: 0.75 });

  api.physics.addRamp({ minX, maxX, minZ, maxZ, yStart, yEnd, axis });

  const w = maxX - minX;
  const d = maxZ - minZ;
  for (let i = 0; i < steps; i++) {
    const t0 = i / steps;
    const t1 = (i + 1) / steps;
    const stepTop = yStart + (yEnd - yStart) * t1;
    const stepH = Math.max(0.22, stepTop - Math.min(yStart, yEnd));
    let sx = w;
    let sz = d;
    let cx = (minX + maxX) * 0.5;
    let cz = (minZ + maxZ) * 0.5;
    if (axis === 'x') {
      sx = w / steps + 0.04;
      cx = minX + w * ((t0 + t1) * 0.5);
    } else {
      sz = d / steps + 0.04;
      cz = minZ + d * ((t0 + t1) * 0.5);
    }
    const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(sx, stepH, sz), woodMat);
    stepMesh.position.set(cx, Math.min(yStart, yEnd) + stepH * 0.5, cz);
    stepMesh.castShadow = true;
    stepMesh.receiveShadow = true;
    api.root.add(stepMesh);
  }

  // Side railing posts
  const post1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.0, 0.12), railMat);
  post1.position.set(minX + 0.08, yStart + 0.5, minZ + 0.08);
  api.root.add(post1);
  const post2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.0, 0.12), railMat);
  post2.position.set(maxX - 0.08, yEnd + 0.5, maxZ - 0.08);
  api.root.add(post2);
}

/**
 * Builds a visible bamboo/wooden ladder with matching LadderCollider.
 */
export function addLadder(
  api: ChapterAPI,
  x: number,
  z: number,
  minY: number,
  maxY: number,
  exitX: number,
  exitZ: number,
  rotY = 0,
): void {
  const mat = new THREE.MeshStandardMaterial({ color: 0xa46c36, roughness: 0.78 });
  const h = maxY - minY;
  const group = new THREE.Group();
  group.position.set(x, minY, z);
  group.rotation.y = rotY;

  for (const sx of [-0.28, 0.28]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, h + 0.3, 6), mat);
    rail.position.set(sx, h * 0.5, 0);
    rail.castShadow = true;
    group.add(rail);
  }
  const rungs = Math.max(4, Math.floor(h / 0.42));
  for (let i = 0; i < rungs; i++) {
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.56, 6), mat);
    rung.rotation.z = Math.PI / 2;
    rung.position.set(0, 0.3 + i * (h / rungs), 0);
    group.add(rung);
  }
  api.root.add(group);
  api.physics.addLadder({ x, z, radius: 0.85, minY, maxY, exitX, exitZ });
}

/**
 * Festive Indian marigold / tricolour bunting garland strung between two points.
 */
export function addFestiveBunting(
  api: ChapterAPI,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  colors: number[] = [0xf0932b, 0xffd166, 0xe74c3c, 0x1e847f],
): void {
  const count = 9;
  const curvePts: THREE.Vector3[] = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const p = new THREE.Vector3().lerpVectors(p1, p2, t);
    p.y -= Math.sin(t * Math.PI) * 0.65;
    curvePts.push(p);
    if (i > 0 && i < count) {
      const flag = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 0.32, 3),
        new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.65 }),
      );
      flag.rotation.x = Math.PI;
      flag.position.copy(p).add(new THREE.Vector3(0, -0.16, 0));
      api.root.add(flag);
    }
  }
  const lineGeo = new THREE.BufferGeometry().setFromPoints(curvePts);
  const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0x3b2818 }));
  api.root.add(line);
}

/**
 * Glowing beacon orb / pickup marker for collectibles & quest points.
 */
export function createBeaconMarker(color = 0xffd166, scale = 1.0): THREE.Group {
  const g = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24 * scale, 0),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.4,
      roughness: 0.25,
    }),
  );
  core.position.y = 0.55 * scale;
  g.add(core);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.36 * scale, 0.035 * scale, 8, 20),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: color,
      emissiveIntensity: 1.1,
    }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.12;
  g.add(ring);

  return g;
}

/**
 * Stylized bonfire with logs, glowing embers, and animated flame cones.
 */
export function createBonfire(scale = 1.0): { group: THREE.Group; update: (elapsed: number) => void } {
  const group = new THREE.Group();
  const logMat = new THREE.MeshStandardMaterial({ color: 0x4e301d, roughness: 0.9 });
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * scale, 0.12 * scale, 1.4 * scale, 7), logMat);
    log.position.set(Math.cos(ang) * 0.45 * scale, 0.35 * scale, Math.sin(ang) * 0.45 * scale);
    log.rotation.z = Math.cos(ang) * 0.6;
    log.rotation.x = -Math.sin(ang) * 0.6;
    log.castShadow = true;
    group.add(log);
  }

  const flames: THREE.Mesh[] = [];
  const flameCols = [0xff6b2b, 0xffae34, 0xffe066];
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(
      new THREE.ConeGeometry((0.55 - i * 0.13) * scale, (1.45 + i * 0.28) * scale, 7),
      new THREE.MeshStandardMaterial({
        color: flameCols[i],
        emissive: flameCols[i],
        emissiveIntensity: 1.65,
        transparent: true,
        opacity: 0.88 - i * 0.12,
      }),
    );
    f.position.y = (0.72 + i * 0.14) * scale;
    flames.push(f);
    group.add(f);
  }

  return {
    group,
    update: (elapsed: number) => {
      flames.forEach((f, i) => {
        const s = 1 + Math.sin(elapsed * (9 + i * 3) + i * 1.7) * 0.16;
        f.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
        f.rotation.y = elapsed * (1.2 + i * 0.5);
      });
    },
  };
}

/**
 * Stylized tropical / Indian village tree (neem / mango / coconut palm).
 */
export function addTree(
  api: ChapterAPI,
  x: number,
  z: number,
  type: 'neem' | 'palm' = 'neem',
  scale = 1.0,
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: type === 'palm' ? 0x3b8c4a : 0x3d7a3a, roughness: 0.78 });

  if (type === 'palm') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * scale, 0.24 * scale, 5.4 * scale, 7), trunkMat);
    trunk.position.y = 2.7 * scale;
    trunk.rotation.z = 0.06;
    trunk.castShadow = true;
    g.add(trunk);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.BoxGeometry(0.45 * scale, 0.08 * scale, 2.1 * scale), leafMat);
      frond.position.set(Math.cos(ang) * 0.95 * scale, 5.2 * scale, Math.sin(ang) * 0.95 * scale);
      frond.rotation.y = -ang + Math.PI / 2;
      frond.rotation.x = 0.32;
      frond.castShadow = true;
      g.add(frond);
    }
  } else {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.28 * scale, 2.4 * scale, 7), trunkMat);
    trunk.position.y = 1.2 * scale;
    trunk.castShadow = true;
    g.add(trunk);
    const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55 * scale, 1), leafMat);
    canopy.position.y = 3.2 * scale;
    canopy.castShadow = true;
    g.add(canopy);
  }
  api.root.add(g);
  api.physics.addBox(x, 1.2, z, 0.6 * scale, 2.4 * scale, 0.6 * scale, 'tree');
}
