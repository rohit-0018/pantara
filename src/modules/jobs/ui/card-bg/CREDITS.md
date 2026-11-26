# Card pictures: sources

The files are in `public/card-bg`. Each video is cut to a 6 s, 960×768 loop with a 1 s crossfade at the seam, H.264 with no sound,
and has a first-frame poster (`<name>.jpg`). Each photo is 3840×3072, cut by Lorem Picsum from an original at least 4,000 px wide;
next/image serves it at the size the card is drawn. Every picture has a 960×768 still (`<name>-sm.jpg`): what a card shows first, the
picker's swatch and the thumbnails. The twelve moving pictures are code: six from React Bits (`src/ui/reactbits`, MIT + Commons Clause,
`LICENSE.md` there) and six of our own (Aurora, Swirl, Opal, Tide, Haze, Beams: `src/ui/fx/CardShaders.tsx`, 2026-11-27); their stills
are frames captured from the app.

## Videos: Coverr (coverr.co/license: free for commercial and personal use, no attribution required)

| # | Name | Coverr clip |
|---|------|-------------|
| 3 | Ocean | coverr-golden-beach-meeting-the-deep-blue-ocean-water-7188 |
| 11 | Surf | coverr-a-tide-of-foamy-waves-4378 |
| 12 | Dusk | coverr-pink-sunset-timelapse-4178 |
| 13 | Skyline | coverr-houston-skyscrapers-9179 |

## Videos: Mixkit (mixkit.co/license: free for commercial and personal use, no attribution required), 2026-11-27

| # | Name | Mixkit clip |
|---|------|-------------|
| 23 | Polar | northern-lights-of-blue-and-green-colors-in-the-night-4038 |
| 24 | Clouds | blue-sky-with-clouds-moving-with-the-wind-26112 |

Cut as the Coverr clips are: 6 s, 960×768, a 1 s crossfade at the seam, H.264 with no sound, a first-frame poster.

## Photos: Unsplash, through Lorem Picsum (Unsplash License: free for commercial use, no attribution required)

| # | Name | Photographer | Unsplash |
|---|------|--------------|----------|
| 5 | Dune | Luca Zanon | https://unsplash.com/photos/aViOQZzikVs |
| 16 | Summit | Paula Vermeulen | https://unsplash.com/photos/_f2m3mEkaaU |
| 17 | Bridge | Chris Brignola | https://unsplash.com/photos/n7n-nkadHRM |
| 20 | Fjord | Alexey Topolyanskiy | https://unsplash.com/photos/-oWyJoSqBRM |
| 21 | Falls | Andrew Coelho | https://unsplash.com/photos/VB-w_3dnyvI |
| 22 | Coast | Joseph Barrientos | https://unsplash.com/photos/xcC5ozHk_N8 |

Out since 2026-11-27 (user), their files removed: Particles (1) and Terrain (6), shaders; Sparks (14) and Code (15), videos; Avenue (18),
Studio (19) and Tools (20), photos. Their numbers name the new pictures above and in `index.ts`.
