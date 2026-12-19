import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';
import { FolkMusicEngine, type FolkTrackId } from './folkMusic';
import { LohriAmbience, type LohriAmbienceState } from './lohriAmbience';

export class GameAudio {
  private mgr: AudioManager;
  private loaded = false;
  private currentBgm: FolkTrackId | null = null;
  private bellTimer = 0;
  private lohriAmbience: LohriAmbience | null = null;
  private folkMusic: FolkMusicEngine;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.45,
      sfxVolume: 0.65,
      muteStorageKey: 'dori_winter_mute',
      defaultSfxMinGapMs: 60,
    });

    this.folkMusic = new FolkMusicEngine({
      getBus: () => {
        if (!this.mgr.context || !this.mgr.bgmGain) return null;
        return { ctx: this.mgr.context, dest: this.mgr.bgmGain };
      },
      isMuted: () => this.mgr.isMuted(),
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.mgr.load({
      footstep: 'assets/audio/footstep.wav',
      jump: 'assets/audio/jump.wav',
      collect: 'assets/audio/collect.wav',
      feather: 'assets/audio/feather.wav',
      dhol_hit: 'assets/audio/dhol_hit.wav',
      dhol_perfect: 'assets/audio/dhol_perfect.wav',
      dhol_miss: 'assets/audio/dhol_miss.wav',
      bonfire_crackle: 'assets/audio/bonfire_crackle.wav',
      bird: 'assets/audio/bird.wav',
      ui_click: 'assets/audio/ui_click.wav',
      fanfare: 'assets/audio/fanfare.wav',
    });
  }

  public unlock(): void {
    this.mgr.unlock();
  }

  public playBgm(track: FolkTrackId): void {
    this.currentBgm = track;
    this.mgr.stopBgm();
    this.folkMusic.setDucked(false);
    this.folkMusic.setTrack(track);
  }

  public setMusicDucked(ducked: boolean): void {
    this.folkMusic.setDucked(ducked);
  }

  public playSfx(
    key:
      | 'footstep'
      | 'jump'
      | 'collect'
      | 'feather'
      | 'dhol_hit'
      | 'dhol_perfect'
      | 'dhol_miss'
      | 'bonfire_crackle'
      | 'bird'
      | 'ui_click'
      | 'fanfare',
    opts?: { volume?: number; rate?: number; jitter?: number },
  ): void {
    this.mgr.playSfx(key, opts);
  }

  public playTempleBell(): void {
    const ctx = this.mgr.context;
    const dest = this.mgr.bgmGain;
    if (!ctx || !dest || this.mgr.isMuted()) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(528, now);
    osc2.frequency.setValueAtTime(1056, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.09, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 2.45);
    osc2.stop(now + 2.45);
  }

  public startLohriAmbience(): void {
    this.stopLohriAmbience();
    this.lohriAmbience = new LohriAmbience({
      getBus: () => {
        if (!this.mgr.context || !this.mgr.sfxGain) return null;
        return { ctx: this.mgr.context, dest: this.mgr.sfxGain };
      },
      isMuted: () => this.mgr.isMuted(),
      playCrackleLayer: (volume: number) => {
        this.mgr.playSfx('bonfire_crackle', { volume, jitter: 0.12 });
      },
    });
    this.lohriAmbience.start();
  }

  public updateLohriAmbience(dt: number, state: LohriAmbienceState): void {
    this.lohriAmbience?.update(dt, state);
  }

  public setAmbiencePaused(paused: boolean): void {
    this.lohriAmbience?.setPaused(paused);
    this.folkMusic.setPaused(paused);
  }

  public stopLohriAmbience(): void {
    if (this.lohriAmbience) {
      this.lohriAmbience.dispose();
      this.lohriAmbience = null;
    }
  }

  private crowdGain: GainNode | null = null;
  private crowdSource: AudioBufferSourceNode | null = null;
  private crowdInitialized = false;
  private kiteWhooshTimer = 3.5;
  private riverTimer = 2.0;

  private ensureCrowdMurmur(): void {
    if (this.crowdInitialized) return;
    const ctx = this.mgr.context;
    const dest = this.mgr.sfxGain;
    if (!ctx || !dest || ctx.state !== 'running') return;
    this.crowdInitialized = true;

    const len = Math.floor(ctx.sampleRate * 3.0);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.05 * w) / 1.05;
      data[i] = last * 2.4;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(480, ctx.currentTime);
    bp.Q.setValueAtTime(1.1, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(dest);
    src.start();

    this.crowdSource = src;
    this.crowdGain = gain;
  }

  public setCrowdDensity(density01: number): void {
    this.ensureCrowdMurmur();
    if (!this.crowdGain || !this.mgr.context) return;
    const clamped = Math.max(0, Math.min(1, density01));
    const target = this.mgr.isMuted() ? 0.0001 : 0.0001 + clamped * 0.14;
    this.crowdGain.gain.setTargetAtTime(target, this.mgr.context.currentTime, 0.25);
  }

  public playGoldenBirdChime(): void {
    const ctx = this.mgr.context;
    const dest = this.mgr.sfxGain;
    if (!ctx || !dest || this.mgr.isMuted()) return;
    const now = ctx.currentTime;
    const notes = [880, 1108.73, 1318.51, 1760];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.09, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 1.0);
    });
  }

  public playKiteWhoosh(): void {
    const ctx = this.mgr.context;
    const dest = this.mgr.sfxGain;
    if (!ctx || !dest || this.mgr.isMuted()) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.45);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.28;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420, now);
    bp.frequency.exponentialRampToValueAtTime(980, now + 0.22);
    bp.frequency.exponentialRampToValueAtTime(340, now + 0.44);
    bp.Q.setValueAtTime(1.8, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.11, now);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(dest);
    src.start(now);
    src.stop(now + 0.46);
  }

  public playRiverLap(): void {
    const ctx = this.mgr.context;
    const dest = this.mgr.sfxGain;
    if (!ctx || !dest || this.mgr.isMuted()) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.9);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.16;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(620, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08, now);
    src.connect(lp);
    lp.connect(gain);
    gain.connect(dest);
    src.start(now);
    src.stop(now + 0.92);
  }

  public tickAmbient(dt: number, chapterId: string): void {
    this.folkMusic.tick(dt);
    this.bellTimer -= dt;
    if (this.bellTimer <= 0) {
      if (chapterId === 'ch5_prayagraj') {
        this.playTempleBell();
        this.bellTimer = 7.5;
      } else if (chapterId === 'ch1_ahmedabad') {
        this.playSfx('bird', { volume: 0.16, jitter: 0.12 });
        this.bellTimer = 10.5;
      } else {
        this.bellTimer = 12;
      }
    }

    if (chapterId === 'ch1_ahmedabad') {
      this.kiteWhooshTimer -= dt;
      if (this.kiteWhooshTimer <= 0) {
        this.playKiteWhoosh();
        this.kiteWhooshTimer = 6.5 + Math.random() * 4.5;
      }
    } else if (chapterId === 'ch5_prayagraj') {
      this.riverTimer -= dt;
      if (this.riverTimer <= 0) {
        this.playRiverLap();
        this.riverTimer = 4.2 + Math.random() * 2.8;
      }
    }
  }

  public getCurrentBgm(): FolkTrackId | null {
    return this.currentBgm;
  }

  public toggleMute(): boolean {
    const muted = this.mgr.toggleMute();
    if (muted && this.crowdGain && this.mgr.context) {
      this.crowdGain.gain.setTargetAtTime(0.0001, this.mgr.context.currentTime, 0.08);
    }
    return muted;
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }
}
