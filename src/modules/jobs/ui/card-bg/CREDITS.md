# Card pictures: sources

The files are in `public/card-bg`. Each video is cut to a 6 s, 960×768 loop with a 1 s crossfade at the seam, H.264 with no sound,
and has a first-frame poster (`<name>.jpg`). Each photo is 3840×3072, cut by Lorem Picsum from an original at least 4,000 px wide;
next/image serves it at the size the card is drawn. Every picture has a 960×768 still (`<name>-sm.jpg`): what a card shows first, the
picker's swatch and the thumbnails. The twelve moving pictures are code: nine from React Bits (`src/ui/reactbits`, MIT + Commons
Clause, `LICENSE.md` there: Silk, Threads, Lightfall, GhostFibers, FloatingLines, LiquidChrome, and since 2026-11-28 HoloMosaic,
Ferrofluid and LightPillar) and three of our own (Aurora, Opal, Tide: `src/ui/fx/CardShaders.tsx`); their stills are frames captured
from the app. Mosaic, Ferrofluid and Light pillar (6, 18, 19) replaced Pearl, Drape and Glass on 2026-11-28 (user: "replace drape pearl
and glass with something better, it needs to be super good, use reactbits"); their stills are frames of them captured in the picker that
day, its swatch drawn at 960×768. Before that: Pearl and Drape run on React Bits' LiquidChrome since the evening of 2026-11-27 (user: "too blurry, do
something like chrome"), each with its own tint and folds; their stills are frames of that, captured the same evening. Pearl, Drape and Glass replaced Swirl, Haze and Beams the same day (Kirill: "the swirl, haze and beams
look unclear. Look at chrome, that is clean"); until their stills are captured in a browser from the stills page, the three
`<name>-sm.jpg` are rendered off line from a line for line port of the same programs.

## Standard: our gradients, Microsoft's figures (2026-11-27)

The Standard set (25 to 32) is eight CSS gradients of three colours each, corner to corner, from the landing page's field colours, each
with a 3D figure standing on it (user 2026-11-27: "random image on top of the existing standard ones but make it look artistic", with a
pick-an-avatar sheet as the example). The figures are Fluent Emoji 3D by Microsoft (github.com/microsoft/fluentui-emoji, MIT: the notice
is `public/card-bg/art/LICENSE.txt`), 256×256, re-encoded as WebP, in `public/card-bg/art`:

| # | Name | Fluent Emoji (3D) | On the gradient once called |
|---|------|-------------------|-----------------------------|
| 25 | Elephant | Elephant | Sunset |
| 26 | Flamingo | Flamingo | Lagoon |
| 27 | Whale | Spouting whale | Citrus |
| 28 | Bee | Honeybee | Nebula |
| 29 | Butterfly | Butterfly | Meadow |
| 30 | Turtle | Turtle | Ember |
| 31 | Dragon | Dragon | Berry |
| 32 | Tiger | Tiger | Arctic |

## GIFs: shown from GIPHY, never copied here (2026-11-28)

Premium's GIFs (33 to 40; Kirill 2026-11-27: "add mean and funny ones, animated trolls gifs and mean ones"; user 2026-11-28: "I want
actual popular gifs, I don't mind if it's a person or not", "funny and also mean") are popular GIFs on GIPHY. No file of them is in
this repository: a card plays GIPHY's MP4 of each from `media.giphy.com` (`giphy.mp4`) over GIPHY's still of its first frame
(`480w_s.jpg`), and `src/proxy.ts` lets that host serve pictures and video only. GIPHY asks for its credit where its GIFs are shown: the
picker says "Powered by GIPHY" under them. The scenes belong to their studios and the people in them; GIPHY hosts them under its own
terms, which do not let its GIFs be sold, while card pictures are House's (a paid plan).

| # | Name | GIPHY id | What it is |
|---|------|----------|------------|
| 33 | Laughing Leo | W3yOXUbLsFg1G | Leonardo DiCaprio laughing, Django Unchained |
| 34 | Kermit's tea | mEUjtM6tTH64iztv6i | Kermit sipping tea ("but that's none of my business") |
| 35 | Elmo on fire | 11qCjC856PSmnm | Elmo, arms up, in flames |
| 36 | Michael Scott | 12XMGIWtrHBl5e | "No, God, please, no", The Office |
| 37 | This is fine | QMHoU66sBXqqLqYvGO | KC Green's dog in the burning room |
| 38 | Idiot sandwich | VgQKlbLE8F3W9aXoQM | Gordon Ramsay's idiot sandwich |
| 39 | Crying Jordan | Ke2Jwsjv7MhIWNuZhe | Michael Jordan crying |
| 40 | Rickroll | Ju7l5y9osyymQ | Rick Astley, Never Gonna Give You Up |

They replaced, the same week, eight animated emoji faces (Noto Animated Emoji; user: "funny is simply bad, I didn't ask for emojis");
their files are removed.

## Before (2026-11-27)

The eight gradients first stood alone (Sunset, Lagoon, Citrus, Nebula, Meadow, Ember, Berry, Arctic: CSS only, no files). They replaced two drawn sets the same day (icons,
then the landing page's blocks; user 2026-11-27: "leave it as just a gradient for now, maybe like 3 color gradient"). They replaced the eight Standard gradients (Sorbet, Lagoon, Citrus, Nebula, Mint, Ember, Rosé,
Arctic), which were CSS only and had no files (Kirill 2026-11-27: "the bland ones look bad, make them a flat colour with image on them").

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
Studio (19) and Tools (20), photos. Their numbers name the new pictures above and in `index.ts`. Later the same day (Kirill) Swirl (6),
Haze (18) and Beams (19), shaders, and the eight Standard gradients; 6, 18 and 19 name Pearl, Drape and Glass, 25 to 32 the flat designs.
