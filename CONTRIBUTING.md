# Contributing

Thanks for looking. This is a small hobby project; fixes, new scenes and reports of what does or does not work on your computer are all welcome.

## Run it and check it

Nothing to install except [Node.js](https://nodejs.org) 22 or newer, and Chrome, Chromium or Edge for the browser check.

    npm start          # serve the page to this computer and open it
    npm test           # the sound analysis, on made-up sound, in about 20 seconds
    npm run check      # the real page in a headless browser, in about a minute

`npm run check` makes every scene build and draw, plays the demo sound, and confirms that beats and pitches are heard. Both run on every push (see `.github/workflows/check.yml`).

## Where things are

| File | What it holds |
| --- | --- |
| `index.html` | The page: controls, the scenes (shaders), drawing, sound sources, the demo music |
| `src/analysis.js` | The sound analysis: loudness by pitch, bass/mids/highs, beats, silence, mood. No browser objects, so Node can test it |
| `test/` | Tests for `src/analysis.js`, with a stand-in for the browser's analyser |
| `live.html`, `scripts/ship.sh`, `scripts/nuc.sh`, `scripts/follow.sh` | Showing it on a TV computer and updating it while the music plays, by hand or by itself from GitHub |
| `scripts/check.mjs`, `scripts/screenshots.mjs`, `scripts/serve.mjs` | The browser check, the pictures in `docs/`, and the local server |

## Rules of the house

- **No flashing.** Beats are limited to three a second (`BEAT_GAP` in `src/analysis.js`, with a test) and the overall brightness is held steady. A change that makes the whole picture flash will not be merged.
- **No downloads and no build step.** The page must work from a plain file server with no network. No libraries, fonts or sound files.
- **Your own work.** Do not paste shader code from Shadertoy or elsewhere unless its license allows it, and then add it to `THIRD-PARTY-NOTICES.md`.
- A change to the sound analysis needs a test. If a test in `test/` has to change, say why in the pull request.
- Plain words in comments and messages.

## Adding a scene

Write a `look()` in `index.html`, then add it to `SCENES`, `ROUND` and `CHARACTER`, and its name to `scripts/nuc.sh`. Run `npm run check`, then `npm run screenshots` to renew the pictures.

For a scene with real depth start from `SPACE`, which has cheap noise from a texture and `film()`, the answer of a film to light. Give a heavy scene a `size` below 1: it is drawn smaller and stretched. Mark a lifelike one `real: 1`.

A dissolve is one more branch in `MIX`: `A()` is the old picture, `B()` the new one, `t` runs from 0 to 1. Add its number to `DISSOLVES` and `LASTS`.

## Reporting a problem

Say which browser and system, which sound source, and what the speed readout shows (press `I` and wait five seconds).
