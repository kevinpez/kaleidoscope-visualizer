// Drums apart, tempo, chords and tension: hearGroove in src/analysis.js, on made-up sound.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { Analyser, RATE, HZ, sound, saw, hiss, kicks, mix, play } from './helpers/analyser.mjs';
const A = createRequire(import.meta.url)('../src/analysis.js');
const note = n => 440 * 2 ** ((n - 69) / 12);         // Hz of a piano key: 69 is the A above middle C

// Runs a sound through hearGroove; look(g, time) is called on every picture.
function follow(samples, look, { fps = 60, chords = false } = {}) {
  const g = A.newGroove(), fine = new Analyser({ fftSize: 16384, smoothing: 0 }), notes = new Float32Array(8192);
  let end = 0;
  const readNotes = chords ? () => { if (end < 16384) return null; fine.feed(samples.subarray(end - 16384, end)); fine.getFloatFrequencyData(notes); return { bins: notes, hz: RATE / 16384 }; } : undefined;
  play(samples, (bins, dt, time) => { end = Math.round(time * RATE); A.hearGroove(g, { heard: true, bins, hz: HZ, readNotes }, dt); look(g, time); }, { fps });
  return g;
}
// A short burst of bright hiss every `gap` seconds, starting at `from`: the difference of two samples has little bass, like a snare or a cymbal.
const bursts = (gap, from, gain, fall) => { const h = hiss(1); let was = 0; return t => { const now = h(), v = now - was, s = (t - from + 100 * gap) % gap; was = now; return gain * Math.exp(-s * fall) * v; }; };

for (const bpm of [84, 120, 150]) test(`tempo: ${bpm} beats a minute, and the beat lands where the drum does`, () => {
  const gap = 60 / bpm, off = [];
  let before = 0;
  const g = follow(sound(16, mix(kicks(1 / gap, 0.8), saw(note(57), 0.06), bursts(gap / 2, 0, 0.05, 40))), (g, t) => {
    if (t > 11 && g.phase < before) { const from = (t % gap) / gap; off.push(Math.min(from, 1 - from) * gap); }
    before = g.phase;
  }, { fps: bpm === 120 ? 30 : 60 });
  assert.ok(Math.abs(60 / g.period / bpm - 1) < 0.03, `heard ${(60 / g.period).toFixed(1)}`);
  assert.ok(g.sure > 0.5, `only ${g.sure.toFixed(2)} sure`);
  assert.ok(off.length > 4 && Math.max(...off) < 0.09, `beats up to ${Math.max(...off).toFixed(3)} s off`);
});

test('tempo: without a beat it is not sure', () => {
  const g = follow(sound(14, t => (1 + 0.3 * Math.sin(t * 1.1)) * (saw(note(57), 0.1)(t) + saw(note(64), 0.1)(t))), () => {});
  assert.ok(g.sure < 0.35, `${g.sure.toFixed(2)} sure`);
});

test('drums: kick and snare are told apart', () => {
  // Kick on each second, snare half a second later.
  let kick = 0, snare = 0, mixed = 0, wasKick = 0, wasSnare = 0;
  follow(sound(12, mix(kicks(1, 0.8), bursts(1, 0.5, 0.5, 22), saw(note(57), 0.05))), (g, t) => {
    if (t < 3) return;
    const at = t % 1;
    if (g.kick === 1 && wasKick < 1) { kick++; if (at > 0.2) mixed++; }
    if (g.snare === 1 && wasSnare < 1 && at > 0.4 && at < 0.7) snare++;
    wasKick = g.kick; wasSnare = g.snare;
  });
  assert.ok(kick >= 8 && kick <= 10, `${kick} kicks`); assert.ok(snare >= 8 && snare <= 10, `${snare} snares`); assert.equal(mixed, 0);
});

test('chords: the root is followed as the chord changes', () => {
  // A minor, F major, C major, G major: two seconds each.
  const chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]].map(c => mix(...c.map(n => saw(note(n), 0.12)))), roots = [9, 5, 0, 7];
  const heard = [];
  follow(sound(16, t => chords[Math.floor(t / 2) % 4](t)), (g, t) => { if (t % 2 > 1.9 && t > 2) heard.push(g.root === roots[Math.floor(t / 2) % 4]); }, { chords: true, fps: 30 });
  assert.ok(heard.filter(Boolean).length > 0.85 * heard.length, `${heard.filter(Boolean).length} of ${heard.length}`);
});

test('tension: rises through a build-up and lets go at the drop', () => {
  // A band for 16 s; then the drum stops and hiss and hits swell for 8 s; then the band is back.
  const band = mix(kicks(2, 0.9), saw(note(33), 0.12), saw(note(57), 0.08), bursts(0.5, 0.25, 0.10, 40)), roll = bursts(0.125, 0, 0.25, 25), wind = hiss(1);
  const at = t => t < 16 ? band(t) : t < 24 ? saw(note(57), 0.08)(t) + (0.02 + 0.13 * (t - 16) / 8) * wind() + roll(t) * (t - 16) / 8 : band(t);
  let calm = 0, top = 0, after = 1, free = 0;
  follow(sound(27, at), (g, t) => { if (t > 7 && t < 16) calm = Math.max(calm, g.tension); if (t > 22 && t < 24) top = Math.max(top, g.tension); if (t > 24) free = Math.max(free, g.free); if (t > 25.5) after = g.tension; }, { fps: 30 });
  assert.ok(calm < 0.2, `steady band: ${calm.toFixed(2)}`); assert.ok(top > 0.5, `build-up: ${top.toFixed(2)}`);
  assert.ok(after < 0.2, `after the drop: ${after.toFixed(2)}`); assert.ok(free > 0.35, `let go: ${free.toFixed(2)}`);
});
