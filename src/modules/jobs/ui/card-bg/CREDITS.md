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

The Standard set (25 to 32, 57 to 60) is twelve flat Pantara colours, each with an animal standing on it (user 2026-12-01: "make these flat colors,
not gradients, try to use pantara colors"; "the animals should be pretty much something like pantara ... unique, specific to pantara").
The animals are our own drawings, made for Pantara: built only from rounded rectangles at the mark's corner (about 30% of the shorter side),
in Pantara's colours, with one flat shadow under each; the butterfly's four wings, the turtle's, crab's and snail's shells, the owl's chest
and the ladybird's wing case are the mark's four squares. They
are SVG in `public/card-bg/art`, and replace the Fluent Emoji 3D figures and the three-colour gradients they stood on before.

| # | Name | Ground | The animal |
|---|------|--------|------------|
| 25 | Elephant | persimmon `#ff4d2e` | lavender, its ear House's violet |
| 26 | Flamingo | ink violet `#160c27` | persimmon, its neck stacked squares, on one gold leg |
| 27 | Whale | House's violet `#5b40a8` | teal, its spout three paper squares |
| 28 | Bee | the confirm green's deep step `#0a6e40` | gold with ink stripes, lavender wings |
| 29 | Butterfly | the teal's deep step `#09625e` | the mark's four squares as wings, persimmon and gold |
| 30 | Turtle | gold `#b08514` | green, carrying the mark as its shell |
| 31 | Dragon | rose `#e02b54` | green, its belly gold squares, its wing House's lavender |
| 32 | Tiger | slate `#5f7392` | amber with ink stripes, a paper muzzle |
| 57 | Owl | the legal field's navy `#27408b` | lavender with ear tufts and round paper eyes, the mark (its ink plate and four squares) as its chest |
| 58 | Crab | the protocol blue `#2f6fed` | persimmon claws and legs, the mark as its shell, eyes on ink stalks |
| 59 | Ladybird | the growth field's deep olive `#4a760f` | the mark as its wing case, the squares persimmon with an ink spot each, an ink head and legs |
| 60 | Snail | the research magenta `#cc2ba8` | gold, carrying the mark as its shell |

57 to 60 came on 2026-12-08 (the client preferred Butterfly and Turtle, where the mark is plain), so Standard shows twelve, two rows of
six; they take new numbers because 45 to 48 are videos, and the column takes them once a migration raises `jobs_card_bg_check` past 56.

## GIFs: shown from GIPHY, never copied here (2026-11-28)

Premium's GIFs (33 to 44; Kirill 2026-11-27: "add mean and funny ones, animated trolls gifs and mean ones"; user 2026-11-28: "I want
actual popular gifs, I don't mind if it's a person or not", "funny and also mean"; 41 to 44 on 2026-11-30, client: "each group two rows
of six") are popular GIFs on GIPHY. No file of them is in
this repository: a card plays GIPHY's MP4 of each from `media.giphy.com` (`giphy.mp4`) over GIPHY's still of its first frame
(`480w_s.jpg`), and `src/proxy.ts` lets that host serve pictures and video only. GIPHY asks for its credit where its GIFs are shown; the
picker no longer says "Powered by GIPHY" under them (the user, 2026-12-01: "it shouldn't say powered by GIPHY, remove it"). The scenes belong to their studios and the people in them; GIPHY hosts them under its own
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
| 41 | Blinking guy | l3q2K5jinAlChoCLS | Drew Scanlon blinking in disbelief (Mashable's upload) |
| 42 | Mocking SpongeBob | QUXYcgCwvCm4cKcrI3 | SpongeBob as a chicken, the mocking meme |
| 43 | Side eye Chloe | AAsj7jdrHjtp6 | Chloe in the car seat, side-eyeing |
| 44 | Picard facepalm | XsUtdIeJ0MWMo | Captain Picard's facepalm, Star Trek: The Next Generation |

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

## Videos: Mixkit (mixkit.co/license: free for commercial and personal use, no attribution required), 2026-11-30

Six more (client 2026-11-30: "each group two rows of six"), so the videos are twelve. Each is 7 s of Mixkit's 1080p file from the
second given, cut to the middle 5:4 and scaled to 960×768 at 24 fps; its last second crossfades into its first, so 6 s loop without a
seam; H.264 (x264, preset slow, CRF 24 to 27) with no sound and the index at the head, a first-frame poster (`<name>.jpg`) that is also
its still (`<name>-sm.jpg`).

| # | Name | Mixkit clip | From |
|---|------|-------------|------|
| 45 | Forest | the-camera-slowly-slides-into-the-tranquil-forest-on-a-50847 | 3 s |
| 46 | Mist | slow-aerial-tour-through-a-mist-covered-forest-28342 | 2 s |
| 47 | Lake | landscape-of-a-lake-during-a-red-sunset-5002 | 2 s |
| 48 | Rain | window-on-a-rainy-day-2846 | 3 s |
| 49 | Ripple | waves-lines-of-light-underwater-in-a-pool-1280 (shot upright, so its full width and the middle of its height, at 5:4) | 3 s |
| 50 | Meadow | (ours, 2026-12-03, in place of Midnight) a 6 s slow drift over the Unsplash photo below, made with ffmpeg: a cosine zoom and sway that return to their start, so it loops without a seam | |

Each clip's page is `https://mixkit.co/free-stock-video/<clip>/`.

## Photos: Unsplash, through Lorem Picsum (Unsplash License: free for commercial use, no attribution required)

| # | Name | Photographer | Unsplash |
|---|------|--------------|----------|
| 5 | Dune | Luca Zanon | https://unsplash.com/photos/aViOQZzikVs |
| 16 | Summit | Paula Vermeulen | https://unsplash.com/photos/_f2m3mEkaaU |
| 17 | Bridge | Chris Brignola | https://unsplash.com/photos/n7n-nkadHRM |
| 20 | Fjord | Alexey Topolyanskiy | https://unsplash.com/photos/-oWyJoSqBRM |
| 21 | Falls | Andrew Coelho | https://unsplash.com/photos/VB-w_3dnyvI |
| 22 | Coast | Joseph Barrientos | https://unsplash.com/photos/xcC5ozHk_N8 |

## Photos: Unsplash, through Lorem Picsum (Unsplash License: free for commercial use, no attribution required), 2026-11-30

Six more (client 2026-11-30: "each group two rows of six"), so the photos are twelve. Each is Lorem Picsum's 3840×3072 cut
(`picsum.photos/id/<n>/3840/3072`, as it serves it) of an original at least 4,000 px wide, and its still is that cut scaled to 960×768.

| # | Name | Photographer | Picsum id | Original | Unsplash |
|---|------|--------------|-----------|----------|----------|
| 51 | Castle | Rachel Davis | 1040 | 4496×3000 | https://unsplash.com/photos/tn2rBnvIl9I |
| 52 | Atrium | Alexandre Perotto | 953 | 4752×3168 | https://unsplash.com/photos/zCevd81eJDU |
| 53 | Metropolis | Dmitry Sytnik | 857 | 5000×3088 | https://unsplash.com/photos/bW2vHKCxbx4 |
| 54 | Glacier | Pierre Bouillot | 907 | 5000×3259 | https://unsplash.com/photos/FRYtAMzphLs |
| 55 | Horizon | Jenna Beekhuis | 896 | 5000×3333 | https://unsplash.com/photos/Bm0Ja6LZWl4 |
| 56 | Alpine (2026-12-03, in place of Galaxy) | Wolfgang Lutz | 1036 | 4608×3072 | https://unsplash.com/photos/yOujaSETXlo |

Meadow (50), the video, is drawn from Kenneth Thewissen's photo (Picsum id 110, 5000×3333, https://unsplash.com/photos/D76DklsG-5U),
Lorem Picsum's 1920×1536 cut of it.

Out since 2026-11-27 (user), their files removed: Particles (1) and Terrain (6), shaders; Sparks (14) and Code (15), videos; Avenue (18),
Studio (19) and Tools (20), photos. Their numbers name the new pictures above and in `index.ts`. Later the same day (Kirill) Swirl (6),
Haze (18) and Beams (19), shaders, and the eight Standard gradients; 6, 18 and 19 name Pearl, Drape and Glass, 25 to 32 the flat designs.
