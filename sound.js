/**
 * Web Audio API Satisfying Click Sound Engine
 * Zero external audio files — works 100% offline on GitHub Pages, iPhone, and iPad.
 * Handles iOS Safari AudioContext unlocking on first user interaction.
 */
(function () {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.style = 'mechanical';
      this.noiseBuffer = null;
      this._boundUnlock = this.unlock.bind(this);

      // Unlock AudioContext as early as possible on iOS touch/pointer gestures
      window.addEventListener('pointerdown', this._boundUnlock, { passive: true });
      window.addEventListener('touchstart', this._boundUnlock, { passive: true });
      window.addEventListener('keydown', this._boundUnlock, { passive: true });
    }

    ensureContext() {
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.noiseBuffer && this.ctx) {
        // Pre-generate a short white noise buffer for crisp mechanical switch transients
        const sampleRate = this.ctx.sampleRate;
        const length = Math.floor(sampleRate * 0.06);
        const buffer = this.ctx.createBuffer(1, length, sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleRate * 0.012));
        }
        this.noiseBuffer = buffer;
      }
      return this.ctx;
    }

    unlock() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      try {
        // Play a tiny silent buffer so iOS Safari unlocks audio immediately
        const silent = ctx.createBuffer(1, 1, ctx.sampleRate);
        const src = ctx.createBufferSource();
        src.buffer = silent;
        src.connect(ctx.destination);
        src.start(0);
      } catch (_) {
        // Ignore if browser blocks before gesture
      }
      if (ctx.state === 'running') {
        window.removeEventListener('pointerdown', this._boundUnlock);
        window.removeEventListener('touchstart', this._boundUnlock);
        window.removeEventListener('keydown', this._boundUnlock);
      }
    }

    setEnabled(enabled) {
      this.enabled = Boolean(enabled);
    }

    setStyle(style) {
      this.style = style || 'mechanical';
    }

    // Subtle haptic feedback where supported (Android/some browsers)
    vibrate(pattern) {
      if (navigator.vibrate) {
        try {
          navigator.vibrate(pattern);
        } catch (_) {}
      }
    }

    /**
     * Play the main Finish Button sound!
     * @param {boolean} isCompleting - true when checking DONE, false when unchecking
     */
    playFinishClick(isCompleting = true) {
      this.vibrate(isCompleting ? [14, 24, 18] : 10);
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;

      switch (this.style) {
        case 'bubble':
          this._playBubble(ctx, now, isCompleting);
          break;
        case 'chime':
          this._playChime(ctx, now, isCompleting);
          break;
        case 'soft':
          this._playSoftTactile(ctx, now, isCompleting);
          break;
        case 'mechanical':
        default:
          this._playMechanical(ctx, now, isCompleting);
          break;
      }
    }

    /**
     * Crisp mechanical keycap switch snap + warm thock + satisfying confirm tone
     */
    _playMechanical(ctx, now, isCompleting) {
      // 1. Crisp tactile switch snap (bandpass noise burst)
      if (this.noiseBuffer) {
        const noise = ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(isCompleting ? 2800 : 1900, now);
        filter.Q.setValueAtTime(2.2, now);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(isCompleting ? 0.55 : 0.35, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start(now);
        noise.stop(now + 0.032);
      }

      // 2. Satisfying low-mid mechanical "thock" body
      const thockOsc = ctx.createOscillator();
      const thockGain = ctx.createGain();
      thockOsc.type = 'triangle';
      thockOsc.frequency.setValueAtTime(isCompleting ? 290 : 210, now);
      thockOsc.frequency.exponentialRampToValueAtTime(isCompleting ? 98 : 85, now + 0.045);

      thockGain.gain.setValueAtTime(isCompleting ? 0.42 : 0.25, now);
      thockGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      thockOsc.connect(thockGain);
      thockGain.connect(ctx.destination);
      thockOsc.start(now);
      thockOsc.stop(now + 0.055);

      // 3. Rewarding bright upward pop when marking finished!
      if (isCompleting) {
        const popStart = now + 0.026;
        const popOsc = ctx.createOscillator();
        const popGain = ctx.createGain();
        popOsc.type = 'sine';
        popOsc.frequency.setValueAtTime(620, popStart);
        popOsc.frequency.exponentialRampToValueAtTime(988, popStart + 0.055);

        popGain.gain.setValueAtTime(0.001, popStart);
        popGain.gain.linearRampToValueAtTime(0.24, popStart + 0.008);
        popGain.gain.exponentialRampToValueAtTime(0.001, popStart + 0.14);

        popOsc.connect(popGain);
        popGain.connect(ctx.destination);
        popOsc.start(popStart);
        popOsc.stop(popStart + 0.15);
      }
    }

    /**
     * Juicy bubble pop sound
     */
    _playBubble(ctx, now, isCompleting) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';

      if (isCompleting) {
        osc.frequency.setValueAtTime(290, now);
        osc.frequency.exponentialRampToValueAtTime(840, now + 0.075);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.36, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      } else {
        osc.frequency.setValueAtTime(460, now);
        osc.frequency.exponentialRampToValueAtTime(200, now + 0.07);
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      }

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);

      // Gentle sparkly overtone on complete
      if (isCompleting) {
        const over = ctx.createOscillator();
        const overGain = ctx.createGain();
        over.type = 'triangle';
        over.frequency.setValueAtTime(1174.66, now + 0.045); // D6
        overGain.gain.setValueAtTime(0.14, now + 0.045);
        overGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
        over.connect(overGain);
        overGain.connect(ctx.destination);
        over.start(now + 0.045);
        over.stop(now + 0.2);
      }
    }

    /**
     * Crisp desk bell / chime
     */
    _playChime(ctx, now, isCompleting) {
      const notes = isCompleting ? [1046.5, 1567.98] : [523.25];
      notes.forEach((freq, idx) => {
        const t = now + idx * 0.04;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);

        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(isCompleting ? 0.24 - idx * 0.06 : 0.16, t + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.001, t + (isCompleting ? 0.34 : 0.12));

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    }

    /**
     * Refined warm wooden tactile pop
     */
    _playSoftTactile(ctx, now, isCompleting) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isCompleting ? 740 : 420, now);
      osc.frequency.exponentialRampToValueAtTime(isCompleting ? 520 : 280, now + 0.035);

      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);

      if (isCompleting) {
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(1110, now + 0.032);
        gain2.gain.setValueAtTime(0.18, now + 0.032);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.start(now + 0.032);
        osc2.stop(now + 0.13);
      }
    }

    /**
     * Short subtle UI tick (for random picker & toggles)
     */
    playTick(pitch = 680) {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pitch, now);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.65, now + 0.025);

      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.035);
    }

    /**
     * Joyful fanfare when all tasks for a day are finished!
     */
    playDayComplete() {
      this.vibrate([20, 40, 20, 40, 35]);
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime + 0.06;
      const chord = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
      chord.forEach((freq, i) => {
        const t = now + i * 0.075;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);

        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.22, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.44);
      });
    }

    /**
     * Cute upbeat purr-chime when tapping the calico cat mascot
     */
    playCatChime() {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(780, now + 0.18);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    }
  }

  window.soundEngine = new SoundEngine();
})();
