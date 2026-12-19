export interface LohriAmbienceState {
  playerX: number;
  playerZ: number;
  atmoProgress: number; // 0 (golden sunset) -> 1 (evening bonfire celebration)
  dholActive: boolean;
}

export interface AmbienceBusProvider {
  getBus(): { ctx: AudioContext; dest: GainNode } | null;
  isMuted(): boolean;
  playCrackleLayer?(volume: number): void;
}

const BONFIRE_X = 0;
const BONFIRE_Z = -1.5;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

interface CricketVoice {
  baseFreq: number;
  pan: number;
  timer: number;
  pulsesMin: number;
  pulsesMax: number;
}

/**
 * Procedural Web Audio sensory ambiance for Chapter 2 (The Warmth of Lohri):
 * - Continuous warm crackling bonfire (hearth roar, ember crackle bed, organic wood pops)
 *   scaled by proximity to the central Chaupal bonfire and evening progression.
 * - Subtle evening crickets chirping around the Punjabi village outskirts & mustard fields,
 *   deepening as sunset transitions into evening.
 * - Ducks cleanly during the Dhol rhythm mini-game and respects mute/pause/dispose.
 */
export class LohriAmbience {
  private provider: AmbienceBusProvider;
  private active = false;
  private paused = false;
  private initialized = false;

  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private fireBus: GainNode | null = null;
  private cricketBus: GainNode | null = null;

  private roarSource: AudioBufferSourceNode | null = null;
  private roarFilter: BiquadFilterNode | null = null;
  private roarGain: GainNode | null = null;
  private roarLfo: OscillatorNode | null = null;
  private roarLfoGain: GainNode | null = null;

  private crackleBedSource: AudioBufferSourceNode | null = null;
  private crackleBedGain: GainNode | null = null;

  private popNoiseBuffer: AudioBuffer | null = null;

  private popTimer = 0.35;
  private crackleLayerTimer = 2.8;

  private cricketVoices: CricketVoice[] = [
    { baseFreq: 4080, pan: -0.58, timer: 0.6, pulsesMin: 3, pulsesMax: 5 },
    { baseFreq: 4360, pan: 0.52, timer: 1.45, pulsesMin: 3, pulsesMax: 4 },
    { baseFreq: 4610, pan: 0.12, timer: 2.35, pulsesMin: 4, pulsesMax: 6 },
  ];

  // Current smoothed levels for debugging/inspection if needed
  public currentFireLevel = 0;
  public currentCricketLevel = 0;

  constructor(provider: AmbienceBusProvider) {
    this.provider = provider;
  }

  public start(): void {
    this.active = true;
    this.paused = false;
    this.tryInitGraph();
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(paused ? 0 : 1, now, 0.045);
    }
  }

  public update(dt: number, state: LohriAmbienceState): void {
    if (!this.active) return;

    if (!this.initialized) {
      this.tryInitGraph();
      if (!this.initialized) return;
    }

    if (!this.ctx || !this.masterGain || !this.fireBus || !this.cricketBus) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const targetMaster = this.paused ? 0 : 1;
    this.masterGain.gain.setTargetAtTime(targetMaster, now, 0.05);

    if (this.paused) return;

    const atmo = clamp01(state.atmoProgress);
    const distToFire = Math.hypot(state.playerX - BONFIRE_X, state.playerZ - BONFIRE_Z);

    // === 1. BONFIRE PROXIMITY & EVENING SCALING ===
    // Fullest within ~2.6m of the hearth, warm across the Chaupal courtyard (7.5m),
    // tapering smoothly into a distant glow out toward 21m.
    const rawProx = 1 - smoothstep(2.4, 21.0, distToFire);
    const fireProx = Math.pow(rawProx, 1.35);
    const fireEvening = 0.56 + 0.44 * atmo;
    const fireDuck = state.dholActive ? 0.38 : 1.0;
    const fireLevel = clamp01(fireProx * fireEvening * fireDuck);
    this.currentFireLevel = fireLevel;

    // Update continuous fire bus & dynamic filter warmth
    this.fireBus.gain.setTargetAtTime(fireLevel * 0.85, now, 0.12);
    if (this.roarFilter) {
      // Closer + deeper evening = warmer, fuller flame body
      const cutoff = 155 + fireProx * 155 + atmo * 75;
      this.roarFilter.frequency.setTargetAtTime(cutoff, now, 0.14);
    }

    // === 2. EVENING CRICKETS (OUTSKIRTS, MUSTARD FIELDS & DUSK -> EVENING) ===
    // Subtle inside the gathering courtyard; fuller in lanes, sugarcane grove & mustard fields.
    const outskirts = 0.2 + 0.8 * smoothstep(5.5, 14.5, distToFire);
    // Extra presence near the golden eastern mustard fields (x > 9) or SW mustard patch
    const inEastMustard = smoothstep(8.0, 12.5, state.playerX) * (1 - smoothstep(14.0, 20.0, Math.abs(state.playerZ - 5.0)));
    const inSwMustard = smoothstep(-10.0, -14.5, state.playerX) * smoothstep(10.0, 14.5, state.playerZ);
    const fieldBonus = Math.max(inEastMustard, inSwMustard) * 0.28;

    const cricketEvening = 0.25 + 0.75 * Math.pow(atmo, 0.85);
    const cricketDuck = state.dholActive ? 0.14 : 1.0;
    const cricketLevel = clamp01((outskirts + fieldBonus) * cricketEvening * cricketDuck);
    this.currentCricketLevel = cricketLevel;

    this.cricketBus.gain.setTargetAtTime(cricketLevel * 0.42, now, 0.18);

    // Skip spawning transient events if muted
    if (this.provider.isMuted()) return;

    // === 3. DISCRETE WOOD POPS & CRACKLES ===
    if (fireLevel > 0.05) {
      this.popTimer -= dt;
      if (this.popTimer <= 0) {
        this.scheduleWoodPop(fireLevel, state.dholActive);
        // Faster, livelier popping as the bonfire grows fuller in the evening
        const baseGap = state.dholActive ? 0.55 : 0.22 + (1 - atmo) * 0.24;
        this.popTimer = baseGap + Math.random() * 0.58;
      }

      // Occasional subtle layer of the recorded bonfire_crackle.wav when close and not in Dhol mini-game
      if (!state.dholActive && fireProx > 0.28 && this.provider.playCrackleLayer) {
        this.crackleLayerTimer -= dt;
        if (this.crackleLayerTimer <= 0) {
          this.provider.playCrackleLayer(0.06 + fireLevel * 0.14);
          this.crackleLayerTimer = 3.8 + Math.random() * 2.6;
        }
      }
    }

    // === 4. ORGANIC EVENING CRICKET CHIRPS ===
    if (cricketLevel > 0.06) {
      for (const voice of this.cricketVoices) {
        voice.timer -= dt;
        if (voice.timer <= 0) {
          this.scheduleCricketChirp(voice, cricketLevel);
          // Slightly more frequent chorus as evening deepens
          const calmGap = 1.45 - atmo * 0.45;
          voice.timer = Math.max(0.55, calmGap + Math.random() * 1.65);
        }
      }
    }
  }

  public dispose(): void {
    this.active = false;
    this.paused = false;
    this.initialized = false;
    this.currentFireLevel = 0;
    this.currentCricketLevel = 0;

    const stopSafe = (node: AudioScheduledSourceNode | null) => {
      if (!node) return;
      try {
        node.stop();
      } catch {
        // Already stopped
      }
      try {
        node.disconnect();
      } catch {
        // Ignore
      }
    };

    const disconnectSafe = (node: AudioNode | null) => {
      if (!node) return;
      try {
        node.disconnect();
      } catch {
        // Ignore
      }
    };

    stopSafe(this.roarSource);
    stopSafe(this.roarLfo);
    stopSafe(this.crackleBedSource);

    disconnectSafe(this.roarFilter);
    disconnectSafe(this.roarGain);
    disconnectSafe(this.roarLfoGain);
    disconnectSafe(this.crackleBedGain);
    disconnectSafe(this.fireBus);
    disconnectSafe(this.cricketBus);
    disconnectSafe(this.masterGain);

    this.roarSource = null;
    this.roarLfo = null;
    this.crackleBedSource = null;
    this.roarFilter = null;
    this.roarGain = null;
    this.roarLfoGain = null;
    this.crackleBedGain = null;
    this.fireBus = null;
    this.cricketBus = null;
    this.masterGain = null;
    this.popNoiseBuffer = null;
    this.ctx = null;
  }

  private tryInitGraph(): void {
    if (this.initialized || !this.active) return;
    const bus = this.provider.getBus();
    if (!bus) return;
    const { ctx, dest } = bus;
    if (ctx.state !== 'running') return;

    this.ctx = ctx;

    // Master bus -> GameAudio sfxGain (automatically respects mute & volume)
    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.paused ? 0 : 1, ctx.currentTime);
    this.masterGain.connect(dest);

    this.fireBus = ctx.createGain();
    this.fireBus.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.fireBus.connect(this.masterGain);

    this.cricketBus = ctx.createGain();
    this.cricketBus.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.cricketBus.connect(this.masterGain);

    // Build reusable procedural noise buffers
    const sr = ctx.sampleRate;
    const roarBuffer = this.createFireRoarBuffer(ctx, sr, 4.0);
    const crackleBuffer = this.createCrackleBedBuffer(ctx, sr, 3.5);
    this.popNoiseBuffer = this.createPopNoiseBuffer(ctx, sr, 0.06);

    // 1. Warm continuous fire roar (brown/pink noise -> resonant lowpass -> gentle LFO breathing)
    this.roarSource = ctx.createBufferSource();
    this.roarSource.buffer = roarBuffer;
    this.roarSource.loop = true;

    this.roarFilter = ctx.createBiquadFilter();
    this.roarFilter.type = 'lowpass';
    this.roarFilter.frequency.setValueAtTime(220, ctx.currentTime);
    this.roarFilter.Q.setValueAtTime(0.85, ctx.currentTime);

    this.roarGain = ctx.createGain();
    this.roarGain.gain.setValueAtTime(0.42, ctx.currentTime);

    this.roarLfo = ctx.createOscillator();
    this.roarLfo.type = 'sine';
    this.roarLfo.frequency.setValueAtTime(0.42, ctx.currentTime);
    this.roarLfoGain = ctx.createGain();
    this.roarLfoGain.gain.setValueAtTime(0.09, ctx.currentTime);
    this.roarLfo.connect(this.roarLfoGain);
    this.roarLfoGain.connect(this.roarGain.gain);

    this.roarSource.connect(this.roarFilter);
    this.roarFilter.connect(this.roarGain);
    this.roarGain.connect(this.fireBus);

    // 2. Soft continuous ember crackle bed
    this.crackleBedSource = ctx.createBufferSource();
    this.crackleBedSource.buffer = crackleBuffer;
    this.crackleBedSource.loop = true;

    const crackleHp = ctx.createBiquadFilter();
    crackleHp.type = 'highpass';
    crackleHp.frequency.setValueAtTime(750, ctx.currentTime);

    const crackleBp = ctx.createBiquadFilter();
    crackleBp.type = 'bandpass';
    crackleBp.frequency.setValueAtTime(2150, ctx.currentTime);
    crackleBp.Q.setValueAtTime(0.95, ctx.currentTime);

    this.crackleBedGain = ctx.createGain();
    this.crackleBedGain.gain.setValueAtTime(0.32, ctx.currentTime);

    this.crackleBedSource.connect(crackleHp);
    crackleHp.connect(crackleBp);
    crackleBp.connect(this.crackleBedGain);
    this.crackleBedGain.connect(this.fireBus);

    this.roarSource.start();
    this.roarLfo.start();
    this.crackleBedSource.start();

    this.initialized = true;
  }

  private createFireRoarBuffer(ctx: AudioContext, sampleRate: number, seconds: number): AudioBuffer {
    const length = Math.floor(sampleRate * seconds);
    const buf = ctx.createBuffer(1, length, sampleRate);
    const data = buf.getChannelData(0);
    // Warm integrated brown noise with soft crossfade at loop seam
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.032 * white) / 1.032;
      data[i] = last * 3.2;
    }
    const fade = Math.min(2048, Math.floor(length * 0.05));
    for (let i = 0; i < fade; i++) {
      const k = i / fade;
      data[length - fade + i] = data[length - fade + i] * (1 - k) + data[i] * k;
    }
    return buf;
  }

  private createCrackleBedBuffer(ctx: AudioContext, sampleRate: number, seconds: number): AudioBuffer {
    const length = Math.floor(sampleRate * seconds);
    const buf = ctx.createBuffer(1, length, sampleRate);
    const data = buf.getChannelData(0);
    // Soft ember hiss + sparse tiny wood crackle impulses
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.035;
    }
    const numSparks = Math.floor(seconds * 18);
    for (let s = 0; s < numSparks; s++) {
      const start = Math.floor(Math.random() * (length - 400));
      const amp = 0.25 + Math.random() * 0.55;
      const decay = 0.008 + Math.random() * 0.025;
      const sparkLen = Math.min(350, length - start);
      for (let j = 0; j < sparkLen; j++) {
        const env = Math.exp(-j / (sampleRate * decay * 0.25));
        data[start + j] += (Math.random() * 2 - 1) * amp * env;
      }
    }
    return buf;
  }

  private createPopNoiseBuffer(ctx: AudioContext, sampleRate: number, seconds: number): AudioBuffer {
    const length = Math.floor(sampleRate * seconds);
    const buf = ctx.createBuffer(1, length, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < length; i++) {
      const env = Math.exp(-i / (length * 0.22));
      data[i] = (Math.random() * 2 - 1) * env;
    }
    return buf;
  }

  private scheduleWoodPop(fireLevel: number, dholActive: boolean): void {
    if (!this.ctx || !this.fireBus || !this.popNoiseBuffer) return;
    const ctx = this.ctx;
    const now = ctx.currentTime + 0.01;

    // Crisp wood snap transient
    const src = ctx.createBufferSource();
    src.buffer = this.popNoiseBuffer;
    src.playbackRate.setValueAtTime(0.75 + Math.random() * 0.85, now);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1100 + Math.random() * 2200, now);
    bp.Q.setValueAtTime(2.2 + Math.random() * 2.5, now);

    const gain = ctx.createGain();
    const peak = (0.14 + Math.random() * 0.26) * (dholActive ? 0.5 : 1.0);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.fireBus);

    src.start(now);
    src.stop(now + 0.055);

    // Occasional deeper log-crack thump when close to the roaring bonfire
    if (fireLevel > 0.35 && Math.random() < 0.32) {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'triangle';
      const f0 = 160 + Math.random() * 90;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(58, now + 0.045);

      oscGain.gain.setValueAtTime(0.0001, now);
      oscGain.gain.linearRampToValueAtTime(0.11, now + 0.003);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

      osc.connect(oscGain);
      oscGain.connect(this.fireBus);
      osc.start(now);
      osc.stop(now + 0.06);
    }
  }

  private scheduleCricketChirp(voice: CricketVoice, cricketLevel: number): void {
    if (!this.ctx || !this.cricketBus) return;
    const ctx = this.ctx;
    const startTime = ctx.currentTime + 0.02;

    const pulseCount =
      voice.pulsesMin + Math.floor(Math.random() * (voice.pulsesMax - voice.pulsesMin + 1));
    const pulseDur = 0.022 + Math.random() * 0.005;
    const pulseGap = 0.018 + Math.random() * 0.005;
    const stride = pulseDur + pulseGap;
    const totalDur = pulseCount * stride + 0.02;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const freq = voice.baseFreq + (Math.random() - 0.5) * 90;
    osc.frequency.setValueAtTime(freq, startTime);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(freq, startTime);
    bp.Q.setValueAtTime(6.5, startTime);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);

    const peak = (0.045 + Math.random() * 0.03) * (0.65 + 0.35 * cricketLevel);
    for (let i = 0; i < pulseCount; i++) {
      const t0 = startTime + i * stride;
      // Gentle swell across the chirp phrase
      const phraseShape = i === 0 || i === pulseCount - 1 ? 0.72 : 1.0;
      const pGain = peak * phraseShape;
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(pGain, t0 + 0.004);
      env.gain.setValueAtTime(pGain, t0 + pulseDur - 0.005);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + pulseDur);
    }

    osc.connect(bp);
    bp.connect(env);

    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(
        Math.max(-0.85, Math.min(0.85, voice.pan + (Math.random() - 0.5) * 0.25)),
        startTime,
      );
      env.connect(panner);
      panner.connect(this.cricketBus);
    } else {
      env.connect(this.cricketBus);
    }

    osc.start(startTime);
    osc.stop(startTime + totalDur);
  }
}
