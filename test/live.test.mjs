// Busy live music: things come and go over one groove, and only a real new part may count as one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sound, saw, hiss, kicks, mix } from './helpers/analyser.mjs';
import { followForm } from './helpers/listener.mjs';

const note = n => 440 * 2 ** ((n - 69) / 12);
const groove = mix(kicks(2, 0.8), saw(note(45), 0.10), hiss(0.03));
// Horns for a few seconds, then a solo, then neither, at uneven times. Each is a clear change in the sound.
const horns = mix(saw(note(64), 0.10), saw(note(71), 0.08)), solo = mix(saw(note(81), 0.10), hiss(0.05));
const between = (t, spans) => spans.some(([a, b]) => t >= a && t < b);
const HORNS = [[9, 14], [27, 31], [44, 50], [66, 70], [83, 88]], SOLO = [[18, 23], [36, 41], [55, 61], [74, 79]];
const stage = t => groove(t) + (between(t, HORNS) ? horns(t) : 0) + (between(t, SOLO) ? solo(t) : 0);

test('hearForm: solos and riffs over one groove do not start new parts', () => {
  const heard = followForm(sound(92, stage), { fps: 30 });
  // The first of them cannot be told from a new part: nothing has been heard yet to compare with.
  const later = heard.parts.filter(p => p.time > 30);
  assert.ok(heard.parts.length <= 1 && later.length === 0, `new parts at ${heard.parts.map(p => p.time.toFixed(1))}`);
});

test('hearForm: after a long busy stretch a real new part is still noticed', () => {
  // The band stops, and a soft high tune goes on alone.
  const quiet = mix(saw(note(76), 0.05), saw(note(83), 0.04));
  const heard = followForm(sound(84, t => t < 72 ? stage(t) : quiet(t)), { fps: 30 });
  const found = heard.parts.find(p => p.time > 71.5);
  assert.ok(found && found.time < 77, `new parts at ${heard.parts.map(p => p.time.toFixed(1))}`);
});
