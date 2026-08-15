/**
 * Dopamine-Infusing Procedural Synthwave & SFX Audio Engine
 * Built with Web Audio API for zero-latency, dynamically evolving music & SFX
 */

export class SynthEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;

  private isPlayingMusic: boolean = false;
  private timerId: number | null = null;
  private currentStep: number = 0;
  private tempo: number = 124; // BPM
  private scoreTier: number = 0; // 0: intro, 1: beat, 2: hyperdrive (10+), 3: matrix (20+), 4: void (30+), 5: fever (40+)

  private masterVol: number = 0.8;
  private musicVol: number = 0.7;
  private sfxVol: number = 0.85;
  private musicEnabled: boolean = true;
  private sfxEnabled: boolean = true;

  private flapCounter: number = 0;
  private lastFlapTime: number = 0;

  // Chord progressions in D minor / F Major (Very catchy synthwave vibe: Dm -> Bb -> F -> C)
  private chordProgressions = [
    [
      { root: 146.83, notes: [293.66, 349.23, 440.0, 587.33] }, // Dm (D3, D4, F4, A4, D5)
      { root: 116.54, notes: [233.08, 293.66, 349.23, 466.16] }, // Bb (Bb2, Bb3, D4, F4, Bb4)
      { root: 174.61, notes: [349.23, 440.0, 523.25, 698.46] }, // F (F3, F4, A4, C5, F5)
      { root: 130.81, notes: [261.63, 329.63, 392.0, 523.25] }, // C (C3, C4, E4, G4, C5)
    ],
    // High energy alternate progression for score 20+ (Gm -> Eb -> Bb -> F)
    [
      { root: 98.0, notes: [196.0, 233.08, 293.66, 392.0] }, // Gm
      { root: 155.56, notes: [311.13, 392.0, 466.16, 622.25] }, // Eb
      { root: 116.54, notes: [233.08, 293.66, 349.23, 466.16] }, // Bb
      { root: 174.61, notes: [349.23, 440.0, 523.25, 698.46] }, // F
    ],
  ];

  constructor() {
    // Lazy audio context creation on first user interaction
  }

  public init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }

    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioContextClass();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.masterVol, this.ctx.currentTime);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.setValueAtTime(this.musicEnabled ? this.musicVol : 0, this.ctx.currentTime);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.setValueAtTime(this.sfxEnabled ? this.sfxVol : 0, this.ctx.currentTime);

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 64;
    this.analyser.smoothingTimeConstant = 0.8;

    this.musicGain.connect(this.masterGain);
    this.sfxGain.connect(this.masterGain);
    this.masterGain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
  }

  public setVolumes(master: number, music: number, sfx: number, musicOn: boolean, sfxOn: boolean) {
    this.masterVol = master;
    this.musicVol = music;
    this.sfxVol = sfx;
    this.musicEnabled = musicOn;
    this.sfxEnabled = sfxOn;

    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(master, this.ctx.currentTime, 0.05);
    }
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(musicOn ? music : 0, this.ctx.currentTime, 0.05);
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(sfxOn ? sfx : 0, this.ctx.currentTime, 0.05);
    }
  }

  public setScoreTier(score: number) {
    let newTier = 0;
    let newTempo = 124;

    if (score >= 40) {
      newTier = 4;
      newTempo = 144;
    } else if (score >= 30) {
      newTier = 3;
      newTempo = 138;
    } else if (score >= 20) {
      newTier = 2;
      newTempo = 134;
    } else if (score >= 10) {
      newTier = 1;
      newTempo = 130;
    } else if (score >= 4) {
      newTier = 1;
      newTempo = 126;
    }

    this.scoreTier = newTier;
    this.tempo = newTempo;
  }

  public startMusic() {
    this.init();
    if (this.isPlayingMusic) return;
    this.isPlayingMusic = true;
    this.currentStep = 0;
    this.scheduleNextStep();
  }

  public stopMusic() {
    this.isPlayingMusic = false;
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  private scheduleNextStep() {
    if (!this.isPlayingMusic || !this.ctx) return;

    const stepDuration = 60 / this.tempo / 4; // 16th notes
    const time = this.ctx.currentTime;

    this.playSequencerStep(this.currentStep, time);

    this.currentStep = (this.currentStep + 1) % 64; // 4 bars of 16 steps

    this.timerId = window.setTimeout(() => {
      this.scheduleNextStep();
    }, stepDuration * 1000 * 0.95);
  }

  private playSequencerStep(step: number, time: number) {
    if (!this.ctx || !this.musicGain || !this.musicEnabled) return;

    const bar = Math.floor(step / 16);
    const stepInBar = step % 16;
    const progressionIndex = this.scoreTier >= 2 ? 1 : 0;
    const currentChord = this.chordProgressions[progressionIndex][bar % 4];

    // 1. DRUMS
    if (this.scoreTier >= 1) {
      // Kick on 0, 4, 8, 12 (Four-on-the-floor EDM pump)
      if (stepInBar === 0 || stepInBar === 4 || stepInBar === 8 || stepInBar === 12) {
        this.synthKick(time);
      }
      // Snare on 4, 12
      if (stepInBar === 4 || stepInBar === 12) {
        this.synthSnare(time);
      }
      // Hi-Hats on off-beats (2, 6, 10, 14), and in higher tiers on every 16th!
      if (stepInBar % 2 === 0 || this.scoreTier >= 2) {
        const isAccent = stepInBar === 2 || stepInBar === 6 || stepInBar === 10 || stepInBar === 14;
        this.synthHiHat(time, isAccent ? 0.2 : 0.08);
      }
    } else {
      // Intro groove (subtle kick & hi-hats)
      if (stepInBar === 0 || stepInBar === 8) {
        this.synthKick(time, 0.7);
      }
      if (stepInBar % 4 === 2) {
        this.synthHiHat(time, 0.12);
      }
    }

    // 2. BASSLINE (Pulsing synth saw bass)
    const isBassStep = stepInBar % 2 === 0 || this.scoreTier >= 2;
    if (isBassStep) {
      const rootFreq = currentChord.root;
      // Octave jump pattern for hyper excitement
      const octaveMult = (stepInBar === 6 || stepInBar === 14 || (this.scoreTier >= 3 && stepInBar % 4 === 2)) ? 2 : 1;
      this.synthBass(rootFreq * octaveMult, time, 0.12);
    }

    // 3. CHORDS / SUPERSAW PAD (Swells on bar starts or half-bars)
    if (stepInBar === 0 || (this.scoreTier >= 1 && stepInBar === 8)) {
      this.synthChord(currentChord.notes, time, (60 / this.tempo) * 2);
    }

    // 4. ARPEGGIATOR / LEAD (Unlocks at Hyperdrive 10+ points for dopamine rush!)
    if (this.scoreTier >= 1) {
      // Arpeggiate chord notes in sequence
      const noteIdx = (step % currentChord.notes.length);
      const arpFreq = currentChord.notes[noteIdx] * (this.scoreTier >= 3 ? 2 : 1);
      this.synthArp(arpFreq, time);
    }
  }

  // --- SYNTH INSTRUMENTS ---

  private synthKick(time: number, volume = 1.0) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, time);
    osc.frequency.exponentialRampToValueAtTime(32, time + 0.12);

    gain.gain.setValueAtTime(0.6 * volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

    osc.connect(gain);
    gain.connect(this.musicGain);

    osc.start(time);
    osc.stop(time + 0.15);
  }

  private synthSnare(time: number) {
    if (!this.ctx || !this.musicGain) return;

    // Noise buffer for snap
    const bufferSize = this.ctx.sampleRate * 0.1;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.03));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1000, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.25, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    noise.start(time);
    noise.stop(time + 0.12);

    // Tonal body
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, time);
    osc.frequency.exponentialRampToValueAtTime(90, time + 0.08);

    oscGain.gain.setValueAtTime(0.3, time);
    oscGain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);

    osc.connect(oscGain);
    oscGain.connect(this.musicGain);

    osc.start(time);
    osc.stop(time + 0.09);
  }

  private synthHiHat(time: number, volume = 0.15) {
    if (!this.ctx || !this.musicGain) return;

    const bufferSize = this.ctx.sampleRate * 0.04;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.008));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(7000, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    noise.start(time);
    noise.stop(time + 0.05);
  }

  private synthBass(freq: number, time: number, duration = 0.1) {
    if (!this.ctx || !this.musicGain) return;

    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    // Dynamic filter cutoff based on score tier
    const baseCutoff = 400 + this.scoreTier * 350;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(baseCutoff * 2.5, time);
    filter.frequency.exponentialRampToValueAtTime(baseCutoff, time + duration);
    filter.Q.setValueAtTime(4.0, time);

    gain.gain.setValueAtTime(0.28, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(time);
    osc.stop(time + duration + 0.01);
  }

  private synthChord(notes: number[], time: number, duration = 1.5) {
    if (!this.ctx || !this.musicGain) return;

    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.musicGain) return;
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc1.type = 'sawtooth';
      osc2.type = 'sawtooth';

      // Slight detune for thick lush synth pad
      osc1.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq * 1.008, time);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1200 + this.scoreTier * 600, time);
      filter.Q.setValueAtTime(2.0, time);

      const chordVol = 0.08 / (idx + 1);
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(chordVol, time + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);

      osc1.start(time);
      osc2.start(time);
      osc1.stop(time + duration);
      osc2.stop(time + duration);
    });
  }

  private synthArp(freq: number, time: number) {
    if (!this.ctx || !this.musicGain) return;

    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq * 1.8, time);
    filter.Q.setValueAtTime(3.0, time);

    gain.gain.setValueAtTime(0.07, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.09);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(time);
    osc.stop(time + 0.1);
  }

  // --- SOUND EFFECTS (SFX) ---

  /**
   * Ultra-addictive, juicy, dopamine-infusing Jump & Click sound!
   * Built with 4 acoustic and procedural layers:
   * 1. Dynamic Melodic Rhythmic Pitch Stepping (pentatonic melody as you tap in rhythm)
   * 2. Tactile Snap/Pop transient attack for zero-latency physical sensation
   * 3. Lush resonant upward frequency chirps and cyber harmonic overtones
   * 4. Punchy sub-bass bounce kick for gravity-defying propulsion
   * 5. Character-specific signatures (Neon Cyber Cat laser chirp vs Monkey on Broom rocket burst)
   */
  public playFlap(characterType: 'cat' | 'monkey_broom' = 'cat') {
    if (!this.sfxEnabled) return;
    this.init();
    if (!this.ctx || !this.sfxGain) return;

    const time = this.ctx.currentTime;

    // Rhythmic pitch stepping: if jumping within 600ms, step up the musical scale!
    if (time - this.lastFlapTime < 0.6) {
      this.flapCounter = (this.flapCounter + 1) % 6;
    } else {
      this.flapCounter = 0;
    }
    this.lastFlapTime = time;

    // Pentatonic scale pitch multiplier for melodic jumping flow (D minor / F Major key: 1.0, 1.122, 1.26, 1.335, 1.498, 1.682)
    const pitchMultipliers = [1.0, 1.122, 1.26, 1.335, 1.498, 1.682];
    const pitchMod = pitchMultipliers[this.flapCounter];

    // ==========================================
    // 1. TACTILE TRANSIENT CLICK / POP ATTACK
    // Ultra-fast micro-click giving instant tactile response
    // ==========================================
    const clickOsc = this.ctx.createOscillator();
    const clickGain = this.ctx.createGain();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(1800 * pitchMod, time);
    clickOsc.frequency.exponentialRampToValueAtTime(160, time + 0.012);

    clickGain.gain.setValueAtTime(0.24, time);
    clickGain.gain.exponentialRampToValueAtTime(0.001, time + 0.015);

    clickOsc.connect(clickGain);
    clickGain.connect(this.sfxGain);
    clickOsc.start(time);
    clickOsc.stop(time + 0.018);

    // ==========================================
    // 2. SUB-BASS BOUNCE THUMP (PROPULSION WEIGHT)
    // Low-end punch giving weight to the flap
    // ==========================================
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(135 * Math.min(1.2, pitchMod), time);
    subOsc.frequency.exponentialRampToValueAtTime(45, time + 0.055);

    subGain.gain.setValueAtTime(0.32, time);
    subGain.gain.exponentialRampToValueAtTime(0.001, time + 0.06);

    subOsc.connect(subGain);
    subGain.connect(this.sfxGain);
    subOsc.start(time);
    subOsc.stop(time + 0.065);

    // ==========================================
    // 3. MAIN MELODIC ASCENDING CHIRP / JUMP SWEEP
    // Resonant juicy sweep with harmonic sparkle
    // ==========================================
    if (characterType === 'monkey_broom') {
      // Rocket Thruster Swoosh + Flame Combustion Sweep
      const mainOsc = this.ctx.createOscillator();
      const mainGain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      mainOsc.type = 'sawtooth';
      mainOsc.frequency.setValueAtTime(260 * pitchMod, time);
      mainOsc.frequency.exponentialRampToValueAtTime(840 * pitchMod, time + 0.08);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400 * pitchMod, time);
      filter.frequency.exponentialRampToValueAtTime(3200 * pitchMod, time + 0.07);
      filter.Q.setValueAtTime(4.0, time);

      mainGain.gain.setValueAtTime(0.25, time);
      mainGain.gain.exponentialRampToValueAtTime(0.001, time + 0.095);

      mainOsc.connect(filter);
      filter.connect(mainGain);
      mainGain.connect(this.sfxGain);

      mainOsc.start(time);
      mainOsc.stop(time + 0.1);
    } else {
      // Neon Cat Cyber-Jump Laser Chirp
      const mainOsc = this.ctx.createOscillator();
      const mainGain = this.ctx.createGain();

      mainOsc.type = 'sine';
      mainOsc.frequency.setValueAtTime(380 * pitchMod, time);
      mainOsc.frequency.exponentialRampToValueAtTime(960 * pitchMod, time + 0.085);

      mainGain.gain.setValueAtTime(0.28, time);
      mainGain.gain.exponentialRampToValueAtTime(0.001, time + 0.09);

      mainOsc.connect(mainGain);
      mainGain.connect(this.sfxGain);

      mainOsc.start(time);
      mainOsc.stop(time + 0.095);

      // Sweet harmonic overtone chime
      const overtoneOsc = this.ctx.createOscillator();
      const overtoneGain = this.ctx.createGain();

      overtoneOsc.type = 'triangle';
      overtoneOsc.frequency.setValueAtTime(760 * pitchMod, time);
      overtoneOsc.frequency.exponentialRampToValueAtTime(1920 * pitchMod, time + 0.075);

      overtoneGain.gain.setValueAtTime(0.12, time);
      overtoneGain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);

      overtoneOsc.connect(overtoneGain);
      overtoneGain.connect(this.sfxGain);

      overtoneOsc.start(time);
      overtoneOsc.stop(time + 0.085);
    }
  }

  /**
   * Crisp, bubbly, tactile UI click sound for buttons and menus
   */
  public playUiClick() {
    if (!this.sfxEnabled) return;
    this.init();
    if (!this.ctx || !this.sfxGain) return;

    const time = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, time);
    osc.frequency.exponentialRampToValueAtTime(1400, time + 0.035);

    gain.gain.setValueAtTime(0.18, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(time);
    osc.stop(time + 0.045);
  }

  /**
   * Dopamine ascending chime on passing gate!
   * Pitch scales with current combo for addictive progression
   */
  public playScore(combo = 1) {
    if (!this.sfxEnabled) return;
    this.init();
    if (!this.ctx || !this.sfxGain) return;

    const time = this.ctx.currentTime;
    // Pentatonic scale degrees in F Major (F5, G5, A5, C6, D6, F6, G6, A6)
    const scale = [698.46, 783.99, 880.0, 1046.5, 1174.66, 1396.91, 1567.98, 1760.0];
    const baseIndex = (combo - 1) % scale.length;
    const freq1 = scale[baseIndex];
    const freq2 = scale[(baseIndex + 2) % scale.length];

    [freq1, freq2].forEach((f, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, time + i * 0.04);

      gain.gain.setValueAtTime(0.001, time + i * 0.04);
      gain.gain.linearRampToValueAtTime(0.25, time + i * 0.04 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, time + i * 0.04 + 0.28);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(time + i * 0.04);
      osc.stop(time + i * 0.04 + 0.3);
    });
  }

  /**
   * Spectacular Milestone fanfare triggered every 10 points!
   * Sub-drop + sparkling triumphal chord arpeggio explosion
   */
  public playMilestone() {
    if (!this.sfxEnabled) return;
    this.init();
    if (!this.ctx || !this.sfxGain) return;

    const time = this.ctx.currentTime;

    // 1. Sub Bass Drop & Rise
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(240, time);
    sub.frequency.exponentialRampToValueAtTime(45, time + 0.4);

    subGain.gain.setValueAtTime(0.45, time);
    subGain.gain.exponentialRampToValueAtTime(0.001, time + 0.45);

    sub.connect(subGain);
    subGain.connect(this.sfxGain);
    sub.start(time);
    sub.stop(time + 0.45);

    // 2. Fast celebratory arpeggio burst (C6 -> E6 -> G6 -> C7 -> E7)
    const arpNotes = [1046.5, 1318.51, 1567.98, 2093.0, 2637.02];
    arpNotes.forEach((note, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const noteTime = time + i * 0.06;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(note, noteTime);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(4000, noteTime);

      gain.gain.setValueAtTime(0.001, noteTime);
      gain.gain.linearRampToValueAtTime(0.22, noteTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, noteTime + 0.35);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(noteTime);
      osc.stop(noteTime + 0.38);
    });
  }

  /**
   * Star or Bonus treat collection chime
   */
  public playStarCollect() {
    if (!this.sfxEnabled) return;
    this.init();
    if (!this.ctx || !this.sfxGain) return;

    const time = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1760, time);
    osc.frequency.exponentialRampToValueAtTime(3520, time + 0.12);

    gain.gain.setValueAtTime(0.25, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(time);
    osc.stop(time + 0.22);
  }

  /**
   * Quantum Graze Shield energy deflection SFX
   * Resonant laser graze zip with sparkling harmonic decay
   */
  public playGraze() {
    if (!this.sfxEnabled) return;
    this.init();
    if (!this.ctx || !this.sfxGain) return;

    const time = this.ctx.currentTime;

    // Resonant laser deflection zap
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1200, time);
    osc.frequency.exponentialRampToValueAtTime(2400, time + 0.05);
    osc.frequency.exponentialRampToValueAtTime(600, time + 0.14);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, time);
    filter.frequency.exponentialRampToValueAtTime(3200, time + 0.06);
    filter.Q.setValueAtTime(4.0, time);

    gain.gain.setValueAtTime(0.01, time);
    gain.gain.linearRampToValueAtTime(0.28, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.15);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(time);
    osc.stop(time + 0.16);

    // High sparkling harmonics
    const sparkle = this.ctx.createOscillator();
    const sparkleGain = this.ctx.createGain();
    sparkle.type = 'sine';
    sparkle.frequency.setValueAtTime(2800, time);
    sparkle.frequency.exponentialRampToValueAtTime(4200, time + 0.1);

    sparkleGain.gain.setValueAtTime(0.12, time);
    sparkleGain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);

    sparkle.connect(sparkleGain);
    sparkleGain.connect(this.sfxGain);

    sparkle.start(time);
    sparkle.stop(time + 0.13);
  }

  /**
   * Game Over / Crash retro bit-crush pitch drop
   */
  public playCrash() {
    if (!this.sfxEnabled) return;
    this.init();
    if (!this.ctx || !this.sfxGain) return;

    const time = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(440, time);
    osc.frequency.exponentialRampToValueAtTime(40, time + 0.35);

    gain.gain.setValueAtTime(0.35, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.38);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(time);
    osc.stop(time + 0.4);
  }

  /**
   * Return average audio energy level (0 - 1) for visual equalizer bars
   */
  public getAudioEnergy(): number {
    if (!this.analyser) return 0;
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(data);

    let sum = 0;
    for (let i = 0; i < data.length; i++) {
      sum += data[i];
    }
    return sum / (data.length * 255);
  }

  /**
   * Return raw frequency array for UI equalizer
   */
  public getFrequencyData(): Uint8Array {
    if (!this.analyser) return new Uint8Array(16);
    const data = new Uint8Array(16);
    this.analyser.getByteFrequencyData(data);
    return data;
  }
}

// Global audio singleton for smooth playback across components
export const synthAudio = new SynthEngine();
