import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AudioLoader } from './AudioLoader'

class FakeGainNode {
  gain = { value: 1 }
  connect = vi.fn()
}

class FakeSourceNode {
  buffer: unknown = null
  loop = false
  playbackRate = { value: 1 }
  connect = vi.fn()
  start = vi.fn()
}

class FakeAudioContext {
  static instances: FakeAudioContext[] = []
  state: AudioContextState = 'running'
  destination = {}
  gains: FakeGainNode[] = []
  sources: FakeSourceNode[] = []

  constructor() {
    FakeAudioContext.instances.push(this)
  }

  createGain() {
    const gain = new FakeGainNode()
    this.gains.push(gain)
    return gain
  }

  createBufferSource() {
    const source = new FakeSourceNode()
    this.sources.push(source)
    return source
  }

  decodeAudioData = vi.fn(async () => ({ decoded: true }))
  close = vi.fn(async () => {
    this.state = 'closed'
  })
  resume = vi.fn(async () => undefined)
}

const url = 'https://sounds.game-park.com/card-play.wav'
const other = 'https://sounds.game-park.com/shuffle.wav'

describe('AudioLoader', () => {
  beforeEach(() => {
    FakeAudioContext.instances = []
    vi.stubGlobal('window', { AudioContext: FakeAudioContext })
    vi.stubGlobal('Request', class { constructor(public url: string) {} })
    vi.stubGlobal('fetch', vi.fn(async (request: { url: string }) =>
      request.url === other ? { ok: false, status: 404 } : { ok: true, arrayBuffer: async () => new ArrayBuffer(8) }
    ))
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  const context = () => FakeAudioContext.instances[FakeAudioContext.instances.length - 1]

  it('mutes the sounds already played', async () => {
    const loader = new AudioLoader()
    await loader.load([url])
    loader.play({ sound: url, volume: 0.4 })
    loader.mute()
    expect(context().gains[0].gain.value).toBe(0)
  })

  it('plays muted a sound started after the mute', async () => {
    const loader = new AudioLoader()
    await loader.load([url])
    loader.mute()
    loader.play({ sound: url, volume: 0.4 })
    expect(context().gains[0].gain.value).toBe(0)
  })

  it('does not break mute and unmute when a sound without buffer was played', async () => {
    const loader = new AudioLoader()
    await loader.load([url, other])
    loader.play(other) // failed to load
    loader.play('https://sounds.game-park.com/not-loaded-yet.wav')
    loader.play({ sound: url, volume: 0.4 })
    expect(() => loader.mute()).not.toThrow()
    expect(context().gains[0].gain.value).toBe(0)
    expect(() => loader.unmute()).not.toThrow()
    expect(context().gains[0].gain.value).toBeCloseTo(0.4)
  })

  it('restores a volume of 0 as 0 on unmute', async () => {
    const loader = new AudioLoader()
    await loader.load([url])
    loader.play({ sound: url, volume: 0 })
    loader.mute()
    loader.unmute()
    expect(context().gains[0].gain.value).toBe(0)
  })

  it('keeps a volume change silent while muted', async () => {
    const loader = new AudioLoader()
    await loader.load([url])
    loader.play({ sound: url, volume: 0.4 })
    loader.mute()
    loader.volume(url, 0.8)
    expect(context().gains[0].gain.value).toBe(0)
    loader.unmute()
    expect(context().gains[0].gain.value).toBeCloseTo(0.8)
    expect(() => loader.volume(other, 1)).not.toThrow()
  })

  it('plays nothing once closed', async () => {
    const loader = new AudioLoader()
    await loader.load([url])
    loader.close()
    expect(context().close).toHaveBeenCalled()
    loader.play(url)
    expect(context().sources).toHaveLength(0)
  })

  it('plays again on a new context once reopened, with the buffers already decoded', async () => {
    const loader = new AudioLoader()
    await loader.load([url])
    loader.mute()
    loader.close()
    loader.reopen()
    expect(FakeAudioContext.instances).toHaveLength(2)
    loader.play(url)
    expect(context().sources).toHaveLength(1)
    expect(context().gains[0].gain.value).toBe(0)
  })
})
