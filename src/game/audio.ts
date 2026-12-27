// Procedural Web Audio API sound engine with surface footsteps, action SFX, cooldown gating & environment ambience
export type FootstepSurface = 'grass' | 'sand' | 'stone' | 'wood' | 'water';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private soundEnabled = true;
  private musicEnabled = true;
  private musicTimer: number | null = null;
  private ambienceTimer: number | null = null;
  private noteIdx = 0;
  private lastPlayed = new Map<string, number>();

  // Ambient live state updated by GameEngine
  private rainLevel = 0; // 0..1
  private oceanProximity = 0; // 0..1
  private fireProximity = 0; // 0..1
  private forestProximity = 0; // 0..1
  private isNight = false;

  // Japanese Hirajoshi pentatonic scale (D4, E4, F4, A4, Bb4, D5, E5, F5)
  private readonly scale = [293.66, 329.63, 349.23, 440.0, 466.16, 587.33, 659.25, 698.46];

  public unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.startMusicLoop();
    this.startAmbienceLoop();
  }

  public setSoundEnabled(v: boolean) {
    this.soundEnabled = v;
  }

  public setMusicEnabled(v: boolean) {
    this.musicEnabled = v;
    if (!v && this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    } else if (v && this.ctx) {
      this.startMusicLoop();
    }
  }

  public setAmbience(rain: number, ocean: number, fire: number, forest: number, night: boolean) {
    this.rainLevel = rain;
    this.oceanProximity = ocean;
    this.fireProximity = fire;
    this.forestProximity = forest;
    this.isNight = night;
  }

  private allow(key: string, cooldownMs: number): boolean {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return false;
    const now = performance.now();
    const prev = this.lastPlayed.get(key) || 0;
    if (now - prev < cooldownMs) return false;
    this.lastPlayed.set(key, now);
    return true;
  }

  private startMusicLoop() {
    if (this.musicTimer !== null || !this.musicEnabled) return;
    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      if (Math.random() > 0.6) return;
      const pattern = [0, 2, 3, 5, 3, 4, 2, 1, 0, 5, 7, 5, 3];
      const freq = this.scale[pattern[this.noteIdx % pattern.length]];
      this.noteIdx++;
      this.playTone(freq, 0.95, 'triangle', 0.022, 0.02);
    }, 1250);
  }

  private startAmbienceLoop() {
    if (this.ambienceTimer !== null) return;
    this.ambienceTimer = window.setInterval(() => {
      if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
      // Rain patter bursts
      if (this.rainLevel > 0.1) {
        this.playNoise(0.45, 0.022 * this.rainLevel, 1600 + Math.random() * 700, 0.9);
      }
      // Ocean rolling waves near beach
      if (this.oceanProximity > 0.15 && Math.random() < 0.45) {
        this.playNoise(1.4, 0.026 * this.oceanProximity, 280 + Math.random() * 140, 0.8);
      }
      // Campfire crackle
      if (this.fireProximity > 0.15 && Math.random() < 0.5) {
        this.playNoise(0.05, 0.032 * this.fireProximity, 2400 + Math.random() * 900, 2.5);
      }
      // Forest birds in daytime
      if (!this.isNight && this.forestProximity > 0.25 && this.rainLevel < 0.3 && Math.random() < 0.22) {
        const base = 1750 + Math.random() * 650;
        this.playTone(base, 0.09, 'sine', 0.022 * this.forestProximity, 0.01);
        window.setTimeout(() => {
          if (this.soundEnabled) this.playTone(base * 1.24, 0.12, 'sine', 0.018 * this.forestProximity, 0.01);
        }, 110);
      }
    }, 420);
  }

  private playTone(freq: number, dur: number, type: OscillatorType, vol: number, attack = 0.008, endFreq?: number) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  private playNoise(dur: number, vol: number, filterFreq = 800, q = 1.2) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const bufSize = Math.max(256, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = q;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + Math.min(0.02, dur * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  public playFootstep(surface: FootstepSurface) {
    if (!this.allow('step', 220)) return;
    const jitter = 0.9 + Math.random() * 0.22;
    switch (surface) {
      case 'grass':
        this.playNoise(0.08, 0.05, 1100 * jitter, 1.4);
        break;
      case 'sand':
        this.playNoise(0.11, 0.055, 760 * jitter, 0.9);
        break;
      case 'stone':
        this.playNoise(0.055, 0.065, 1850 * jitter, 2.2);
        this.playTone(190 * jitter, 0.045, 'triangle', 0.035);
        break;
      case 'wood':
        this.playTone(145 * jitter, 0.075, 'triangle', 0.06, 0.004, 85);
        this.playNoise(0.05, 0.045, 520 * jitter, 1.8);
        break;
      case 'water':
        this.playNoise(0.18, 0.075, 650 * jitter, 0.9);
        this.playTone(320 * jitter, 0.08, 'sine', 0.02, 0.01, 520);
        break;
    }
  }

  public playChop() {
    if (!this.allow('chop', 180)) return;
    this.playNoise(0.09, 0.14, 390 + Math.random() * 90, 1.4);
    this.playTone(155, 0.11, 'square', 0.055, 0.004, 68);
  }

  public playTreeFall() {
    if (!this.allow('treefall', 400)) return;
    this.playNoise(0.55, 0.16, 220, 0.9);
    this.playTone(110, 0.45, 'sawtooth', 0.07, 0.01, 42);
    window.setTimeout(() => {
      if (this.soundEnabled) this.playNoise(0.32, 0.18, 160, 0.7);
    }, 520);
  }

  public playGrassCut() {
    if (!this.allow('grass', 150)) return;
    this.playNoise(0.12, 0.09, 2200 + Math.random() * 400, 1.2);
  }

  public playMine() {
    if (!this.allow('mine', 180)) return;
    this.playNoise(0.08, 0.12, 1750 + Math.random() * 300, 2.2);
    this.playTone(720 + Math.random() * 140, 0.13, 'triangle', 0.08, 0.003, 420);
  }

  public playEquip() {
    if (!this.allow('equip', 120)) return;
    this.playNoise(0.06, 0.05, 1300, 1.6);
    this.playTone(360, 0.08, 'triangle', 0.05, 0.004, 520);
  }

  public playUnequip() {
    if (!this.allow('unequip', 120)) return;
    this.playTone(460, 0.07, 'triangle', 0.04, 0.004, 280);
  }

  public playEat() {
    if (!this.allow('eat', 200)) return;
    this.playNoise(0.09, 0.08, 920, 1.8);
    window.setTimeout(() => this.playNoise(0.08, 0.07, 1080, 1.8), 140);
  }

  public playDrink() {
    if (!this.allow('drink', 220)) return;
    this.playTone(380, 0.12, 'sine', 0.05, 0.01, 620);
    window.setTimeout(() => this.playTone(420, 0.11, 'sine', 0.045, 0.01, 660), 150);
  }

  public playDoor(opening: boolean) {
    if (!this.allow('door', 200)) return;
    this.playTone(opening ? 180 : 260, 0.24, 'sawtooth', 0.035, 0.02, opening ? 290 : 120);
    this.playNoise(0.18, 0.04, 480, 2.0);
  }

  public playChest() {
    if (!this.allow('chest', 250)) return;
    this.playTone(220, 0.2, 'triangle', 0.06, 0.01, 340);
    this.playNoise(0.14, 0.05, 700, 1.5);
  }

  public playSwing() {
    if (!this.allow('swing', 120)) return;
    this.playNoise(0.11, 0.09, 980, 1.1);
  }

  public playHit() {
    if (!this.allow('hit', 100)) return;
    this.playTone(115, 0.12, 'sawtooth', 0.09, 0.004, 52);
    this.playNoise(0.08, 0.12, 320, 1.2);
  }

  public playPickup() {
    if (!this.allow('pickup', 80)) return;
    this.playTone(587.33, 0.11, 'sine', 0.07);
    window.setTimeout(() => this.playTone(880, 0.16, 'sine', 0.06), 60);
  }

  public playBuild() {
    if (!this.allow('build', 120)) return;
    this.playNoise(0.08, 0.11, 540, 1.4);
    this.playTone(220, 0.15, 'triangle', 0.08, 0.006, 150);
  }

  public playSplash() {
    if (!this.allow('splash', 160)) return;
    this.playNoise(0.32, 0.12, 580, 0.85);
  }

  public playBite() {
    if (!this.allow('bite', 200)) return;
    this.playTone(659.25, 0.14, 'sine', 0.11);
    window.setTimeout(() => this.playTone(987.77, 0.22, 'sine', 0.1), 90);
  }

  public playThunder() {
    if (!this.allow('thunder', 800)) return;
    this.playNoise(1.4, 0.18, 140, 0.65);
  }

  public playUi() {
    if (!this.allow('ui', 60)) return;
    this.playTone(520, 0.06, 'sine', 0.04);
  }

  public playClue() {
    if (!this.allow('clue', 300)) return;
    [440, 587.33, 659.25, 880].forEach((f, i) => {
      window.setTimeout(() => this.playTone(f, 0.35, 'triangle', 0.075), i * 110);
    });
  }

  public playZombieGroan(kind: 'normal' | 'fast' | 'strong' | 'night' | 'boss', distance: number) {
    if (!this.allow(`zgroan_${kind}`, kind === 'boss' ? 2200 : 1600)) return;
    const atten = Math.max(0.08, Math.min(1, 1 - distance / 36));
    if (kind === 'fast') {
      this.playTone(420, 0.34, 'sawtooth', 0.065 * atten, 0.02, 220);
      this.playNoise(0.28, 0.05 * atten, 1450, 2.0);
    } else if (kind === 'boss') {
      this.playTone(76, 0.9, 'sawtooth', 0.14 * atten, 0.06, 48);
      this.playNoise(0.75, 0.09 * atten, 240, 1.0);
    } else if (kind === 'night') {
      this.playTone(210, 0.55, 'triangle', 0.08 * atten, 0.03, 95);
    } else if (kind === 'strong') {
      this.playTone(92, 0.55, 'sawtooth', 0.09 * atten, 0.04, 62);
    } else {
      this.playTone(124, 0.45, 'sawtooth', 0.06 * atten, 0.04, 82);
    }
  }

  public playMedkit() {
    if (!this.allow('medkit', 300)) return;
    this.playTone(523.25, 0.14, 'sine', 0.08);
    window.setTimeout(() => this.playTone(659.25, 0.18, 'sine', 0.08), 100);
    window.setTimeout(() => this.playTone(783.99, 0.25, 'sine', 0.07), 200);
  }

  public playVehicleLoot() {
    if (!this.allow('vehloot', 250)) return;
    this.playNoise(0.18, 0.09, 640, 1.5);
    this.playTone(260, 0.12, 'triangle', 0.06, 0.01, 420);
  }

  public dispose() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.ambienceTimer !== null) {
      window.clearInterval(this.ambienceTimer);
      this.ambienceTimer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
