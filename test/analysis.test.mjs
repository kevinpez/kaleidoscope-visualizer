// Tests for the sound analysis: npm test
// They run the same code as the page (src/analysis.js) on made-up sound, with no browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { Analyser, RATE, HZ, sound, sine, saw, hiss, kicks, mix, play } from './helpers/analyser.mjs';
const A = createRequire(import.meta.url)('../src/analysis.js');

const loudest = spectrum => spectrum.indexOf(Math.max(...spectrum));
const note = n => 440 * 2 ** ((n - 69) / 12);         // Hz of a piano key: 69 is the A above middle C
// A small band: a drum twice a second, a held A minor chord and a little hiss.
const band = () => mix(kicks(2), hiss(0.08), saw(note(57), 0.12), saw(note(60), 0.12), saw(note(64), 0.12));
const bandOf = hz => Array.from({ length: A.BANDS }, (_, i) => i).find(i => A.bandEdges(i)[1] >= hz);
// Everything the page does with one picture's worth of sound.
function listener(sens = 1) {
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

test('clamp and ease', () => {
  assert.equal(A.clamp(2), 1); assert.equal(A.clamp(-1), 0); assert.equal(A.clamp(5, 2, 9), 5);
  assert.equal(A.ease(3, 0), 0);
  // Two half steps move as far as one whole step: the speed does not depend on the frame rate.
  const one = A.ease(4, 0.1), half = A.ease(4, 0.05);
  assert.ok(Math.abs(one - (half + (1 - half) * half)) < 1e-12);
});

test('meanOf: mean loudness of a range of pitches', () => {
  const bins = new Uint8Array(1024).fill(0);
  for (let i = 10; i <= 19; i++) bins[i] = 255;
  assert.equal(A.meanOf(bins, 10, 100, 190), 1);
  assert.equal(A.meanOf(bins, 10, 100, 290), 0.5);
  assert.equal(A.meanOf(bins, 10, 300, 400), 0);
  // It never reads slice 0 (no pitch at all) or beyond the end.
  bins[0] = 255;
  assert.equal(A.meanOf(bins, 10, 0, 5), 0);
  assert.ok(Number.isFinite(A.meanOf(bins, 10, 20000, 90000)));
});

test('bandEdges: 64 bands from 45 Hz to 9900 Hz with no gaps', () => {
  assert.equal(A.bandEdges(0)[0], 45);
  assert.ok(Math.abs(A.bandEdges(A.BANDS - 1)[1] - 9900) < 1e-6);
  for (let i = 1; i < A.BANDS; i++) {
    assert.ok(Math.abs(A.bandEdges(i)[0] - A.bandEdges(i - 1)[1]) < 1e-9);
    // equal musical steps: every band is the same ratio wide
    assert.ok(Math.abs(A.bandEdges(i)[1] / A.bandEdges(i)[0] - A.bandEdges(0)[1] / 45) < 1e-9);
  }
});

test('a pure tone lights the band of its pitch, and higher tones light higher bands', () => {
  let last = -1;
  for (const hz of [110, 440, 1760, 6000]) {
    const l = listener();
    play(sound(1.5, sine(hz, 0.05)), l.each);
    const at = loudest(l.spectrum);
    assert.ok(Math.abs(at - bandOf(hz)) <= 1, `${hz} Hz lit band ${at}, expected about ${bandOf(hz)}`);
    assert.ok(l.spectrum[at] > 0.3, `${hz} Hz only reached ${l.spectrum[at]}`);
    assert.ok(at > last);
    last = at;
    // Bands far from the tone stay dark. Low down the bands are narrower than the analyser can tell apart, so "far" is wider there.
    const far = l.spectrum.filter((_, i) => Math.abs(i - at) > (hz < 300 ? 16 : 8));
    assert.ok(Math.max(...far) < 0.05, `${hz} Hz leaked ${Math.max(...far)} into far bands`);
  }
});

test('bass, mids and highs each answer to their own range', () => {
  // a handful of tones inside each range
  const tones = (...hz) => mix(...hz.map(f => sine(f, 0.06)));
  const parts = { bass: tones(45, 60, 75, 90, 105, 120, 135), mid: tones(400, 600, 800, 1000, 1300, 1600, 2000), high: tones(5500, 6500, 7500, 8500, 9500, 10500, 11500, 12500) };
  for (const name in parts) {
    const l = listener();
    play(sound(3, parts[name]), l.each);
    const others = Object.keys(l.top).filter(k => k !== name);
    assert.ok(l.top[name] > 0.25, `${name} only reached ${l.top[name]}`);
    for (const k of others) assert.ok(l.top[k] < l.top[name] / 3, `${k} answered ${l.top[k]} to the ${name} sound (${l.top[name]})`);
  }
});

test('quiet and loud music both fill the range', () => {
  const tops = [0.9, 0.09].map(gain => {
    const l = listener();
    let top = 0;
    play(sound(8, mix(kicks(2, gain), saw(880, gain * 0.2))), (bins, dt, t) => { l.each(bins, dt, t); if (t > 5) top = Math.max(top, l.levels.bass); });
    return top;
  });
  assert.ok(tops[0] > 0.6 && tops[1] > 0.6, `loud ${tops[0]}, quiet ${tops[1]}`);
  // the spectrum too: its loudest band is measured against the last seconds, not against full volume
  const quiet = listener();
  play(sound(20, saw(440, 0.01)), quiet.each);
  assert.ok(Math.max(...quiet.spectrum) > 0.75, `quiet tone only reached ${Math.max(...quiet.spectrum)}`);
});

test('silence is counted, and sound ends it', () => {
  const l = listener();
  play(sound(3, () => 0), l.each);
  assert.ok(l.state.silence > 2.8);
  assert.equal(l.beats.length, 0);
  assert.equal(Math.max(...l.spectrum), 0);
  play(sound(0.5, band()), l.each);
  assert.equal(l.state.silence, 0);
});

test('beats: a steady drum is found on time', () => {
  const l = listener();
  play(sound(10, band()), l.each);
  const after = l.beats.filter(t => t > 2);
  assert.ok(after.length >= 15 && after.length <= 17, `found ${after.length} beats in 8 seconds of 2 a second`);
  for (let i = 1; i < after.length; i++) {
    const gap = after[i] - after[i - 1];
    assert.ok(Math.abs(gap - 0.5) < 0.06, `gap of ${gap} s between beats`);
  }
});

test('beats: never more than three a second, however fast the drum', () => {
  for (const rate of [4, 8, 12]) {
    const l = listener(2.5);                           // the most sensitive setting
    play(sound(10, kicks(rate)), l.each);
    for (let i = 1; i < l.beats.length; i++)
      assert.ok(l.beats[i] - l.beats[i - 1] > A.BEAT_GAP, `${rate} drums a second gave beats ${l.beats[i] - l.beats[i - 1]} s apart`);
    for (let from = 0; from < 9; from += 0.25)
      assert.ok(l.beats.filter(t => t >= from && t < from + 1).length <= 3, `more than 3 beats in the second from ${from}`);
  }
});

test('beats: a steady tone is not a beat, and steady hiss only now and then', () => {
  for (const [name, at] of [['bass tone', saw(60, 0.5)], ['chord', mix(saw(note(57)), saw(note(64)))], ['high tone', saw(3000, 0.5)]]) {
    const l = listener();
    play(sound(8, at), l.each);
    assert.equal(l.beats.filter(t => t > 1).length, 0, `${name} gave beats`);
  }
  // Known limit: loud hiss has random low rumble in it, and some of that is taken for a beat.
  const l = listener();
  play(sound(20, hiss(0.3)), l.each);
  assert.ok(l.beats.length < 20, `hiss gave ${l.beats.length} beats in 20 seconds`);
});

test('risingZero: where the wave first rises through zero', () => {
  const wave = sound(0.05, sine(100));
  const from = A.risingZero(Float32Array.from(wave, (_, i) => wave[i + 100] ?? 0));
  assert.ok(wave[from + 100] <= 0 && wave[from + 101] > 0);
  assert.equal(A.risingZero(new Float32Array(2048).fill(1)), 700);     // none found: gives up at the limit
});

test('keyFit: tells major from minor', () => {
  const chord = (...steps) => { const n = new Float32Array(12).fill(0.05); steps.forEach(s => { n[s % 12] = 1; }); return n; };
  for (let key = 0; key < 12; key++) {
    const major = chord(key, key + 4, key + 7), minor = chord(key, key + 3, key + 7);
    assert.ok(A.keyFit(major, A.MAJOR) > A.keyFit(major, A.MINOR), `major chord on ${key}`);
    assert.ok(A.keyFit(minor, A.MINOR) > A.keyFit(minor, A.MAJOR), `minor chord on ${key}`);
  }
  // the profiles themselves fit perfectly
  assert.ok(Math.abs(A.keyFit(Float32Array.from(A.MAJOR), A.MAJOR) - 1) < 1e-6);
  assert.ok(Math.abs(A.keyFit(Float32Array.from(A.MINOR), A.MINOR) - 1) < 1e-6);
  // nothing heard: no key, and no error
  assert.ok(Math.abs(A.keyFit(new Float32Array(12), A.MAJOR)) < 1e-3);
});

test('hearNotes: finds which of the twelve notes sound', () => {
  const fine = new Analyser({ fftSize: 16384, smoothing: 0 }), bins = new Float32Array(fine.frequencyBinCount);
  const hz = note, notes = new Float32Array(12);
  // A minor chord: A3, C4, E4 (notes 57, 60, 64)
  const chord = sound(0.5, mix(sine(hz(57), 0.3), sine(hz(60), 0.3), sine(hz(64), 0.3)));
  fine.feed(chord.subarray(0, 16384));
  fine.getFloatFrequencyData(bins);
  for (let i = 0; i < 200; i++) A.hearNotes(notes, bins, RATE / 16384);
  const heard = [...notes].map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]).sort((a, b) => a - b);
  assert.deepEqual(heard, [0, 4, 9]);                                  // C, E, A
  assert.ok(A.keyFit(notes, A.MINOR) > A.keyFit(notes, A.MAJOR));
});

test('feel: loud, busy, bright music is intense; soft music is calm; no sound drifts to calm', () => {
  const run = (at, seconds = 40) => {
    const l = listener(), mood = A.newMood(), notes = new Float32Array(12);
    const fine = new Analyser({ fftSize: 16384, smoothing: 0 }), fineBins = new Float32Array(fine.frequencyBinCount);
    const samples = sound(seconds, at);
    play(samples, (bins, dt, time) => {
      l.each(bins, dt, time);
      A.feel(mood, notes, {
        heard: l.state.silence < 3, beat: l.state.sinceBeat === 0, loud: A.meanOf(bins, HZ, 60, 9000), spectrum: l.spectrum,
        readNotes() {
          const end = Math.max(16384, Math.round(time * RATE));
          fine.feed(samples.subarray(end - 16384, end)); fine.getFloatFrequencyData(fineBins);
          return { bins: fineBins, hz: RATE / 16384 };
        },
      }, dt);
    });
    return mood;
  };
  // A loud band the whole time, then the same band far softer.
  const lively = run(band());
  const loud = band(), soft = run(t => loud(t) * (t < 20 ? 1 : 0.08));
  assert.ok(lively.energy > 0.7, `lively music: energy ${lively.energy}`);
  assert.ok(soft.energy < 0.35, `soft passage after a loud one: energy ${soft.energy}`);
  assert.ok(lively.beats > 1.5 && lively.beats < 2.5, `2 drums a second counted as ${lively.beats}`);
  assert.ok(lively.minor > 0.7, `A minor chord: minor ${lively.minor}`);
  const major = run(mix(hiss(0.02), saw(note(60), 0.12), saw(note(64), 0.12), saw(note(67), 0.12)), 30);
  assert.ok(major.minor < 0.4, `C major chord: minor ${major.minor}`);
  const bright = run(mix(hiss(0.01), saw(3000, 0.2)), 20), dark = run(saw(60, 0.3), 20);
  assert.ok(bright.light > dark.light + 0.4, `bright ${bright.light}, dark ${dark.light}`);
  // without sound it settles at calm, and every value stays between 0 and 1
  const none = run(() => 0, 30);
  assert.ok(Math.abs(none.energy - 0.3) < 0.02 && Math.abs(none.minor - 0.5) < 0.05);
  for (const m of [lively, soft, major, bright, dark, none])
    for (const k of ['energy', 'light', 'minor']) assert.ok(m[k] >= 0 && m[k] <= 1, `${k} = ${m[k]}`);
});

test('hearParts: a new part of the song stands out, a steady one does not', () => {
  const song = { fast: [0, 0], slow: [0, 0] }, dt = 1 / 60;
  let shift = 0, most = 0;
  for (let t = 0; t < 30; t += dt) shift = A.hearParts(song, 0.2, 0.2, dt);
  assert.ok(shift < 0.05, `steady verse: ${shift}`);
  for (let t = 0; t < 4; t += dt) most = Math.max(most, A.hearParts(song, 0.8, 0.6, dt));
  assert.ok(most > 0.24, `the chorus came in: ${most}`);
  for (let t = 0; t < 60; t += dt) shift = A.hearParts(song, 0.8, 0.6, dt);
  assert.ok(shift < 0.05, `the chorus went on: ${shift}`);
});

test('nothing breaks at odd frame rates or with a long pause between pictures', () => {
  for (const fps of [24, 144]) {
    const l = listener();
    play(sound(6, band()), l.each, { fps });
    const beats = l.beats.filter(t => t > 2).length;
    assert.ok(beats >= 7 && beats <= 9, `${fps} pictures a second: ${beats} beats in 4 seconds`);
    assert.ok(l.spectrum.every(v => v >= 0 && v <= 1));
  }
  const state = A.hearing(), spectrum = new Float32Array(A.BANDS), bins = new Uint8Array(1024).fill(200);
  A.hearSpectrum(spectrum, bins, HZ, state, 0.12, 1); A.hearBeat(state, bins, HZ, 0.12, 1);
  assert.ok(spectrum.every(v => Number.isFinite(v) && v >= 0 && v <= 1));
});

test('known limit: one pure tone alone is taken for silence', () => {
  // A single whistle fills so little of the spectrum that the page treats it as no sound after five seconds.
  // Real instruments and rooms are never this pure. If this is ever changed, change the README too.
  const l = listener();
  play(sound(4, sine(440, 0.5)), l.each);
  assert.ok(l.state.silence > 3);
});

/* ---------- form: phrases and parts ---------- */
// A verse: soft drum, low chord. A chorus: louder, an octave up, with cymbal hiss.
const verse = mix(kicks(2, 0.5), saw(note(45), 0.10), saw(note(52), 0.08), hiss(0.02));
const chorus = mix(kicks(2, 0.9), saw(note(57), 0.16), saw(note(69), 0.14), saw(note(76), 0.10), hiss(0.16));
// Runs a song through the page's listening; returns the parts and phrase ends it noticed.
function followForm(samples) {
  const ear = listener(), form = A.newForm(), out = { parts: [], phrases: [], builds: [], form };
  play(samples, (bins, dt, time) => {
    const beatsBefore = ear.beats.length;
    ear.each(bins, dt, time);
    const event = A.hearForm(form, { heard: ear.state.silence < 3, loud: A.meanOf(bins, HZ, 60, 9000), spectrum: ear.spectrum, beat: ear.beats.length > beatsBefore }, dt);
    if (event === 2) out.parts.push({ time, part: form.part, back: form.back, from: form.from });
    if (event === 1) out.phrases.push(time);
    out.builds.push(form.build);
  });
  return out;
}

test('hearForm: a new part is noticed within two and a half seconds, and a part that returns is known again', () => {
  const at = t => (t < 20 ? verse : t < 40 ? chorus : t < 60 ? verse : chorus)(t);
  const heard = followForm(sound(82, at));
  assert.equal(heard.parts.length, 3, `parts at ${heard.parts.map(p => p.time.toFixed(1))}`);
  [20, 40, 60].forEach((when, i) => {
    const late = heard.parts[i].time - when;
    assert.ok(late > 0 && late < 2.5, `the change at ${when} s was noticed ${late.toFixed(1)} s later`);
  });
  assert.equal(heard.parts[0].back, false);
  assert.ok(heard.parts[1].back && heard.parts[1].part === heard.parts[0].from, 'the verse came back');
  assert.ok(heard.parts[2].back && heard.parts[2].part === heard.parts[0].part, 'the chorus came back');
});

test('hearForm: calm music that stays the same is one part, and its phrases build and settle', () => {
  // The same soft band for a minute, swelling a little as players do.
  const heard = followForm(sound(60, t => (1 + 0.15 * Math.sin(t * 0.9)) * verse(t)));
  assert.equal(heard.parts.length, 0, `no new part, but heard ${heard.parts.map(p => p.time.toFixed(1))}`);
  assert.ok(heard.phrases.length >= 4 && heard.phrases.length <= 9, `${heard.phrases.length} phrases in a minute`);
  // A drum twice a second: a phrase is sixteen beats, eight seconds.
  assert.ok(Math.abs(heard.form.long - 8) < 0.5, `phrase length ${heard.form.long}`);
  for (const end of heard.phrases.slice(1)) {
    const before = heard.builds[Math.round(end * 60) - 3], after = heard.builds[Math.round((end + 1.5) * 60)];
    assert.ok(before > 0.8, `built up to ${before.toFixed(2)} before ${end.toFixed(1)} s`);
    if (after !== undefined) assert.ok(after < 0.3, `settled to ${after.toFixed(2)} after ${end.toFixed(1)} s`);
  }
});

test('hearForm: silence ends the phrase and starts no part', () => {
  const heard = followForm(sound(30, t => t < 12 ? verse(t) : 0));
  assert.equal(heard.parts.length, 0);
  assert.ok(heard.builds.at(-1) < 0.05);
});
