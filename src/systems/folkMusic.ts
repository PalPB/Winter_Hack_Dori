export type FolkTrackId =
  | 'ahmedabad'
  | 'ba_house'
  | 'punjab'
  | 'tamilnadu'
  | 'assam'
  | 'prayagraj'
  | 'finale';

export interface FolkMusicBusProvider {
  getBus(): { ctx: AudioContext; dest: GainNode } | null;
  isMuted(): boolean;
}

/**
 * Procedural Web Audio regional folk background music engine for DORI.
 * Generates warm, culturally inspired looping folk soundscapes for each chapter:
 * - ahmedabad: Gujarati Uttarayan folk (warm plucked mandolin/sitar, airy flute, gentle dholak)
 * - ba_house: Nostalgic acoustic Gujarati lullaby (soft plucked strings & warm drone)
 * - punjab: Lively Punjabi Lohri folk (swung dhol chaal, tumbi pluck, festive algoza/flute)
 * - tamilnadu: Festive South Indian Pongal folk (nadaswaram reed, plucked veena, mridangam)
 * - assam: Upbeat Assamese Magh Bihu folk (reedy pepa, bouncy gogona, energetic Bihu dhol & taal)
 * - prayagraj: Serene Magh Mela devotional (warm tanpura drone, meditative bansuri, soft temple bells)
 * - finale: Harmonious Republic Day unity theme blending motifs from all five regions
 */
export class FolkMusicEngine {
  private provider: FolkMusicBusProvider;
  private currentTrack: FolkTrackId | null = null;
  private stepIndex = 0;
  private stepTimer = 0;
  private paused = false;
  private ducked = false;

  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private droneOscs: OscillatorNode[] = [];
  private activeDroneTrack: FolkTrackId | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  constructor(provider: FolkMusicBusProvider) {
    this.provider = provider;
  }

  public setTrack(track: FolkTrackId): void {
    if (this.currentTrack === track) return;
    this.currentTrack = track;
    this.stepIndex = 0;
    this.stepTimer = 0.08;
    this.rebuildDrone();
  }

  public stop(): void {
    this.currentTrack = null;
    this.stopDrone();
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    this.updateMasterGain();
  }

  public setDucked(ducked: boolean): void {
    this.ducked = ducked;
    this.updateMasterGain();
  }

  public tick(dt: number): void {
    if (!this.currentTrack || this.paused) return;

    const bus = this.provider.getBus();
    if (!bus || bus.ctx.state !== 'running') return;

    if (this.ctx !== bus.ctx || !this.masterGain) {
      this.initGraph(bus.ctx, bus.dest);
    }
    this.updateMasterGain();

    if (this.activeDroneTrack !== this.currentTrack) {
      this.rebuildDrone();
    }

    if (this.provider.isMuted()) return;

    this.stepTimer -= dt;
    if (this.stepTimer <= 0) {
      const stepDur = this.getStepDuration(this.currentTrack);
      this.scheduleStep(this.currentTrack, this.stepIndex);
      this.stepIndex = (this.stepIndex + 1) % 32;
      this.stepTimer += stepDur;
      if (this.stepTimer < 0) this.stepTimer = stepDur;
    }
  }

  public dispose(): void {
    this.stopDrone();
    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // Ignore
      }
      this.masterGain = null;
    }
    this.ctx = null;
    this.noiseBuffer = null;
  }

  private initGraph(ctx: AudioContext, dest: GainNode): void {
    this.ctx = ctx;
    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.masterGain.connect(dest);

    this.droneGain = ctx.createGain();
    this.droneGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.droneGain.connect(this.masterGain);

    // Reusable short noise buffer for soft hand-drum/cymbal transients
    const len = Math.floor(ctx.sampleRate * 0.14);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
    }
    this.noiseBuffer = buf;
    this.updateMasterGain();
  }

  private updateMasterGain(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const target = this.paused || !this.currentTrack ? 0.0001 : this.ducked ? 0.16 : 0.72;
    this.masterGain.gain.setTargetAtTime(target, now, 0.12);
  }

  private stopDrone(): void {
    for (const osc of this.droneOscs) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore
      }
    }
    this.droneOscs = [];
    this.activeDroneTrack = null;
  }

  private rebuildDrone(): void {
    this.stopDrone();
    if (!this.ctx || !this.droneGain || !this.currentTrack) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    this.activeDroneTrack = this.currentTrack;

    // Regional tonic (Sa) & fifth (Pa) drone configuration
    const droneCfg: Record<FolkTrackId, { freqs: number[]; gain: number; cutoff: number }> = {
      ahmedabad: { freqs: [146.83, 220.0], gain: 0.045, cutoff: 420 }, // D3 + A3
      ba_house: { freqs: [146.83, 220.0], gain: 0.04, cutoff: 360 },
      punjab: { freqs: [130.81, 196.0], gain: 0.04, cutoff: 380 }, // C3 + G3
      tamilnadu: { freqs: [164.81, 246.94], gain: 0.055, cutoff: 480 }, // E3 + B3 (shruti box)
      assam: { freqs: [146.83, 220.0], gain: 0.035, cutoff: 400 }, // D3 + A3
      prayagraj: { freqs: [130.81, 196.0, 261.63, 262.3], gain: 0.085, cutoff: 540 }, // Rich tanpura
      finale: { freqs: [130.81, 196.0, 261.63], gain: 0.06, cutoff: 500 },
    };

    const cfg = droneCfg[this.currentTrack];
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(cfg.cutoff, now);
    lp.connect(this.droneGain);

    this.droneGain.gain.cancelScheduledValues(now);
    this.droneGain.gain.setTargetAtTime(cfg.gain, now, 0.35);

    cfg.freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.connect(lp);
      osc.start(now);
      this.droneOscs.push(osc);
    });
  }

  private getStepDuration(track: FolkTrackId): number {
    switch (track) {
      case 'ahmedabad':
        return 0.21; // Lively Garba/Uttarayan groove
      case 'ba_house':
        return 0.32; // Gentle home tempo
      case 'punjab':
        return 0.185; // Energetic Lohri Bhangra bounce
      case 'tamilnadu':
        return 0.22; // Festive Pongal tala
      case 'assam':
        return 0.175; // Brisk joyous Bihu tempo
      case 'prayagraj':
        return 0.44; // Slow meditative morning tempo
      case 'finale':
        return 0.23; // Proud uplifting unity march/folk tempo
    }
  }

  private midiToFreq(midi: number): number {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  private scheduleStep(track: FolkTrackId, step: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime + 0.02;

    switch (track) {
      case 'ahmedabad':
        this.stepAhmedabad(step, now);
        break;
      case 'ba_house':
        this.stepBaHouse(step, now);
        break;
      case 'punjab':
        this.stepPunjab(step, now);
        break;
      case 'tamilnadu':
        this.stepTamilNadu(step, now);
        break;
      case 'assam':
        this.stepAssam(step, now);
        break;
      case 'prayagraj':
        this.stepPrayagraj(step, now);
        break;
      case 'finale':
        this.stepFinale(step, now);
        break;
    }
  }

  // === CHAPTER 1: GUJARATI UTTARAYAN FOLK (D Major / Khamaj feel) ===
  private stepAhmedabad(step: number, t: number): void {
    // 0 = rest; MIDI notes in D Khamaj (D E F# G A B C/C# D)
    const melody = [
      62, 0, 66, 69, 71, 69, 66, 0,
      67, 66, 64, 62, 64, 0, 66, 0,
      69, 0, 71, 74, 73, 71, 69, 66,
      67, 64, 66, 62, 62, 0, 0, 0,
    ];
    const pluck = [
      50, 57, 62, 57, 50, 57, 62, 57,
      55, 62, 67, 62, 57, 64, 69, 64,
      50, 57, 62, 57, 54, 61, 66, 61,
      55, 62, 57, 64, 50, 57, 62, 57,
    ];

    const m = melody[step];
    if (m > 0) this.playFlute(this.midiToFreq(m), t, 0.36, 0.14);
    if (step % 2 === 0) this.playPluck(this.midiToFreq(pluck[step]), t, 0.26, 0.11);

    // Warm Gujarati Dholak (8-step Garba cycle)
    const pat = step % 8;
    if (pat === 0 || pat === 3) this.playDrumLow(98, 52, t, 0.16);
    if (pat === 2 || pat === 6) this.playDrumHigh(320, t, 0.09);
    if (pat === 4 || pat === 7) this.playManjira(t, 0.045);
  }

  // === INTERLUDE: BA'S HOUSE (Warm acoustic Gujarati lullaby) ===
  private stepBaHouse(step: number, t: number): void {
    const melody = [
      62, 0, 66, 0, 69, 0, 66, 64,
      62, 0, 0, 0, 64, 0, 66, 0,
      69, 0, 71, 0, 69, 66, 64, 0,
      62, 0, 57, 0, 62, 0, 0, 0,
    ];
    const m = melody[step];
    if (m > 0) this.playPluck(this.midiToFreq(m), t, 0.55, 0.12);
    if (step % 8 === 0) this.playFlute(this.midiToFreq(m > 0 ? m + 12 : 74), t, 0.75, 0.075);
  }

  // === CHAPTER 2: PUNJABI LOHRI FOLK (C Kafi / Folk Major + Dhol Chaal + Tumbi) ===
  private stepPunjab(step: number, t: number): void {
    // Festive Algoza / folk flute melody
    const melody = [
      72, 0, 74, 72, 70, 67, 70, 0,
      72, 74, 75, 74, 72, 0, 67, 0,
      74, 0, 77, 75, 74, 72, 70, 67,
      70, 72, 67, 65, 67, 0, 72, 0,
    ];
    // Iconic rhythmic Tumbi single-string ostinato
    const tumbi = [
      60, 62, 60, 67, 60, 62, 60, 65,
    ];

    const m = melody[step];
    if (m > 0) this.playReed(this.midiToFreq(m), t, 0.3, 0.11, 1400);
    this.playPluck(this.midiToFreq(tumbi[step % 8]), t, 0.15, 0.095, 1900);

    // Punjabi Dhol Chaal (8-step bounce)
    const pat = step % 8;
    if (pat === 0 || pat === 3 || pat === 5) this.playDrumLow(88, 44, t, 0.21);
    if (pat === 2 || pat === 4 || pat === 6) this.playDrumHigh(410, t, 0.11);
    if (pat === 7) this.playManjira(t, 0.05);
  }

  // === CHAPTER 3: TAMIL NADU PONGAL FOLK (Mohanam Pentatonic: E F# G# B C# E) ===
  private stepTamilNadu(step: number, t: number): void {
    // Bright auspicious Nadaswaram melody in Raga Mohanam (E4=64, F#4=66, G#4=68, B4=71, C#5=73, E5=76)
    const nadaswaram = [
      64, 66, 68, 0, 71, 68, 66, 0,
      68, 71, 73, 0, 76, 73, 71, 0,
      73, 71, 68, 71, 68, 66, 64, 0,
      66, 68, 71, 68, 66, 64, 0, 0,
    ];
    // Plucked Veena accompaniment
    const veena = [
      52, 59, 64, 59, 56, 59, 64, 59,
    ];

    const n = nadaswaram[step];
    if (n > 0) this.playReed(this.midiToFreq(n), t, 0.36, 0.115, 1750);
    if (step % 2 === 0) this.playPluck(this.midiToFreq(veena[(step / 2) % 8]), t, 0.38, 0.105, 1250);

    // Mridangam / Thavil festive 8-beat Adi Tala pulse
    const pat = step % 8;
    if (pat === 0 || pat === 4) this.playDrumLow(110, 58, t, 0.15);
    if (pat === 2 || pat === 5 || pat === 7) this.playDrumHigh(490, t, 0.085);
    if (pat === 0 || pat === 2 || pat === 4 || pat === 6) this.playManjira(t, 0.04);
  }

  // === CHAPTER 4: ASSAMESE MAGH BIHU FOLK (D Pentatonic: D E F# A B D) ===
  private stepAssam(step: number, t: number): void {
    // Joyful Pepa horn melody with Bihu syncopated bounce
    const pepa = [
      69, 71, 74, 0, 71, 69, 66, 0,
      69, 71, 69, 66, 64, 62, 0, 0,
      66, 69, 71, 74, 76, 74, 71, 69,
      71, 69, 66, 64, 62, 0, 69, 0,
    ];

    const p = pepa[step];
    if (p > 0) this.playReed(this.midiToFreq(p), t, 0.25, 0.11, 1550);

    // Twangy Gogona (jaw harp) bounce on off-beats
    if (step % 4 === 1 || step % 4 === 3) {
      this.playGogona(t, step % 8 === 3 ? 220 : 196);
    }

    // Energetic Bihu Dhol & Taal cymbals
    const pat = step % 8;
    if (pat === 0 || pat === 3 || pat === 6) this.playDrumLow(104, 54, t, 0.19);
    if (pat === 2 || pat === 5) this.playDrumHigh(460, t, 0.105);
    if (pat === 0 || pat === 4) this.playManjira(t, 0.065);
  }

  // === CHAPTER 5: PRAYAGRAJ MAGH MELA DEVOTIONAL (Serene Raga Yaman / Bhairav bansuri + tanpura + bells) ===
  private stepPrayagraj(step: number, t: number): void {
    // Slow contemplative Bansuri flute phrases (C4=60, D4=62, E4=64, F#4=66, G4=67, A4=69, B4=71, C5=72)
    const bansuri = [
      64, 0, 66, 0, 67, 0, 0, 0,
      71, 0, 69, 67, 66, 0, 64, 0,
      62, 0, 64, 0, 67, 0, 72, 0,
      71, 0, 69, 67, 64, 0, 60, 0,
    ];
    const b = bansuri[step];
    if (b > 0) this.playFlute(this.midiToFreq(b), t, 0.85, 0.125);

    // Gentle plucked harp/sitar resonance on bar downbeats
    if (step % 8 === 0) {
      this.playPluck(this.midiToFreq(step % 16 === 0 ? 48 : 55), t, 1.1, 0.08, 900);
    }
    // Soft shimmering temple bell (ghanti) & distant conch shell (shankh) swell
    if (step === 0 || step === 16) {
      this.playBell(t, step === 0 ? 523.25 : 783.99, 0.06);
    }
    if (step === 8) {
      this.playConch(t, 261.63, 1.9, 0.055);
    }
  }

  // === FINAL CHAPTER: REPUBLIC DAY UNITY THEME (Blends motifs from all 5 regions in uplifting C Major) ===
  private stepFinale(step: number, t: number): void {
    // 32-step celebratory melody weaving Gujarati lift, Tamil Mohanam brightness, Bihu joy, and serene resolution
    const lead = [
      60, 64, 67, 0, 72, 71, 69, 67, // Warm opening (Ahmedabad/Prayagraj)
      69, 72, 74, 0, 76, 74, 72, 0,  // Rising Tamil Mohanam brightness
      76, 74, 72, 69, 67, 69, 72, 0, // Joyful Assam Bihu lilt
      74, 72, 69, 67, 64, 67, 72, 0, // Proud unified resolution
    ];
    const harmony = [
      48, 55, 60, 55, 53, 57, 60, 57,
      55, 59, 62, 59, 48, 55, 60, 55,
    ];

    const l = lead[step];
    if (l > 0) {
      // Alternate warm flute & bright reed phrasing for an ensemble feel
      if (step < 16) this.playFlute(this.midiToFreq(l), t, 0.42, 0.135);
      else this.playReed(this.midiToFreq(l), t, 0.38, 0.105, 1650);
    }
    if (step % 2 === 0) {
      this.playPluck(this.midiToFreq(harmony[(step / 2) % 16]), t, 0.34, 0.105, 1450);
    }

    // Celebratory unified dhol/dholak pulse
    const pat = step % 8;
    if (pat === 0 || pat === 3) this.playDrumLow(94, 48, t, 0.15);
    if (pat === 2 || pat === 6) this.playDrumHigh(380, t, 0.085);
    if (pat === 0 || pat === 4) this.playManjira(t, 0.045);
    if (step === 0 || step === 16) this.playBell(t, 523.25, 0.045);
  }

  // === SYNTHESIS VOICES ===
  private playFlute(freq: number, t: number, dur: number, vol: number): void {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(freq * 2, t);

    // Subtle vibrato for organic bamboo flute warmth
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(5.2, t);
    lfoGain.gain.setValueAtTime(freq * 0.008, t);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 2.6, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.045);
    gain.gain.setValueAtTime(vol * 0.85, t + dur * 0.65);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    const h2Gain = ctx.createGain();
    h2Gain.gain.setValueAtTime(0.18, t);

    osc.connect(filter);
    osc2.connect(h2Gain);
    h2Gain.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc2.start(t);
    lfo.start(t);
    osc.stop(t + dur + 0.03);
    osc2.stop(t + dur + 0.03);
    lfo.stop(t + dur + 0.03);
  }

  private playReed(freq: number, t: number, dur: number, vol: number, cutoff: number): void {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const bp = ctx.createBiquadFilter();
    const lp = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(5.8, t);
    lfoGain.gain.setValueAtTime(freq * 0.011, t);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(Math.min(cutoff, freq * 2.4), t);
    bp.Q.setValueAtTime(1.8, t);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(cutoff, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.03);
    gain.gain.setValueAtTime(vol * 0.82, t + dur * 0.6);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(bp);
    bp.connect(lp);
    lp.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    lfo.start(t);
    osc.stop(t + dur + 0.03);
    lfo.stop(t + dur + 0.03);
  }

  private playPluck(freq: number, t: number, dur: number, vol: number, brightness = 1500): void {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(brightness, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(260, freq * 1.4), t + dur);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private playGogona(t: number, freq: number): void {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const bp = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);

    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(freq * 4.5, t);
    bp.frequency.exponentialRampToValueAtTime(freq * 2.2, t + 0.12);
    bp.Q.setValueAtTime(6.0, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.085, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);

    osc.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc.stop(t + 0.15);
  }

  private playDrumLow(fStart: number, fEnd: number, t: number, vol: number): void {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(fStart, t);
    osc.frequency.exponentialRampToValueAtTime(fEnd, t + 0.12);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  private playDrumHigh(freq: number, t: number, vol: number): void {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.55, t + 0.06);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.09);

    if (this.noiseBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1800, t);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(vol * 0.45, t);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
      n.connect(bp);
      bp.connect(ng);
      ng.connect(this.masterGain);
      n.start(t);
      n.stop(t + 0.065);
    }
  }

  private playManjira(t: number, vol: number): void {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(3120, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  private playBell(t: number, freq: number, vol: number): void {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc1.type = 'sine';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(freq * 2.01, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.masterGain);
    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + 1.85);
    osc2.stop(t + 1.85);
  }

  private playConch(t: number, freq: number, dur: number, vol: number): void {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const bp = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc2.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.96, t);
    osc.frequency.linearRampToValueAtTime(freq, t + 0.35);
    osc.frequency.setValueAtTime(freq, t + dur - 0.45);
    osc.frequency.linearRampToValueAtTime(freq * 0.98, t + dur);
    osc2.frequency.setValueAtTime(freq * 1.5, t);

    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(freq * 2.1, t);
    bp.Q.setValueAtTime(2.6, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.42);
    gain.gain.setValueAtTime(vol * 0.85, t + dur - 0.55);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(bp);
    osc2.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);

    osc.start(t);
    osc2.start(t);
    osc.stop(t + dur + 0.05);
    osc2.stop(t + dur + 0.05);
  }
}
