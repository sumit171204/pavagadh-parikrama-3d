// Procedural Nature & Pilgrim Ambience Engine (Web Audio API)
// Replaces harsh synth drones with gentle wind, forest birds, soft pilgrim murmur, bells & footsteps.

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.masterGain = null;
    this.birdTimer = null;
    this.murmurTimer = null;
    this.lastStep = 0;
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.85;
    this.masterGain.connect(this.ctx.destination);

    this.startWindAndCrowdAmbience();
    this.startBirdChirps();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime, 0.15);
    }
    return this.muted;
  }

  // Create a looping noise buffer (soft brown/pink-ish noise)
  createNoiseBuffer(seconds = 3) {
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * seconds;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.03 * white) / 1.03;
      lastOut = data[i];
      data[i] *= 2.8;
    }
    return buffer;
  }

  startWindAndCrowdAmbience() {
    if (!this.ctx) return;
    try {
      const noiseBuf = this.createNoiseBuffer(4);

      // 1. Gentle mountain wind rustling through trees
      const windSrc = this.ctx.createBufferSource();
      windSrc.buffer = noiseBuf;
      windSrc.loop = true;

      const windFilter = this.ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 380;
      windFilter.Q.value = 0.7;

      const windGain = this.ctx.createGain();
      windGain.gain.value = 0.14;

      // Subtle slow LFO modulating wind volume & frequency
      const lfo = this.ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.11;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 140;
      lfo.connect(lfoGain);
      lfoGain.connect(windFilter.frequency);
      lfo.start();

      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(this.masterGain);
      windSrc.start();

      // 2. Soft distant pilgrim murmur / footsteps ambience
      const crowdSrc = this.ctx.createBufferSource();
      crowdSrc.buffer = noiseBuf;
      crowdSrc.loop = true;

      const crowdFilter = this.ctx.createBiquadFilter();
      crowdFilter.type = 'bandpass';
      crowdFilter.frequency.value = 620;
      crowdFilter.Q.value = 1.6;

      const crowdGain = this.ctx.createGain();
      crowdGain.gain.value = 0.038;

      const crowdLfo = this.ctx.createOscillator();
      crowdLfo.type = 'sine';
      crowdLfo.frequency.value = 0.27;
      const crowdLfoGain = this.ctx.createGain();
      crowdLfoGain.gain.value = 0.018;
      crowdLfo.connect(crowdLfoGain);
      crowdLfoGain.connect(crowdGain.gain);
      crowdLfo.start();

      crowdSrc.connect(crowdFilter);
      crowdFilter.connect(crowdGain);
      crowdGain.connect(this.masterGain);
      crowdSrc.start();
    } catch {
      // Ignore restricted audio errors
    }
  }

  startBirdChirps() {
    if (!this.ctx) return;
    const scheduleNext = () => {
      const delay = 1800 + Math.random() * 3400;
      this.birdTimer = setTimeout(() => {
        if (!this.muted && this.ctx && this.ctx.state === 'running') {
          this.playSingleBirdChirp();
        }
        scheduleNext();
      }, delay);
    };
    scheduleNext();
  }

  playSingleBirdChirp() {
    const now = this.ctx.currentTime;
    const notes = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < notes; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = now + i * 0.14;
      const base = 2200 + Math.random() * 1400;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 1.28, t + 0.06);
      osc.frequency.exponentialRampToValueAtTime(base * 0.92, t + 0.11);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.032, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.12);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.13);
    }
  }

  // Struck bronze: inharmonic partials, slow beating hum, and the clapper's click
  playBell(strength = 1) {
    if (this.muted || !this.ctx) return;
    this.ctx.resume();
    const now = this.ctx.currentTime, base = 392;
    [[0.5, 0.5, 6], [1, 1, 5], [1.003, 0.6, 5], [1.19, 0.5, 3.4], [1.5, 0.3, 2.6], [2, 0.55, 2.2], [2.74, 0.35, 1.4], [3.76, 0.22, 0.9], [5.4, 0.14, 0.45]]
      .forEach(([ratio, amp, decay]) => {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.frequency.value = base * ratio;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(0.11 * amp * strength, now + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, now + decay);
        o.connect(g); g.connect(this.masterGain); o.start(now); o.stop(now + decay + 0.1);
      });
    this.noiseHit(3200, 0.05, 0.14 * strength);
    navigator.vibrate?.(40);
  }

  noiseHit(freq, dur, vol, when = 0) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime + when;
    this.noise ||= this.createNoiseBuffer(1);
    const src = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    src.buffer = this.noise; src.playbackRate.value = 3; f.type = 'bandpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol * 3, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.masterGain); src.start(t); src.stop(t + dur);
  }

  // Conch shell
  playShankh() {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime, f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    f.type = 'lowpass'; f.frequency.value = 1300;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.13, t + 0.7);
    g.gain.setValueAtTime(0.13, t + 2.4); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.4);
    f.connect(g); g.connect(this.masterGain);
    for (const k of [1, 1.006, 2.01]) {
      const o = this.ctx.createOscillator();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(230 * k, t); o.frequency.linearRampToValueAtTime(294 * k, t + 0.6);
      o.connect(f); o.start(t); o.stop(t + 3.5);
    }
  }

  /** Garba: 6-beat hinch dhol, three-clap taali and a reed melody. Returns the current beat. */
  garba(on) {
    if (on && !this.garbaTimer) {
      if (this.track === undefined) { // a real recording in assets/audio/garba.mp3 takes priority
        this.track = new Audio('assets/audio/garba.mp3'); this.track.loop = true;
        this.track.onerror = () => { this.track = null; };
      }
      this.beatLen = 0.24; this.step = 0;
      this.startAt = this.ctx ? this.ctx.currentTime : 0;
      this.nextAt = this.startAt + 0.05;
      this.garbaTimer = setInterval(() => this.scheduleGarba(), 60);
    } else if (!on && this.garbaTimer) { clearInterval(this.garbaTimer); this.garbaTimer = null; this.track?.pause(); }
  }

  scheduleGarba() {
    if (!this.ctx) return;
    const useTrack = this.track && this.track.readyState > 2;
    if (useTrack) { this.track.muted = this.muted; this.track.paused && this.track.play().catch(() => {}); return; }
    // D major pentatonic phrase, original tune; 0 = hold
    const tune = [587, 0, 659, 740, 0, 659, 587, 0, 494, 440, 0, 0, 494, 0, 587, 659, 0, 740, 880, 0, 740, 659, 0, 0,
      880, 0, 880, 988, 880, 740, 659, 0, 740, 587, 0, 0, 659, 740, 659, 587, 0, 494, 440, 494, 0, 587, 0, 0];
    if (this.nextAt < this.ctx.currentTime) this.nextAt = this.ctx.currentTime + 0.02;
    while (this.nextAt < this.ctx.currentTime + 0.2) {
      const when = this.nextAt - this.ctx.currentTime, s = this.step % 6;
      if (s === 0) this.thump(70, 0.34, when);
      if (s === 3) this.thump(92, 0.24, when);
      if (s === 2 || s === 4 || s === 5) this.noiseHit(1500, 0.07, 0.06, when);
      if (s === 1) this.noiseHit(4200, 0.03, 0.04, when);
      if (this.step % 3 === 2) this.noiseHit(2400, 0.05, 0.1, when); // taali
      const f = tune[this.step % tune.length];
      if (f) this.reed(f, when, tune[(this.step + 1) % tune.length] ? 0.24 : 0.5);
      if (s === 0) this.reed(147, when, 1.3, 0.025);
      this.step++; this.nextAt += this.beatLen;
    }
  }

  get beat() { return this.ctx ? (this.ctx.currentTime - this.startAt) / (this.beatLen || 0.24) : performance.now() / 240; }

  reed(freq, when, dur, vol = 0.05) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime + when, f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    f.type = 'lowpass'; f.frequency.value = 2400;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    f.connect(g); g.connect(this.masterGain);
    for (const k of [1, 1.005]) {
      const o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq * k;
      o.connect(f); o.start(t); o.stop(t + dur + 0.02);
    }
  }

  playGulp() {
    if (this.muted || !this.ctx) return;
    for (const d of [0, 0.18]) {
      const t = this.ctx.currentTime + d, o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(520, t + 0.09);
      g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      o.connect(g); g.connect(this.masterGain); o.start(t); o.stop(t + 0.12);
    }
  }

  playMunch() { for (const d of [0, 0.16, 0.34]) this.noiseHit(900, 0.07, 0.07, d); }

  thump(freq, vol, when = 0) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime + when, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.frequency.setValueAtTime(freq * 1.8, t); o.frequency.exponentialRampToValueAtTime(freq, t + 0.08);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g); g.connect(this.masterGain); o.start(t); o.stop(t + 0.32);
  }

  playChime() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    [440, 554.37, 659.25].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      const t = now + i * 0.08;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.08, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.85);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.95);
    });
  }

  playFootstep(running = false) {
    if (this.muted || !this.ctx) return;
    const now = performance.now();
    const minInterval = running ? 280 : 460;
    if (now - this.lastStep < minInterval) return;
    this.lastStep = now;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(85 + Math.random() * 25, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.07);
    gain.gain.setValueAtTime(0.04, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.09);
  }
}
