import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export interface VillagerPalette {
  kurta: number;
  vest: number;
  scarf: number;
  hair?: number;
}

export class AssetBank {
  public textures: {
    gujaratiPlaster: THREE.Texture;
    carvedWood: THREE.Texture;
    cobblestone: THREE.Texture;
    punjabBrick: THREE.Texture;
    phulkari: THREE.Texture;
  };

  private gltfLoader = new GLTFLoader();
  private models = new Map<string, THREE.Group>();

  constructor() {
    const texLoader = new THREE.TextureLoader();
    const loadTex = (url: string, rx: number, ry: number) => {
      const t = texLoader.load(url);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      return t;
    };

    this.textures = {
      gujaratiPlaster: loadTex('assets/textures/gujarati_plaster.jpg', 2, 2),
      carvedWood: loadTex('assets/textures/carved_wood.jpg', 2, 2),
      cobblestone: loadTex('assets/textures/cobblestone.jpg', 8, 8),
      punjabBrick: loadTex('assets/textures/punjab_brick.jpg', 3, 2),
      phulkari: loadTex('assets/textures/phulkari.jpg', 1, 1),
    };
  }

  public async loadAll(): Promise<void> {
    const names = ['player', 'villager', 'chabutra', 'kite', 'bird', 'dhol', 'charpai', 'package'];
    await Promise.all(
      names.map(async (name) => {
        try {
          const gltf = await this.gltfLoader.loadAsync(`assets/models/${name}.glb`);
          gltf.scene.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
            }
          });
          this.models.set(name, gltf.scene);
        } catch (err) {
          console.warn(`Failed to load model ${name}.glb`, err);
        }
      }),
    );
  }

  public clonePlayer(): THREE.Group {
    const base = this.models.get('player');
    if (base) {
      const clone = base.clone(true);
      const playerPalette: Record<string, number> = {
        Kurta: 0xf0932b,
        Vest: 0x243b6b,
        Pants: 0xf2eadc,
        Scarf: 0xd63031,
        Skin: 0xc4865c,
        Hair: 0x1d1715,
        Shoe: 0x5c361e,
        Eye: 0x121010,
      };
      clone.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh || !mesh.material) return;
        const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
        if (playerPalette[mat.name] !== undefined) {
          mat.color.setHex(playerPalette[mat.name]);
        }
        mesh.material = mat;
      });
      return clone;
    }
    const g = new THREE.Group();
    const m = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.28, 1.0, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0xf0932b }),
    );
    m.position.y = 0.8;
    g.add(m);
    return g;
  }

  public cloneVillager(palette?: VillagerPalette): THREE.Group {
    const base = this.models.get('villager');
    const clone = base ? base.clone(true) : this.clonePlayer();
    if (palette) {
      clone.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh || !mesh.material) return;
        const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
        if (mat.name === 'Kurta' || mat.name === 'Pants') {
          mat.color.setHex(palette.kurta);
        } else if (mat.name === 'Vest') {
          mat.color.setHex(palette.vest);
        } else if (mat.name === 'Scarf') {
          mat.color.setHex(palette.scarf);
        } else if (mat.name === 'Hair' && palette.hair !== undefined) {
          mat.color.setHex(palette.hair);
        }
        mesh.material = mat;
      });
    }
    return clone;
  }

  public cloneChabutra(): THREE.Group {
    const base = this.models.get('chabutra');
    if (base) {
      const clone = base.clone(true);
      const pal: Record<string, number> = {
        Sandstone: 0xe6c79c,
        CarvedStone: 0xc99668,
        ChabutraRoof: 0xc85232,
        FinialBrass: 0xf0be3c,
      };
      clone.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh || !mesh.material) return;
        const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
        if (pal[mat.name] !== undefined) mat.color.setHex(pal[mat.name]);
        mesh.material = mat;
      });
      return clone;
    }
    const g = new THREE.Group();
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.5, 4.5, 8),
      new THREE.MeshStandardMaterial({ color: 0xd2b48c }),
    );
    pillar.position.y = 2.25;
    g.add(pillar);
    return g;
  }

  public cloneKite(col1?: number, col2?: number): THREE.Group {
    const base = this.models.get('kite');
    const clone = base ? base.clone(true) : new THREE.Group();
    if (col1 !== undefined || col2 !== undefined) {
      clone.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh || !mesh.material) return;
        const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
        if (mat.name === 'KiteSaffron' && col1 !== undefined) mat.color.setHex(col1);
        if (mat.name === 'KiteTeal' && col2 !== undefined) mat.color.setHex(col2);
        mesh.material = mat;
      });
    }
    return clone;
  }

  public cloneBird(luminous = false): THREE.Group {
    const base = this.models.get('bird');
    const clone = base ? base.clone(true) : new THREE.Group();
    if (luminous) {
      clone.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh || !mesh.material) return;
        const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
        mat.color.setHex(0xffeaa7);
        mat.emissive.setHex(0xffb142);
        mat.emissiveIntensity = 1.6;
        mesh.material = mat;
      });
    }
    return clone;
  }

  private applyMaterialPalette(group: THREE.Group, palette: Record<string, number>, metalness?: Record<string, number>): void {
    group.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
      if (palette[mat.name] !== undefined) {
        mat.color.setHex(palette[mat.name]);
      }
      if (metalness && metalness[mat.name] !== undefined) {
        mat.metalness = metalness[mat.name];
      }
      mesh.material = mat;
    });
  }

  public cloneDhol(): THREE.Group {
    const base = this.models.get('dhol');
    if (base) {
      const clone = base.clone(true);
      this.applyMaterialPalette(
        clone,
        {
          DholWood: 0x8c421c,
          DholHead: 0xf2e2be,
          DholRope: 0xd63031,
          DholBrass: 0xe6b43c,
          DholStand: 0x5c341a,
        },
        { DholBrass: 0.65 },
      );
      return clone;
    }
    const g = new THREE.Group();
    const drum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.85, 14),
      new THREE.MeshStandardMaterial({ color: 0x8c421c, roughness: 0.55 }),
    );
    drum.rotation.z = Math.PI / 2;
    drum.position.y = 0.56;
    g.add(drum);
    return g;
  }

  public cloneCharpai(): THREE.Group {
    const base = this.models.get('charpai');
    if (base) {
      const clone = base.clone(true);
      this.applyMaterialPalette(clone, {
        CharpaiWood: 0x7c4622,
        CharpaiRope: 0xdfb874,
        CharpaiAccent: 0xc93b32,
      });
      return clone;
    }
    const g = new THREE.Group();
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 0.14, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x7c4622, roughness: 0.78 }),
    );
    frame.position.y = 0.44;
    g.add(frame);
    return g;
  }

  public clonePackage(): THREE.Group {
    const base = this.models.get('package');
    if (base) {
      const clone = base.clone(true);
      this.applyMaterialPalette(clone, {
        BundleCloth: 0xd9522b,
        BundleRibbon: 0xf6c93b,
        BundleBook: 0x1e6f8c,
        BundlePages: 0xf8f0dc,
      });
      return clone;
    }
    const g = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.35, 0.48),
      new THREE.MeshStandardMaterial({ color: 0xd9522b, roughness: 0.75 }),
    );
    box.position.y = 0.18;
    g.add(box);
    return g;
  }

  public makeTexMaterial(
    tex: THREE.Texture,
    tint = 0xffffff,
    roughness = 0.85,
    rx?: number,
    ry?: number,
  ): THREE.MeshStandardMaterial {
    let map = tex;
    if (rx !== undefined && ry !== undefined) {
      map = tex.clone();
      map.needsUpdate = true;
      map.repeat.set(rx, ry);
    }
    return new THREE.MeshStandardMaterial({
      map,
      color: tint,
      roughness,
      metalness: 0.02,
    });
  }
}

export function createSkyDome(): {
  mesh: THREE.Mesh;
  setColors: (zenith: number, horizon: number, ground: number) => void;
} {
  const uniforms = {
    uZenith: { value: new THREE.Color(0x3a7bd5) },
    uHorizon: { value: new THREE.Color(0xf6c98e) },
    uGround: { value: new THREE.Color(0x8d6e63) },
  };
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uGround;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, -1.0, 1.0);
        vec3 col = h >= 0.0
          ? mix(uHorizon, uZenith, pow(max(h, 0.0001), 0.52))
          : mix(uHorizon, uGround, pow(max(-h, 0.0001), 0.45));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(220, 24, 16), mat);
  mesh.frustumCulled = false;
  return {
    mesh,
    setColors: (z, h, g) => {
      uniforms.uZenith.value.setHex(z);
      uniforms.uHorizon.value.setHex(h);
      uniforms.uGround.value.setHex(g);
    },
  };
}

export function createContactShadow(radius = 0.55): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    uniforms: { uOpacity: { value: 0.42 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        float a = (1.0 - smoothstep(0.18, 1.0, d)) * uOpacity;
        gl_FragColor = vec4(0.05, 0.04, 0.06, a);
      }
    `,
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.y = 0.03;
  return m;
}
