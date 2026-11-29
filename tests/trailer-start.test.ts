// startTrailer against a stand-in <video>: what the visitor gets when the browser refuses or the file fails.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Fake = { play: () => Promise<void>; pause: () => void; load: () => void; addEventListener: () => void; muted: boolean; error: { code: number } | null; src: string; currentTime: number; playsInline: boolean; preload: string; loads: number }
let fake: Fake

beforeEach(() => {
  vi.resetModules()
  fake = { play: () => Promise.resolve(), pause() {}, load() { fake.loads++ }, addEventListener() {}, muted: false, error: null, src: '', currentTime: 0, playsInline: false, preload: '', loads: 0 }
  vi.stubGlobal('window', {})
  vi.stubGlobal('document', { createElement: () => fake, addEventListener() {}, hidden: false })
})
afterEach(() => vi.unstubAllGlobals())

const load = async () => {
  const trailer = await import('../src/world/trailer')
  const { useStore } = await import('../src/store')
  const toast = vi.fn()
  useStore.setState({ showToast: toast } as never)
  return { ...trailer, toast }
}
const settle = () => new Promise((r) => setTimeout(r, 0))

describe('startTrailer when things go wrong', () => {
  it('plays muted, with a message, when the browser blocks sound', async () => {
    const { startTrailer, useTrailer, toast } = await load()
    let calls = 0
    fake.play = () => (++calls === 1 ? Promise.reject(Object.assign(new Error('blocked'), { name: 'NotAllowedError' })) : Promise.resolve())
    startTrailer()
    await settle()
    expect(fake.muted).toBe(true)
    expect(useTrailer.getState().playing).toBe(true)
    expect(toast).toHaveBeenCalled()
  })

  it('stops with a message when a retry after a load error fails again', async () => {
    const { startTrailer, useTrailer, toast } = await load()
    fake.error = { code: 4 } // an earlier attempt failed to load
    fake.play = () => Promise.reject(Object.assign(new Error('not supported'), { name: 'NotSupportedError' }))
    startTrailer()
    await settle()
    expect(useTrailer.getState().playing).toBe(false)
    expect(toast).toHaveBeenCalledWith("Couldn't load the trailer.")
  })

  it('reloads the video before retrying after a load error', async () => {
    const { startTrailer } = await load()
    fake.error = { code: 4 }
    startTrailer()
    expect(fake.loads).toBe(1)
  })
})
