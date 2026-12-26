# Kaleidoscope

A sound visualizer: mirrored stained glass that moves with music. One page, `index.html`, with no build step and no downloads.

## Open it

Double-click `start.cmd`. It serves the page to this computer only, at http://localhost:8137/, and opens it. Close its window to stop it.

## Show it on the NUC

A copy is in `~/Projects/kaleidoscope-visualizer` on `my-nuc`. It opens on top of whatever is on the screen, which keeps running underneath.

    ssh my-nuc Projects/kaleidoscope-visualizer/nuc.sh on       # silent demo
    ssh my-nuc Projects/kaleidoscope-visualizer/nuc.sh listen   # moves with what the NUC plays
    ssh my-nuc Projects/kaleidoscope-visualizer/nuc.sh loud     # demo you can hear
    ssh my-nuc Projects/kaleidoscope-visualizer/nuc.sh off

After a change here, copy `index.html` and `nuc.sh` there again with `scp`.

## Tone

The Tone slider runs from soft and pale (left) to full color (right). On the NUC: `nuc.sh on tone=40`.

## Scenes

| Round | Scenes |
| --- | --- |
| Mirrors | Glass, Ink, Lace, Crystal |
| Stars | Warp (star flight), Nebula (gas clouds), Galaxy (turning spiral), Sun (every note a flame from the rim) |
| Classics | Tunnel, Waves (the sound wave with a MilkDrop-style echo), Spectrum (ring of lamps), Plate (sand on a vibrating plate), Prism (white light split into the pitches), Strings (classical and acoustic: bowed threads) |
| Places | Hills (the last seconds as a landscape), Aurora (northern lights over a lake), Rain (every note a drop on dark water), Skyline (every note a house with lit windows), Fire (flames as high as their notes, over glowing coals), Lava (plates on the melt; bass opens the cracks), Smoke (jazz and blues: a lamp in a dark room), Neon (electronic: gates of light over a wet floor) |

**Cycle** picks from Everything or one round. It changes when a new song or a new part of the song starts, or after 30 to 50 seconds.

The page listens for the mood of the music: how intense it is, how bright, and whether the key sounds major or minor. Calm music brings calm scenes, slow movement and soft changes; lively music the opposite. With **Colors: Mood** (M) the colors follow too. On the NUC it also knows the song's name, shows it for a moment, and prefers scenes that fit its words. `CHARACTER` and `FEELS` in `index.html` hold these choices.

 **Stay on** keeps one scene. **Like** (L) keeps the scene on the screen longer each time; **Less** (X) leaves it out of the round. On the NUC add a name, for example `nuc.sh on stars` or `nuc.sh on galaxy`.

To add one: write a `look()` in `index.html`, then add it to `SCENES`, `ROUND` and `CHARACTER`, and its name to `nuc.sh`.

### Where the ideas come from

- [MilkDrop preset guide](https://www.geisswerks.com/milkdrop/milkdrop_preset_authoring.html): sound wave plus a warped echo of the last picture (Waves)
- [A star field shader](https://casual-effects.blogspot.com/2013/08/starfield-shader.html) and [layered star fields](https://godotshaders.com/shader/starfield-parallax-shader/): sheets of stars at different depths (Warp, Nebula)
- [Chladni figures](https://observablehq.com/@tmcw/chladni-patterns): the plate formula (Plate)
- [History of music visualization](https://en.wikipedia.org/wiki/Music_visualization): spectrum shapes and wave displays
- [Three flashes or below](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html): the flashing limit used here

The code is our own; no shader was copied.

## Improving it while the music plays

The music runs in its own window, and `live.html` shows the picture. To send a change:

1. Edit `index.html` and commit.
2. Run `./ship.sh` in Git Bash.

`check.mjs` first tries it on this computer. Then the screen loads the new version underneath the running one. Every scene must build and draw, and the sound must be running. Only then does the picture fade over, in the same scene and with the same settings. If anything fails, the old version stays and `ship.sh` prints why.

`./ship.sh back` returns to the version before, `./ship.sh list` shows what was sent, `./ship.sh speed` shows how fast each scene really runs on the screen, and `./ship.sh taste` shows what got Like or Less.

A change to `live.html` or `nuc.sh` itself needs `nuc.sh listen` once. That restarts the picture, not the music.

## YouTube

On the NUC: `nuc.sh youtube LINK sound=45` plays a video, playlist or live stream in a window under the picture and moves with it. `sound=` sets the NUC's own volume. `nuc.sh off` stops both. It has its own Firefox profile, not signed in, so there can be ads.

On a computer: play YouTube in another tab, choose **Tab or computer sound**, pick that tab and tick the box to share its sound.

A click or a key opens the controls; moving the mouse does not. A click on the picture closes them.

## What the sound does

| Sound | Picture |
| --- | --- |
| Each pitch | Every piece, band or ring is tuned to one pitch and lights with it (low = first palette color, high = last) |
| Bass | The picture swells and the middle lights up; Crystal and Lace travel faster |
| Mids | The picture tumbles and bends |
| Highs | Glints, threads and beads |
| Beats | A ripple travels outward and the mirrors turn |

Overall brightness is held near one level and beats are limited to three a second, to avoid flashing.

## Keys

`F` full screen, `S` next scene, `C` next colors, up/down arrows for the number of mirrors, `I` speed readout. The controls hide after three seconds.

## Notes

- "Tab or computer sound" needs Chrome or Edge, with the "share audio" switch on in the browser's own dialog.
- The microphone and shared sound need `localhost` or https.
- The drawing size drops by itself on slow graphics.
