// Phrases and parts of a song: hearForm in src/analysis.js, on made-up sound.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sound, saw, hiss, kicks, mix } from './helpers/analyser.mjs';
import { followForm } from './helpers/listener.mjs';
const note = n => 440 * 2 ** ((n - 69) / 12);         // Hz of a piano key: 69 is the A above middle C

// A verse: soft drum, low chord. A chorus: louder, an octave up, with cymbal hiss.
const verse = mix(kicks(2, 0.5), saw(note(45), 0.10), saw(note(52), 0.08), hiss(0.02));
const chorus = mix(kicks(2, 0.9), saw(note(57), 0.16), saw(note(69), 0.14), saw(note(76), 0.10), hiss(0.16));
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
