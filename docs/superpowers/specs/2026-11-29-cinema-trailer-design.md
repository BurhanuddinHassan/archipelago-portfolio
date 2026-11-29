# Cinema trailer in Adventure Mode — design (short)

## Intent
In Adventure Mode, a visitor exploring Home Isle can sit the Pilot on a log in front of the outdoor cinema and
watch the promo trailer (*The Logbook*) playing on the cinema screen itself: a small movie-night moment that shows
the trailer inside the world instead of only on the tour's Trailer stop.

## Goals
- A "Watch the trailer" action at the cinema seats the Pilot on the nearer log, facing the screen, and plays the trailer on the screen.
- The video is part of the 3D scene: lit/occluded like any mesh, no YouTube branding.
- Its sound obeys the site's mute button; other ambience and music duck while it plays.

## Non-goals
- No changes to the scroll tour (its Trailer stop keeps the YouTube embed).
- No seek bar, pause button, subtitles or fullscreen.
- No positional (3D) audio for the trailer.

## Anti-goals
- Must not slow the first load: the video downloads only when someone sits down to watch.

## Approaches
1. **Self-hosted 720p copy as a video texture (chosen by Burhanuddin).** Real in-world screen, mute-aware sound; costs a ~4–5 MB file on the site.
2. YouTube player floated over the screen (CSS 3D). Nothing to host, but YouTube UI shows, it can draw over the Pilot and it drifts with the camera. Rejected.

## Decided
- Video: `public/video/trailer.mp4`, made from `source-files/promo-final.mp4` (38 s, 1080p): H.264 720p 30 fps, AAC stereo, `+faststart`, target ≤ 5 MB. Loaded with `preload="none"` on first use.
- Interaction: a spot between the two logs, label "Watch the trailer" (reach ≈ 2.6). Use → `sitAt` on the nearer log (seat height of the log), facing the screen centre; the trailer starts from the beginning.
- Screen: shows the existing "THE TRAILER" texture; swaps to a `VideoTexture` while playing; swaps back when it ends or stops.
- Stops when the Pilot stands up (moves or jumps), leaves Adventure Mode, the tab is hidden, or the video ends. Sitting again restarts it.
- Sound: the `<video>` element is routed through the site's Web Audio master gain (so the mute button works); music and ambience duck while it plays.

## Builder's calls (marked)
- Camera: on sitting, ease the camera once to behind the Pilot looking at the screen; the visitor can still look around. *(Claude's call)*
- No new stamp (Home Isle's stamp already comes from the campfire). *(Claude's call)*
- Night: the screen's existing night light stays. *(Claude's call)*

## Verification
- Test: the trailer file exists in `public/video/` and is ≤ 5 MB; the cinema spot sits the Pilot and starts/stops playback through a small state module.
- Headless browser run: enter Adventure Mode, walk to the cinema, press the action key, confirm the screen shows video frames and that moving stops it.
