import * as THREE from 'three';
import { deleteState, loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import {
  DEFAULT_SAVE,
  type CameraOverride,
  type ChapterAPI,
  type ChapterId,
  type ChapterInstance,
  type DialogueLine,
  type InputState,
  type Interactable,
  type PatchId,
  type PlayerState,
  type SaveData,
} from './types';
import { AssetBank, createSkyDome } from './systems/assets';
import { GameAudio } from './systems/audio';
import { PhysicsWorld } from './systems/physics';
import { PlayerRig } from './systems/player';
import { GameUI } from './systems/ui';
import { buildChapter1Ahmedabad } from './chapters/chapter1_ahmedabad';
import { buildBaHouseInterlude } from './chapters/ba_house';
import { buildChapter2Punjab } from './chapters/chapter2_punjab';
import { buildChapter3TamilNadu } from './chapters/chapter3_tamilnadu';
import { buildChapter4Assam } from './chapters/chapter4_assam';
import { buildChapter5Prayagraj } from './chapters/chapter5_prayagraj';
import { buildChapter6Finale } from './chapters/chapter6_finale';

const SAVE_KEY = 'dori_winter_save_v1';

interface BurstParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

class DoriGame {
  private canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.15, 320);

  private sky = createSkyDome();
  private hemiLight = new THREE.HemisphereLight(0xffe8c2, 0x8a6445, 1.25);
  private sunLight = new THREE.DirectionalLight(0xfff0d4, 2.6);
  private rimLight = new THREE.DirectionalLight(0x9ec5fe, 0.55);

  private assets = new AssetBank();
  private audio = new GameAudio();
  private physics = new PhysicsWorld();
  private ui: GameUI;
  private playerRig!: PlayerRig;

  private chapterRoot = new THREE.Group();
  private currentChapter: ChapterInstance | null = null;
  private interactables: Interactable[] = [];
  private nearestInteractable: Interactable | null = null;
  private cameraOverride: CameraOverride | null = null;
  private objectiveTarget: THREE.Vector3 | null = null;
  private crowdCenters: Array<{ pos: THREE.Vector3; weight: number }> = [];
  private helpComboCount = 0;
  private helpComboTimer = 0;
  private joyBoostLevel = 0;

  private particles: BurstParticle[] = [];
  private particleGeo = new THREE.OctahedronGeometry(0.11, 0);
  private particleGroup = new THREE.Group();

  private save: SaveData = structuredClone(DEFAULT_SAVE);
  private hasExistingSave = false;

  private screen: 'title' | 'playing' | 'paused' | 'gameover' = 'title';
  private player: PlayerState = {
    position: new THREE.Vector3(0, 0.36, 11.4),
    velocity: new THREE.Vector3(),
    yaw: 0,
    grounded: true,
    onLadder: false,
    running: false,
    coyoteTimer: 0,
    jumpBuffer: 0,
    stepTimer: 0,
  };

  private camYaw = 0;
  private camPitch = 0.28;
  private camCurrentPos = new THREE.Vector3(0, 4, 18);
  private camCurrentLook = new THREE.Vector3(0, 1.5, 8);
  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  private keys = new Set<string>();
  private jumpJustPressed = false;
  private interactJustPressed = false;
  private timer = new THREE.Timer();
  private elapsed = 0;

  constructor() {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene.fog = new THREE.FogExp2(0xf2cfa4, 0.0085);
    this.scene.add(this.sky.mesh);
    this.scene.add(this.hemiLight);

    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 95;
    const d = 24;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0008;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight.position.set(-18, 12, -20);
    this.scene.add(this.rimLight);

    this.scene.add(this.chapterRoot);
    this.scene.add(this.particleGroup);

    this.ui = new GameUI({
      onNewGame: () => this.startNewGame(),
      onContinueGame: () => this.continueGame(),
      onSelectChapter: (id) => this.startChapter(id),
      onTogglePause: () => this.togglePause(),
      onResume: () => this.resumeGame(),
      onReturnTitle: () => this.returnToTitle(),
      onToggleMute: () => this.audio.toggleMute(),
      onInteractClick: () => this.triggerInteract(),
      onCameraLook: (dx, dy) => this.applyLookDelta(dx * 0.006, dy * 0.005),
    });

    this.bindEvents();
    this.registerWindowHandle();
  }

  public async init(): Promise<void> {
    const [, saved] = await Promise.all([
      this.assets.loadAll(),
      loadState<SaveData | null>(SAVE_KEY, null),
    ]);
    // Preload audio in background so startup is instant
    this.audio.preload().catch(() => {});

    if (saved && typeof saved === 'object') {
      this.hasExistingSave = true;
      this.save = {
        ...structuredClone(DEFAULT_SAVE),
        ...saved,
        score: Number.isFinite(saved.score) ? saved.score : 0,
        patches: Array.isArray(saved.patches) ? saved.patches : [],
        unlockedChapters: Array.isArray(saved.unlockedChapters) ? saved.unlockedChapters : ['ch1_ahmedabad'],
        feathers: Array.isArray(saved.feathers) ? saved.feathers : [],
        passportStamps: Array.isArray(saved.passportStamps) ? saved.passportStamps : [],
        warmthStars: Number.isFinite(saved.warmthStars) ? saved.warmthStars : 0,
        moralChoices: saved.moralChoices && typeof saved.moralChoices === 'object' ? saved.moralChoices : {},
        unlockedLetters: Array.isArray(saved.unlockedLetters) ? saved.unlockedLetters : [],
        atticUnlocked: Boolean(saved.atticUnlocked),
      };
    }

    this.playerRig = new PlayerRig(this.assets);
    this.scene.add(this.playerRig.group);

    // Load Old Ahmedabad live in background behind the Title Screen!
    this.loadChapterScene('ch1_ahmedabad');

    // Warm up WebGL2 shaders asynchronously
    try {
      await this.renderer.compileAsync(this.scene, this.camera);
    } catch {
      // Fallback if software WebGL doesn't support compileAsync
    }
    this.renderer.render(this.scene, this.camera);

    registerAutoSave(() => ({ [SAVE_KEY]: this.save }), { intervalMs: 12000 });

    this.ui.showTitle(this.hasExistingSave);
    this.ui.setReady();

    this.timer.reset();
    requestAnimationFrame((t) => this.loop(t));
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / Math.max(1, h);
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h, false);
    });

    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    const unlockAudio = () => this.audio.unlock();
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        if (this.screen === 'playing') {
          if (this.ui.modalOpen) {
            this.ui.closeModals();
          } else {
            this.pauseGame();
          }
        } else if (this.screen === 'paused') {
          this.resumeGame();
        }
        return;
      }

      if (this.ui.dialogueOpen) {
        if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          this.audio.playSfx('ui_click');
          this.ui.advanceDialogue();
        }
        return;
      }

      if (e.code === 'KeyQ' && this.screen === 'playing') {
        if (this.ui.modalOpen) this.ui.closeModals();
        else this.ui.openQuilt();
        return;
      }

      if (!this.keys.has(e.code)) {
        if (e.code === 'Space') this.jumpJustPressed = true;
        if (e.code === 'KeyE') this.interactJustPressed = true;
      }
      this.keys.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    // Mouse drag or pointer-lock camera orbit
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing' || this.ui.dialogueOpen || this.ui.modalOpen) return;
      this.isDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    });

    window.addEventListener('pointermove', (e) => {
      if (this.screen !== 'playing' || this.ui.dialogueOpen || this.ui.modalOpen) return;
      if (document.pointerLockElement === this.canvas) {
        this.applyLookDelta(e.movementX * 0.0028, e.movementY * 0.0022);
      } else if (this.isDragging) {
        const dx = e.clientX - this.lastPointerX;
        const dy = e.clientY - this.lastPointerY;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.applyLookDelta(dx * 0.0055, dy * 0.0042);
      }
    });

    window.addEventListener('pointerup', () => {
      this.isDragging = false;
    });
  }

  private applyLookDelta(dyaw: number, dpitch: number): void {
    this.camYaw -= dyaw;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dpitch, -0.05, 1.05);
  }

  private persistSave(): void {
    this.hasExistingSave = true;
    saveState(SAVE_KEY, this.save).catch(() => {});
  }

  private startNewGame(): void {
    this.audio.unlock();
    this.audio.playSfx('ui_click');
    deleteState(SAVE_KEY).catch(() => {});
    this.save = structuredClone(DEFAULT_SAVE);
    this.startChapter('ch1_ahmedabad');
  }

  private continueGame(): void {
    this.audio.unlock();
    this.audio.playSfx('ui_click');
    this.startChapter(this.save.currentChapter || 'ch1_ahmedabad');
  }

  private startChapter(id: ChapterId): void {
    this.audio.unlock();
    this.audio.setAmbiencePaused(false);
    this.save.currentChapter = id;
    if (!this.save.unlockedChapters.includes(id)) {
      this.save.unlockedChapters.push(id);
    }
    this.persistSave();
    this.screen = 'playing';
    this.ui.closeModals();
    this.ui.hideEnding();
    this.ui.hideDialogue();
    this.loadChapterScene(id);
    this.ui.showGameplay(this.save, id);
    if (this.currentChapter) {
      this.audio.playBgm(this.currentChapter.bgm);
    }
  }

  private pauseGame(): void {
    if (this.screen !== 'playing') return;
    this.screen = 'paused';
    this.audio.setAmbiencePaused(true);
    this.ui.openPause();
  }

  private resumeGame(): void {
    this.ui.closeModals();
    this.screen = 'playing';
    this.audio.setAmbiencePaused(false);
    this.ui.enableTouchControls();
  }

  private togglePause(): void {
    if (this.screen === 'paused') this.resumeGame();
    else if (this.screen === 'playing') this.pauseGame();
  }

  private returnToTitle(): void {
    this.screen = 'title';
    this.cameraOverride = null;
    this.audio.stopLohriAmbience();
    this.audio.setAmbiencePaused(true);
    this.ui.showTitle(this.hasExistingSave);
  }

  private clearChapterScene(): void {
    this.audio.stopLohriAmbience();
    if (this.currentChapter?.dispose) {
      this.currentChapter.dispose();
    }
    this.currentChapter = null;
    this.interactables.length = 0;
    this.nearestInteractable = null;
    this.cameraOverride = null;
    this.objectiveTarget = null;
    this.crowdCenters.length = 0;
    this.joyBoostLevel = 0;
    this.audio.setCrowdDensity(0);
    this.physics.clear();

    while (this.chapterRoot.children.length > 0) {
      const child = this.chapterRoot.children[0];
      this.chapterRoot.remove(child);
    }
  }

  private loadChapterScene(id: ChapterId): void {
    this.clearChapterScene();

    if (id !== 'ba_house' && !this.save.passportStamps.includes(id)) {
      this.save.passportStamps.push(id);
      this.persistSave();
    }

    const api: ChapterAPI = {
      scene: this.scene,
      camera: this.camera,
      root: this.chapterRoot,
      physics: this.physics,
      assets: this.assets,
      audio: this.audio,
      ui: this.ui,
      player: this.player,
      save: this.save,
      addScore: (pts) => {
        this.save.score += pts;
        this.ui.updateStats(this.save);
      },
      unlockPatch: (patch: PatchId) => {
        if (!this.save.patches.includes(patch)) {
          this.save.patches.push(patch);
        }
        this.ui.updateStats(this.save);
        this.persistSave();
      },
      setObjective: (text, label, count, total) => this.ui.setObjective(text, label, count, total),
      showDialogue: (lines: DialogueLine[], onDone?: () => void) => this.ui.showDialogue(lines, onDone),
      registerInteractable: (item: Interactable) => {
        this.interactables.push(item);
        return item;
      },
      removeInteractable: (remId: string) => {
        const idx = this.interactables.findIndex((x) => x.id === remId);
        if (idx >= 0) this.interactables.splice(idx, 1);
      },
      spawnBurst: (pos, color, count = 12) => this.spawnBurst(pos, color, count),
      setCameraOverride: (ov: CameraOverride | null) => {
        this.cameraOverride = ov;
      },
      setAtmosphere: (atmo) => {
        if (atmo.skyZenith !== undefined && atmo.skyHorizon !== undefined && atmo.skyGround !== undefined) {
          this.sky.setColors(atmo.skyZenith, atmo.skyHorizon, atmo.skyGround);
        }
        const fog = this.scene.fog as THREE.FogExp2;
        if (atmo.fogColor !== undefined) fog.color.setHex(atmo.fogColor);
        if (atmo.fogDensity !== undefined) fog.density = atmo.fogDensity;
        if (atmo.sunColor !== undefined) this.sunLight.color.setHex(atmo.sunColor);
        if (atmo.sunIntensity !== undefined) this.sunLight.intensity = atmo.sunIntensity;
        if (atmo.sunPosition && this.currentChapter) {
          this.currentChapter.sunPosition.copy(atmo.sunPosition);
        }
        if (atmo.hemiSky !== undefined) this.hemiLight.color.setHex(atmo.hemiSky);
        if (atmo.hemiGround !== undefined) this.hemiLight.groundColor.setHex(atmo.hemiGround);
        if (atmo.hemiIntensity !== undefined) this.hemiLight.intensity = atmo.hemiIntensity;
      },
      goToChapter: (nextId: ChapterId) => this.startChapter(nextId),
      goToInterlude: (nextChapter: ChapterId) => {
        this.save.nextInterludeChapter = nextChapter;
        this.persistSave();
        this.startChapter('ba_house');
      },
      setObjectiveTarget: (pos: THREE.Vector3 | null) => {
        this.objectiveTarget = pos;
      },
      awardWarmth: (chapterKey: string, choice: 'kind' | 'kept', toast?: string) => {
        if (!this.save.moralChoices[chapterKey]) {
          this.save.moralChoices[chapterKey] = choice;
          if (choice === 'kind') {
            this.save.warmthStars = (this.save.warmthStars ?? 0) + 1;
            if (toast) this.ui.showToast(toast, 3.4);
          }
          this.ui.updateStats(this.save);
          this.persistSave();
        }
      },
      collectFeather: (chapterId: ChapterId, title: string) => {
        if (!this.save.feathers.includes(chapterId)) {
          this.save.feathers.push(chapterId);
          this.save.score += 150;
          this.audio.playGoldenBirdChime();
          if (this.save.feathers.length >= 6) {
            this.save.atticUnlocked = true;
            this.ui.showToast('All 6 Golden Memory Feathers Found! Ba’s Attic Secret Letter Unlocked in Memory Book!', 4.8);
          } else {
            this.ui.showToast(`🪶 Memory Feather Found (${this.save.feathers.length}/6): ${title}! (+150)`, 3.4);
          }
          this.ui.updateStats(this.save);
          this.persistSave();
        }
      },
      stampPassport: (chapterId: ChapterId) => {
        if (!this.save.passportStamps.includes(chapterId)) {
          this.save.passportStamps.push(chapterId);
          this.ui.updateStats(this.save);
          this.persistSave();
        }
      },
      showBaLetter: (chapterId: ChapterId, onContinue: () => void) => {
        if (!this.save.unlockedLetters.includes(chapterId)) {
          this.save.unlockedLetters.push(chapterId);
          this.persistSave();
          this.ui.updateStats(this.save);
        }
        this.ui.showBaLetter(chapterId, this.save, onContinue);
      },
      registerCrowdCenter: (pos: THREE.Vector3, weight = 0.5) => {
        this.crowdCenters.push({ pos: pos.clone(), weight });
      },
      addHelpComboScore: (basePts: number, label: string) => {
        if (this.helpComboTimer > 0) {
          this.helpComboCount = Math.min(5, this.helpComboCount + 1);
        } else {
          this.helpComboCount = 1;
        }
        this.helpComboTimer = 25;
        const bonus = basePts * this.helpComboCount;
        this.save.score += bonus;
        this.ui.updateStats(this.save);
        this.ui.showToast(
          this.helpComboCount > 1 ? `${label} • ${this.helpComboCount}x Kindness Combo! (+${bonus})` : `${label} (+${bonus})`,
          2.6,
        );
      },
      setJoyBoost: (level: number) => {
        this.joyBoostLevel = Math.max(this.joyBoostLevel, level);
      },
    };

    let ch: ChapterInstance;
    switch (id) {
      case 'ba_house':
        ch = buildBaHouseInterlude(api);
        break;
      case 'ch2_punjab':
        ch = buildChapter2Punjab(api);
        break;
      case 'ch3_tamilnadu':
        ch = buildChapter3TamilNadu(api);
        break;
      case 'ch4_assam':
        ch = buildChapter4Assam(api);
        break;
      case 'ch5_prayagraj':
        ch = buildChapter5Prayagraj(api);
        break;
      case 'ch6_finale':
        ch = buildChapter6Finale(api);
        break;
      case 'ch1_ahmedabad':
      default:
        ch = buildChapter1Ahmedabad(api);
        break;
    }

    this.currentChapter = ch;

    // Apply chapter lighting, sky & fog
    this.sky.setColors(ch.skyZenith, ch.skyHorizon, ch.skyGround);
    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.setHex(ch.fogColor);
    fog.density = ch.fogDensity;

    this.sunLight.color.setHex(ch.sunColor);
    this.sunLight.intensity = ch.sunIntensity;
    this.hemiLight.color.setHex(ch.hemiSky);
    this.hemiLight.groundColor.setHex(ch.hemiGround);
    this.hemiLight.intensity = ch.hemiIntensity;

    // Position player cleanly at chapter spawn
    this.player.position.copy(ch.spawnPos);
    this.player.velocity.set(0, 0, 0);
    this.player.yaw = ch.spawnYaw;
    this.player.grounded = true;
    this.player.onLadder = false;
    this.camYaw = ch.spawnYaw;
    this.camPitch = 0.24;

    const initialCam = this.computeThirdPersonCamera(ch.spawnPos, this.camYaw, this.camPitch);
    this.camCurrentPos.copy(initialCam.safePos);
    this.camCurrentLook.copy(initialCam.target);
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);
    this.playerRig.update(this.player, 0.016, this.elapsed);
  }

  private computeThirdPersonCamera(
    playerPos: THREE.Vector3,
    yaw: number,
    pitch: number,
  ): { target: THREE.Vector3; desired: THREE.Vector3; safePos: THREE.Vector3 } {
    const dist = 5.6;
    const target = new THREE.Vector3(playerPos.x, playerPos.y + 1.45, playerPos.z);
    const desired = new THREE.Vector3(
      target.x + Math.sin(yaw) * Math.cos(pitch) * dist,
      target.y + Math.sin(pitch) * dist + 0.55,
      target.z + Math.cos(yaw) * Math.cos(pitch) * dist,
    );
    const safePos = this.physics.resolveCameraPosition(target, desired);
    return { target, desired, safePos };
  }

  private spawnBurst(pos: THREE.Vector3, color: number, count: number): void {
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.4,
      roughness: 0.3,
    });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.particleGeo, mat);
      m.position.copy(pos);
      this.particleGroup.add(m);
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.5 + Math.random() * 3.0;
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(ang) * spd, 2.5 + Math.random() * 3.2, Math.sin(ang) * spd),
        life: 0.75 + Math.random() * 0.45,
        maxLife: 1.1,
      });
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particleGroup.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= 7.5 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += dt * 5;
      p.mesh.rotation.y += dt * 4;
      const s = Math.max(0.01, p.life / p.maxLife);
      p.mesh.scale.setScalar(s);
    }
  }

  private sampleInput(dt: number): InputState {
    let forward = 0;
    let right = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) right += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) right -= 1;

    let run = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    let jumpHeld = this.keys.has('Space');
    let jumpPressed = this.jumpJustPressed;
    let interactPressed = this.interactJustPressed;

    // Hardware gamepad support
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads[0];
    if (pad) {
      if (Math.abs(pad.axes[1]) > 0.2) forward -= pad.axes[1];
      if (Math.abs(pad.axes[0]) > 0.2) right += pad.axes[0];
      if (Math.abs(pad.axes[2]) > 0.2) this.applyLookDelta(pad.axes[2] * 2.2 * dt, 0);
      if (Math.abs(pad.axes[3]) > 0.2) this.applyLookDelta(0, pad.axes[3] * 1.6 * dt);
      if (pad.buttons[0]?.pressed) jumpHeld = true;
      if (pad.buttons[2]?.pressed) interactPressed = true;
      if (pad.buttons[5]?.pressed) run = true;
    }

    this.jumpJustPressed = false;
    this.interactJustPressed = false;

    return {
      forward: THREE.MathUtils.clamp(forward, -1, 1),
      right: THREE.MathUtils.clamp(right, -1, 1),
      run,
      jumpPressed,
      jumpHeld,
      interactPressed,
    };
  }

  private triggerInteract(): void {
    if (this.ui.dialogueOpen) {
      this.audio.playSfx('ui_click');
      this.ui.advanceDialogue();
      return;
    }
    if (this.nearestInteractable && this.nearestInteractable.active) {
      this.audio.playSfx('ui_click');
      this.nearestInteractable.onInteract();
    }
  }

  private stepSimulation(dt: number): void {
    this.elapsed += dt;
    this.ui.tick(dt);
    this.updateParticles(dt);

    const input = this.sampleInput(dt);

    if (this.screen === 'title') {
      // Gentle scenic orbit over live Old Ahmedabad rooftops & soaring kites!
      const orbitAng = this.elapsed * 0.14;
      this.camera.position.set(Math.sin(orbitAng) * 14, 9.2, Math.cos(orbitAng) * 14 + 3);
      this.camera.lookAt(0, 4.2, 0);
      this.currentChapter?.update(dt, this.elapsed, {
        forward: 0,
        right: 0,
        run: false,
        jumpPressed: false,
        jumpHeld: false,
        interactPressed: false,
      });
      this.syncHandleState();
      return;
    }

    if (this.screen !== 'playing') {
      this.syncHandleState();
      return;
    }

    this.audio.tickAmbient(dt, this.currentChapter?.id ?? 'ch1_ahmedabad');

    if (this.helpComboTimer > 0) {
      this.helpComboTimer = Math.max(0, this.helpComboTimer - dt);
      if (this.helpComboTimer <= 0) this.helpComboCount = 0;
    }
    if (this.joyBoostLevel > 0) {
      this.joyBoostLevel = Math.max(0, this.joyBoostLevel - dt * 0.06);
      this.renderer.toneMappingExposure = 1.05 + this.joyBoostLevel * 0.14;
    } else {
      this.renderer.toneMappingExposure = 1.05;
    }

    // Spatial crowd murmur: swells smoothly as player walks near lively festival groups
    if (this.crowdCenters.length > 0) {
      let density = 0;
      for (const c of this.crowdCenters) {
        const d = this.player.position.distanceTo(c.pos);
        if (d < 12) {
          density += (1 - d / 12) * c.weight;
        }
      }
      this.audio.setCrowdDensity(Math.min(1, density * 0.65));
    }

    const movementLocked = this.ui.dialogueOpen || this.ui.modalOpen || this.cameraOverride !== null;
    if (!movementLocked) {
      this.physics.stepPlayer(
        this.player,
        input,
        this.camYaw,
        dt,
        () => this.audio.playSfx('footstep', { volume: 0.35, jitter: 0.15 }),
        () => this.audio.playSfx('jump', { volume: 0.48 }),
      );
    }

    this.playerRig.update(this.player, dt, this.elapsed);

    // Update sun shadow frustum around player
    if (this.currentChapter) {
      const sp = this.currentChapter.sunPosition;
      this.sunLight.position.set(
        this.player.position.x + sp.x * 0.7,
        this.player.position.y + sp.y * 0.7,
        this.player.position.z + sp.z * 0.7,
      );
      this.sunLight.target.position.copy(this.player.position);
      this.sunLight.target.updateMatrixWorld();
    }

    // Nearest interactable scan
    this.nearestInteractable = null;
    let bestDist = Infinity;
    if (!movementLocked) {
      for (const item of this.interactables) {
        if (!item.active) continue;
        const d = this.player.position.distanceTo(item.position);
        if (d <= item.radius && d < bestDist) {
          bestDist = d;
          this.nearestInteractable = item;
        }
      }
      this.ui.setInteractPrompt(this.nearestInteractable ? this.nearestInteractable.label : null);
      if (input.interactPressed && this.nearestInteractable) {
        this.triggerInteract();
      }
    } else {
      this.ui.setInteractPrompt(null);
    }

    this.currentChapter?.update(dt, this.elapsed, input);

    // Update smooth third-person follow camera (or cinematic override)
    if (this.cameraOverride) {
      const spd = this.cameraOverride.lerpSpeed ?? 4.5;
      this.camCurrentPos.lerp(this.cameraOverride.position, Math.min(1, dt * spd));
      this.camCurrentLook.lerp(this.cameraOverride.lookAt, Math.min(1, dt * spd));
      this.camera.position.copy(this.camCurrentPos);
      this.camera.lookAt(this.camCurrentLook);
    } else {
      const { target, safePos } = this.computeThirdPersonCamera(this.player.position, this.camYaw, this.camPitch);
      const curDistSq = this.camCurrentPos.distanceToSquared(target);
      const safeDistSq = safePos.distanceToSquared(target);
      const lerpRate = safeDistSq < curDistSq - 0.04 ? 26 : 10;
      this.camCurrentPos.lerp(safePos, Math.min(1, dt * lerpRate));
      // Re-clamp after lerp so fast turns or backing up never momentarily clip into walls or eaves
      this.camCurrentPos.copy(this.physics.resolveCameraPosition(target, this.camCurrentPos));
      this.camCurrentLook.lerp(target, Math.min(1, dt * 12));
      this.camera.position.copy(this.camCurrentPos);
      this.camera.lookAt(this.camCurrentLook);
    }

    this.syncHandleState();
  }

  private loop(time: number): void {
    this.timer.update(time);
    const dt = Math.min(this.timer.getDelta(), 0.05);
    this.stepSimulation(dt);
    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame((t) => this.loop(t));
  }

  private syncHandleState(): void {
    if (!window.game) return;
    window.game.state.screen = this.screen;
    window.game.state.chapter = this.currentChapter?.id ?? 'ch1_ahmedabad';
    window.game.state.score = this.save.score;
    window.game.state.patches = [...this.save.patches];
    window.game.state.objective = this.ui.currentObjective;
    window.game.state.player = {
      x: Math.round(this.player.position.x * 100) / 100,
      y: Math.round(this.player.position.y * 100) / 100,
      z: Math.round(this.player.position.z * 100) / 100,
      grounded: this.player.grounded,
    };
  }

  private registerWindowHandle(): void {
    window.game = {
      state: {
        screen: 'title',
        chapter: 'ch1_ahmedabad',
        score: 0,
        lives: 3,
        patches: [],
        objective: '',
        player: { x: 0, y: 0, z: 0, grounded: true },
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(1 / 60);
        }
      },
      pause: () => this.pauseGame(),
      resume: () => this.resumeGame(),
      loadChapter: (id: ChapterId) => this.startChapter(id),
      teleportToObjective: () => {
        const pos = this.currentChapter?.getObjectivePos?.() ?? this.objectiveTarget;
        if (pos) {
          const toCenter = new THREE.Vector2(-pos.x, -pos.z);
          if (toCenter.lengthSq() > 0.01) toCenter.normalize();
          else toCenter.set(0, 1);
          this.player.position.set(pos.x + toCenter.x * 1.1, pos.y + 0.1, pos.z + toCenter.y * 1.1);
          this.player.velocity.set(0, 0, 0);
          this.playerRig.update(this.player, 0.016, this.elapsed);
          this.syncHandleState();
        }
      },
      triggerInteract: () => this.triggerInteract(),
    };
  }
}

const game = new DoriGame();
game.init().catch((err) => console.error('DORI init failed:', err));
