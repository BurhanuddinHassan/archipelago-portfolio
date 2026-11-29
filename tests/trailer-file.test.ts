// The web copy of the promo trailer that plays on Home Isle's cinema screen in Adventure Mode.
import fs from 'node:fs'
import { describe, expect, it } from 'vitest'

const FILE = 'public/video/trailer.mp4'

describe('trailer video file', () => {
  it('exists and is at most 5 MB', () => {
    expect(fs.statSync(FILE).size).toBeLessThanOrEqual(5 * 1024 * 1024)
  })

  it('is a fast-start MP4 (index before the media data, so it can play while downloading)', () => {
    const buf = fs.readFileSync(FILE)
    expect(buf.subarray(4, 8).toString('latin1')).toBe('ftyp')
    const moov = buf.indexOf('moov'), mdat = buf.indexOf('mdat')
    expect(moov).toBeGreaterThan(0)
    expect(moov).toBeLessThan(mdat)
  })
})
