import { storage } from './storage.js';

class AudioController {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.fxSend = null;
    this.musicGain = null;
    this.noiseBuffer = null;
    this.musicTimer = null;
    this.musicStep = 0;
    this.unlocked = false;
    this.paused = false;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(4, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.004, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.14, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.88;
      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      // Warm subtle echo/reverb bus for chimes, glass & music
      const delay = this.ctx.createDelay(0.4);
      delay.delayTime.value = 0.085;
      const feedback = this.ctx.createGain();
      feedback.gain.value = 0.24;
      const damp = this.ctx.createBiquadFilter();
      damp.type = 'lowpass';
      damp.frequency.value = 2600;
      const wetGain = this.ctx.createGain();
      wetGain.gain.value = 0.22;

      this.fxSend = this.ctx.createGain();
      this.fxSend.gain.value = 1;
      this.fxSend.connect(delay);
      delay.connect(damp);
      damp.connect(feedback);
      feedback.connect(delay);
      damp.connect(wetGain);
      wetGain.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.13;
      this.musicGain.connect(this.masterGain);
      this.musicGain.connect(this.fxSend);

      this.noiseBuffer = this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    this.syncMusic();
  }

  createNoiseBuffer() {
    if (!this.ctx) return null;
    const length = Math.floor(this.ctx.sampleRate * 0.6);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  setPaused(paused) {
    this.paused = paused;
    if (!this.ctx) return;
    if (paused) {
      this.stopMusicLoop();
      if (this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.syncMusic();
    }
  }

  syncMusic() {
    if (!this.unlocked || this.paused) {
      this.stopMusicLoop();
      return;
    }
    if (storage.data.settings.music) {
      this.startMusicLoop();
    } else {
      this.stopMusicLoop();
    }
  }

  startMusicLoop() {
    if (this.musicTimer || !this.ctx) return;
    // Dreamy pentatonic chill chord progression: Cmaj9 -> Am9 -> Fmaj9 -> G6
    const chords = [
      { bass: 130.81, arp: [261.63, 329.63, 392.0, 493.88, 587.33, 493.88, 392.0, 329.63] },
      { bass: 110.0, arp: [220.0, 261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 261.63] },
      { bass: 87.31, arp: [174.61, 220.0, 261.63, 329.63, 392.0, 329.63, 261.63, 220.0] },
      { bass: 98.0, arp: [196.0, 246.94, 293.66, 329.63, 392.0, 329.63, 293.66, 246.94] },
    ];

    const playStep = () => {
      if (!this.ctx || this.paused || !storage.data.settings.music) return;
      if (this.ctx.state === 'suspended') return;
      const now = this.ctx.currentTime;
      const bar = Math.floor(this.musicStep / 8) % chords.length;
      const beat = this.musicStep % 8;
      const chord = chords[bar];
      const note = chord.arp[beat];
      this.musicStep++;

      // Warm bass pad at start of each bar
      if (beat === 0) {
        const padOsc = this.ctx.createOscillator();
        const padFilter = this.ctx.createBiquadFilter();
        const padGain = this.ctx.createGain();
        padOsc.type = 'triangle';
        padOsc.frequency.setValueAtTime(chord.bass, now);
        padFilter.type = 'lowpass';
        padFilter.frequency.setValueAtTime(340, now);
        padGain.gain.setValueAtTime(0.0001, now);
        padGain.gain.exponentialRampToValueAtTime(0.24, now + 0.35);
        padGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);
        padOsc.connect(padFilter);
        padFilter.connect(padGain);
        padGain.connect(this.musicGain);
        padOsc.start(now);
        padOsc.stop(now + 2.9);
      }

      // Plucked warm kalimba / celesta melody note
      const osc = this.ctx.createOscillator();
      const harm = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note, now);
      harm.type = 'triangle';
      harm.frequency.setValueAtTime(note * 2, now);
      const harmGain = this.ctx.createGain();
      harmGain.gain.value = 0.16;

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2200, now);
      filter.frequency.exponentialRampToValueAtTime(650, now + 0.55);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.2, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);

      osc.connect(filter);
      harm.connect(harmGain);
      harmGain.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      harm.start(now);
      osc.stop(now + 0.65);
      harm.stop(now + 0.65);
    };

    playStep();
    this.musicTimer = window.setInterval(playStep, 380);
  }

  stopMusicLoop() {
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  canPlaySfx() {
    return this.unlocked && this.ctx && !this.paused && storage.data.settings.sound;
  }

  playTone(freq, endFreq, duration, type = 'sine', volume = 0.22, delay = 0, wet = false) {
    if (!this.canPlaySfx()) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    if (wet && this.fxSend) {
      const send = this.ctx.createGain();
      send.gain.value = 0.38;
      gain.connect(send);
      send.connect(this.fxSend);
    }
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  playSynthPluck(freq, duration = 0.22, volume = 0.22, delay = 0, bright = 3200, wet = true) {
    if (!this.canPlaySfx()) return;
    const now = this.ctx.currentTime + delay;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const osc2Gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);
    osc2Gain.gain.value = 0.28;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(bright, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(300, freq * 1.4), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    if (wet && this.fxSend) {
      const send = this.ctx.createGain();
      send.gain.value = 0.35;
      gain.connect(send);
      send.connect(this.fxSend);
    }

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.03);
    osc2.stop(now + duration + 0.03);
  }

  playNoiseBurst(duration = 0.12, centerFreq = 1200, q = 2.5, volume = 0.15, delay = 0, type = 'bandpass') {
    if (!this.canPlaySfx() || !this.noiseBuffer) return;
    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(centerFreq, now);
    filter.Q.setValueAtTime(q, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  playTap() {
    // Crisp, silky UI click sound
    this.playSynthPluck(740, 0.065, 0.15, 0, 4200, false);
    this.playTone(1180, 1480, 0.032, 'sine', 0.06, 0.008, false);
  }

  playPick() {
    // Tactile glass-marimba lift
    this.playTone(392, 620, 0.09, 'sine', 0.2, 0, true);
    this.playSynthPluck(784, 0.12, 0.14, 0.015, 3600, true);
    this.vibrate(12);
  }

  playDrop() {
    // Soft cushioned marble/gel land
    this.playTone(540, 260, 0.11, 'triangle', 0.22, 0, false);
    this.playTone(220, 140, 0.09, 'sine', 0.14, 0.015, false);
    this.vibrate(16);
  }

  playPour() {
    if (!this.canPlaySfx()) return;
    // Layered watery bubble droplets + soft liquid stream
    this.playNoiseBurst(0.24, 1550, 2.2, 0.08, 0, 'bandpass');
    const drops = [340, 460, 590, 760];
    drops.forEach((f, idx) => {
      this.playTone(f, f * 1.42, 0.075, 'sine', 0.12, idx * 0.052, true);
    });
    this.vibrate(18);
  }

  playInvalid() {
    // Gentle muted double knock
    this.playTone(175, 115, 0.09, 'triangle', 0.15, 0, false);
    this.playTone(150, 95, 0.11, 'triangle', 0.13, 0.085, false);
    this.vibrate(25);
  }

  playTubeComplete() {
    // Sparkling crystal harp 9th chord arpeggio
    const chord = [523.25, 659.25, 783.99, 987.77, 1174.66];
    chord.forEach((n, idx) => {
      this.playSynthPluck(n, 0.34, 0.18, idx * 0.055, 4800, true);
    });
    this.vibrate(22);
  }

  playLevelWin() {
    // Celebratory studio victory fanfare + shimmering harmonic tail
    const melody = [
      { f: 523.25, d: 0.22, t: 0 },
      { f: 659.25, d: 0.22, t: 0.085 },
      { f: 783.99, d: 0.24, t: 0.17 },
      { f: 1046.5, d: 0.42, t: 0.26 },
      { f: 1318.51, d: 0.55, t: 0.36 },
      { f: 1567.98, d: 0.65, t: 0.46 },
    ];
    melody.forEach((m) => {
      this.playSynthPluck(m.f, m.d, 0.21, m.t, 5200, true);
    });
    // Warm supporting bass chord on final peak
    this.playTone(261.63, 261.63, 0.6, 'triangle', 0.15, 0.26, true);
    this.playTone(392.0, 392.0, 0.6, 'sine', 0.13, 0.26, true);
    this.vibrate(30);
  }

  playCoin() {
    this.playSynthPluck(987.77, 0.14, 0.18, 0, 5600, true);
    this.playSynthPluck(1318.51, 0.22, 0.2, 0.055, 6200, true);
    this.playTone(1975.53, 1975.53, 0.18, 'sine', 0.09, 0.1, true);
  }

  playUnscrew() {
    // Mechanical metallic torque spin + crisp release click
    this.playNoiseBurst(0.06, 2600, 3.0, 0.07, 0, 'bandpass');
    this.playTone(540, 920, 0.09, 'triangle', 0.17, 0, false);
    this.playSynthPluck(1180, 0.12, 0.14, 0.055, 4200, true);
    this.vibrate(14);
  }

  playPlateDrop() {
    // Deep metallic thud + subtle spring bounce
    this.playTone(240, 82, 0.18, 'triangle', 0.24, 0, false);
    this.playNoiseBurst(0.11, 480, 1.5, 0.12, 0.01, 'lowpass');
    this.playTone(150, 110, 0.08, 'sine', 0.12, 0.09, false);
    this.vibrate(18);
  }

  playSwap() {
    this.playNoiseBurst(0.07, 1900, 2.0, 0.06, 0, 'bandpass');
    this.playTone(380, 560, 0.075, 'sine', 0.14, 0, false);
  }

  playMatch(combo = 1) {
    const semitones = Math.min(14, (combo - 1) * 2);
    const base = 440 * Math.pow(2, semitones / 12);
    this.playSynthPluck(base, 0.22, 0.2, 0, 4400, true);
    this.playSynthPluck(base * 1.25, 0.22, 0.16, 0.035, 4800, true);
    this.playTone(base * 2, base * 2, 0.18, 'sine', 0.1, 0.06, true);
    this.vibrate(14);
  }

  playBomb() {
    // Punchy low sub drop + filtered blast crackle
    this.playTone(160, 42, 0.34, 'triangle', 0.28, 0, false);
    this.playTone(260, 68, 0.26, 'sawtooth', 0.14, 0, false);
    this.playNoiseBurst(0.3, 620, 0.9, 0.22, 0, 'lowpass');
    this.vibrate(26);
  }

  playColorBomb() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, idx) => {
      this.playSynthPluck(n, 0.3, 0.18, idx * 0.04, 5600, true);
    });
    this.playNoiseBurst(0.24, 3400, 1.8, 0.1, 0.02, 'highpass');
    this.vibrate(28);
  }

  playBlockPlace() {
    this.playTone(340, 510, 0.075, 'triangle', 0.2, 0, false);
    this.playTone(680, 520, 0.05, 'sine', 0.1, 0.02, false);
    this.vibrate(14);
  }

  playLineClear(lines = 1) {
    const base = 460 + Math.min(4, lines - 1) * 85;
    this.playSynthPluck(base, 0.28, 0.22, 0, 4800, true);
    this.playSynthPluck(base * 1.25, 0.28, 0.2, 0.05, 5200, true);
    this.playSynthPluck(base * 1.5, 0.34, 0.2, 0.1, 5600, true);
    this.vibrate(24);
  }

  playFlowSnap() {
    this.playTone(500, 640, 0.045, 'sine', 0.12, 0, false);
  }

  playFlowConnect() {
    this.playSynthPluck(587.33, 0.2, 0.18, 0, 4200, true);
    this.playSynthPluck(880, 0.26, 0.18, 0.045, 4800, true);
    this.vibrate(16);
  }

  playDiceRoll() {
    if (!this.canPlaySfx()) return;
    // Tactile multi-click crystal/wood dice tumble
    const ticks = [0, 0.06, 0.13, 0.21, 0.3];
    ticks.forEach((delay, idx) => {
      const f = 480 + (idx % 3) * 140;
      this.playTone(f, f * 0.72, 0.042, 'triangle', 0.15, delay, false);
      this.playNoiseBurst(0.03, 1800 + idx * 250, 2.8, 0.06, delay, 'bandpass');
    });
    this.vibrate(14);
  }

  playLudoHop(stepIdx = 0) {
    const f = 440 * Math.pow(1.06, Math.min(8, stepIdx));
    this.playSynthPluck(f, 0.09, 0.15, 0, 3800, false);
  }

  playLudoCapture() {
    this.playTone(620, 140, 0.24, 'sawtooth', 0.15, 0, true);
    this.playSynthPluck(880, 0.18, 0.2, 0.02, 5200, true);
    this.playNoiseBurst(0.14, 900, 1.4, 0.14, 0.01, 'bandpass');
    this.vibrate(24);
  }

  playLudoHome() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playSynthPluck(n, 0.24, 0.18, idx * 0.045, 5000, true);
    });
    this.vibrate(20);
  }

  playSlide2048() {
    this.playNoiseBurst(0.055, 1650, 2.2, 0.055, 0, 'bandpass');
    this.playTone(320, 460, 0.06, 'sine', 0.1, 0, false);
  }

  playMerge2048(val = 4) {
    const pow = Math.max(2, Math.min(12, Math.round(Math.log2(Math.max(4, val)))));
    const base = 360 * Math.pow(1.09, pow - 2);
    this.playSynthPluck(base, 0.22, 0.2, 0, 4800, true);
    this.playSynthPluck(base * 1.5, 0.26, 0.16, 0.03, 5200, true);
    this.vibrate(pow >= 6 ? 22 : 14);
  }

  playStateSend() {
    // Energetic tactical troop dispatch whoosh + chime
    this.playNoiseBurst(0.085, 1950, 1.8, 0.08, 0, 'bandpass');
    this.playTone(360, 680, 0.11, 'triangle', 0.17, 0, true);
    this.playSynthPluck(740, 0.12, 0.14, 0.02, 4200, true);
    this.vibrate(14);
  }

  playStateCapture(isPlayer = true) {
    if (isPlayer) {
      this.playTone(220, 90, 0.16, 'triangle', 0.2, 0, false);
      this.playSynthPluck(587.33, 0.24, 0.2, 0.01, 5000, true);
      this.playSynthPluck(880, 0.28, 0.2, 0.055, 5600, true);
      this.vibrate(24);
    } else {
      this.playTone(280, 115, 0.18, 'sawtooth', 0.12, 0, false);
      this.playNoiseBurst(0.11, 750, 1.4, 0.1, 0, 'lowpass');
    }
  }

  playLose() {
    const notes = [392.0, 349.23, 311.13, 246.94];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 0.94, 0.26, 'triangle', 0.18, idx * 0.11, true);
    });
    this.vibrate(28);
  }

  playWheelTick(pitchOffset = 0) {
    const freq = 660 + Math.min(260, pitchOffset * 18);
    this.playTone(freq, freq * 0.72, 0.038, 'triangle', 0.14, 0, false);
    this.vibrate(10);
  }

  playJackpot() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0];
    notes.forEach((n, idx) => {
      this.playSynthPluck(n, 0.34, 0.2, idx * 0.055, 6000, true);
    });
    this.vibrate(28);
  }

  playAgarioEat() {
    this.playTone(540, 820, 0.055, 'sine', 0.13, 0, false);
    this.playTone(980, 1260, 0.04, 'triangle', 0.07, 0.012, false);
  }

  playAgarioSplit() {
    this.playNoiseBurst(0.08, 2200, 1.9, 0.09, 0, 'bandpass');
    this.playTone(320, 760, 0.12, 'triangle', 0.2, 0, true);
    this.playSynthPluck(880, 0.15, 0.16, 0.02, 4800, true);
    this.vibrate(18);
  }

  playAgarioEject() {
    this.playTone(620, 340, 0.07, 'sine', 0.14, 0, false);
    this.vibrate(10);
  }

  playAgarioAbsorb() {
    this.playTone(220, 480, 0.14, 'triangle', 0.2, 0, true);
    this.playSynthPluck(659.25, 0.22, 0.2, 0.02, 5200, true);
    this.playSynthPluck(987.77, 0.26, 0.18, 0.06, 5600, true);
    this.vibrate(22);
  }

  playAgarioVirus() {
    this.playTone(180, 72, 0.24, 'sawtooth', 0.16, 0, false);
    this.playNoiseBurst(0.18, 1200, 1.3, 0.16, 0, 'bandpass');
    this.vibrate(26);
  }

  playGunShot(isOvercharged = false) {
    // Punchy futuristic cannon fire + crisp mechanical bolt snap
    this.playTone(isOvercharged ? 420 : 320, 68, 0.085, 'sawtooth', isOvercharged ? 0.16 : 0.13, 0, false);
    this.playNoiseBurst(0.06, isOvercharged ? 2600 : 1950, 1.6, 0.14, 0, 'bandpass');
    this.playTone(120, 52, 0.07, 'triangle', 0.18, 0, false);
  }

  playCrateHit() {
    this.playTone(340, 190, 0.045, 'triangle', 0.12, 0, false);
    this.playNoiseBurst(0.035, 1400, 2.2, 0.08, 0, 'bandpass');
  }

  playCrateBreak(isTnt = false) {
    if (isTnt) {
      this.playBomb();
      return;
    }
    this.playTone(260, 88, 0.14, 'triangle', 0.2, 0, false);
    this.playNoiseBurst(0.13, 920, 1.4, 0.15, 0, 'bandpass');
    this.playSynthPluck(784, 0.14, 0.14, 0.02, 4600, true);
    this.vibrate(16);
  }

  playPowerUp() {
    const notes = [587.33, 783.99, 1046.5, 1396.91];
    notes.forEach((n, idx) => {
      this.playSynthPluck(n, 0.2, 0.17, idx * 0.038, 5400, true);
    });
    this.vibrate(20);
  }

  playChestOpen() {
    this.playNoiseBurst(0.16, 2200, 1.4, 0.11, 0, 'bandpass');
    const chord = [440, 554.37, 659.25, 880, 1108.73, 1318.51];
    chord.forEach((n, idx) => {
      this.playSynthPluck(n, 0.38, 0.19, idx * 0.06, 5800, true);
    });
    this.vibrate(28);
  }

  playLevelUpRank() {
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0];
    fanfare.forEach((n, idx) => {
      this.playSynthPluck(n, 0.44, 0.22, idx * 0.065, 6200, true);
    });
    this.vibrate(30);
  }

  vibrate(ms) {
    if (!storage.data.settings.vibration) return;
    const clamped = Math.max(10, Math.min(30, ms));
    try {
      if (window.NativeHaptics && typeof window.NativeHaptics.vibrate === 'function') {
        window.NativeHaptics.vibrate(clamped);
        return;
      }
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(clamped);
      }
    } catch (_err) {
      // Ignore unsupported environments
    }
  }
}

export const audio = new AudioController();
