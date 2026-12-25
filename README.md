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

Glass, Ink, Lace and Crystal. **Auto** changes when a new part of the song starts, or after 40 seconds; the new scene opens from the middle. On the NUC add a name, for example `nuc.sh on lace`.

To add one: write a `look()` in `index.html` and add it to `SCENES` (and to the names read from `?scene=`).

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
