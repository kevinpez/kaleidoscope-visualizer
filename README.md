# Kaleidoscope

A sound visualizer: mirrored stained glass that moves with music. One page, `index.html`, with no build step and no downloads.

## Open it

Double-click `start.cmd`. It serves the page to this computer only, at http://localhost:8137/, and opens it. Close its window to stop it.

## What the sound does

| Sound | Picture |
| --- | --- |
| Each pitch | Every piece of glass is tuned to one pitch and lights with it (low = first palette color, high = last) |
| Bass | The picture swells and the flower in the middle opens |
| Mids | The glass tumbles and bends |
| Highs | Small glints |
| Beats | A ripple travels outward and the mirrors turn |

Overall brightness is held near one level and beats are limited to three a second, to avoid flashing.

## Keys

`F` full screen, `C` next colors, up/down arrows for the number of mirrors. The controls hide after three seconds.

## Notes

- "Tab or computer sound" needs Chrome or Edge, with the "share audio" switch on in the browser's own dialog.
- The microphone and shared sound need `localhost` or https.
- The drawing size drops by itself on slow graphics.
