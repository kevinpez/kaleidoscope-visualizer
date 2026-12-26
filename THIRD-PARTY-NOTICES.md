# Other people's work in Kaleidoscope

Kaleidoscope has no libraries, fonts, sound files or pictures from anyone else. The demo music is made by the page itself when you press the button, the screenshots are pictures of the page, and the text uses whatever font your computer has.

Two short pieces of shader code in `index.html` come from, or closely follow, published work. Both are under the MIT license, which asks that the notice below stays with the code.

## `hash2`: Hash without Sine, by Dave Hoskins

The random number function `hash2` is `hash22` from "Hash without Sine" (https://www.shadertoy.com/view/4djSRW).

    Copyright (c) 2014 David Hoskins.

    Permission is hereby granted, free of charge, to any person obtaining a copy
    of this software and associated documentation files (the "Software"), to deal
    in the Software without restriction, including without limitation the rights
    to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
    copies of the Software, and to permit persons to whom the Software is
    furnished to do so, subject to the following conditions:

    The above copyright notice and this permission notice shall be included in all
    copies or substantial portions of the Software.

    THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
    IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
    FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
    AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
    LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
    OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
    SOFTWARE.

## `glass`: Voronoi edge distances, by Inigo Quilez

The broken-glass pattern in `glass` (and the stones in `stones`) finds the distance to the edge of each piece with the two-pass method from "Voronoi - distances" (https://www.shadertoy.com/view/ldl3W8, explained at https://iquilezles.org/articles/voronoilines/). The code here was written for this project but follows that method closely.

    The MIT License
    Copyright (c) 2013 Inigo Quilez

The permission and warranty text is the same as above.

## Numbers and ideas

- The key profiles in `src/analysis.js` (`MAJOR`, `MINOR`) are the measurements published by Carol Krumhansl and Edward Kessler in 1982, used here as data.
- The last line of the finishing shader uses the well-known one-line `fract(sin(dot(...)) * 43758.5453)` noise, which has no known author.
- Ideas, not code: the MilkDrop preset guide (the echo in Waves), Chladni figures (Plate), and the W3C note on flashing (the limit of three beats a second). Links are in the README.
