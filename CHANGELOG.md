# Changelog

## 0.4.0 - 2026-12-26

- Three scenes for folk and country: Meadow (wheat in the evening wind, with a windmill), Wires (birds on telegraph wires at dusk, like notes on a staff) and Quilt (stitched patches, each one a note).

## 0.3.0 - 2026-12-26

- Three new scenes: Rose (a cathedral's rose window, low notes in the middle and high notes in the outer panes), Jellies (jellyfish that glow with their notes and swim with the bass) and Lanterns (paper lanterns over a lake at dusk).

## 0.2.0 - 2026-12-26

First version meant for other people.

- The sound analysis moved to `src/analysis.js`, with tests (`npm test`) that run with the browser check on every push.
- Files sorted into `src/`, `scripts/`, `test/` and `docs/`. `start.sh` for Mac and Linux, and `npm start` everywhere.
- The browser check also confirms that beats and pitches are heard in the demo sound.
- `scripts/ship.sh` reads the screen's computer from `KALEIDOSCOPE_HOST` or `local.env`; no name is built in.
- New pictures of all 22 scenes. MIT license, contributing guide, notices for other people's work.

Before that, all on 2026-12-25:

- Scenes: Glass, Ink, Lace, Crystal; Warp, Nebula, Galaxy, Sun; Tunnel, Waves, Spectrum, Plate, Prism, Strings; Hills, Aurora, Rain, Skyline, Fire, Lava, Smoke, Neon.
- The page follows the mood of the music (energy, brightness, major or minor) for scenes, colors and movement; Like and Less; Tone slider.
- Showing it on a TV computer (`scripts/nuc.sh`), with YouTube underneath, and live updates that prove themselves before they fade in (`live.html`, `scripts/ship.sh`).

## 0.1.0 - 2026-12-25

- First version: a stained glass kaleidoscope that moves with sound. Demo sound, microphone, audio file, tab or computer sound, mirrors, color sets.
