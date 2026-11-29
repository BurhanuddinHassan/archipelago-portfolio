// Playback of the trailer on Home Isle's cinema screen (Adventure Mode). Runs in Node: the module must import
// without a browser, and stopping must always be safe.
import { describe, expect, it } from 'vitest'
import { nearerSeat, stopTrailer, trailerTexture, useTrailer } from '../src/world/trailer'

describe('cinema trailer', () => {
  it('nearerSeat picks the closer log', () => {
    expect(nearerSeat([0, 0], [1, 0], [-3, 0])).toEqual([1, 0])
    expect(nearerSeat([-2, 0], [1, 0], [-3, 0])).toEqual([-3, 0])
  })

  it('stopTrailer is safe before anything played', () => {
    expect(() => {
      stopTrailer()
      stopTrailer()
    }).not.toThrow()
    expect(useTrailer.getState().playing).toBe(false)
  })

  it('imports in Node without a browser, with no texture until a video exists', () => {
    expect(trailerTexture()).toBeNull()
  })
})
