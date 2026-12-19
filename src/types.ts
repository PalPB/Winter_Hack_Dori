import * as THREE from 'three';

export type ChapterId =
  | 'ch1_ahmedabad'
  | 'ba_house'
  | 'ch2_punjab'
  | 'ch3_tamilnadu'
  | 'ch4_assam'
  | 'ch5_prayagraj'
  | 'ch6_finale';

export type PatchId =
  | 'compassion'
  | 'courage'
  | 'gratitude'
  | 'togetherness'
  | 'discipline';

export interface PatchInfo {
  id: PatchId;
  name: string;
  festival: string;
  region: string;
  color: string;
  icon: string;
  quote: string;
}

export const PATCHES: PatchInfo[] = [
  {
    id: 'compassion',
    name: 'Compassion',
    festival: 'Uttarayan',
    region: 'Old Ahmedabad, Gujarat',
    color: '#e07a24',
    icon: '🪁',
    quote: 'The sky belongs to everyone. Our celebrations should never take away another creature\'s freedom.',
  },
  {
    id: 'courage',
    name: 'Courage',
    festival: 'Lohri',
    region: 'Punjab',
    color: '#c44536',
    icon: '🔥',
    quote: 'Courage isn\'t just being brave for yourself. Sometimes, it means standing up when someone else needs you.',
  },
  {
    id: 'gratitude',
    name: 'Gratitude',
    festival: 'Pongal',
    region: 'Tamil Nadu',
    color: '#2e8b57',
    icon: '🌾',
    quote: 'When you eat a meal, remember someone worked the fields and cared for the soil to bring it to your plate.',
  },
  {
    id: 'togetherness',
    name: 'Togetherness',
    festival: 'Magh Bihu',
    region: 'Assam',
    color: '#1e847f',
    icon: '🏮',
    quote: 'A harvest is complete not when the fields are full, but when everyone has enough to eat.',
  },
  {
    id: 'discipline',
    name: 'Discipline',
    festival: 'Magh Mela',
    region: 'Prayagraj, Uttar Pradesh',
    color: '#d49a2a',
    icon: '🪔',
    quote: 'Discipline is understanding what truly matters and learning to control what does not.',
  },
];

export interface ChapterMeta {
  id: ChapterId;
  title: string;
  subtitle: string;
  region: string;
}

export const CHAPTER_LIST: ChapterMeta[] = [
  { id: 'ch1_ahmedabad', title: 'Chapter 1: A Sky Full of Dreams', subtitle: 'Uttarayan • Old Ahmedabad, Gujarat', region: 'Ahmedabad' },
  { id: 'ba_house', title: 'Interlude: Ba\'s House', subtitle: 'Memory Box & Winter Quilt', region: 'Ahmedabad' },
  { id: 'ch2_punjab', title: 'Chapter 2: The Warmth of Lohri', subtitle: 'Lohri • Punjab Village', region: 'Punjab' },
  { id: 'ch3_tamilnadu', title: 'Chapter 3: The Harvest of Gratitude', subtitle: 'Pongal • Tamil Nadu', region: 'Tamil Nadu' },
  { id: 'ch4_assam', title: 'Chapter 4: The Feast of Togetherness', subtitle: 'Magh Bihu • Assam', region: 'Assam' },
  { id: 'ch5_prayagraj', title: 'Chapter 5: The Quiet Promise', subtitle: 'Magh Mela • Prayagraj, UP', region: 'Prayagraj' },
  { id: 'ch6_finale', title: 'Final Chapter: One Thread, One India', subtitle: 'Republic Day • 26 January', region: 'Ahmedabad' },
];

export interface SaveData {
  schemaVersion: number;
  currentChapter: ChapterId;
  score: number;
  patches: PatchId[];
  unlockedChapters: ChapterId[];
  nextInterludeChapter: ChapterId;
  feathers: ChapterId[];
  passportStamps: ChapterId[];
  warmthStars: number;
  moralChoices: Record<string, 'kind' | 'kept'>;
  unlockedLetters: ChapterId[];
  atticUnlocked: boolean;
}

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 2,
  currentChapter: 'ch1_ahmedabad',
  score: 0,
  patches: [],
  unlockedChapters: ['ch1_ahmedabad'],
  nextInterludeChapter: 'ch2_punjab',
  feathers: [],
  passportStamps: [],
  warmthStars: 0,
  moralChoices: {},
  unlockedLetters: [],
  atticUnlocked: false,
};

export interface DialogueLine {
  speaker: string;
  text: string;
}

export interface MoralChoiceOption {
  label: string;
  choice: 'kind' | 'kept';
  response: DialogueLine[];
}

export interface BoxCollider {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  tag?: string;
}

export interface RampCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  yStart: number;
  yEnd: number;
  axis: 'x' | 'z'; // Direction along which height increases from yStart to yEnd
}

export interface LadderCollider {
  x: number;
  z: number;
  radius: number;
  minY: number;
  maxY: number;
  exitX: number;
  exitZ: number;
}

export interface Interactable {
  id: string;
  label: string;
  position: THREE.Vector3;
  radius: number;
  active: boolean;
  onInteract: () => void;
  marker?: THREE.Object3D;
}

export interface PlayerState {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  yaw: number;
  grounded: boolean;
  onLadder: boolean;
  running: boolean;
  coyoteTimer: number;
  jumpBuffer: number;
  stepTimer: number;
}

export interface InputState {
  forward: number; // -1..1
  right: number;   // -1..1
  run: boolean;
  jumpPressed: boolean;
  jumpHeld: boolean;
  interactPressed: boolean;
}

export interface CameraOverride {
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
  lerpSpeed?: number;
}

export interface AtmosphereTarget {
  skyZenith: number;
  skyHorizon: number;
  skyGround: number;
  fogColor: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  sunPosition: THREE.Vector3;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
}

export interface ChapterAPI {
  scene: THREE.Scene;
  camera: THREE.Camera;
  root: THREE.Group;
  physics: import('./systems/physics').PhysicsWorld;
  assets: import('./systems/assets').AssetBank;
  audio: import('./systems/audio').GameAudio;
  ui: import('./systems/ui').GameUI;
  player: PlayerState;
  save: SaveData;
  addScore: (pts: number) => void;
  unlockPatch: (patch: PatchId) => void;
  setObjective: (text: string, counterLabel?: string, count?: number, total?: number) => void;
  showDialogue: (lines: DialogueLine[], onDone?: () => void) => void;
  registerInteractable: (item: Interactable) => Interactable;
  removeInteractable: (id: string) => void;
  spawnBurst: (pos: THREE.Vector3, color: number, count?: number) => void;
  setCameraOverride: (ov: CameraOverride | null) => void;
  setAtmosphere: (atmo: Partial<AtmosphereTarget>) => void;
  goToChapter: (id: ChapterId) => void;
  goToInterlude: (nextChapter: ChapterId) => void;
  setObjectiveTarget: (pos: THREE.Vector3 | null) => void;
  awardWarmth: (chapterKey: string, choice: 'kind' | 'kept', toast?: string) => void;
  collectFeather: (chapterId: ChapterId, title: string) => void;
  stampPassport: (chapterId: ChapterId) => void;
  showBaLetter: (chapterId: ChapterId, onContinue: () => void) => void;
  registerCrowdCenter: (pos: THREE.Vector3, weight?: number) => void;
  addHelpComboScore: (basePts: number, label: string) => void;
  setJoyBoost: (level: number) => void;
}

export interface ChapterInstance {
  id: ChapterId;
  spawnPos: THREE.Vector3;
  spawnYaw: number;
  bgm: 'ahmedabad' | 'ba_house' | 'punjab' | 'tamilnadu' | 'assam' | 'prayagraj' | 'finale';
  skyZenith: number;
  skyHorizon: number;
  skyGround: number;
  fogColor: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  sunPosition: THREE.Vector3;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  update: (dt: number, elapsed: number, input: InputState) => void;
  dispose?: () => void;
  getObjectivePos?: () => THREE.Vector3 | null;
}

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'paused' | 'gameover';
    chapter: ChapterId;
    score: number;
    lives: number;
    patches: PatchId[];
    objective: string;
    player: { x: number; y: number; z: number; grounded: boolean };
  };
  sim: (seconds: number) => void;
  pause: () => void;
  resume: () => void;
  loadChapter: (id: ChapterId) => void;
  teleportToObjective: () => void;
  triggerInteract: () => void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
