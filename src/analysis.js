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
  function hearNotes(notes, noteBins, hz) {
    const now = new Float32Array(12);
    for (let note = 45; note < 88; note++) {               // A2 to E6
      const at = 440 * 2 ** ((note - 69) / 12) / hz;
      let top = -100;
      for (let i = Math.round(at * 0.985); i <= Math.round(at * 1.015); i++) top = Math.max(top, noteBins[i]);
      now[note % 12] += 10 ** (Math.max(-100, top) / 20);
    }
    const most = Math.max(...now, 1e-5);
    for (let i = 0; i < 12; i++) notes[i] += (now[i] / most - notes[i]) * 0.03;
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

  return { clamp, ease, BANDS, BEAT_GAP, meanOf, track, hear, hearing, bandEdges, hearSilence, hearSpectrum, hearBeat, risingZero,
    newMood, MAJOR, MINOR, keyFit, hearNotes, feel, hearParts };
});
