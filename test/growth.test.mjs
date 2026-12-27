// How far a song has grown: hearGrowth in src/analysis.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const A = createRequire(import.meta.url)('../src/analysis.js');
// Plays seconds of music with a new part at each of the given times and a phrase end every 15 seconds; returns how it grew.
function play(g, seconds, parts = [], energy = 0.5, heard = true) {
  const at = []; let biggest = 0;
  for (let i = 0; i < seconds * 30; i++) {
    const t = i / 30, was = g.at, event = parts.some(p => Math.abs(p - t) < 0.01) ? 2 : i % 450 === 449 ? 1 : 0;
    A.hearGrowth(g, { heard, energy, event, big: false }, 1 / 30);
    biggest = Math.max(biggest, Math.abs(g.at - was)); if (i % 30 === 0) at.push(g.at);
  }
  return { at, biggest };
}
test('growth: a song starts sparse and is full near its end', () => {
  const g = A.newGrowth(); A.startGrowth(g); play(g, 20);
  assert.ok(g.at < 0.3, `after 20 s: ${g.at.toFixed(2)}`);
  play(g, 80, [15, 50]); assert.ok(g.at > 0.45 && g.at < 0.9, `after 100 s: ${g.at.toFixed(2)}`);
  play(g, 100, [10, 45]); assert.ok(g.at > 0.95, `after 200 s: ${g.at.toFixed(2)}`);
});
test('growth: a silence starts it over, a short pause does not', () => {
  const g = A.newGrowth(); play(g, 240);
  const full = g.at; play(g, 2, [], 0.5, false); play(g, 5); assert.ok(g.at > full - 0.02, 'a two second pause');
  play(g, 6, [], 0.5, false); play(g, 25); assert.ok(g.at < 0.45, `after a silence: ${g.at.toFixed(2)}`);
});
test('growth: endless music gets new chapters, and nothing ever jumps', () => {
  const g = A.newGrowth(), { at, biggest } = play(g, 1800);
  const falls = at.filter((v, i) => i && v < 0.5 && at[i - 1] >= 0.5).length;
  assert.ok(falls >= 2 && falls <= 6, `${falls} new chapters in half an hour`);
  assert.ok(biggest < 0.012, `largest step in one picture: ${biggest.toFixed(4)}`);
});
