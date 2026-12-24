import { storage } from './storage.js';

class AudioController {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.compressor = null;
    this.fxSend = null;
    this.musicGain = null;
    this.noiseBuffer = null;
    this.musicTimer = null;
    this.musicStep = 0;
    this.musicMode = 'arcade';
    this.unlocked = false;
    this.paused = false;
    this.lastPlayed = new Map();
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
      this.masterGain.gain.value = 0.9;
      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.85;
      this.sfxGain.connect(this.masterGain);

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
      this.musicGain.gain.value = 0.14;
      this.musicGain.connect(this.masterGain);
      this.musicGain.connect(this.fxSend);

      this.noiseBuffer = this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    this.syncVolumes();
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

  syncVolumes() {
    if (!this.ctx) return;
    const s = storage.data.settings || {};
    const masterOn = s.masterSound !== false;
    const sfxVol = Math.max(0, Math.min(1, Number.isFinite(s.sfxVolume) ? s.sfxVolume : 0.85));
    const musicVol = Math.max(0, Math.min(1, Number.isFinite(s.musicVolume) ? s.musicVolume : 0.7));
    const now = this.ctx.currentTime;
    try {
      this.masterGain?.gain.setTargetAtTime(masterOn ? 0.9 : 0.0001, now, 0.02);
      this.sfxGain?.gain.setTargetAtTime(masterOn && s.sound !== false ? sfxVol : 0.0001, now, 0.02);
      this.musicGain?.gain.setTargetAtTime(masterOn && s.music !== false ? musicVol * 0.22 : 0.0001, now, 0.03);
    } catch (_err) {
      // Ignore WebAudio scheduling issues
    }
  }

  syncMusic() {
    this.syncVolumes();
    if (!this.unlocked || this.paused) {
      this.stopMusicLoop();
      return;
    }
    const s = storage.data.settings || {};
    if (s.masterSound !== false && s.music !== false && (s.musicVolume ?? 0.7) > 0.01) {
      this.startMusicLoop();
    } else {
      this.stopMusicLoop();
    }
  }

  getMusicProfile(mode) {
    const profiles = {
      arcade: {
        interval: 220,
        wave: 'triangle',
        kick: true,
        snare: true,
        bars: [
          { bass: [130.81, 130.81, 164.81, 196.0], lead: [523.25, 0, 659.25, 587.33, 523.25, 0, 783.99, 659.25] },
          { bass: [110.0, 110.0, 130.81, 164.81], lead: [440.0, 0, 523.25, 587.33, 659.25, 0, 587.33, 523.25] },
          { bass: [87.31, 87.31, 110.0, 130.81], lead: [349.23, 0, 440.0, 523.25, 587.33, 0, 523.25, 440.0] },
          { bass: [98.0, 98.0, 123.47, 146.83], lead: [392.0, 0, 493.88, 587.33, 659.25, 0, 783.99, 587.33] },
        ],
      },
      timerush: {
        interval: 150,
        wave: 'sawtooth',
        kick: true,
        snare: true,
        bars: [
          { bass: [110.0, 110.0, 146.83, 164.81], lead: [440, 523.25, 659.25, 880, 659.25, 523.25, 783.99, 659.25] },
          { bass: [98.0, 98.0, 130.81, 146.83], lead: [392, 493.88, 587.33, 783.99, 587.33, 493.88, 659.25, 587.33] },
        ],
      },
      gunblaster: {
        interval: 175,
        wave: 'sawtooth',
        kick: true,
        snare: true,
        bars: [
          { bass: [82.41, 82.41, 98.0, 123.47], lead: [329.63, 0, 493.88, 440, 392, 329.63, 523.25, 493.88] },
          { bass: [73.42, 73.42, 98.0, 110.0], lead: [293.66, 0, 440, 392, 329.63, 293.66, 493.88, 440] },
        ],
      },
      beatmonsters: {
        interval: 165,
        wave: 'sawtooth',
        kick: true,
        snare: true,
        bars: [
          { bass: [65.41, 65.41, 77.78, 98.0], lead: [523.25, 659.25, 783.99, 659.25, 1046.5, 783.99, 659.25, 587.33] },
          { bass: [58.27, 58.27, 65.41, 87.31], lead: [466.16, 587.33, 698.46, 587.33, 932.33, 698.46, 587.33, 523.25] },
          { bass: [55.0, 55.0, 65.41, 82.41], lead: [440.0, 523.25, 659.25, 880.0, 783.99, 659.25, 587.33, 523.25] },
          { bass: [49.0, 61.74, 73.42, 98.0], lead: [392.0, 493.88, 587.33, 783.99, 987.77, 783.99, 659.25, 587.33] },
        ],
      },
      megaboss: {
        interval: 140,
        wave: 'sawtooth',
        kick: true,
        snare: true,
        bars: [
          { bass: [55.0, 55.0, 61.74, 82.41], lead: [440, 659.25, 880, 622.25, 587.33, 440, 932.33, 880] },
          { bass: [49.0, 49.0, 58.27, 73.42], lead: [392, 587.33, 783.99, 554.37, 523.25, 392, 880, 783.99] },
        ],
      },
      statewar: {
        interval: 215,
        wave: 'triangle',
        kick: true,
        snare: true,
        bars: [
          { bass: [110, 110, 146.83, 164.81], lead: [440, 0, 523.25, 659.25, 587.33, 0, 523.25, 440] },
          { bass: [98, 123.47, 146.83, 164.81], lead: [392, 0, 493.88, 587.33, 659.25, 0, 783.99, 659.25] },
        ],
      },
      pop: {
        interval: 205,
        wave: 'sine',
        kick: true,
        snare: false,
        bars: [
          { bass: [130.81, 164.81, 196.0, 164.81], lead: [523.25, 659.25, 0, 783.99, 659.25, 0, 880, 783.99] },
          { bass: [146.83, 174.61, 220.0, 174.61], lead: [587.33, 698.46, 0, 880, 698.46, 0, 1046.5, 880] },
        ],
      },
      chill: {
        interval: 300,
        wave: 'sine',
        kick: false,
        snare: false,
        bars: [
          { bass: [130.81, 0, 164.81, 0], lead: [523.25, 0, 659.25, 783.99, 0, 987.77, 783.99, 0] },
          { bass: [110.0, 0, 146.83, 0], lead: [440.0, 0, 587.33, 659.25, 0, 880.0, 659.25, 0] },
        ],
      },
      pulse: {
        interval: 195,
        wave: 'triangle',
        kick: true,
        snare: true,
        bars: [
          { bass: [98.0, 98.0, 130.81, 146.83], lead: [392, 0, 523.25, 587.33, 659.25, 0, 587.33, 493.88] },
          { bass: [110.0, 110.0, 130.81, 164.81], lead: [440, 0, 587.33, 659.25, 783.99, 0, 659.25, 523.25] },
        ],
      },
    };
    const modeMap = {
      arcade: 'arcade',
      timerush: 'timerush',
      gunblaster: 'gunblaster',
      beatmonsters: 'beatmonsters',
      megaboss: 'megaboss',
      statewar: 'statewar',
      candy: 'pop',
      ludo: 'pop',
      cube2048: 'pop',
      water: 'chill',
      mystery: 'chill',
      classic: 'chill',
      agario: 'pulse',
      blocks: 'pulse',
      arrows: 'pulse',
      flow: 'pulse',
      screw: 'pulse',
      barahtani: 'pop',
      teentani: 'pop',
    };
    return profiles[modeMap[mode] || 'arcade'];
  }

  setMusicMode(mode) {
    const next = String(mode || 'arcade');
    if (this.musicMode === next) return;
    this.musicMode = next;
    this.musicStep = 0;
    if (this.musicTimer) {
      this.stopMusicLoop();
      this.syncMusic();
    }
  }

  startMusicLoop() {
    if (this.musicTimer || !this.ctx) return;
    const profile = this.getMusicProfile(this.musicMode);
    const bars = profile.bars;

    const playStep = () => {
      const s = storage.data.settings || {};
      if (!this.ctx || this.paused || s.masterSound === false || s.music === false) return;
      if (this.ctx.state === 'suspended') return;
      const now = this.ctx.currentTime;
      const bar = Math.floor(this.musicStep / 8) % bars.length;
      const beat = this.musicStep % 8;
      const section = bars[bar];
      this.musicStep++;

      // 1. Punchy Kick on beats 0 and 4
      if (profile.kick && (beat === 0 || beat === 4)) {
        const kickOsc = this.ctx.createOscillator();
        const kickGain = this.ctx.createGain();
        kickOsc.type = 'sine';
        kickOsc.frequency.setValueAtTime(118, now);
        kickOsc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
        kickGain.gain.setValueAtTime(0.0001, now);
        kickGain.gain.exponentialRampToValueAtTime(0.32, now + 0.008);
        kickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
        kickOsc.connect(kickGain);
        kickGain.connect(this.musicGain);
        kickOsc.start(now);
        kickOsc.stop(now + 0.18);
      }

      // 2. Crisp Hi-hat / Snare
      if (this.noiseBuffer && (profile.snare || beat % 2 === 1)) {
        const isSnare = profile.snare && (beat === 2 || beat === 6);
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filt = this.ctx.createBiquadFilter();
        filt.type = isSnare ? 'bandpass' : 'highpass';
        filt.frequency.setValueAtTime(isSnare ? 1900 : 5800, now);
        const hGain = this.ctx.createGain();
        hGain.gain.setValueAtTime(0.0001, now);
        hGain.gain.exponentialRampToValueAtTime(isSnare ? 0.11 : 0.048, now + 0.006);
        hGain.gain.exponentialRampToValueAtTime(0.0001, now + (isSnare ? 0.09 : 0.04));
        src.connect(filt);
        filt.connect(hGain);
        hGain.connect(this.musicGain);
        src.start(now);
        src.stop(now + 0.11);
      }

      // 3. Driving Synth Bass on every even beat
      if (beat % 2 === 0) {
        const bFreq = section.bass[Math.floor(beat / 2)];
        if (bFreq > 0) {
          const bOsc = this.ctx.createOscillator();
          const bFilter = this.ctx.createBiquadFilter();
          const bGain = this.ctx.createGain();
          bOsc.type = 'triangle';
          bOsc.frequency.setValueAtTime(bFreq, now);
          bFilter.type = 'lowpass';
          bFilter.frequency.setValueAtTime(480, now);
          bGain.gain.setValueAtTime(0.0001, now);
          bGain.gain.exponentialRampToValueAtTime(0.24, now + 0.015);
          bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
          bOsc.connect(bFilter);
          bFilter.connect(bGain);
          bGain.connect(this.musicGain);
          bOsc.start(now);
          bOsc.stop(now + 0.36);
        }
      }

      // 4. Shimmering Melody Pluck
      const leadFreq = section.lead[beat];
      if (leadFreq > 0) {
        const osc = this.ctx.createOscillator();
        const harm = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        const harmGain = this.ctx.createGain();

        osc.type = profile.wave || 'triangle';
        osc.frequency.setValueAtTime(leadFreq, now);
        harm.type = 'sine';
        harm.frequency.setValueAtTime(leadFreq * 2, now);
        harmGain.gain.value = profile.wave === 'sawtooth' ? 0.1 : 0.16;

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(profile.wave === 'sawtooth' ? 2100 : 2800, now);
        filter.frequency.exponentialRampToValueAtTime(760, now + 0.26);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(profile.wave === 'sawtooth' ? 0.11 : 0.15, now + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);

        osc.connect(filter);
        harm.connect(harmGain);
        harmGain.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicGain);
        osc.start(now);
        harm.start(now);
        osc.stop(now + 0.32);
        harm.stop(now + 0.32);
      }
    };

    playStep();
    this.musicTimer = window.setInterval(playStep, profile.interval || 220);
  }

  stopMusicLoop() {
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  canPlaySfx(tag = null, cooldownMs = 0) {
    const s = storage.data.settings || {};
    if (!this.unlocked || !this.ctx || this.paused) return false;
    if (s.masterSound === false || s.sound === false || (s.sfxVolume ?? 0.85) <= 0.01) return false;
    if (tag && cooldownMs > 0) {
      const now = performance.now();
      const prev = this.lastPlayed.get(tag) || 0;
      if (now - prev < cooldownMs) return false;
      this.lastPlayed.set(tag, now);
    }
    return true;
  }

  getSfxDest() {
    return this.sfxGain || this.masterGain;
  }

  playTone(freq, endFreq, duration, type = 'sine', volume = 0.22, delay = 0, wet = false) {
    if (!this.canPlaySfx()) return;
    try {
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(24, freq), now);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.getSfxDest());
      if (wet && this.fxSend) {
        const send = this.ctx.createGain();
        send.gain.value = 0.38;
        gain.connect(send);
        send.connect(this.fxSend);
      }
      osc.start(now);
      osc.stop(now + duration + 0.03);
    } catch (_err) {
      // Guard Android WebView suspended audio state errors
    }
  }

  playSynthPluck(freq, duration = 0.22, volume = 0.22, delay = 0, bright = 3200, wet = true) {
    if (!this.canPlaySfx()) return;
    try {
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
    gain.connect(this.getSfxDest());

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
    } catch (_err) {
      // Guard WebAudio edge errors
    }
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
    gain.connect(this.getSfxDest());
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  playTap() {
    if (!this.canPlaySfx('tap', 45)) return;
    // Crisp, silky UI click sound
    this.playSynthPluck(740, 0.065, 0.14, 0, 4200, false);
    this.playTone(1180, 1480, 0.032, 'sine', 0.055, 0.008, false);
  }

  playIntro() {
    if (!this.canPlaySfx('intro', 1500)) return;
    const notes = [392.0, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playSynthPluck(n, 0.42, 0.16, i * 0.075, 5200, true);
    });
  }

  playTransition() {
    if (!this.canPlaySfx('transition', 120)) return;
    this.playNoiseBurst(0.09, 1800, 1.8, 0.05, 0, 'bandpass');
    this.playTone(420, 660, 0.08, 'sine', 0.09, 0, true);
  }

  playCardSelect() {
    if (!this.canPlaySfx('card', 60)) return;
    this.playSynthPluck(587.33, 0.09, 0.15, 0, 4000, false);
    this.playTone(880, 1174.66, 0.05, 'sine', 0.07, 0.02, false);
  }

  playGameLaunch() {
    if (!this.canPlaySfx('launch', 250)) return;
    this.playNoiseBurst(0.14, 2100, 1.4, 0.09, 0, 'bandpass');
    [440, 554.37, 659.25, 880].forEach((n, i) => {
      this.playSynthPluck(n, 0.22, 0.17, i * 0.045, 5200, true);
    });
    this.vibrate(18);
  }

  playNotification() {
    if (!this.canPlaySfx('notif', 300)) return;
    this.playSynthPluck(880, 0.14, 0.16, 0, 5600, true);
    this.playSynthPluck(1318.51, 0.24, 0.18, 0.09, 6200, true);
  }

  playAchievement() {
    if (!this.canPlaySfx('ach', 350)) return;
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((n, i) => {
      this.playSynthPluck(n, 0.34, 0.2, i * 0.06, 5800, true);
    });
    this.vibrate(24);
  }

  playDailyReward() {
    if (!this.canPlaySfx('daily', 300)) return;
    [659.25, 783.99, 1046.5, 1567.98].forEach((n, i) => {
      this.playSynthPluck(n, 0.28, 0.2, i * 0.055, 6200, true);
    });
    this.vibrate(22);
  }

  playCountdownTick(finalGo = false) {
    if (finalGo) {
      this.playSynthPluck(1046.5, 0.32, 0.22, 0, 5800, true);
      this.playTone(523.25, 1046.5, 0.18, 'triangle', 0.18, 0, true);
      this.vibrate(22);
    } else {
      this.playTone(520, 460, 0.09, 'triangle', 0.16, 0, false);
      this.vibrate(10);
    }
  }

  playSpeedBoost() {
    if (!this.canPlaySfx('boost', 120)) return;
    this.playNoiseBurst(0.14, 2400, 1.5, 0.11, 0, 'bandpass');
    this.playTone(280, 980, 0.2, 'sawtooth', 0.13, 0, true);
    this.vibrate(16);
  }

  playWarning() {
    if (!this.canPlaySfx('warn', 180)) return;
    this.playTone(620, 480, 0.11, 'triangle', 0.16, 0, false);
    this.vibrate(16);
  }

  playUndo() {
    this.playTone(520, 340, 0.08, 'triangle', 0.14, 0, false);
  }

  playSixRoll() {
    [783.99, 1046.5, 1318.51].forEach((n, i) => {
      this.playSynthPluck(n, 0.22, 0.18, i * 0.05, 5800, true);
    });
    this.vibrate(20);
  }

  playMysteryReveal() {
    this.playSynthPluck(659.25, 0.16, 0.15, 0, 4800, true);
    this.playSynthPluck(987.77, 0.2, 0.16, 0.05, 5200, true);
  }

  playTestSound() {
    this.unlock();
    this.syncVolumes();
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
      this.playSynthPluck(n, 0.28, 0.22, i * 0.075, 5600, true);
    });
    this.vibrate(20);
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
    // Tactile multi-click crystal/wood dice cup rattle + settle clack
    const ticks = [0, 0.055, 0.115, 0.18, 0.255, 0.34];
    ticks.forEach((delay, idx) => {
      const f = 520 + (idx % 3) * 155 - idx * 18;
      this.playTone(f, f * 0.68, 0.044, 'triangle', 0.14 + (idx === ticks.length - 1 ? 0.05 : 0), delay, false);
      this.playNoiseBurst(0.028, 1750 + idx * 210, 3.0, 0.065, delay, 'bandpass');
    });
    this.vibrate(16);
  }

  playLudoHop(stepIdx = 0) {
    // Crisp carved-wood pawn tap + ascending melodic ping
    const f = 430 * Math.pow(1.065, Math.min(8, stepIdx));
    this.playTone(230 + Math.min(8, stepIdx) * 18, 145, 0.048, 'triangle', 0.14, 0, false);
    this.playSynthPluck(f, 0.085, 0.13, 0.008, 4200, false);
    this.vibrate(8);
  }

  playLudoSafeStar() {
    if (!this.canPlaySfx()) return;
    this.playSynthPluck(783.99, 0.16, 0.15, 0, 5400, true);
    this.playSynthPluck(1174.66, 0.24, 0.16, 0.055, 6000, true);
    this.vibrate(12);
  }

  playLudoTurn() {
    if (!this.canPlaySfx()) return;
    this.playSynthPluck(587.33, 0.14, 0.12, 0, 4400, true);
    this.playTone(783.99, 880, 0.09, 'sine', 0.09, 0.045, true);
  }

  playLudoCapture() {
    this.playTone(620, 120, 0.26, 'sawtooth', 0.16, 0, true);
    this.playTone(190, 75, 0.18, 'triangle', 0.22, 0, false);
    this.playSynthPluck(880, 0.18, 0.22, 0.025, 5400, true);
    this.playSynthPluck(1174.66, 0.24, 0.18, 0.075, 5800, true);
    this.playNoiseBurst(0.16, 950, 1.3, 0.15, 0.01, 'bandpass');
    this.vibrate(28);
  }

  playLudoHome() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, idx) => {
      this.playSynthPluck(n, 0.28, 0.19, idx * 0.048, 5600, true);
    });
    this.vibrate(24);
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

  playSnakeDash() {
    this.playNoiseBurst(0.09, 2400, 1.8, 0.09, 0, 'bandpass');
    this.playTone(300, 740, 0.11, 'triangle', 0.17, 0, true);
    this.vibrate(14);
  }

  playSnakeDissolve() {
    this.playTone(360, 82, 0.22, 'sawtooth', 0.18, 0, true);
    this.playNoiseBurst(0.18, 1300, 1.3, 0.16, 0, 'bandpass');
    this.playSynthPluck(880, 0.2, 0.17, 0.03, 5200, true);
    this.vibrate(24);
  }

  playGunShot(gunModel = 'pistol') {
    if (gunModel === 'laser' || gunModel === 'plasma') {
      this.playTone(720, 160, 0.1, 'sine', 0.17, 0, true);
      this.playNoiseBurst(0.05, 3400, 2.2, 0.09, 0, 'bandpass');
    } else if (gunModel === 'sniper') {
      this.playTone(480, 56, 0.16, 'sawtooth', 0.21, 0, true);
      this.playNoiseBurst(0.11, 2400, 1.1, 0.2, 0, 'bandpass');
      this.playTone(150, 42, 0.14, 'triangle', 0.22, 0, false);
    } else if (gunModel === 'shotgun') {
      this.playTone(190, 44, 0.15, 'triangle', 0.24, 0, false);
      this.playNoiseBurst(0.13, 980, 1.0, 0.24, 0, 'lowpass');
    } else if (gunModel === 'minigun') {
      this.playTone(390, 88, 0.055, 'sawtooth', 0.13, 0, false);
      this.playNoiseBurst(0.045, 2500, 1.8, 0.13, 0, 'bandpass');
    } else if (gunModel === 'ak_dragon' || gunModel === 'inferno') {
      this.playTone(260, 52, 0.12, 'sawtooth', 0.2, 0, false);
      this.playNoiseBurst(0.09, 1400, 1.3, 0.18, 0, 'lowpass');
    } else if (
      gunModel.startsWith('ak') ||
      gunModel === 'm4a1' ||
      gunModel === 'scar' ||
      gunModel === 'sovereign'
    ) {
      this.playTone(340, 62, 0.09, 'sawtooth', 0.16, 0, false);
      this.playNoiseBurst(0.075, 2100, 1.5, 0.17, 0, 'bandpass');
      this.playTone(130, 48, 0.08, 'triangle', 0.2, 0, false);
    } else if (gunModel === 'uzi' || gunModel === 'mp5' || gunModel === 'smg') {
      this.playTone(430, 95, 0.06, 'sawtooth', 0.13, 0, false);
      this.playNoiseBurst(0.045, 2800, 1.9, 0.12, 0, 'bandpass');
    } else if (gunModel === 'deagle') {
      this.playTone(290, 58, 0.11, 'sawtooth', 0.17, 0, false);
      this.playNoiseBurst(0.075, 1750, 1.4, 0.17, 0, 'bandpass');
      this.playTone(135, 50, 0.09, 'triangle', 0.2, 0, false);
    } else {
      this.playTone(320, 68, 0.085, 'sawtooth', 0.13, 0, false);
      this.playNoiseBurst(0.06, 1950, 1.6, 0.14, 0, 'bandpass');
      this.playTone(120, 52, 0.07, 'triangle', 0.18, 0, false);
    }
  }

  playGunReload() {
    this.playTone(420, 580, 0.06, 'triangle', 0.12, 0, false);
    this.playNoiseBurst(0.045, 2900, 3.0, 0.08, 0.08, 'bandpass');
    this.playTone(660, 880, 0.07, 'sine', 0.14, 0.18, true);
    this.vibrate(12);
  }

  playChestCoinBurst() {
    this.playSynthPluck(1046.5, 0.16, 0.18, 0, 5800, true);
    this.playSynthPluck(1318.51, 0.18, 0.18, 0.04, 6200, true);
    this.playSynthPluck(1567.98, 0.24, 0.19, 0.08, 6600, true);
    this.vibrate(20);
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

  playArrowFly(combo = 1) {
    const base = 440 + Math.min(8, combo) * 35;
    this.playNoiseBurst(0.065, 2200, 1.9, 0.075, 0, 'bandpass');
    this.playTone(base, base * 1.48, 0.11, 'triangle', 0.18, 0, true);
    this.playSynthPluck(base * 1.5, 0.14, 0.16, 0.015, 4800, true);
    this.vibrate(14);
  }

  playArrowBlocked() {
    this.playTone(190, 96, 0.12, 'sawtooth', 0.14, 0, false);
    this.playTone(135, 82, 0.14, 'triangle', 0.16, 0.055, false);
    this.vibrate(24);
  }

  playCritHit() {
    this.playSynthPluck(1174.66, 0.12, 0.17, 0, 5600, true);
    this.playTone(880, 1480, 0.07, 'triangle', 0.14, 0, false);
  }

  playMonsterHit(combo = 1) {
    const pitch = 340 + Math.min(10, combo) * 26;
    this.playTone(pitch * 1.4, pitch * 0.72, 0.08, 'triangle', 0.22, 0, false);
    this.playSynthPluck(pitch * 1.8, 0.11, 0.16, 0, 5200, true);
    this.vibrate(14);
  }

  playMonsterKill() {
    this.playNoiseBurst(0.11, 1400, 1.5, 0.14, 0, 'bandpass');
    this.playTone(280, 620, 0.12, 'triangle', 0.2, 0, true);
    this.playSynthPluck(987.77, 0.18, 0.18, 0.025, 5800, true);
    this.vibrate(20);
  }

  playBossWarningTick(secLeft = 3) {
    const freq = secLeft === 1 ? 880 : secLeft === 2 ? 660 : 523.25;
    this.playTone(freq, freq * 0.88, 0.15, 'sawtooth', 0.16, 0, true);
    this.playTone(130, 80, 0.16, 'sine', 0.22, 0, false);
    this.vibrate(22);
  }

  playBossSpawn() {
    this.playNoiseBurst(0.28, 420, 1.2, 0.22, 0, 'lowpass');
    this.playTone(160, 62, 0.42, 'sawtooth', 0.24, 0, true);
    [220, 277.18, 329.63, 440].forEach((n, i) => {
      this.playSynthPluck(n, 0.28, 0.18, i * 0.055, 4200, true);
    });
    this.vibrate(30);
  }

  playBossKill() {
    this.playNoiseBurst(0.32, 1600, 1.2, 0.22, 0, 'bandpass');
    this.playTone(240, 58, 0.45, 'triangle', 0.25, 0, false);
    [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((n, i) => {
      this.playSynthPluck(n, 0.42, 0.22, i * 0.05, 6200, true);
    });
    this.vibrate(30);
  }

  vibrate(ms) {
    const s = storage.data.settings || {};
    if (s.masterSound === false || !s.vibration) return;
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
