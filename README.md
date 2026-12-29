# pixel-shorts

Code-driven, **wordless pixel-art story Shorts** built with [Remotion](https://www.remotion.dev/) (React + TypeScript).

Every episode is a small data file that describes scenes, character actions, camera moves, particles, icons, and sound cues. A reusable pixel-art engine renders each frame at **180×320** and scales it 6× with nearest-neighbor to **1080×1920 @ 30fps** — crisp pixels, no blur, no text or dialogue, so the stories work in any language.

## Episodes

| # | Title | Length | Logline |
|---|-------|--------|---------|
| 1 | **The Last Cookie** | 27s | Pip finds one cookie on a high shelf and tries increasingly silly ways to reach it. Bolt sneaks up and eats it… then shares half. |
| 2 | **Rainy Day** | 26s | Pip's favorite umbrella breaks. Every clever attempt to stay dry fails (Bolt "helps" by jumping in puddles), until Pip decides to dance in the rain. |
| 3 | **The Seed** | 28s | Pip plants a tiny seed with great care. It sprouts, then grows far too fast into a giant tree that becomes Pip & Bolt's new treehouse. |

Each episode opens on a short 0.6s "postcard" of its final happy tableau and ends frozen on that exact tableau, so the **first and last frames are pixel-identical** and the video loops cleanly.

Rendered outputs (after running the render commands below) live in [`out/`](out):

- `out/ep01-the-last-cookie.mp4`
- `out/ep02-rainy-day.mp4`
- `out/ep03-the-seed.mp4`

All three are 1080×1920, 30fps, H.264 + AAC, 26–28 seconds.

## Quick start

Requirements: Node.js 20+ and npm. `ffmpeg` is only needed if you want to inspect or convert the outputs.

```bash
npm install
npm run audio        # (optional) regenerate original chiptune music + SFX
npm run studio       # preview episodes in Remotion Studio
npm run render:all   # render all three episodes to out/
```

Render one episode with `npx remotion render`:

```bash
npx remotion render src/index.ts Ep01LastCookie out/ep01-the-last-cookie.mp4
npx remotion render src/index.ts Ep02RainyDay   out/ep02-rainy-day.mp4
npx remotion render src/index.ts Ep03TheSeed    out/ep03-the-seed.mp4
```

Or use the npm scripts: `npm run render:ep01`, `npm run render:ep02`, `npm run render:ep03`.

Notes:

- The first render downloads Remotion's Chrome Headless Shell automatically (about 130 MB). Subsequent renders are much faster.
- If the download is blocked, point Remotion at an installed Chrome/Edge:
  ```bash
  npx remotion render src/index.ts Ep01LastCookie out/ep01-the-last-cookie.mp4 \
    --browser-executable="C:/Program Files/Google/Chrome/Application/chrome.exe"
  ```
- Rendering can be sped up with `--concurrency=4` (or higher on a bigger machine).
- Output format is configured in `remotion.config.ts` (H.264, CRF 18, yuv420p, PNG frames).

## Project structure

```
src/
  index.ts                  Remotion entry point (registerRoot)
  Root.tsx                  Auto-registers one composition per episode in the registry
  StoryVideo.tsx            Canvas + <Audio> renderer for any episode
  engine/
    palette.ts              Shared 16-color palette + sprite character map
    rng.ts                  Deterministic PRNG / hash helpers
    canvas.ts               Crisp low-res primitives (rect, dither, pixel circle/ellipse/arc)
    sprites.ts              Pixel-array sprites: Pip, Bolt, icons, cookie, seed + drawSprite()
    actors.ts               Action → pose / squash-stretch / hop / shadow renderer
    particles.ts            Dust, sparkles, tears, hearts, crumbs, confetti, splashes, leaves, drops
    story.ts                Data interpreter: actor/prop/camera state, icons, camera, frame renderer
  scenes/
    common.ts               Scene world types + prop anchor helpers
    kitchen.ts              Cozy kitchen set + cookie/books/crumbs/halves props
    street.ts               Rainy street set + rain/mood/rainbow/umbrella/leaf/box props
    garden.ts               Garden set + plant growth stages + giant tree + treehouse/night/lights
  episodes/
    types.ts                Episode / cue schema (typed)
    ep01.ts                 The Last Cookie
    ep02.ts                 Rainy Day
    ep03.ts                 The Seed
    index.ts                Episode registry (add new episodes here)
scripts/
  generate-audio.mjs        Synthesizes every music track and SFX to WAV (no samples, no deps)
public/audio/               Generated music-ep01..03.wav + sfx-*.wav (committed)
remotion.config.ts          Render defaults (H.264 / CRF 18 / yuv420p / PNG)
```

## How it works

### Crisp pixel-art engine

- Every frame is drawn onto a **180×320** `<canvas>` with integer coordinates and `imageSmoothingEnabled = false`.
- The canvas is displayed at **1080×1920** (exact 6× scale) with CSS `image-rendering: pixelated`.
- Camera zoom is restricted to crisp integer steps (`1` = wide, `2` = close-up) and pans/shakes move in whole low-res pixels.
- Sprites are **pixel arrays** (arrays of strings, one character per palette color, `.` transparent) validated at load time by `defineSprite()`. Squash-and-stretch draws cached sprite bitmaps with nearest-neighbor scaling, so pixels stay chunky and readable.
- Everything uses the shared **16-color palette** in `src/engine/palette.ts`.

### Characters (original)

- **Pip** — a small round hero with big eyes, a cream face and tiny feet. Poses/actions: idle + blink, walk, jump, pogo, surprised, sad, happy, happy dance, thinking, reach, strain, munch, cheer, sit, soaked, plant, water. Squash-and-stretch on jumps, landings, strain and dance; animated tear/water drips when sad or soaked.
- **Bolt** — a tiny mischievous lamp-bot sidekick with a glowing yellow antenna and one big eye. Actions: idle + blink, walk, jump, pogo, sneak, guilty (with nervous sweat bead), happy, happy dance, munch, share, glow, thinking, sad, surprised. Bolt's glow halo and rays are drawn around the sprite.

Both are built from original pixel arrays in `src/engine/sprites.ts` — no existing game/anime characters are referenced.

### Data-driven story system

Each episode is an `Episode` object (see `src/episodes/types.ts`). The renderer is a pure function of `(episode, frame)`; there is no per-episode React code.

```ts
export const ep04: Episode = {
  id: "ep04",
  compositionId: "Ep04MyEpisode",   // used with npx remotion render
  title: "My Episode",
  fps: 30,
  duration: 24,                     // seconds (keep 15–30 for Shorts)
  bookend: 0.6,                     // opening seconds that mirror the final frame
  freezeAt: 22.8,                   // final tableau freezes here (≈ duration - 1.2)
  seed: 404,                        // deterministic particles / scene variation
  scene: "kitchen",                 // "kitchen" | "street" | "garden"
  music: "music-ep01.wav",          // file in public/audio
  musicVolume: 0.55,
  initial: {
    pip:  { x: 70, y: 268, facing: 1 },
    bolt: { x: 116, y: 268, facing: -1 },
  },
  actors: [
    { at: 0.6, actor: "pip", action: "idle", x: 70, y: 268, facing: 1, hold: true },
    { at: 1.2, actor: "pip", action: "surprised", dur: 0.5, icon: "!", iconDur: 0.8 },
    // ...
  ],
  props: [
    { at: 0.6, prop: "cookie", state: "whole", x: 91, y: 118 },
    // ...
  ],
  camera: [
    { at: 0.6, zoom: 1, cx: 90, cy: 160 },
    { at: 2.0, zoom: 2, cx: 95, cy: 120, dur: 0.25 },
    // ...
  ],
  particles: [
    { at: 2.4, type: "sparkle", x: 95, y: 116, count: 8, dur: 0.8, spread: 6 },
  ],
  icons: [
    { at: 8.0, icon: "heart", x: 90, y: 240, dur: 1.2 },
  ],
  sfx: [
    { at: 0.8, sfx: "pop", volume: 0.7 },
  ],
};
```

#### Adding a new episode

1. Create `src/episodes/ep04.ts` exporting an `Episode` (copy `ep01.ts` as a starting point and change cues/timings).
2. Register it in `src/episodes/index.ts`:
   ```ts
   import { ep04 } from "./ep04";
   export const EPISODES: Episode[] = [ep01, ep02, ep03, ep04];
   ```
3. Render it with its `compositionId`:
   ```bash
   npx remotion render src/index.ts Ep04MyEpisode out/ep04-my-episode.mp4
   ```

No other code is required if you reuse the existing scene templates (`kitchen`, `street`, `garden`), actions, props, particles, icons and SFX. If you need a brand-new location, add a scene module in `src/scenes/` and wire it into `src/engine/story.ts`.

#### Cue reference

- **`actors`** — `{ at, actor: "pip" | "bolt", action, dur?, moveDur?, x?, y?, facing?, hold?, visible?, icon?, iconDur? }`
  - `at`: seconds. `dur`: action duration (default `0.5`). After `dur`, the actor returns to `idle` unless `hold: true`.
  - `x`/`y`: target foot-center x and baseline y. Movement tweens over `moveDur` (defaults to `dur`; use `moveDur: 0` for an instant cut).
  - `facing`: `1` right, `-1` left. `visible: false` hides the actor until a later cue sets `true`.
  - `icon`: `"!"`, `"?"`, `"heart"`, `"drop"` pops above the actor.
  - Actions: `idle`, `walk`, `jump`, `pogo`, `surprised`, `sad`, `happy`, `happyDance`, `thinking`, `reach`, `strain`, `munch`, `cheer`, `sit`, `soaked`, `plant`, `water`, `sneak`, `guilty`, `share`, `glow`.
- **`props`** — `{ at, prop, value?, state?, dur?, follow?, offsetX?, offsetY?, x?, y? }`
  - Numeric props tween `value` over `dur`; discrete props set `state` immediately.
  - `follow` attaches a prop to an actor (`offsetX`/`offsetY` relative to the actor's feet).
  - Kitchen props: `cookie` (`whole` / `half` / `eaten`), `books` (count), `crumbs` (`on`/`off`), `halves` (`on`/`off`).
  - Street props: `rain` (0–1), `mood` (0–1), `rainbow` (`on`/`off`), `umbrella` (`open` / `broken` / `gone`), `leaf` (`on`/`off`), `box` (`on`/`off`).
  - Garden props: `seed` (`held` / `planted` / `off`), `plant` (0–5 growth stage), `treehouse` (0–1), `night` (0–1), `lights` (`on`/`off`).
- **`camera`** — `{ at, dur?, zoom?: 1 | 2, cx?, cy?, shake?, flash?: "white" | "yellow" | "red" }`
  - `zoom: 2` is a crisp 2× close-up centered on world point `(cx, cy)`. `cx`/`cy` tween over `dur`.
  - `shake` is a decaying low-res shake amplitude; `flash` gives a 2-frame impact flash.
- **`particles`** — `{ at, type, x, y, count?, dur?, spread?, power? }`
  - Types: `dust`, `sparkle`, `tear`, `heart`, `crumb`, `confetti`, `splash`, `leaf`, `drop`.
- **`icons`** — `{ at, icon, x?, y?, dur?, follow?, offsetX?, offsetY? }`
  - Standalone emotion icons; `follow` attaches one to an actor.
- **`sfx`** — `{ at, sfx, volume? }`
  - Available SFX: `pop`, `jump`, `boing`, `whoosh`, `impact`, `crunch`, `sparkle`, `heart`, `sad`, `snap`, `splash`, `grow`, `rumble`, `fanfare`, `twinkle`.

### Loop bookend (seamless first/last frame)

`storyTimeForFrame()` in `src/engine/story.ts` does two things:

1. Frames `0 .. bookend*fps - 1` render story time `freezeAt` (the final tableau).
2. Frames from `freezeAt*fps` to the end are also clamped to `freezeAt`.

So the opening 0.6s is a tiny "postcard" of the ending, the story cuts in at `bookend`, resolves into the same tableau, and the final ~1.2s is frozen. The first and last source frames are **pixel-identical** (verified by SHA-256 of rendered stills). Keep `freezeAt` at least `bookend + 0.5` seconds before `duration`, and make sure the last visual cues land before `freezeAt`.

## Changing things

### Change the seed

Edit `seed` in the episode file (`src/episodes/ep01.ts`, etc.) or override it per episode. The seed drives deterministic particle layouts, cloud/star positions and scene variation:

```ts
seed: 404,
```

Because everything is deterministic, changing the seed changes the tiny ambient details without ever desyncing a frame.

### Change the colors

Edit `src/engine/palette.ts`:

```ts
export const PALETTE = {
  ink: "#1a1c2c",
  navy: "#29366f",
  // ... 16 colors total
};
```

Every sprite, background, particle, icon and overlay reads from this palette, so changing a hex value re-skins the whole series. Keep the character codes in `CHAR_TO_PALETTE` mapped to palette names; the 16 keys should stay 16 for a true 16-color look. Episode-specific color moods (e.g. `night` and `mood`) are overlays using palette colors, so they follow automatically.

### Change the length

1. In the episode file, set `duration` (seconds), then update `freezeAt` and cue times:
   - `duration`: total seconds (keep 15–30 for YouTube Shorts).
   - `freezeAt`: when the final tableau freezes, typically `duration - 1.2`.
   - `bookend`: opening loop hold, typically `0.6`.
   - Move the final cues and SFX earlier/later to fit the new ending; keep the last visual cue before `freezeAt`.
2. If you want the music to match the new length, update `TRACK_LENGTHS` at the top of `scripts/generate-audio.mjs` and run:
   ```bash
   npm run audio
   ```
   The music tracks are generated to the exact episode length; SFX are independent. If you don't regenerate, the music simply cuts at the episode end (or loops if shorter).
3. Render again with `npx remotion render ...`.

`fps` is also a per-episode field (default 30). `Root.tsx` computes `durationInFrames = round(duration * fps)`.

### Change / replace / disable audio

All audio is original and generated in code by `scripts/generate-audio.mjs` (square/triangle/noise synth — no samples, no copyrighted music):

- `public/audio/music-ep01.wav` — playful 132 BPM chiptune (27s)
- `public/audio/music-ep02.wav` — mellow rainy 84 BPM section that lifts into a bright 120 BPM puddle dance at 15s (26s)
- `public/audio/music-ep03.wav` — magical growth theme that settles into a cozy 80 BPM lullaby (28s)
- `public/audio/sfx-*.wav` — 15 sound effects (pop, jump, boing, whoosh, impact, crunch, sparkle, heart, sad, snap, splash, grow, rumble, fanfare, twinkle)

To use your own track, drop a WAV/MP3 into `public/audio/` and point the episode's `music` field at it (e.g. `music: "my-track.mp3"`). Adjust `musicVolume` (0–1) to taste. To disable music, set `musicVolume: 0`; to remove individual effects, delete entries from the episode's `sfx` array. To change the generated music, edit the track builders in `scripts/generate-audio.mjs` and run `npm run audio`.

The Remotion renderer mixes the music bed at 85% of `musicVolume` and each SFX at 85% of its cue volume to leave headroom, then encodes AAC 48 kHz stereo.

## Verification

The committed renders were produced with Remotion 4.0.552 on Node 24. Checks performed:

| Episode | Output | Resolution | FPS | Duration | Video | Audio | Size |
|---------|--------|-----------|-----|----------|-------|-------|------|
| Ep1 The Last Cookie | `out/ep01-the-last-cookie.mp4` | 1080×1920 | 30 | 27.01s | H.264 | AAC 48k stereo | 2.1 MB |
| Ep2 Rainy Day | `out/ep02-rainy-day.mp4` | 1080×1920 | 30 | 26.01s | H.264 | AAC 48k stereo | 7.8 MB |
| Ep3 The Seed | `out/ep03-the-seed.mp4` | 1080×1920 | 30 | 28.01s | H.264 | AAC 48k stereo | 4.2 MB |

- `npx tsc --noEmit` passes.
- First vs. last source frames rendered via `remotion still` are **byte-identical** (same SHA-256) for all three episodes; decoded MP4 first/last frames compare at 46–50 dB PSNR (codec-only differences).
- Contact sheets (`out/ep0*-contact-sheet.png`) were inspected for crisp 6× pixels, readable characters, story beats, particles/icons, camera moves, and the final tableaux.
- Audio streams were checked with `ffprobe` and `ffmpeg volumedetect` (music + SFX present, mean around −19 to −21 dB, peaks below 0 dBFS).

## Design notes / limitations

- The story is intentionally **wordless**: there is no text, caption or dialogue in any episode. Emotion is carried by poses, icons, particles, camera, music and SFX.
- Scene templates are hand-built pixel sets; a new episode that reuses `kitchen`, `street` or `garden` needs only a data file + registry line. A new location needs a new scene painter module.
- Zoom steps are integer-only (`1` or `2`) to keep pixels perfectly crisp; there is no fractional smooth zoom by design.
- Pip and Bolt are original designs built from pixel arrays in `src/engine/sprites.ts`. All music and SFX are original and generated by `scripts/generate-audio.mjs`.
- Tested on Windows (Git Bash) and standard Node 20+ environments; Remotion's Chrome Headless Shell handles the rendering on any OS.
