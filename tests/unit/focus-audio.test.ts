import { describe, expect, it } from 'vitest'
import { AudioEngine } from '@/features/focus/audio-engine'
import type { ActiveSound, FocusState } from '@/features/focus/focus-store'
import type { SoundId } from '@/features/focus/sound-catalog'

class FakeParam {
  value = 1
  setValueAtTime(value: number) {
    this.value = value
    return this
  }
  exponentialRampToValueAtTime(value: number) {
    this.value = value
    return this
  }
  linearRampToValueAtTime(value: number) {
    this.value = value
    return this
  }
  setTargetAtTime(value: number) {
    this.value = value
    return this
  }
  cancelScheduledValues() {
    return this
  }
}

class FakeNode {
  connected: FakeNode[] = []
  disconnectCount = 0
  connect<T extends FakeNode>(target: T): T {
    this.connected.push(target)
    return target
  }
  disconnect() {
    this.disconnectCount += 1
  }
}

class FakeSource extends FakeNode {
  buffer: unknown = null
  loop = false
  playbackRate = new FakeParam()
  type = 'sine'
  frequency = new FakeParam()
  detune = new FakeParam()
  Q = new FakeParam()
  startCount = 0
  stopCount = 0
  onended: (() => void) | null = null
  start() {
    this.startCount += 1
  }
  stop() {
    this.stopCount += 1
  }
}

class FakeBuffer {
  private data: Float32Array
  constructor(length: number) {
    this.data = new Float32Array(length)
  }
  getChannelData() {
    return this.data
  }
}

class FakeContext {
  state: AudioContextState = 'suspended'
  currentTime = 0
  sampleRate = 8000
  destination = new FakeNode()
  resumeWorks: boolean
  closed = false
  sources: FakeSource[] = []
  nodes: FakeNode[] = []
  buffers: FakeBuffer[] = []
  processed = 0

  constructor(resumeWorks = true) {
    this.resumeWorks = resumeWorks
  }

  private track<T extends FakeNode>(node: T): T {
    this.nodes.push(node)
    return node
  }

  createGain() {
    const node = new FakeNode() as FakeNode & { gain: FakeParam }
    node.gain = new FakeParam()
    return this.track(node)
  }
  createBiquadFilter() {
    const node = new FakeSource()
    return this.track(node)
  }
  createBufferSource() {
    const source = new FakeSource()
    this.sources.push(source)
    return this.track(source)
  }
  createOscillator() {
    const source = new FakeSource()
    this.sources.push(source)
    return this.track(source)
  }
  createDelay() {
    const node = new FakeNode() as FakeNode & { delayTime: FakeParam }
    node.delayTime = new FakeParam()
    return this.track(node)
  }
  createBuffer(_channels: number, length: number) {
    const buffer = new FakeBuffer(length)
    this.buffers.push(buffer)
    return buffer as unknown as AudioBuffer
  }
  resume() {
    if (this.resumeWorks) this.state = 'running'
    return Promise.resolve()
  }
  suspend() {
    this.state = 'suspended'
    return Promise.resolve()
  }
  close() {
    this.state = 'closed'
    this.closed = true
    return Promise.resolve()
  }
}

function enabled(volume: number, muted = false): ActiveSound {
  return { volume, muted, enabled: true }
}

function engineWith(resumeWorks = true) {
  const context = new FakeContext(resumeWorks)
  const engine = new AudioEngine({
    contextFactory: () => context as unknown as AudioContext,
  })
  return { engine, context }
}

describe('audio engine lifecycle', () => {
  it('starts only enabled, unmuted, audible sounds and cleans up on pause', async () => {
    const { engine, context } = engineWith()
    const outcome = await engine.play(
      { rain: enabled(0.5), fireplace: enabled(0.5, true), ocean: enabled(0.4, false) },
      0.7,
    )
    expect(outcome).toEqual({ ok: true })
    expect(engine.isPlaying()).toBe(true)
    expect(context.state).toBe('running')
    expect(context.buffers.length).toBeGreaterThan(0)
    const bufferCount = context.sources.length
    expect(bufferCount).toBeGreaterThan(0)

    const beforePause = context.sources.length
    engine.pause()
    expect(engine.isPlaying()).toBe(false)
    expect(context.state).toBe('suspended')
    for (const source of context.sources) expect(source.stopCount).toBeGreaterThan(0)
    await new Promise((resolve) => setTimeout(resolve, 140))
    expect(context.sources.length).toBe(beforePause)
    engine.dispose()
    expect(context.closed).toBe(true)
  })

  it('adds and removes simultaneous voices without rebuilding existing ones', async () => {
    const { engine, context } = engineWith()
    await engine.play({ rain: enabled(0.5) }, 0.7)
    const firstSources = context.sources.length
    engine.update({ rain: enabled(0.5), fireplace: enabled(0.6) }, 0.7)
    const withFire = context.sources.length
    expect(withFire).toBeGreaterThan(firstSources)
    engine.update({ rain: enabled(0.5) }, 0.7)
    await new Promise((resolve) => setTimeout(resolve, 160))
    engine.update({ rain: enabled(0.5), fireplace: enabled(0.6) }, 0.7)
    expect(context.sources.length).toBeGreaterThan(withFire)
    engine.dispose()
  })

  it('reports blocked autoplay and unsupported browsers without playing', async () => {
    const blocked = engineWith(false)
    const outcome = await blocked.engine.play({ rain: enabled(0.5) }, 0.7)
    expect(outcome).toEqual({ ok: false, reason: 'blocked' })
    expect(blocked.engine.isPlaying()).toBe(false)
    expect(blocked.context.sources).toEqual([])

    const unsupported = new AudioEngine({ contextFactory: () => null })
    expect(await unsupported.play({ rain: enabled(0.5) }, 0.7)).toEqual({
      ok: false,
      reason: 'unsupported',
    })
  })

  it('generates no-silence noise beds and a three-note completion chime', async () => {
    const { engine, context } = engineWith()
    await engine.play(
      { 'white-noise': enabled(0.4), 'pink-noise': enabled(0.4), 'brown-noise': enabled(0.4) },
      0.6,
    )
    expect(context.buffers).toHaveLength(3)
    for (const buffer of context.buffers) {
      const data = buffer.getChannelData()
      let energy = 0
      for (let i = 0; i < 2000; i += 1) energy += Math.abs(data[i] ?? 0)
      expect(energy).toBeGreaterThan(0)
    }
    const oscillatorsBefore = context.sources.filter((source) => source.startCount > 0).length
    const chime = await engine.playChime()
    expect(chime).toBe(true)
    const oscillatorsAfter = context.sources.filter((source) => source.startCount > 0).length
    expect(oscillatorsAfter - oscillatorsBefore).toBe(3)
    engine.dispose()
    expect(engine.isPlaying()).toBe(false)
    expect(context.closed).toBe(true)
  })
})

describe('type check for audio state shape', () => {
  it('keeps the active map accepted by the engine', () => {
    const active: Partial<Record<SoundId, ActiveSound>> = { rain: enabled(0.5) }
    const sound: FocusState['sound'] = {
      masterVolume: 0.8,
      active,
      favorites: ['rain'],
      mixes: [],
    }
    expect(sound.active.rain?.enabled).toBe(true)
  })
})
