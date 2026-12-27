// Sound analysis for Kaleidoscope: numbers in, numbers out.
// Nothing here touches the browser's sound objects or the page, so Node can test it (npm test).
// The page loads it as a plain script (window.Analysis); Node loads it with require().
(function (root, make) {
  const api = make();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Analysis = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  // How far to move toward a new value in dt seconds, so that speed does not depend on the frame rate.
  const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

  const BANDS = 64;          // pitches in the spectrum the scenes draw, low to high
  const BEAT_GAP = 0.34;     // seconds between two beats: never more than three a second, to avoid flashing

  /* ---------- loudness ---------- */
  // bins: what an AnalyserNode gives with getByteFrequencyData (0 to 255 for each slice of pitch).
  // hz: the width of one slice, sampleRate / fftSize. Returns the mean loudness from lo to hi Hz, 0 to 1.
  function meanOf(bins, hz, lo, hi) {
    const a = Math.max(1, Math.floor(lo / hz)), b = Math.min(bins.length - 1, Math.max(a, Math.ceil(hi / hz)));
    let sum = 0;
    for (let i = a; i <= b; i++) sum += bins[i];
    return sum / (b - a + 1) / 255;
  }
  // One ear for bass, mids or highs.
  function track() { return { peak: 0.25, avg: 0 }; }
  // Follows the loudness of the source, so quiet and loud music both fill the range. Returns 0 to 1.
  function hear(ear, raw, dt, sens = 1) {
    ear.peak = Math.max(raw, ear.peak + (0.16 - ear.peak) * ease(0.10, dt));
    ear.avg += (raw - ear.avg) * ease(0.9, dt);
    const v = 0.55 * Math.pow(raw / ear.peak, 2) + 1.9 * (raw - ear.avg) / ear.peak;
    return clamp(v * sens) * clamp((raw - 0.03) / 0.06);
  }

  /* ---------- spectrum, silence and beats ---------- */
  // What is remembered from one picture to the next.
  function hearing() { return { specPeak: 0.3, lowAvg: 0, lowDev: 0.02, lastLow: 0, sinceBeat: 9, silence: 0 }; }
  // The pitch range of band i in Hz: 45 Hz to 9900 Hz in equal musical steps.
  function bandEdges(i, bands = BANDS) { return [45 * Math.pow(220, i / bands), 45 * Math.pow(220, (i + 1) / bands)]; }
  // Seconds without sound; 0 while something is heard.
  function hearSilence(state, bins, hz, dt) {
    state.silence = meanOf(bins, hz, 35, 13000) > 0.012 ? 0 : state.silence + dt;
    return state.silence;
  }
  // Loudness by pitch, each band 0 to 1, measured against the loudest band of the last seconds.
  function hearSpectrum(spectrum, bins, hz, state, dt, sens = 1) {
    const bands = spectrum.length;
    let top = 0;
    for (let i = 0; i < bands; i++) {
      const [lo, hi] = bandEdges(i, bands);
      const raw = meanOf(bins, hz, lo, hi) * (0.8 + 0.7 * i / bands);
      top = Math.max(top, raw);
      const v = clamp(Math.pow(raw / state.specPeak, 1.7) * sens) * clamp((raw - 0.03) / 0.06);
      spectrum[i] += (v - spectrum[i]) * ease(v > spectrum[i] ? 20 : 4.5, dt);
    }
    state.specPeak = Math.max(top, state.specPeak + (0.2 - state.specPeak) * ease(0.12, dt));
  }
  // A beat is a jump in low sound that stands out from the last seconds. True on the picture where one lands.
  // The caller adds dt to state.sinceBeat on every picture.
  function hearBeat(state, bins, hz, dt, sens = 1) {
    const low = meanOf(bins, hz, 35, 130), rise = Math.max(0, low - state.lastLow);
    const beat = rise > state.lowAvg + (2.2 / sens) * state.lowDev + 0.035 && low > 0.2 && state.sinceBeat > BEAT_GAP;
    if (beat) state.sinceBeat = 0;
    state.lowAvg += (rise - state.lowAvg) * ease(1.2, dt);
    state.lowDev += (Math.abs(rise - state.lowAvg) - state.lowDev) * ease(1.2, dt);
    state.lastLow += (low - state.lastLow) * ease(30, dt);
    return beat;
  }
  // Where the sound wave first rises through zero, so that the drawn wave stands still.
  function risingZero(samples, limit = 700) {
    let from = 0;
    while (from < limit && !(samples[from] <= 0 && samples[from + 1] > 0)) from++;
    return from;
  }

  /* ---------- mood ---------- */
  // The mood of the music, over many seconds rather than single beats.
  // energy: 0 calm to 1 intense. light: 0 dark to 1 bright sound. minor: 0 major (warm) to 1 minor (cool).
  function newMood() { return { energy: 0.45, light: 0.5, minor: 0.5, loud: 0, top: 0.24, beats: 0, time: 0 }; }
  // How well each key fits the notes heard (Krumhansl and Kessler's profiles, 1982).
  const MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
  const MINOR = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
  // notes: how much of each of the twelve notes was heard, C first. Returns the best fit over all twelve keys, -1 to 1.
  function keyFit(notes, profile) {
    const mean = a => a.reduce((x, y) => x + y) / 12, nm = mean(notes), pm = mean(profile);
    let best = -1;
    for (let key = 0; key < 12; key++) {
      let up = 0, nn = 0, pp = 0;
      for (let i = 0; i < 12; i++) {
        const n = notes[(i + key) % 12] - nm, p = profile[i] - pm;
        up += n * p; nn += n * n; pp += p * p;
      }
      best = Math.max(best, up / Math.sqrt(nn * pp + 1e-9));
    }
    return best;
  }
  // Adds what sounds now to the twelve notes. noteBins: decibels from a fine analyser (getFloatFrequencyData).
  function hearNotes(notes, noteBins, hz, rate = 0.03) {
    const now = new Float32Array(12);
    for (let note = 45; note < 88; note++) {               // A2 to E6
      const at = 440 * 2 ** ((note - 69) / 12) / hz;
      let top = -100;
      for (let i = Math.round(at * 0.985); i <= Math.round(at * 1.015); i++) top = Math.max(top, noteBins[i]);
      now[note % 12] += 10 ** (Math.max(-100, top) / 20);
    }
    const most = Math.max(...now, 1e-5);
    for (let i = 0; i < 12; i++) notes[i] += (now[i] / most - notes[i]) * rate;
  }
  // One step of the mood. now: { heard: is there sound, beat: did a beat land on this picture,
  // loud: mean loudness 60 to 9000 Hz, spectrum, readNotes: gives { bins, hz } for hearNotes, asked five times a second }.
  function feel(mood, notes, now, dt) {
    mood.beats *= Math.exp(-dt / 8);
    if (now.beat) mood.beats += 1 / 8;                     // beats a second
    let energy = 0.3, light = 0.4, minor = 0.5;            // without sound: calm
    if (now.heard) {
      // Loudness against the loudest part of the last minutes, how busy the beat is, and how much treble.
      const spectrum = now.spectrum, bands = spectrum.length;
      mood.loud += (now.loud - mood.loud) * ease(0.35, dt);
      mood.top = Math.max(mood.loud, 0.10, mood.top - dt * 0.0005);
      let sum = 0, weight = 0;
      for (let i = 0; i < bands; i++) { sum += spectrum[i]; weight += spectrum[i] * i / bands; }
      light = clamp((weight / Math.max(sum, 0.1) - 0.2) * 2.4);
      // On real songs loud is about 0.24 with the full band, 0.12 in a softer verse and 0.02 in a fading end.
      energy = clamp(0.88 * clamp((mood.loud / mood.top - 0.2) / 0.8) + 0.10 * Math.min(mood.beats, 2) + 0.15 * (light - 0.4));
      mood.time += dt;
      if (mood.time > 0.2) {
        mood.time = 0;
        const heard = now.readNotes?.();
        if (heard) hearNotes(notes, heard.bins, heard.hz);
      }
      minor = clamp(0.5 + 2.2 * (keyFit(notes, MINOR) - keyFit(notes, MAJOR)));
    }
    mood.energy += (energy - mood.energy) * ease(0.22, dt);
    mood.light += (light - mood.light) * ease(0.15, dt);
    mood.minor += (minor - mood.minor) * ease(0.10, dt);
  }
  // Compares the last two seconds with the last fifteen: a new part of the song stands out. Returns how much.
  function hearParts(song, bass, rest, dt) {
    [bass, rest].forEach((v, i) => {
      song.fast[i] += (v - song.fast[i]) * ease(0.5, dt);
      song.slow[i] += (v - song.slow[i]) * ease(0.07, dt);
    });
    return song.shift = Math.abs(song.fast[0] - song.slow[0]) + Math.abs(song.fast[1] - song.slow[1]);
  }

  /* ---------- form: phrases and parts of a song ---------- */
  // Music has three sizes of time. Beats are above. A phrase is a few bars that build and then settle.
  // A part is a verse, a chorus or a drop: the sound itself changes, and it can come back later.
  // This listens live, so it only knows a new part once some of it has sounded: after about a second for a big change.
  const HOP = 0.25, SHAPE = 12;                // the sound is summed up four times a second, in twelve wide bands
  const NEAR = 12, FAR = 32, QUICK = 4;        // in hops: the last 3 s and the last second, each against the 8 s before
  function newForm() {
    return { hopTime: 0, sum: new Float32Array(SHAPE + 1), count: 0, past: [], top: 0.1,
      usual: 0.06, differ: 0, quick: 0, limit: 0.2,   // how much this music usually changes, how much it changes now, and what counts as a new part
      stray: 0, hit: 0, late: [],                           // the largest changes of the last minutes that came and went without a new part
      part: 1, made: 1, partTime: 0, print: new Float32Array(SHAPE + 1), prints: 0, parts: [],
      wait: 0, big: false, sure: false, sharp: false, quiet: false, gaps: [], sinceBeat: 9, phrase: 0, long: 10, build: 0, event: 0, back: false, from: 1 };
  }
  function meanShape(past, from, to) {
    const out = new Float32Array(SHAPE + 1);
    for (let k = from; k < to; k++) for (let i = 0; i <= SHAPE; i++) out[i] += past[k][i] / (to - from);
    return out;
  }
  // How different two stretches of sound are: 0 the same, about 0.3 for a verse against a chorus, 1 and more for silence against a full band.
  // loud: how much the loudness counts. Less when asking whether a part was heard before: a verse is softer against the chorus
  // before it than it was at the start of the song.
  function shapeGap(a, b, loud = 1.5) {
    let d = 0;
    for (let i = 0; i < SHAPE; i++) d += Math.abs(a[i] - b[i]);
    return 0.5 * d + loud * Math.abs(a[SHAPE] - b[SHAPE]);
  }
  // One step. now: { heard, loud: mean loudness 60 to 9000 Hz, spectrum, beat }.
  // Sets form.event: 0 nothing, 1 a phrase ended, 2 a new part began (form.part is its number, form.from the one that ended,
  // form.back says it was heard before). form.build rises from 0 to 1 through a phrase and falls when it ends.
  function hearForm(form, now, dt) {
    form.event = 0;
    if (!now.heard) {
      form.build += (0 - form.build) * ease(2, dt);
      form.past.length = 0; form.wait = 0; form.quiet = true; form.count = 0; form.sum.fill(0); form.hopTime = 0; form.phrase = 0;
      return 0;
    }
    form.sinceBeat += dt; form.phrase += dt; form.partTime += dt;
    if (now.beat) {
      if (form.sinceBeat > 0.3 && form.sinceBeat < 2) { form.gaps.push(form.sinceBeat); if (form.gaps.length > 8) form.gaps.shift(); }
      else if (form.sinceBeat >= 2) form.gaps.length = 0;
      form.sinceBeat = 0;
    }
    // A phrase is sixteen beats when the beat is steady, about ten seconds when it is not.
    form.long = 10;
    if (form.gaps.length >= 4) {
      const sorted = [...form.gaps].sort((a, b) => a - b), mid = sorted[sorted.length >> 1];
      if (sorted[sorted.length - 1] - sorted[0] < 0.35 * mid) form.long = clamp(16 * mid, 7, 16);
    }
    form.top = Math.max(now.loud, 0.08, form.top - dt * 0.001);
    const spectrum = now.spectrum, per = spectrum.length / SHAPE;
    for (let i = 0; i < spectrum.length; i++) form.sum[Math.min(SHAPE - 1, Math.floor(i / per))] += spectrum[i];
    form.sum[SHAPE] += clamp(now.loud / form.top);
    form.count++; form.hopTime += dt;
    let small = false;
    if (form.hopTime >= HOP) {
      const v = new Float32Array(SHAPE + 1);
      let all = 0;
      for (let i = 0; i < SHAPE; i++) { v[i] = form.sum[i] / form.count / per; all += v[i]; }
      for (let i = 0; i < SHAPE; i++) v[i] /= all + 0.05;
      v[SHAPE] = form.sum[SHAPE] / form.count;
      form.sum.fill(0); form.count = 0; form.hopTime -= HOP;
      const past = form.past;
      past.push(v); if (past.length > NEAR + FAR) past.shift();
      if (form.partTime > 1.5) { for (let i = 0; i <= SHAPE; i++) form.print[i] += v[i]; form.prints++; }
      const n = past.length;
      if (n >= NEAR + 16) {
        form.differ = shapeGap(meanShape(past, n - NEAR, n), meanShape(past, 0, n - NEAR));
        form.quick = shapeGap(meanShape(past, n - QUICK, n), meanShape(past, Math.max(0, n - QUICK - FAR), n - QUICK));
        // What is usual is learned from the stretches without a change; a change itself must not raise the bar for the next one.
        form.usual += (Math.min(form.differ, form.limit) - form.usual) * (form.differ < form.limit ? 0.02 : 0.003);
        // On a stage nothing stands still: a solo, a horn riff or a shout is a change too, but it comes and goes over the
        // same groove. A new part has to stand out from those. They are counted five seconds late, once it is
        // clear that no part began, and forgotten over a few minutes.
        form.late.push([form.differ, form.quick]);
        if (form.late.length > 20) {
          const [slow, fast] = form.late.shift(), fade = 1 - 0.0045 * HOP;
          form.stray = Math.max(slow, form.stray * fade); form.hit = Math.max(fast, form.hit * fade);
        }
        const calmLimit = clamp(2.5 * form.usual, 0.15, 0.45);
        form.limit = clamp(Math.max(calmLimit, 1.25 * form.stray), 0.15, 0.6);
        small = form.quick > calmLimit;
        // Parts are at least sixteen seconds long. Only a very big change, like a drop after a build, may come sooner.
        const big = form.quick > Math.max(3 * calmLimit, 1.8 * form.hit);
        form.sharp = form.quick > Math.max(1.5 * calmLimit, 1.25 * form.hit);
        if (!form.wait && (form.partTime > 16 || big && form.partTime > 6) && (form.differ > form.limit || form.sharp)) { form.wait = 4; form.big = big; }
      }
      // Sound after a silence is a new song or a new part.
      if (form.quiet && n >= 2) { form.quiet = false; if (form.partTime > 8) { form.wait = 3; form.big = form.sure = true; } }
      // A change is told three quarters of a second after it is noticed: by then the newest half second
      // is all new sound, which is what tells a part that returns from one never heard.
      // A second look: a shout or one loud hit is over by then, and no part begins.
      if (form.wait && --form.wait === 0 && n >= 2) {
        const fresh = meanShape(past, n - 2, n), still = form.sure || form.differ > form.limit || form.sharp;
        if (fresh[SHAPE] > 0.06 && still) newPart(form, fresh);
        form.sure = false;
      }
    }
    if (!form.event && (form.phrase >= form.long && (now.beat || form.phrase >= form.long + 0.7) || small && form.phrase > 0.55 * form.long)) {
      form.event = 1; form.phrase = 0;
    }
    const goal = Math.pow(clamp(form.phrase / form.long), 1.5);
    form.build += (goal - form.build) * ease(goal < form.build ? 2.2 : 1.5, dt);
    return form.event;
  }
  function newPart(form, fresh) {
    // Remember the part that ends, then see whether the new sound was here before.
    if (form.prints >= 12) {
      const print = form.print.map(x => x / form.prints), known = form.parts.find(p => p.id === form.part);
      if (known) known.print = known.print.map((x, i) => 0.5 * (x + print[i]));
      else { form.parts.push({ id: form.part, print }); if (form.parts.length > 8) form.parts.shift(); }
    }
    // Heard before: close to a part in memory, and clearly closer to it than to the part that just ended.
    const ended = form.prints ? shapeGap(form.print.map(x => x / form.prints), fresh, 0.3) : 1;
    let best = null, gap = Math.min(0.2, 0.6 * ended);
    for (const p of form.parts) {
      const g = shapeGap(p.print, fresh, 0.3);
      if (p.id !== form.part && g < gap) { best = p; gap = g; }
    }
    form.from = form.part; form.back = !!best;
    form.part = best ? best.id : ++form.made;
    form.print.fill(0); form.prints = 0; form.partTime = 0; form.phrase = 0; form.late.length = 0;
    form.past.splice(0, form.past.length - QUICK);        // listen afresh: the old part must not be compared with again
    form.event = 2;
  }
  // A new song: forget the parts of the last one.
  function resetForm(form) { form.parts.length = 0; form.part = ++form.made; form.print.fill(0); form.prints = 0; form.partTime = 0; form.stray *= 0.6; form.hit *= 0.6; }

  /* ---------- groove: drums apart, tempo, chords and tension ---------- */
  const TICK = 0.025, TICKS = 320;             // eight seconds of attacks, forty a second
  // kick, snare, hat: 1 when that drum lands, then falling. period: seconds from beat to beat; phase: 0 on the beat, rising
  // to 1 at the next one; sure: how steady that is, 0 to 1. tension: 0 to 1 while the music builds up to something;
  // free: how much tension just let go, falling. root: the note the chord stands on, 0 to 11 (C first), or -1.
  function newGroove() {
    return { kick: 0, snare: 0, hat: 0, body: 0, drums: [0, 1, 2].map(() => ({ last: 0, avg: 0, dev: 0.02, since: 9 })),
      ticks: new Float32Array(TICKS), at: 0, time: 0, sum: 0, count: 0, wait: 0, period: 0.5, phase: 0, sure: 0, off: 0, beats: 0,
      hiFast: 0, hiSlow: 0, lowFast: 0, lowSlow: 0, busyFast: 0, busySlow: 0, age: 0, tension: 0, free: 0,
      notes: new Float32Array(12), root: -1, minor: false, next: -1, noteTime: 0, changed: false };
  }
  // Low thump, the snare's crack, and cymbals: where each stands out most. Then the shortest time between two hits.
  const DRUMS = [[35, 110, 0.2, 0.035, 6], [1500, 5000, 0.24, 0.030, 7], [7500, 13000, 0.09, 0.022, 13]];
  const NAMES = ['kick', 'snare', 'hat'];
  // One step. now: { heard, bins, hz, readNotes: as in feel(), asked five times a second }.
  function hearGroove(g, now, dt) {
    g.changed = false;
    g.phase += dt / g.period;
    if (g.phase >= 1) { g.phase %= 1; g.beats++; }
    g.free *= Math.exp(-1.1 * dt);
    let attack = 0;
    // What rises just above the kick: a snare or a clap lifts this as much as the lows, a kick does not.
    const body = now.heard ? meanOf(now.bins, now.hz, 250, 900) : 0, lifted = Math.max(0, body - g.body);
    g.body += (body - g.body) * ease(30, dt);
    DRUMS.forEach(([lo, hi, gap, least, fall], i) => {
      const d = g.drums[i];
      g[NAMES[i]] *= Math.exp(-fall * dt); d.since += dt;
      const v = now.heard ? meanOf(now.bins, now.hz, lo, hi) : 0, rise = Math.max(0, v - d.last);
      if (now.heard && rise > d.avg + 2.1 * d.dev + least && v > 0.10 && d.since > gap && (i || rise > 1.1 * lifted)) { g[NAMES[i]] = 1; d.since = 0; if (i) g.busyFast += 1 / 1.6; }
      d.avg += (rise - d.avg) * ease(1.2, dt); d.dev += (Math.abs(rise - d.avg) - d.dev) * ease(1.2, dt);
      d.last += (v - d.last) * ease(30, dt);
      attack += rise * [1, 0.8, 0.5][i];
    });
    if (!now.heard) { g.sure *= Math.exp(-dt); g.tension *= Math.exp(-2 * dt); g.age = 0; g.busyFast = g.busySlow = 0; return; }
    hearTempo(g, attack, dt);
    hearTension(g, now, dt);
    g.noteTime += dt;
    if (g.noteTime > 0.2 && now.readNotes) { g.noteTime = 0; const n = now.readNotes(); if (n) hearChord(g, n.bins, n.hz); }
  }
  // How strongly the attacks repeat after `lag` ticks, which need not be whole.
  function repeats(g, lag) {
    let sum = 0;
    const whole = Math.floor(lag), part = lag - whole, n = TICKS - whole - 1;
    for (let i = 0; i < n; i++) {
      const a = (g.at + i) % TICKS, b = (a + whole) % TICKS, c = (b + 1) % TICKS;
      sum += g.ticks[a] * (g.ticks[b] * (1 - part) + g.ticks[c] * part);
    }
    return sum / n;
  }
  function hearTempo(g, attack, dt) {
    g.sum = Math.max(g.sum, attack); g.time += dt;
    while (g.time >= TICK) { g.ticks[g.at] = g.sum; g.at = (g.at + 1) % TICKS; g.time -= TICK; g.count++; if (g.time < TICK) g.sum = 0; }
    g.wait += dt;
    if (g.wait < 0.5 || g.count < 160) return;
    g.wait = 0;
    let mean = 0, loudest = 0;
    for (const v of g.ticks) { mean += v / TICKS; loudest = Math.max(loudest, v); }
    const still = mean * mean, all = Math.max(repeats(g, 0) - still, 1e-7);
    let best = 0, period = g.period;
    // From 60 to 180 beats a minute; near 115 is the likeliest, as people tap it.
    for (let lag = 13.3; lag <= 40; lag += lag * 0.012) {
      const v = (repeats(g, lag) + 0.6 * repeats(g, 2 * lag) + 0.4 * repeats(g, 4 * lag) - 2 * still) / all / 2;
      const likely = Math.exp(-0.9 * Math.log2(lag * TICK / 0.52) ** 2) * (Math.abs(lag * TICK / g.period - 1) < 0.05 ? 1.12 : 1);
      if (v * likely > best) { best = v * likely; period = lag * TICK; }
    }
    g.sure += (clamp((best - 0.12) * 2.6) * clamp((loudest - 0.04) / 0.08) - g.sure) * 0.35;
    g.period = Math.abs(period / g.period - 1) < 0.06 ? g.period + (period - g.period) * 0.35 : period;
    // Where in the beat are we? Try every shift and take the one whose beats fall on the most attacks.
    const long = g.period / TICK;
    let top = -1, shift = 0;
    for (let s = 0; s < long; s += 0.5) {
      let v = 0;
      for (let k = 0; s + k * long < TICKS * 0.7; k++) {
        const back = s + k * long, whole = Math.floor(back), part = back - whole, a = (g.at - 1 - whole + 2 * TICKS) % TICKS;
        v += (g.ticks[a] * (1 - part) + g.ticks[(a - 1 + TICKS) % TICKS] * part) * 0.88 ** k;
      }
      if (v > top) { top = v; shift = s; }
    }
    const error = ((shift / long + g.time / g.period - g.phase) % 1 + 1.5) % 1 - 0.5;
    // Small errors are mended little by little; a wrong beat is only left when it has been wrong twice.
    if (Math.abs(error) < 0.18) { g.phase += error * 0.4; g.off = 0; } else if (++g.off >= 2) { g.phase += error; g.off = 0; }
    g.phase = (g.phase % 1 + 1) % 1;
  }
  // Music that builds up: brighter and busier than it was, often with the bass held back. It lets go when the bass returns.
  function hearTension(g, now, dt) {
    const hi = meanOf(now.bins, now.hz, 2500, 13000), low = meanOf(now.bins, now.hz, 35, 150);
    g.age += dt; g.busyFast *= Math.exp(-dt / 1.6); g.busySlow += (g.busyFast - g.busySlow) * ease(0.09, dt);
    const start = g.age < 6 ? 1 : 0;                                       // the first seconds only set what is usual
    g.hiFast += (hi - g.hiFast) * ease(1.1, dt); g.hiSlow += (hi - g.hiSlow) * ease(start ? 1 : 0.07, dt);
    g.lowFast += (low - g.lowFast) * ease(1.6, dt); g.lowSlow += (low - g.lowSlow) * ease(start ? 1 : 0.07, dt);
    const brighter = (g.hiFast - g.hiSlow) / Math.max(g.hiSlow, 0.12), busier = (g.busyFast - g.busySlow) / Math.max(g.busySlow, 2), held = (g.lowSlow - g.lowFast) / Math.max(g.lowSlow, 0.15);
    const goal = start ? 0 : clamp(1.3 * clamp(brighter, -0.5, 1) + 0.35 * clamp(busier, -0.5, 1.5) + 0.7 * clamp(held, -0.6, 0.8) - 0.28);
    const before = g.tension;
    g.tension += (goal - g.tension) * ease(goal > g.tension ? 0.45 : g.drums[0].since < 0.1 && held < 0.2 ? 5 : 0.8, dt);
    if (before - g.tension > 0) g.free = Math.min(1, g.free + (before - g.tension) * (held < 0.25 ? 1.2 : 0));
  }
  // A new part of the song began: what sounds now is the usual from here on, not a build-up.
  function settle(g) { g.hiSlow = g.hiFast; g.busySlow = g.busyFast; g.lowSlow = Math.max(g.lowSlow, g.lowFast); }
  // The chord: which of the 24 major and minor triads fits the notes of the last second best.
  function hearChord(g, bins, hz) {
    hearNotes(g.notes, bins, hz, 0.4);
    let best = -9, own = -9, at = -1;
    const total = g.notes.reduce((a, b) => a + b, 0) + 1e-6;
    for (let k = 0; k < 24; k++) {
      const root = k % 12, third = k < 12 ? 4 : 3;
      const fit = (g.notes[root] * 1.1 + g.notes[(root + third) % 12] * 0.85 + g.notes[(root + 7) % 12]) / total;
      if (fit > best) { best = fit; at = k; }
      if (k === (g.root < 0 ? -1 : g.root + (g.minor ? 12 : 0))) own = fit;
    }
    // A new chord has to fit clearly better, twice in a row.
    const clear = best > 0.42 && best > own + 0.05;
    if (clear && at === g.next) { g.changed = at % 12 !== g.root; g.root = at % 12; g.minor = at >= 12; g.next = -1; } else g.next = clear ? at : -1;
  }

  // How far a song has grown, 0 to 1: it starts sparse, fills up over about three minutes, faster in lively music, and
  // takes a step with every new part. now: { heard, energy, event, big } where event and big come from hearForm.
  function newGrowth() { return { at: 0.35, goal: 0.35, quiet: 0, full: 0 }; }
  function startGrowth(g) { g.goal = 0.1; g.full = 0; }
  function hearGrowth(g, now, dt) {
    const was = g.quiet;
    g.quiet = now.heard ? 0 : g.quiet + dt;
    if (was < 3 && g.quiet >= 3) startGrowth(g);             // a silence: whatever comes next is another song
    if (now.heard) g.goal = clamp(g.goal + dt / 260 * (0.6 + 0.8 * now.energy) + (now.event === 2 ? (now.big ? 0.16 : 0.09) : 0));
    // Music without an end, like a radio, never says where a song stops: after a while at its fullest a new chapter begins.
    g.full = g.goal >= 1 ? g.full + dt : 0;
    if (g.full > 150 && now.event) { g.goal = 0.3; g.full = 0; }
    g.at += (g.goal - g.at) * ease(g.goal > g.at ? 0.35 : 0.12, dt);
  }

  return { clamp, ease, BANDS, BEAT_GAP, meanOf, track, hear, hearing, bandEdges, hearSilence, hearSpectrum, hearBeat, risingZero,
    newMood, MAJOR, MINOR, keyFit, hearNotes, feel, hearParts,
    HOP, newForm, hearForm, resetForm, shapeGap, newGroove, hearGroove, settle, newGrowth, startGrowth, hearGrowth };
});
