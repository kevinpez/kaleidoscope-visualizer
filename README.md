# Kaleidoscope

A sound visualizer for the browser: mirrored stained glass, and 43 other scenes, that move with music. It is one page with no build step, no libraries and no downloads; it works without a network.

![The Glass scene: mirrored stained glass in red, yellow and blue](docs/screenshot.jpg)

> **Moving and flashing patterns.** The picture moves all the time, pulses with the beat and changes color quickly. Beats are limited to three a second and the overall brightness is held near one level, but this has not been checked against any medical standard. If you are sensitive to flashing or moving patterns, or have photosensitive epilepsy, this may not be safe for you. Turning on "reduce motion" in your system settings slows the movement; it does not stop it.

## Run it

You need a current Chrome, Edge or Firefox, and either [Node.js](https://nodejs.org) or [Python 3](https://www.python.org) to serve the page. Get the files with `git clone` or the green **Code** button, then:

| System | Do this |
| --- | --- |
| Windows | Double-click `start.cmd` |
| Mac | In Terminal, in this folder: `sh start.sh` |
| Linux | In a terminal, in this folder: `sh start.sh` |
| Any, with Node.js | `npm start` |

Each of these serves the folder to your own computer only, at http://localhost:8137/, and opens it. Close the window or press Ctrl+C to stop it.

Opening `index.html` straight from the folder also shows the picture and plays the demo, but browsers only allow the microphone and shared sound on `localhost` or https.

## Choose a sound

![The controls: four sound buttons, scenes, mirrors, colors and sliders](docs/controls.jpg)

| Button | What it listens to |
| --- | --- |
| **Play demo sound** | A short piece of music the page makes itself, so you can see everything work |
| **Microphone** | Your microphone. The browser asks first. Nothing is recorded or sent anywhere |
| **Audio file…** | A music file from your computer. You can also drop one on the picture |
| **Tab or computer sound** | What another browser tab, or the whole computer, is playing. Chrome or Edge only: pick the tab or screen and turn on the "share audio" switch in the browser's own dialog |

To follow YouTube or a music site: play it in another tab, choose **Tab or computer sound**, and pick that tab.

A click or a key opens the controls; a click on the picture closes them. They hide by themselves after a few seconds.

## Scenes

![All 44 scenes on one sheet](docs/scenes.jpg)

| Round | Scenes |
| --- | --- |
| Mirrors | Glass, Ink, Lace, Crystal, Rose (the rose window of a cathedral), Peacock (the eyes of a peacock's tail) |
| Stars | Warp (star flight), Nebula (gas clouds), Galaxy (turning spiral), Sun (every note a flame from the rim) |
| Classics | Tunnel, Waves (the sound wave with a MilkDrop-style echo), Spectrum (ring of lamps), Plate (sand on a vibrating plate), Prism (white light split into the pitches), Strings (bowed threads), Quilt (stitched patches, each one a note) |
| Places | Hills (the last seconds as a land you fly over, along a river toward the sun), Aurora (curtains of northern light over snow mountains and a lake; every fold is a pitch), Rain (a dark lake; every note is a drop in its own color, every beat a splash), Skyline (a city across the water at dusk; every tower lights up with its note), Fire, Lava (a lava lake at night; bass opens the cracks and the vent throws as high as the middle notes), Smoke (incense in a dark room; what each stick sounds travels up its smoke), Neon (gates of light over a wet floor), Jellies (jellyfish in deep water, lit from inside by their notes), Lanterns (paper lanterns over a lake at dusk), Meadow (wheat in the evening wind; gusts roll over it on the bass, and every ear has its note), Wires (birds on telegraph wires, like notes on a staff), Fireworks (over a bay and its town; each shell opens on a beat), Koi (a clear pond seen from above; every fish a note, every beat a drop) |
| Spaces | Scenes with real depth: Blocks (a floor of glass columns; the sound starts in the middle and travels outward), Avenue (down a wet street at night, every window a note), Nave (through a cathedral, its colored light falling on the stone), Marbles (glass marbles on a table, each lit from inside by its note; a beat makes one hop) |
| Lifelike | Scenes meant to look like a photo, set against the drawn ones: Window (rain on a window at night), Ocean (a swell at dusk; the rays of the sun are the pitches), Vinyl (a record turning under lamps), Clouds (a flight over a sea of cloud), Candles (nine flames, each as tall as its note), Shallows (the sandy floor of a clear bay, with shafts of light and a school of fish), Snow (a park on a winter night; every street lamp burns with its own note) |

**Cycle** picks from Everything or one round. It changes when a new part of the song starts, and otherwise at the end of a musical phrase after about a minute. **Stay on** keeps one scene. **Like** keeps the scene on the screen longer each time; **Less** leaves it out of the round.

The page listens for the mood of the music: how intense it is, how bright, and whether the key sounds major or minor. Calm music brings calm scenes, slow movement and soft changes; lively music the opposite. With **Colors: Mood** the colors follow too.

It follows the music at three sizes. **Beats** leave a mark. A **phrase**, a few bars long, builds: the picture moves faster and glows more, and settles when the phrase ends; colors and the kind of beat mark change there, not in the middle. A new **part** of the song, like a chorus or a drop, changes the scene right then, and when a part comes back its scene and colors come back with it. The page listens live and cannot look ahead: on recordings of real music it noticed a drop half a second to two and a half seconds after it landed, and a gentler change after 2 to 4 seconds (6 when the part before was shorter than 16 seconds). In busy live music, where solos and riffs come and go all the time, it only changes for something that stands out from them, so there it can also miss a gentle change; the scene then changes at the end of a phrase after about a minute. 
The way from one scene to the next follows the music too. A drop shatters the old picture like glass, dives through it or throws a ring of water; a gentler new part lets it blur into discs of light that sharpen into the new scene, or fold up in mirrors, or be drawn away like smoke; at the end of a phrase it may melt, its lights going last, or give way column by column, each opening while its own pitch sounds. Two pictures that each have one round light in them are matched: the sun of Ocean moves, grows and becomes the middle of Glass, and the rest of the new picture opens out of it. A dissolve counts in beats and moves with them. When a new part begins, the page likes to go from a drawn world to a lifelike one, or back.

Or pick one of the five color sets yourself: Stained glass, Ember, Lagoon, Orchid, Moonstone.

**Mirrors** sets the number of mirrors, 4 to 24. **Tone** runs from soft and pale to full color. **Sensitivity** makes the picture answer more or less strongly.

## Keys

| Key | Does |
| --- | --- |
| `F` | Full screen |
| `S` | Next scene |
| `C` | Next color set |
| `M` | Colors follow the mood |
| Up, Down | More or fewer mirrors |
| `L`, `X` | Like, Less |
| `I` | Speed readout |

## What the sound does

| Sound | Picture |
| --- | --- |
| Each pitch | Every piece, band or ring is tuned to one pitch and lights with it (low = first color of the set, high = last) |
| Bass | The picture swells and the middle lights up; Crystal and Lace travel faster |
| Mids | The picture tumbles and bends |
| Highs | Glints, threads and beads |
| Beats | A ripple travels outward and the mirrors turn |
| Kick, snare, cymbals | Heard apart: the kick pushes the picture toward you a hair, each snare turns it a little to the other side, cymbals strike glints |
| Tempo | Forward movement arrives on the beat instead of after it, once the page is sure of the beat |
| Chords | The colors lean one way or the other along the set when the chord changes |
| The whole song | Some scenes start sparse and fill up as the song goes on: the first windows of Skyline, three candles, a few flakes of Snow, more with every new part, all of it by the last chorus |
| A build-up | The picture draws in, loses color and closes at the corners; when the music lets go it opens wide |

## What has been tried, and what has not

Tried, on Windows 11 with Chrome 159 and its built-in graphics, on 2026-12-26:

- The demo sound, an audio file (a WAV), mirrors, color sets and the first 34 scenes: by the automated browser check and by hand-written checks in a headless Chrome.
- The microphone button: only with Chrome's built-in **fake** microphone, which plays a test beep.
- The sound analysis (pitches, bass/mids/highs, beats, silence, mood, phrases, parts, drums, tempo, chords and build-ups): 32 tests on made-up sound, the first 20 on Windows; the same tests run on Linux and Mac on every push.
- The server behind `npm start`, on Windows, without letting it open the browser.

On a TV with built-in graphics the scenes measured so far hold 58 to 60 pictures a second. The redrawn Smoke, Hills and Meadow and the matching dissolve have only been drawn in a headless Chrome on Linux, in software, so their speed on a real graphics chip is not known yet.

Not tried:

- **A real microphone.**
- **Sound from the whole computer**, and "Tab or computer sound" in general, since this version was put in its present shape. The browser's share dialog cannot be driven by a test.
- **`start.cmd` since it was changed** to fall back to Node.js when Python is missing. The Python path in it is the one used all along.
- **Mac and Linux by hand.** `start.sh` has only been checked for syntax. Safari has not been tried at all.
- **Firefox**, apart from the TV setup below.
- **Most of the TV computer scripts** since the files were moved into folders. `scripts/ship.sh` has sent one version to a running screen that way, and it faded in. `scripts/nuc.sh on`, `listen`, `youtube` and `off` have not been run from their new place; they ran daily in the earlier flat layout.
- Phones and tablets.
- Whether the flashing limit meets any accessibility standard.

Known limits, each pinned by a test:

- One pure tone alone (a whistle, a test beep) is taken for silence after five seconds, and the picture goes back to its idle drift.
- Loud steady hiss is now and then taken for a beat.

## On a TV: a small Linux computer as a screen

`scripts/nuc.sh` shows the page full screen on a Linux computer at a TV, on top of whatever is there, and can make it follow what that computer plays. It was written for an Intel NUC with KDE, PipeWire or PulseAudio, and Firefox from Flatpak; expect to adjust it for anything else. Copy this folder to the computer, then, there or over ssh:

    scripts/nuc.sh on                     # silent demo
    scripts/nuc.sh loud                   # demo you can hear
    scripts/nuc.sh listen                 # moves with what the computer plays
    scripts/nuc.sh youtube LINK sound=45  # plays a video or playlist under the picture and moves with it
    scripts/nuc.sh off

Add a scene or round (`galaxy`, `stars`), `tone=40`, or `info` for the speed readout. With `listen` and `youtube` the page also learns the song's name from the player, shows it for a moment, and prefers scenes that fit its words. The YouTube window uses its own Firefox profile, not signed in, so there can be ads.

### Improving it while the music plays

`live.html` shows the picture and moves to a new version without a break. From your own computer, with the TV computer's ssh name in `KALEIDOSCOPE_HOST` (or in a file `local.env`, which git ignores):

1. Edit and commit.
2. Run `scripts/ship.sh` (in Git Bash on Windows).

It runs the tests and the browser check first. Then the screen loads the new version underneath the running one. Every scene must build and draw, and the sound must be running. Only then does the picture fade over, in the same scene and with the same settings. If anything fails, the old version stays and `ship.sh` prints why.

`scripts/ship.sh back` returns to the version before, `list` shows what was sent, `speed` shows how fast each scene really runs on the screen, and `taste` shows what got Like or Less.

### Following GitHub by itself

The TV computer can also fetch new versions on its own. On that computer, in this folder:

    scripts/follow.sh on       # look at GitHub every ten minutes
    scripts/follow.sh status   # is it on, and what it last did
    scripts/follow.sh look     # look once, now
    scripts/follow.sh off      # stop, and remove the timer

`on` sets up a timer of the normal user (systemd); nothing is installed, and it needs only git, curl and python3. Each time, it asks GitHub for the newest commit on `main`. Only when the check in `.github/workflows/check.yml` has passed for that commit does it copy `index.html` and `src/` into `releases/` and name the version in `current.txt`, as `ship.sh` does. `live.html` then proves every scene before the picture fades over. A version the screen refuses is noted and not offered again, and the old one stays. A commit that does not change the page changes nothing on the screen.

The TV computer asks GitHub; nothing reaches into it. `off` removes the timer and leaves the picture, the music and everything else alone. To follow your own copy: `KALEIDOSCOPE_REPO=owner/name scripts/follow.sh on`. The script does not renew itself, `live.html` or `nuc.sh`; `ship.sh` sends those. So far it has run on one computer.

## For developers

    npm test           # the sound analysis, about 20 seconds
    npm run check      # the real page in a headless browser, about a minute
    npm run screenshots

There is nothing to install: no packages. See [CONTRIBUTING.md](CONTRIBUTING.md) for the layout and the rules, and [CHANGELOG.md](CHANGELOG.md) for what changed.

The page keeps your settings (scene, colors, sliders, Like and Less) in the browser's own storage on your computer. It sends nothing anywhere.

## Where the ideas come from

- [MilkDrop preset guide](https://www.geisswerks.com/milkdrop/milkdrop_preset_authoring.html): sound wave plus a warped echo of the last picture (Waves)
- [A star field shader](https://casual-effects.blogspot.com/2013/08/starfield-shader.html) and [layered star fields](https://godotshaders.com/shader/starfield-parallax-shader/): sheets of stars at different depths (Warp, Nebula)
- [Chladni figures](https://observablehq.com/@tmcw/chladni-patterns): the plate formula (Plate)
- [History of music visualization](https://en.wikipedia.org/wiki/Music_visualization): spectrum shapes and wave displays
- [Three flashes or below](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html): the flashing limit used here

Two short pieces of shader code come from other people, both under the MIT license: a random number function by Dave Hoskins and the glass-edge method by Inigo Quilez. See [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md). Everything else was written for this project.

## License

[MIT](LICENSE)
