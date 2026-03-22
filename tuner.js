'use strict';

const NOTES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const A4 = 440;
const MIDI_A4 = 69;

// Standard guitar tuning (E A D G B e)
const GUITAR_STRINGS = [
  { label: 'E2', freq: 82.41  },
  { label: 'A2', freq: 110.00 },
  { label: 'D3', freq: 146.83 },
  { label: 'G3', freq: 196.00 },
  { label: 'B3', freq: 246.94 },
  { label: 'E4', freq: 329.63 },
];

class Tuner {
  constructor() {
    this.ctx      = null;
    this.analyser = null;
    this.stream   = null;
    this.buf      = null;
    this.raf      = null;
    this.running  = false;
    this.lastTs   = 0;
    this.INTERVAL = 80;   // ms between detections (~12 fps)
    this.smoothed = null; // smoothed frequency
    this.silence  = 0;   // frames without signal

    this.$note    = document.getElementById('note');
    this.$octave  = document.getElementById('octave');
    this.$freq    = document.getElementById('freq');
    this.$needle  = document.getElementById('needle');
    this.$cents   = document.getElementById('cents');
    this.$btn     = document.getElementById('btn');
    this.$strings = document.querySelectorAll('.str');

    this.$btn.addEventListener('click', () => this.toggle());
  }

  async toggle() {
    this.running ? this.stop() : await this.start();
  }

  async start() {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    } catch {
      alert('Microphone inaccessible. Active-le dans les réglages du navigateur.');
      return;
    }

    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ctx.state === 'suspended') await this.ctx.resume();

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 4096;
    this.analyser.smoothingTimeConstant = 0;
    this.ctx.createMediaStreamSource(this.stream).connect(this.analyser);

    this.buf     = new Float32Array(4096);
    this.running = true;

    this.$btn.classList.add('active');
    this.$btn.textContent = '■';

    this.raf = requestAnimationFrame(ts => this.loop(ts));
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.stream?.getTracks().forEach(t => t.stop());
    this.ctx?.close();
    this.smoothed = null;
    this.silence  = 0;

    this.$btn.classList.remove('active');
    this.$btn.textContent = '▶';
    this.blank();
  }

  loop(ts) {
    if (!this.running) return;
    this.raf = requestAnimationFrame(ts => this.loop(ts));

    if (ts - this.lastTs < this.INTERVAL) return;
    this.lastTs = ts;

    this.analyser.getFloatTimeDomainData(this.buf);
    const f = this.pitch(this.buf, this.ctx.sampleRate);

    if (f !== null) {
      this.silence = 0;

      if (this.smoothed === null) {
        this.smoothed = f;
      } else {
        // Reset on large jumps (> ~2 semitones), otherwise exponential smooth
        const ratio = f / this.smoothed;
        this.smoothed = (ratio < 0.89 || ratio > 1.12)
          ? f
          : this.smoothed + 0.35 * (f - this.smoothed);
      }
      this.render(this.smoothed);
    } else if (++this.silence > 4) {
      this.smoothed = null;
      this.blank();
    }
  }

  // Autocorrelation-based pitch detection
  pitch(buf, sr) {
    const N = buf.length;

    // RMS gate — reject silence (~−42 dBFS)
    let energy = 0;
    for (let i = 0; i < N; i++) energy += buf[i] * buf[i];
    if (energy / N < 6e-5) return null;

    // Restrict lag range to guitar frequencies: 60 Hz – 1300 Hz
    const minLag = Math.floor(sr / 1300);
    const maxLag = Math.min(Math.ceil(sr / 60), N - 1);

    // Normalized autocorrelation C[lag] = Σ buf[i]*buf[i+lag] / (N-lag)
    const c = new Float32Array(maxLag + 1);
    for (let lag = minLag; lag <= maxLag; lag++) {
      let s = 0;
      const n = N - lag;
      for (let i = 0; i < n; i++) s += buf[i] * buf[i + lag];
      c[lag] = s / n;
    }

    // Skip the initial descent from minLag (lag-0 peak)
    let i = minLag;
    while (i < maxLag - 1 && c[i] >= c[i + 1]) i++;

    // Find the highest peak after the first valley
    let peakLag = i, peakVal = c[i];
    for (let j = i + 1; j <= maxLag; j++) {
      if (c[j] > peakVal) { peakVal = c[j]; peakLag = j; }
    }

    if (peakVal <= 0) return null;

    // Parabolic interpolation for sub-sample accuracy
    let T = peakLag;
    if (peakLag > minLag && peakLag < maxLag) {
      const a = c[peakLag - 1], b = c[peakLag], cc = c[peakLag + 1];
      const denom = 2 * b - a - cc;
      if (denom > 0) T = peakLag + (cc - a) / (2 * denom);
    }

    return sr / T;
  }

  noteInfo(freq) {
    const midi  = 12 * Math.log2(freq / A4) + MIDI_A4;
    const midi0 = Math.round(midi);
    return {
      note:  NOTES[((midi0 % 12) + 12) % 12],
      oct:   Math.floor(midi0 / 12) - 1,
      cents: Math.round((midi - midi0) * 100),
    };
  }

  // Returns the closest guitar string if within 100 cents (1 semitone), else null
  closestString(freq) {
    let best = null, bestDist = Infinity;
    for (const s of GUITAR_STRINGS) {
      const dist = Math.abs(1200 * Math.log2(freq / s.freq));
      if (dist < bestDist) { bestDist = dist; best = s; }
    }
    return bestDist < 100 ? best : null;
  }

  render(freq) {
    const { note, oct, cents } = this.noteInfo(freq);
    const abs = Math.abs(cents);
    const cls = abs <= 5 ? 'in-tune' : abs <= 20 ? 'close' : '';

    this.$note.textContent   = note;
    this.$note.className     = cls;
    this.$octave.textContent = oct;
    this.$freq.textContent   = `${freq.toFixed(1)} Hz`;
    this.$cents.textContent  = `${cents > 0 ? '+' : ''}${cents} cents`;

    // Needle: map −50..+50 cents → 0..100%
    const pct = Math.max(0, Math.min(100, 50 + cents));
    this.$needle.style.left = `${pct}%`;
    this.$needle.className  = cls ? `needle ${cls}` : 'needle';

    // Highlight the closest guitar string
    const cs = this.closestString(freq);
    this.$strings.forEach(el =>
      el.classList.toggle('active', cs !== null && el.dataset.note === cs.label)
    );
  }

  blank() {
    this.$note.textContent   = '—';
    this.$note.className     = '';
    this.$octave.textContent = '';
    this.$freq.textContent   = '— Hz';
    this.$cents.textContent  = '— cents';
    this.$needle.style.left  = '50%';
    this.$needle.className   = 'needle';
    this.$strings.forEach(el => el.classList.remove('active'));
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (!navigator.mediaDevices?.getUserMedia) {
    const btn = document.getElementById('btn');
    btn.disabled = true;
    btn.title    = 'Microphone non supporté';
    return;
  }

  window.tuner = new Tuner();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
});
