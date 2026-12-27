// Runs made-up sound through src/analysis.js the way the page does.
import { createRequire } from 'node:module';
import { HZ, play } from './analyser.mjs';
const A = createRequire(import.meta.url)('../../src/analysis.js');

// Everything the page does with one picture's worth of sound.
export function listener(sens = 1) {
  const state = A.hearing(), spectrum = new Float32Array(A.BANDS), ears = { bass: A.track(), mid: A.track(), high: A.track() };
  const out = { state, spectrum, beats: [], levels: { bass: 0, mid: 0, high: 0 }, top: { bass: 0, mid: 0, high: 0 } };
  out.each = (bins, dt, time) => {
    state.sinceBeat += dt;
    A.hearSilence(state, bins, HZ, dt);
    const ranges = { bass: [35, 150], mid: [300, 2200], high: [5000, 13000] };
    for (const k in ears) {
      out.levels[k] = A.hear(ears[k], A.meanOf(bins, HZ, ...ranges[k]), dt, sens);
      out.top[k] = Math.max(out.top[k], out.levels[k]);
    }
    A.hearSpectrum(spectrum, bins, HZ, state, dt, sens);
    if (A.hearBeat(state, bins, HZ, dt, sens)) out.beats.push(time);
  };
  return out;
}

// Runs a song through the page's listening; returns the parts and phrase ends it noticed.
export function followForm(samples, options) {
  const ear = listener(), form = A.newForm(), out = { parts: [], phrases: [], builds: [], form };
  play(samples, (bins, dt, time) => {
    const beatsBefore = ear.beats.length;
    ear.each(bins, dt, time);
    const event = A.hearForm(form, { heard: ear.state.silence < 3, loud: A.meanOf(bins, HZ, 60, 9000), spectrum: ear.spectrum, beat: ear.beats.length > beatsBefore }, dt);
    if (event === 2) out.parts.push({ time, part: form.part, back: form.back, from: form.from });
    if (event === 1) out.phrases.push(time);
    out.builds.push(form.build);
  }, options);
  return out;
}
