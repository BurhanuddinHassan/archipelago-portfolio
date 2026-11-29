// Which thing the action button does when a spot and the moored ship are both in reach.
import { describe, expect, it } from 'vitest'
import { chooseAction } from '../src/world/play'

describe('chooseAction', () => {
  it('prefers the ship when it is closer and the Pilot is standing', () => {
    expect(chooseAction(1.7, 1.64, false)).toBe('ship')
  })
  it('never offers the ship to a seated Pilot (cinema right-hand log: "Stand up", not "Board the ship")', () => {
    expect(chooseAction(1.7, 1.64, true)).toBe('spot')
    expect(chooseAction(null, 1.0, true)).toBe(null)
  })
  it('falls back to whichever exists', () => {
    expect(chooseAction(2.0, null, false)).toBe('spot')
    expect(chooseAction(null, 1.0, false)).toBe('ship')
    expect(chooseAction(null, null, false)).toBe(null)
  })
})
