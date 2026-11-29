import * as THREE from 'three'
import { create } from 'zustand'
import { duckWorld, playThrough } from '../audio'
import { useStore } from '../store'

/**
 * The promo trailer on Home Isle's cinema screen (Adventure Mode: "Watch the trailer").
 * One <video> element, created the first time someone sits down, so the file never loads otherwise.
 * While it plays the screen shows its VideoTexture and the rest of the world's sound is turned down.
 * It stops when the Pilot stands up (checked by the cinema), on leaving Adventure Mode, when the tab is
 * hidden, when it ends, or if it fails to load.
 */

export const TRAILER_SRC = '/video/trailer.mp4'

export const useTrailer = create<{ playing: boolean }>(() => ({ playing: false }))

let video: HTMLVideoElement | null = null
let texture: THREE.VideoTexture | null = null

function element() {
  if (video) return video
  const v = document.createElement('video')
  v.playsInline = true
  v.preload = 'none'
  v.src = TRAILER_SRC
  v.addEventListener('ended', stopTrailer)
  v.addEventListener('error', fail)
  texture = new THREE.VideoTexture(v)
  texture.colorSpace = THREE.SRGBColorSpace
  video = v
  return v
}

let starts = 0
/** It didn't load: stop and say so (once, however many failure signals arrive). */
function fail() {
  if (!useTrailer.getState().playing) return
  stopTrailer()
  useStore.getState().showToast("Couldn't load the trailer.")
}

export function startTrailer() {
  if (typeof document === 'undefined') return
  const v = element()
  // a failed load sticks to the element: start the download again (e.g. back online)
  if (v.error) {
    v.src = TRAILER_SRC
    v.load()
  }
  v.muted = false
  playThrough(v)
  v.currentTime = 0
  useTrailer.setState({ playing: true })
  duckWorld(true)
  const mine = ++starts
  v.play().catch((e: unknown) => {
    if (mine !== starts || !useTrailer.getState().playing) return // an older start, or already stopped
    // Safari only allows sound straight from a click or key press; this starts a frame later, so fall back to muted
    if ((e as { name?: string })?.name === 'NotAllowedError' && !v.muted) {
      v.muted = true
      v.play()
        .then(() => useStore.getState().showToast('Your browser blocked the sound, so the trailer is playing muted.'))
        .catch(fail)
    } else fail()
  })
}

/** Safe to call at any time, as often as you like. */
export function stopTrailer() {
  video?.pause()
  if (useTrailer.getState().playing) duckWorld(false)
  useTrailer.setState({ playing: false })
}

/** The screen's picture while the trailer plays; null until the video element exists. */
export const trailerTexture = () => texture

/** Which of two log seats (island-local x, z) is closer to a point. */
export function nearerSeat(p: [number, number], a: [number, number], b: [number, number]): [number, number] {
  return Math.hypot(p[0] - a[0], p[1] - a[1]) <= Math.hypot(p[0] - b[0], p[1] - b[1]) ? a : b
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => document.hidden && stopTrailer())
  useStore.subscribe((s) => s.mode !== 'adventure' && useTrailer.getState().playing && stopTrailer())
}
