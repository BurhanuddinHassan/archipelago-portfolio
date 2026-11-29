# Cinema Trailer in Adventure Mode Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** In Adventure Mode, "Watch the trailer" at Home Isle's cinema seats the Pilot on a log and plays the promo on the cinema screen.

**Architecture:** A small module `src/world/trailer.ts` owns one lazily created `<video>`, its `THREE.VideoTexture` and a zustand flag `playing`. The cinema screen swaps its map to the video texture while `playing`. Sound goes through the existing Web Audio graph: a new `world` bus carries all current sound (so it can be ducked) while the video plays straight into `master` (so the mute button still applies).

**Tech Stack:** React 19, @react-three/fiber 9, Three.js r187, zustand 5, Web Audio API, Vitest 5 (Node environment), ffmpeg.

**Spec:** `docs/superpowers/specs/2026-11-29-cinema-trailer-design.md`

## Global Constraints

- Video file: `public/video/trailer.mp4`, H.264 720p 30 fps, AAC stereo, `+faststart`, ≤ 5 MB, made from `source-files/promo-final.mp4`.
- The video downloads only on first use (`preload = 'none'`, element created on first `startTrailer()`).
- Spot label exactly `Watch the trailer`; reach 2.6.
- Scroll tour unchanged; no seek/pause/fullscreen UI; no positional audio; no new stamp.
- Workflow: no git commits by the implementer. Files are written to `D:\3D Portfolio\archipelago` at the end; Burhanuddin pushes.

## Review Focus

1. Every stop path (stand up, leave Adventure Mode, tab hidden, video ends, load error) must release the audio duck and restore the static screen — test in Task 2.
2. Pressing the action key again while already watching must not restart the video (label is `null` while playing) — test in Task 3.
3. Sound off before sitting: trailer is silent; turning sound on mid-trailer makes it audible (it rides `master`) — browser check in Task 4.
4. Video fails to load (404/offline): no black screen stuck on; toast `Couldn't load the trailer.` and stop — test in Task 2.
5. No `AudioContext` available: the element plays its own audio, muted when sound is off — covered by `playThrough` fallback in Task 2.

---

### Task 1: The web copy of the trailer

**Files:**
- Create: `public/video/trailer.mp4`
- Test: `tests/trailer-file.test.ts`

**Interfaces:**
- Produces: `/video/trailer.mp4` served by Vite/Vercel.

- [ ] **Step 1: Write the failing test** `tests/trailer-file.test.ts`, describe `trailer video file`:
  - `exists and is at most 5 MB` — `fs.statSync('public/video/trailer.mp4').size` ≤ `5 * 1024 * 1024`.
  - `is a fast-start MP4` — bytes 4–8 are `ftyp`; the index of `moov` is lower than the index of `mdat` (scan the first 64 KB / whole buffer with `indexOf`).
- [ ] **Step 2: Run** `npx vitest run tests/trailer-file.test.ts` — Expected: FAIL (ENOENT).
- [ ] **Step 3: Encode** `ffmpeg -i source-files/promo-final.mp4 -vf scale=-2:720 -r 30 -c:v libx264 -preset slow -crf 26 -profile:v high -pix_fmt yuv420p -c:a aac -b:a 128k -ac 2 -movflags +faststart public/video/trailer.mp4`; if over 5 MB, raise CRF by 2 and re-encode.
- [ ] **Step 4: Run** the test — Expected: PASS. Spot-check one frame (`ffmpeg -ss 20 -frames:v 1`) for legibility of the logbook text.

### Task 2: Trailer playback module and audio routing

**Files:**
- Create: `src/world/trailer.ts`
- Modify: `src/audio.ts` (add `world` bus; `gain()` default target and the three `.connect(master)` calls at lines ~159, 213, 222 move to `world`)
- Test: `tests/trailer.test.ts`

**Interfaces:**
- Produces (audio.ts): `duckWorld(on: boolean): void` (eases `world` gain to 0.15 / 1 over ~0.4 s; no-op without ctx); `playThrough(el: HTMLMediaElement): void` (once per element: `initAudio()`, then `ctx.createMediaElementSource(el).connect(master)`; if no ctx, set `el.muted = !soundEnabled()` instead).
- Produces (trailer.ts):
  - `export const TRAILER_SRC = '/video/trailer.mp4'`
  - `export const useTrailer: UseBoundStore<StoreApi<{ playing: boolean }>>`
  - `export function startTrailer(): void` — creates the element on first call (`playsInline`, `preload='none'`, `src=TRAILER_SRC`), `playThrough`, `currentTime = 0`, `play()`, `duckWorld(true)`, `playing = true`.
  - `export function stopTrailer(): void` — idempotent: `pause()`, `duckWorld(false)`, `playing = false`.
  - `export function trailerTexture(): THREE.VideoTexture | null` — null until the element exists; `colorSpace = SRGBColorSpace`.
  - `export function nearerSeat(p: [number, number], a: [number, number], b: [number, number]): [number, number]`
  - Stop triggers wired inside the module: element `ended`; element `error` → `useStore.getState().showToast("Couldn't load the trailer.")` + stop; `document` `visibilitychange` when hidden; `useStore.subscribe` when `mode !== 'adventure'`. Guard all `document`/`window` access with `typeof document !== 'undefined'` so the module imports in Node.

- [ ] **Step 1: Write the failing tests** `tests/trailer.test.ts`:
  - `nearerSeat picks the closer log` — `nearerSeat([0,0],[1,0],[-3,0])` → `[1,0]`; `nearerSeat([-2,0],[1,0],[-3,0])` → `[-3,0]`.
  - `stopTrailer is safe before anything played` — calling it twice leaves `useTrailer.getState().playing === false` and throws nothing.
  - `imports in Node without a browser` — the import itself succeeds and `trailerTexture()` is `null`.
- [ ] **Step 2: Run** `npx vitest run tests/trailer.test.ts` — Expected: FAIL (module missing).
- [ ] **Step 3: Implement** the audio changes, then `src/world/trailer.ts` per the Interfaces block.
- [ ] **Step 4: Run** `npx vitest run` — Expected: all tests PASS; `npx tsc --noEmit` clean.

### Task 3: Seat, screen and camera

**Files:**
- Modify: `src/world/play.ts` (`game.teleport` gains `frame?: boolean`; `sitAt(island, seat, face, frame = false)` passes it)
- Modify: `src/world/adventure.ts` (state `camGoal: number | null`; when a teleport has `frame`, `camGoal = s.yaw + Math.PI`; each frame with no look input, `camYaw = lerpAngle(camYaw, camGoal, 1 - Math.exp(-dt * 3))`, cleared when within 0.01 rad or on any look input)
- Modify: `src/world/landmarks/Fun.tsx` (`HomeFun` spot)
- Modify: `src/world/landmarks/Home.tsx` (`Cinema`)

**Interfaces:**
- Consumes: `startTrailer`, `stopTrailer`, `trailerTexture`, `useTrailer`, `nearerSeat` (Task 2); `sitAt`, `game` (play.ts); `HOME_PIECES.benchL/benchR/screen`.

- [ ] **Step 1: Spot** in `HomeFun`: `xz` = midpoint of `benchL` and `benchR`, `reach: 2.6`, `label: () => (useTrailer.getState().playing ? null : 'Watch the trailer')`, `use`: seat = `nearerSeat(pilot island-local xz, h.benchL, h.benchR)` (Pilot position from `player.pos` minus `def.position`), `sitAt(def.id, seat, h.screen, true)`, `startTrailer()`.
- [ ] **Step 2: Cinema** — read `playing` from `useTrailer`; screen material `map = playing ? trailerTexture() ?? tex : tex` (set `material.needsUpdate` on swap). In `useFrame`: if `playing` and `game.emote?.pose !== 'sit'`, call `stopTrailer()`.
- [ ] **Step 3: Camera framing** in `adventure.ts` as described in Files.
- [ ] **Step 4: Run** `npx vitest run` and `npx tsc --noEmit` — Expected: all PASS, no type errors.

### Task 4: Browser verification

**Files:**
- Create (scratch, not in repo): `/home/claude/tools/cinema-check.mjs`

- [ ] **Step 1:** `npm run build`, `vite preview --port 4181`; script: low graphics, open `/#cinema` (the tour lands on the Trailer stop), click **Explore freely** (Adventure starts at the current stop, 1 unit from the logs' midpoint, inside reach 2.6), press `E`, wait 3 s.
- [ ] **Step 2: Check** — `document.querySelector('video')` exists, `currentTime > 1`, not paused; screenshot shows trailer frames on the screen.
- [ ] **Step 3: Check stop** — hold `W` for 0.5 s; video `paused === true`; screenshot shows the "THE TRAILER" picture again.
- [ ] **Step 4: Check mute** — toggle sound off, sit again: no exception; `npm run build` clean; all tests pass.
