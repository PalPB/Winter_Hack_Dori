import os
import wave
import numpy as np

SR = 22050
OUT_DIR = "/workspace/assets/audio"
os.makedirs(OUT_DIR, exist_ok=True)


def save_wav(name, samples):
    samples = np.clip(samples, -1.0, 1.0)
    pcm = (samples * 32767).astype(np.int16)
    path = os.path.join(OUT_DIR, name)
    with wave.open(path, "w") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"Wrote {path} ({len(samples)/SR:.2f}s)")


def make_footstep():
    t = np.linspace(0, 0.11, int(SR * 0.11), False)
    rng = np.random.default_rng(42)
    noise = rng.normal(0, 1, len(t))
    # Soft warm sandstone tap
    env = np.exp(-t * 42.0)
    thud = np.sin(2 * np.pi * (140 - 60 * t / 0.11) * t) * np.exp(-t * 35.0)
    # Simple moving-average lowpass on noise
    kernel = np.ones(14) / 14
    filt = np.convolve(noise, kernel, mode="same")
    sig = (thud * 0.45 + filt * 0.35) * env
    save_wav("footstep.wav", sig * 0.65)


def make_jump():
    t = np.linspace(0, 0.22, int(SR * 0.22), False)
    freq = 220 + 280 * (t / 0.22) ** 0.7
    phase = 2 * np.pi * np.cumsum(freq) / SR
    env = np.sin(np.pi * (t / 0.22)) ** 0.6 * np.exp(-t * 6.0)
    sig = (np.sin(phase) * 0.55 + np.sin(phase * 2) * 0.15) * env
    save_wav("jump.wav", sig * 0.6)


def make_collect():
    # Warm Indian pentatonic chime (C5 -> E5 -> G5)
    dur = 0.45
    t = np.linspace(0, dur, int(SR * dur), False)
    sig = np.zeros_like(t)
    notes = [(0.0, 523.25), (0.08, 659.25), (0.16, 783.99)]
    for start, f in notes:
        mask = t >= start
        dt = t[mask] - start
        env = np.exp(-dt * 9.0) * (1 - np.exp(-dt * 120))
        sig[mask] += (np.sin(2 * np.pi * f * dt) * 0.5 + np.sin(2 * np.pi * f * 2 * dt) * 0.18) * env
    save_wav("collect.wav", sig * 0.7)


def make_feather():
    # Shimmering magical feather chime (G5 -> B5 -> D6 -> G6)
    dur = 0.75
    t = np.linspace(0, dur, int(SR * dur), False)
    sig = np.zeros_like(t)
    notes = [(0.0, 783.99), (0.09, 987.77), (0.18, 1174.66), (0.28, 1567.98)]
    for start, f in notes:
        mask = t >= start
        dt = t[mask] - start
        env = np.exp(-dt * 5.5) * (1 - np.exp(-dt * 90))
        sig[mask] += (np.sin(2 * np.pi * f * dt) * 0.42 + np.sin(2 * np.pi * f * 1.5 * dt) * 0.12) * env
    save_wav("feather.wav", sig * 0.72)


def make_dhol_hit():
    # Resonant Punjabi dhol bass + crisp treble slap
    dur = 0.34
    t = np.linspace(0, dur, int(SR * dur), False)
    freq = 92 + 75 * np.exp(-t * 28.0)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    bass = np.sin(phase) * np.exp(-t * 9.5)
    slap_freq = 340 + 180 * np.exp(-t * 45.0)
    slap = np.sin(2 * np.pi * np.cumsum(slap_freq) / SR) * np.exp(-t * 28.0) * 0.45
    rng = np.random.default_rng(7)
    transient = rng.normal(0, 1, len(t)) * np.exp(-t * 90.0) * 0.25
    sig = bass * 0.8 + slap + transient
    save_wav("dhol_hit.wav", sig * 0.85)


def make_dhol_miss():
    dur = 0.18
    t = np.linspace(0, dur, int(SR * dur), False)
    sig = np.sin(2 * np.pi * 115 * t) * np.exp(-t * 22.0) * 0.55
    save_wav("dhol_miss.wav", sig)


def make_bird():
    # Expressive double bird chirp
    dur = 0.42
    t = np.linspace(0, dur, int(SR * dur), False)
    sig = np.zeros_like(t)
    for start, base in [(0.0, 2100.0), (0.18, 2400.0)]:
        mask = (t >= start) & (t < start + 0.14)
        dt = t[mask] - start
        f = base + 750 * np.sin(np.pi * dt / 0.14)
        ph = 2 * np.pi * np.cumsum(f) / SR
        env = np.sin(np.pi * dt / 0.14) ** 1.2
        sig[mask] += np.sin(ph) * env * 0.45
    save_wav("bird.wav", sig)


def make_ui_click():
    dur = 0.08
    t = np.linspace(0, dur, int(SR * dur), False)
    sig = np.sin(2 * np.pi * 680 * t) * np.exp(-t * 48.0) * 0.45
    save_wav("ui_click.wav", sig)


def make_fanfare():
    # Warm celebratory chord arpeggio (D major / Bhupali rag feel)
    dur = 1.4
    t = np.linspace(0, dur, int(SR * dur), False)
    sig = np.zeros_like(t)
    notes = [
        (0.0, 293.66), (0.12, 369.99), (0.24, 440.00),
        (0.36, 587.33), (0.52, 739.99), (0.68, 880.00)
    ]
    for start, f in notes:
        mask = t >= start
        dt = t[mask] - start
        env = np.exp(-dt * 2.8) * (1 - np.exp(-dt * 80))
        sig[mask] += (np.sin(2 * np.pi * f * dt) * 0.35 + np.sin(2 * np.pi * f * 2 * dt) * 0.10) * env
    save_wav("fanfare.wav", sig * 0.75)


def make_dhol_perfect():
    # Rich resonant Punjabi dhol double-beat (dhin-tak!)
    dur = 0.42
    t = np.linspace(0, dur, int(SR * dur), False)
    sig = np.zeros_like(t)
    # Deep bass dagga hit
    freq = 96 + 85 * np.exp(-t * 26.0)
    bass = np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-t * 8.5)
    # Crisp treble tilli slap slightly offset
    t2 = np.maximum(0.0, t - 0.055)
    mask2 = t >= 0.055
    slap_f = 390 + 210 * np.exp(-t2 * 40.0)
    slap = np.sin(2 * np.pi * np.cumsum(slap_f) / SR) * np.exp(-t2 * 22.0) * mask2 * 0.55
    # Shimmering chimta jingle overtone
    rng = np.random.default_rng(19)
    jingle = rng.normal(0, 1, len(t)) * np.exp(-t * 30.0) * 0.14
    sig = bass * 0.82 + slap + jingle
    save_wav("dhol_perfect.wav", sig * 0.85)


def make_bonfire_crackle():
    # Warm 2.4s bonfire wood crackle & soft flame rumble for ambient ticks
    dur = 2.4
    t = np.linspace(0, dur, int(SR * dur), False)
    rng = np.random.default_rng(108)
    noise = rng.normal(0, 1, len(t))
    # Warm low flame rumble (moving average lowpass)
    rumble = np.convolve(noise, np.ones(48) / 48, mode="same") * 0.35
    # Crisp wood snaps/crackles
    crackles = np.zeros_like(t)
    for pos in rng.uniform(0.08, dur - 0.12, 18):
        idx = int(pos * SR)
        span = min(int(0.025 * SR), len(t) - idx)
        if span > 4:
            ct = np.linspace(0, span / SR, span, False)
            amp = rng.uniform(0.25, 0.75)
            crackles[idx:idx + span] += rng.normal(0, 1, span) * np.exp(-ct * 160.0) * amp
    env = np.sin(np.pi * t / dur) ** 0.4
    sig = (rumble + crackles * 0.65) * env
    save_wav("bonfire_crackle.wav", sig * 0.65)


if __name__ == "__main__":
    make_footstep()
    make_jump()
    make_collect()
    make_feather()
    make_dhol_hit()
    make_dhol_perfect()
    make_dhol_miss()
    make_bonfire_crackle()
    make_bird()
    make_ui_click()
    make_fanfare()
    print("All SFX generated.")
