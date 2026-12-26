// A stand-in for the browser's AnalyserNode, after the Web Audio specification:
// Blackman window, FFT, smoothing over time, decibels, and bytes between minDecibels and maxDecibels.
// The tests feed it made-up sound and hand its numbers to src/analysis.js, as the page does with the real one.
export const RATE = 48000;

function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let size = 2; size <= n; size *= 2) {
    const step = -2 * Math.PI / size;
    for (let start = 0; start < n; start += size) {
      for (let k = 0; k < size / 2; k++) {
        const c = Math.cos(step * k), s = Math.sin(step * k), a = start + k, b = a + size / 2;
        const x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c;
        re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
      }
    }
  }
}

export class Analyser {
  constructor({ fftSize = 2048, smoothing = 0.3, minDecibels = -88, maxDecibels = -18 } = {}) {
    Object.assign(this, { fftSize, smoothing, minDecibels, maxDecibels });
    this.frequencyBinCount = fftSize / 2;
    this.smooth = new Float64Array(this.frequencyBinCount);
    this.window = Float64Array.from({ length: fftSize }, (_, i) =>
      0.42 - 0.5 * Math.cos(2 * Math.PI * i / fftSize) + 0.08 * Math.cos(4 * Math.PI * i / fftSize));
  }
  // samples: the newest fftSize samples of the sound
  feed(samples) {
    const n = this.fftSize, re = new Float64Array(n), im = new Float64Array(n);
    for (let i = 0; i < n; i++) re[i] = samples[i] * this.window[i];
    fft(re, im);
    for (let i = 0; i < this.frequencyBinCount; i++)
      this.smooth[i] = this.smoothing * this.smooth[i] + (1 - this.smoothing) * Math.hypot(re[i], im[i]) / n;
  }
  getFloatFrequencyData(out) {
    for (let i = 0; i < out.length; i++) out[i] = 20 * Math.log10(this.smooth[i] || 1e-30);
  }
  getByteFrequencyData(out) {
    const span = this.maxDecibels - this.minDecibels;
    for (let i = 0; i < out.length; i++) {
      const db = 20 * Math.log10(this.smooth[i] || 1e-30);
      out[i] = Math.max(0, Math.min(255, Math.floor(255 * (db - this.minDecibels) / span)));
    }
  }
}

// seconds of sound from at(t), a function of time in seconds
export function sound(seconds, at) {
  return Float32Array.from({ length: Math.round(seconds * RATE) }, (_, i) => at(i / RATE));
}
export const sine = (hz, gain = 0.5) => t => gain * Math.sin(2 * Math.PI * hz * t);
// A drum: a low thump that falls in pitch and dies away, `rate` times a second.
export const kicks = (rate, gain = 0.9) => t => {
  const s = t % (1 / rate);
  return gain * Math.exp(-s * 14) * Math.sin(2 * Math.PI * (50 * s + 20 * (1 - Math.exp(-s * 30)) / 30 * 5));
};
// A buzzing tone with overtones, as instruments have, and a steady hiss (always the same one).
export const saw = (hz, gain = 0.2) => t => { let v = 0; for (let k = 1; k <= 12; k++) v += Math.sin(2 * Math.PI * hz * k * t) / k; return gain * v; };
export const hiss = (gain = 0.1) => { let seed = 7; return () => { seed = (seed * 16807) % 2147483647; return gain * (seed / 1073741823.5 - 1); }; };
export const mix = (...parts) => t => parts.reduce((sum, p) => sum + p(t), 0);

// Plays samples to an analyser at 60 pictures a second and calls each(bins, dt, time) for every picture.
export function play(samples, each, { fps = 60, analyser = new Analyser() } = {}) {
  const bins = new Uint8Array(analyser.frequencyBinCount), dt = 1 / fps, hop = Math.round(RATE / fps);
  // Like the browser, the analyser looks at the sound in blocks of 128 samples, more often than a picture is drawn.
  let fed = analyser.fftSize;
  for (let end = analyser.fftSize; end <= samples.length; end += hop) {
    for (; fed <= end; fed += 128 * 8) analyser.feed(samples.subarray(fed - analyser.fftSize, fed));
    analyser.feed(samples.subarray(end - analyser.fftSize, end));
    analyser.getByteFrequencyData(bins);
    each(bins, dt, end / RATE);
  }
  return analyser;
}
export const HZ = RATE / 2048;
