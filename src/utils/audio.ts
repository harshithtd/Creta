import { MusicTrack } from '../types';

/**
 * Self-contained Web Audio API engine for:
 * - Synthesizing real driving music tracks with beat envelope for the visualizer
 * - Routing uploaded audio files through the same AnalyserNode
 * - Optional live microphone visualization (never recorded or uploaded)
 * - Automotive welcome chime, door-lock goodbye chime, spoken greeting, and warning alert
 */
class CarAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private beatTimer: number | null = null;
  private isPlaying = false;
  private volume = 0.72;
  private beatStep = 0;
  private currentTrack: MusicTrack | null = null;
  private mediaEl: HTMLAudioElement | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;
  private micStream: MediaStream | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private welcomeAudio: HTMLAudioElement | null = null;
  private mode: 'synth' | 'file' | 'mic' = 'synth';

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.82;
      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
    if (this.mediaEl) {
      this.mediaEl.volume = this.volume;
    }
  }

  public getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  public getMode(): 'synth' | 'file' | 'mic' {
    return this.mode;
  }

  public stopAllMusic() {
    this.isPlaying = false;
    if (this.beatTimer !== null) {
      window.clearInterval(this.beatTimer);
      this.beatTimer = null;
    }
    if (this.mediaEl) {
      this.mediaEl.pause();
    }
  }

  public stopMic() {
    if (this.micSource) {
      try {
        this.micSource.disconnect();
      } catch {
        // ignore
      }
      this.micSource = null;
    }
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
    if (this.mode === 'mic') {
      this.mode = 'synth';
    }
  }

  public async enableMic(): Promise<boolean> {
    try {
      this.stopAllMusic();
      const ctx = this.ensureContext();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.stopMic();
      this.micStream = stream;
      this.micSource = ctx.createMediaStreamSource(stream);
      if (this.analyser) {
        this.micSource.connect(this.analyser);
      }
      this.mode = 'mic';
      return true;
    } catch {
      return false;
    }
  }

  public playFile(url: string) {
    this.stopMic();
    this.stopAllMusic();
    const ctx = this.ensureContext();
    if (!this.mediaEl) {
      this.mediaEl = new Audio();
      this.mediaEl.crossOrigin = 'anonymous';
      this.mediaSource = ctx.createMediaElementSource(this.mediaEl);
      if (this.masterGain) {
        this.mediaSource.connect(this.masterGain);
      }
    }
    this.mediaEl.src = url;
    this.mediaEl.volume = this.volume;
    this.mode = 'file';
    this.isPlaying = true;
    void this.mediaEl.play().catch(() => {
      // autoplay guarded
    });
  }

  public playSynthTrack(track: MusicTrack) {
    this.stopMic();
    this.stopAllMusic();
    this.mode = 'synth';
    this.currentTrack = track;
    this.isPlaying = true;
    const ctx = this.ensureContext();
    const stepMs = (60 / track.bpm / 2) * 1000; // eighth-note grid

    const triggerStep = () => {
      if (!this.isPlaying || !this.masterGain || !this.currentTrack) return;
      const now = ctx.currentTime;
      const step = this.beatStep % 16;

      // Soft warm kick on 0, 4, 8, 12
      if (step % 4 === 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(125, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.16);
        gain.gain.setValueAtTime(0.32, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.26);
      }

      // Lush pad chord swell on 0 and 8
      if (step === 0 || step === 8) {
        const shift = step === 0 ? 1 : 1.122;
        track.chord.slice(0, 3).forEach((freq) => {
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq * shift, now);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(680, now);
          filter.frequency.exponentialRampToValueAtTime(1280, now + 0.5);
          filter.frequency.exponentialRampToValueAtTime(480, now + 1.4);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.055, now + 0.18);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(this.masterGain!);
          osc.start(now);
          osc.stop(now + 1.5);
        });
      }

      // Arpeggiated synth shimmer
      if (step % 2 === 1) {
        const arpIdx = (step >> 1) % track.chord.length;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(track.chord[arpIdx] * 2, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.04, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.36);
      }

      // Subtle hi-hat tick
      if (step % 2 === 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(6400, now);
        gain.gain.setValueAtTime(0.008, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.05);
      }

      this.beatStep += 1;
    };

    triggerStep();
    this.beatTimer = window.setInterval(triggerStep, stepMs);
  }

  public cancelWelcomeSpeech() {
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  public playWelcomeChime(
    customDataUrl?: string | null,
    speakText?: string | null,
    speechDelayMs = 420
  ) {
    if (customDataUrl) {
      try {
        if (this.welcomeAudio) {
          this.welcomeAudio.pause();
          this.welcomeAudio.currentTime = 0;
        }
        const audio = new Audio(customDataUrl);
        audio.volume = Math.min(1, Math.max(0.7, this.volume + 0.1));
        this.welcomeAudio = audio;
        void audio.play().catch(() => {
          // If browser blocks autoplay on first load, play on first user touch/click
          const unlock = () => {
            window.removeEventListener('pointerdown', unlock);
            window.removeEventListener('keydown', unlock);
            if (this.welcomeAudio === audio && audio.paused) {
              void audio.play().catch(() => {});
            }
          };
          window.addEventListener('pointerdown', unlock, { once: true });
          window.addEventListener('keydown', unlock, { once: true });
        });
      } catch {
        // fallback to synth chime
      }
    } else {
      try {
        const ctx = this.ensureContext();
        const now = ctx.currentTime;

        const notes = [261.63, 329.63, 392.0, 523.25];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + idx * 0.11);
          gain.gain.setValueAtTime(0.001, now + idx * 0.11);
          gain.gain.linearRampToValueAtTime(0.09, now + idx * 0.11 + 0.05);
          gain.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.11 + 1.15);
          osc.connect(gain);
          gain.connect(this.masterGain ?? ctx.destination);
          osc.start(now + idx * 0.11);
          osc.stop(now + idx * 0.11 + 1.2);
        });
      } catch {
        // ignore if audio context blocked
      }
    }

    if (speakText && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(speakText);
        utter.rate = 0.94;
        utter.pitch = 1.0;
        utter.volume = Math.max(0.3, this.volume);
        window.setTimeout(() => {
          try {
            window.speechSynthesis.speak(utter);
          } catch {
            // ignore
          }
        }, speechDelayMs);
      } catch {
        // ignore
      }
    }
  }

  public playGoodbyeChime() {
    try {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      // Soft two-pulse door-lock chime
      [0, 0.28].forEach((offset, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(i === 0 ? 523.25 : 392.0, now + offset);
        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.linearRampToValueAtTime(0.08, now + offset + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + offset + 0.48);
        osc.connect(gain);
        gain.connect(this.masterGain ?? ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.5);
      });
    } catch {
      // ignore
    }
  }

  public playWarningBeep() {
    try {
      const ctx = this.ensureContext();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(780, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.07, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(this.masterGain ?? ctx.destination);
      osc.start(now);
      osc.stop(now + 0.22);
    } catch {
      // ignore
    }
  }
}

export const carAudio = new CarAudioEngine();
