# Changelog

## 0.6.0 - in progress

- The page hears more: kick, snare and cymbals apart, the tempo and where in the beat it is, which chord is playing, and when the music builds up to something and lets go. The camera, the colors and the corners of the picture follow; see the table in the README.
- Three scenes with real depth: Blocks (a floor of glass columns that carries the sound outward), Avenue (down a wet street at night) and Nave (a walk through a cathedral, its colored light falling through dust onto the stone).
- Five more lifelike scenes: Ocean, Vinyl, Clouds, Candles and Shallows. They keep their own light and color, as a photo does, instead of being brightened to one level.
- Nine dissolves beside the five simple edges: Melt, Smoke, Dive, Focus, Split, Shatter, Ring, Fold and Columns. Which one comes depends on what the music just did, and each moves with the beat.
- Fireworks, Koi and Lava are drawn anew, with depth: shells that open on the beat over a bay and its reflections, fish over sunlit river stones with a drop on every beat, and a lava lake whose crust breaks open with the bass.
- Rain, Jellies and Skyline are drawn anew, with depth: drops that ring and splash on a dark lake, jellyfish you can see through, and a city of real towers that pass each other as the camera drifts by.
- Two more scenes: Marbles (Spaces) and Snow (Lifelike). Dunes and Aurora are drawn anew: real sand hills with moon shadows and wind ripples, and curtains of light that hang over snow mountains and mirror in the lake.
- Window has more to look at: lamps with deeper color, a few big drops that hold the whole street upside down, and cars that pass, white lamps one way and red the other, their light drawn down the wet road.
- A scene far too heavy for the computer is drawn smaller within a second or two instead of after twelve. Nebula, Candles, Shallows, Clouds and Lava start out lighter, and Strings and the star scenes skip what adds nothing to a point.
- A new part of a song is a chance to go from a drawn scene to a lifelike one, or back.
- Scenes grow with the song. Skyline, Candles, Snow, Rain, Jellies, Lanterns, Aurora, Koi and Fireworks start sparse and fill up as it goes on, with a step at every new part; a new song starts them over.
- Smoke, Hills and Meadow are drawn anew, with depth: thin sheets of incense smoke that fold as they rise and carry the last seconds of their note upward, a land built from the music that you fly over along a river, and a field of wheat with the sun behind it and gusts that roll through. All three grow with the song.
- A tenth dissolve, Match: when both pictures have one round light (a sun, a moon, the middle of a mirror picture), the old one moves, grows or shrinks into the new one, and the rest follows out of it.
- Two new rounds to cycle through: Spaces and Lifelike.
- More variety in which scene comes next. A scene that has not been on for a whole round is owed a turn, more so the longer it waits, and the plain older scenes no longer win every tie against the newer paintings. The music still decides: a calm scene does not come in loud music. What was shown is remembered when a new version takes over.
- A screen started with `?play=` never shows the controls by itself, only on a click or a key, and they always close again. When its sound input goes away (a TV switched off takes its output with it), the page looks for it every five seconds and goes on listening by itself. Before, the controls stayed on the picture and the sound was not found again.
- `scripts/follow.sh on`: the TV computer looks at GitHub every ten minutes and shows a new version by itself, once the check has passed there and the screen has proven it.

- Fewer needless scene changes on busy live music. A solo, a riff or a shout that comes and goes over one groove no longer counts as a new part: the page learns how much this music strays without a new part beginning, and a change has to stand out from that. On seven made-up songs with known parts, false changes fell from 21 to 3, and the same real ones were found, as fast as before. The very first solo of a song can still be mistaken for a new part.

## 0.5.0 - 2026-12-26

- The picture follows longer shapes in the music. A phrase builds and settles; a new part of the song (a chorus, a drop) changes the scene right there instead of on a timer; a part that returns brings its scene and colors back. Calm music keeps a scene longer, and a scene no longer changes in the middle of a phrase.
- Window, the first lifelike scene, set against the abstract ones: rain on a window at night with the city out of focus behind it. Drawn in code, no photos.
- Two new scenes: Liquid (colored oil under a projector lamp, for psychedelic rock) and Dunes (sand hills under a big moon).
- `scripts/ship.sh parts` shows when the screen heard a new part; `ship.sh speed` also counts late pictures.
- Polish from watching every scene on a TV with real music: a scene that makes pictures come late is drawn a little smaller, by itself, so it stops stuttering. Dunes, Liquid, Koi, Lava, Waves, Aurora and Wires keep their colors when Tone is set soft; Wires moves more with the music.
- `scripts/nuc.sh show NAME` sends the screen to one scene without restarting it.

## 0.4.0 - 2026-12-26

- Three new scenes: Peacock (the eyes of a peacock's tail in the mirrors), Fireworks (every burst is a note) and Koi (a pond seen from above, with lily pads).
- A beat no longer always leaves the same ring in water. Every 16 beats the mark changes: a drop, a breath of the whole picture, a wave that crosses, a flower-shaped ring, or a ring that closes in.
- `scripts/nuc.sh` can also bring the picture to the front, say what is playing, pause, resume, skip, set the volume and open a link in the computer's everyday Firefox.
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
