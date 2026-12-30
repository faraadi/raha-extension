import type { SoundId } from './sound-catalog'

export type NoiseKind = 'white' | 'pink' | 'brown'

export interface VoiceHandle {
  dispose(): void
}

export type NoiseProvider = (kind: NoiseKind) => AudioBuffer

class VoiceScope {
  private nodes = new Set<AudioNode>()
  private sources = new Set<AudioScheduledSourceNode>()
  private transientNodes = new Set<AudioNode>()
  private timers = new Set<ReturnType<typeof setTimeout>>()
  disposed = false

  track<T extends AudioNode>(node: T): T {
    this.nodes.add(node)
    return node
  }

  persistentSource<T extends AudioScheduledSourceNode>(source: T): T {
    this.sources.add(source)
    return source
  }

  oneShot(source: AudioScheduledSourceNode, nodes: AudioNode[]): void {
    this.sources.add(source)
    for (const node of nodes) this.transientNodes.add(node)
    source.onended = () => {
      this.sources.delete(source)
      for (const node of nodes) {
        this.transientNodes.delete(node)
        try {
          node.disconnect()
        } catch {
          // Node was already disconnected during teardown.
        }
      }
    }
  }

  later(ms: number, callback: () => void): void {
    if (this.disposed) return
    const timer = setTimeout(
      () => {
        this.timers.delete(timer)
        if (!this.disposed) callback()
      },
      Math.max(0, ms),
    )
    this.timers.add(timer)
  }

  loop(minMs: number, maxMs: number, callback: () => void): void {
    const schedule = () => {
      const delay = minMs + Math.random() * Math.max(0, maxMs - minMs)
      this.later(delay, () => {
        if (this.disposed) return
        callback()
        schedule()
      })
    }
    schedule()
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    for (const timer of this.timers) clearTimeout(timer)
    this.timers.clear()
    for (const source of this.sources) {
      try {
        source.stop()
      } catch {
        // Already stopped sources throw on a second stop.
      }
    }
    this.sources.clear()
    for (const node of this.nodes) {
      try {
        node.disconnect()
      } catch {
        // Ignore disconnect errors while tearing down.
      }
    }
    for (const node of this.transientNodes) {
      try {
        node.disconnect()
      } catch {
        // Ignore disconnect errors while tearing down.
      }
    }
    this.nodes.clear()
    this.transientNodes.clear()
  }
}

function clampGain(value: number): number {
  return Math.max(0.0001, value)
}

function randomBetween(min: number, max: number): number {
  return min + Math.random() * Math.max(0, max - min)
}

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)] as T
}

interface NoiseBedSpec {
  noise: NoiseKind
  gain: number
  type?: BiquadFilterType
  frequency?: number
  q?: number
  rate?: number
  lfo?: { hz: number; target: 'gain' | 'frequency'; depth: number }
}

function addNoiseBed(
  ctx: AudioContext,
  scope: VoiceScope,
  out: AudioNode,
  noiseFor: NoiseProvider,
  spec: NoiseBedSpec,
): void {
  const now = ctx.currentTime
  const source = scope.persistentSource(ctx.createBufferSource())
  source.buffer = noiseFor(spec.noise)
  source.loop = true
  if (spec.rate) source.playbackRate.value = spec.rate

  let node: AudioNode = source
  let filter: BiquadFilterNode | null = null
  if (spec.type && spec.frequency) {
    filter = scope.track(ctx.createBiquadFilter())
    filter.type = spec.type
    filter.frequency.value = spec.frequency
    filter.Q.value = spec.q ?? 0.7
    node.connect(filter)
    node = filter
  }
  const gain = scope.track(ctx.createGain())
  gain.gain.value = spec.gain
  node.connect(gain)
  gain.connect(out)

  if (spec.lfo) {
    const osc = scope.persistentSource(ctx.createOscillator())
    osc.type = 'sine'
    osc.frequency.value = spec.lfo.hz
    const depth = scope.track(ctx.createGain())
    depth.gain.value = spec.lfo.depth
    osc.connect(depth)
    if (spec.lfo.target === 'gain') {
      depth.connect(gain.gain)
    } else if (filter) {
      depth.connect(filter.frequency)
    }
    osc.start(now)
  }
  source.start(now, Math.random() * 1.8)
}

function addDrone(
  ctx: AudioContext,
  scope: VoiceScope,
  out: AudioNode,
  spec: {
    type?: OscillatorType
    freq: number
    gain: number
    detune?: number
    lowpass?: number
    lfo?: { hz: number; depth: number; target: 'gain' | 'detune' }
  },
): void {
  const now = ctx.currentTime
  const osc = scope.persistentSource(ctx.createOscillator())
  osc.type = spec.type ?? 'sine'
  osc.frequency.value = spec.freq
  if (spec.detune) osc.detune.value = spec.detune

  const gain = scope.track(ctx.createGain())
  gain.gain.value = spec.gain

  let node: AudioNode = osc
  if (spec.lowpass) {
    const filter = scope.track(ctx.createBiquadFilter())
    filter.type = 'lowpass'
    filter.frequency.value = spec.lowpass
    filter.Q.value = 0.5
    node.connect(filter)
    node = filter
  }
  node.connect(gain)
  gain.connect(out)

  if (spec.lfo) {
    const lfo = scope.persistentSource(ctx.createOscillator())
    lfo.type = 'sine'
    lfo.frequency.value = spec.lfo.hz
    const depth = scope.track(ctx.createGain())
    depth.gain.value = spec.lfo.depth
    lfo.connect(depth)
    depth.connect(spec.lfo.target === 'gain' ? gain.gain : osc.detune)
    lfo.start(now)
  }
  osc.start(now)
}

interface ToneOptions {
  freq: number
  endFreq?: number
  duration: number
  gain: number
  type?: OscillatorType
  delay?: number
  attack?: number
}

function playTone(
  ctx: AudioContext,
  scope: VoiceScope,
  destinations: AudioNode | AudioNode[],
  options: ToneOptions,
): void {
  const t0 = ctx.currentTime + (options.delay ?? 0)
  const duration = Math.max(0.02, options.duration)
  const attack = Math.min(duration * 0.5, Math.max(0.005, options.attack ?? 0.012))
  const osc = ctx.createOscillator()
  osc.type = options.type ?? 'sine'
  osc.frequency.setValueAtTime(clampGain(options.freq), t0)
  if (options.endFreq) {
    osc.frequency.exponentialRampToValueAtTime(clampGain(options.endFreq), t0 + duration)
  }
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.exponentialRampToValueAtTime(clampGain(options.gain), t0 + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration)
  osc.connect(gain)
  const targets = Array.isArray(destinations) ? destinations : [destinations]
  for (const target of targets) gain.connect(target)
  osc.start(t0)
  osc.stop(t0 + duration + 0.05)
  scope.oneShot(osc, [osc, gain])
}

function playNoiseBurst(
  ctx: AudioContext,
  scope: VoiceScope,
  out: AudioNode,
  noiseFor: NoiseProvider,
  options: {
    noise?: NoiseKind
    filterType?: BiquadFilterType
    frequency: number
    q?: number
    duration: number
    gain: number
    delay?: number
    swell?: boolean
  },
): void {
  const t0 = ctx.currentTime + (options.delay ?? 0)
  const duration = Math.max(0.02, options.duration)
  const source = ctx.createBufferSource()
  source.buffer = noiseFor(options.noise ?? 'white')
  const filter = ctx.createBiquadFilter()
  filter.type = options.filterType ?? 'bandpass'
  filter.frequency.value = options.frequency
  filter.Q.value = options.q ?? 1
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, t0)
  if (options.swell) {
    gain.gain.exponentialRampToValueAtTime(clampGain(options.gain), t0 + duration * 0.35)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration)
  } else {
    gain.gain.exponentialRampToValueAtTime(
      clampGain(options.gain),
      t0 + Math.min(0.02, duration * 0.3),
    )
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration)
  }
  source.connect(filter)
  filter.connect(gain)
  gain.connect(out)
  const offset = Math.random() * 2
  source.start(t0, offset, duration + 0.05)
  source.stop(t0 + duration + 0.05)
  scope.oneShot(source, [source, filter, gain])
}

function addEcho(
  ctx: AudioContext,
  scope: VoiceScope,
  out: AudioNode,
  options: { time: number; feedback: number; tone: number; wet: number },
): GainNode {
  const input = scope.track(ctx.createGain())
  const delay = scope.track(ctx.createDelay(2))
  delay.delayTime.value = options.time
  const feedback = scope.track(ctx.createGain())
  feedback.gain.value = options.feedback
  const tone = scope.track(ctx.createBiquadFilter())
  tone.type = 'lowpass'
  tone.frequency.value = options.tone
  const wet = scope.track(ctx.createGain())
  wet.gain.value = options.wet
  input.connect(out)
  input.connect(delay)
  delay.connect(tone)
  tone.connect(feedback)
  feedback.connect(delay)
  tone.connect(wet)
  wet.connect(out)
  return input
}

function birdChirp(
  ctx: AudioContext,
  scope: VoiceScope,
  out: AudioNode,
  base: number,
  gain: number,
  delay = 0,
): void {
  const up = Math.random() > 0.45
  playTone(ctx, scope, out, {
    type: pick(['sine', 'triangle'] as const),
    freq: base,
    endFreq: up ? base * randomBetween(1.15, 1.45) : base * randomBetween(0.72, 0.9),
    duration: randomBetween(0.06, 0.15),
    gain,
    delay,
    attack: 0.015,
  })
}

function birdPhrase(ctx: AudioContext, scope: VoiceScope, out: AudioNode, loudness = 1): void {
  const base = randomBetween(1900, 3900)
  const notes = Math.floor(randomBetween(2, 5.99))
  for (let i = 0; i < notes; i += 1) {
    birdChirp(
      ctx,
      scope,
      out,
      base * randomBetween(0.94, 1.08),
      randomBetween(0.045, 0.09) * loudness,
      i * randomBetween(0.09, 0.16),
    )
  }
}

function fireCrackle(
  ctx: AudioContext,
  scope: VoiceScope,
  out: AudioNode,
  noiseFor: NoiseProvider,
): void {
  playNoiseBurst(ctx, scope, out, noiseFor, {
    noise: 'white',
    filterType: 'bandpass',
    frequency: randomBetween(1600, 5200),
    q: 1.8,
    duration: randomBetween(0.012, 0.045),
    gain: randomBetween(0.035, 0.11),
  })
}

function coffeeClink(ctx: AudioContext, scope: VoiceScope, out: AudioNode): void {
  const base = randomBetween(1500, 2900)
  playTone(ctx, scope, out, {
    freq: base,
    duration: randomBetween(0.25, 0.5),
    gain: randomBetween(0.024, 0.044),
    attack: 0.004,
  })
  playTone(ctx, scope, out, {
    freq: base * 2.41,
    duration: randomBetween(0.12, 0.22),
    gain: randomBetween(0.01, 0.02),
    attack: 0.004,
  })
}

function thunder(
  ctx: AudioContext,
  scope: VoiceScope,
  out: AudioNode,
  noiseFor: NoiseProvider,
  strength: number,
): void {
  const duration = randomBetween(3.2, 5.5)
  playNoiseBurst(ctx, scope, out, noiseFor, {
    noise: 'brown',
    filterType: 'lowpass',
    frequency: randomBetween(85, 145),
    q: 0.6,
    duration,
    gain: strength,
    swell: true,
  })
  playNoiseBurst(ctx, scope, out, noiseFor, {
    noise: 'brown',
    filterType: 'bandpass',
    frequency: randomBetween(180, 320),
    q: 0.9,
    duration: duration * 0.55,
    gain: strength * 0.32,
    delay: 0.08,
    swell: true,
  })
}

function typingBurst(
  ctx: AudioContext,
  scope: VoiceScope,
  out: AudioNode,
  noiseFor: NoiseProvider,
  scale = 1,
): void {
  const keys = Math.floor(randomBetween(4, 10.99))
  let cursor = 0
  for (let i = 0; i < keys; i += 1) {
    const isSpace = i > 0 && Math.random() < 0.16
    const delay = cursor
    cursor += randomBetween(0.09, 0.2)
    if (isSpace) {
      playNoiseBurst(ctx, scope, out, noiseFor, {
        noise: 'white',
        filterType: 'bandpass',
        frequency: randomBetween(300, 480),
        q: 1.1,
        duration: 0.05,
        gain: 0.075 * scale,
        delay,
      })
    } else {
      playNoiseBurst(ctx, scope, out, noiseFor, {
        noise: 'white',
        filterType: 'bandpass',
        frequency: randomBetween(1300, 2900),
        q: 2.2,
        duration: randomBetween(0.018, 0.036),
        gain: randomBetween(0.04, 0.085) * scale,
        delay,
      })
      playTone(ctx, scope, out, {
        type: 'triangle',
        freq: randomBetween(160, 280),
        duration: 0.03,
        gain: 0.02 * scale,
        delay,
      })
    }
  }
}

function pianoNote(
  ctx: AudioContext,
  scope: VoiceScope,
  out: AudioNode,
  freq: number,
  velocity: number,
  duration: number,
  delay = 0,
): void {
  playTone(ctx, scope, out, { type: 'sine', freq, duration, gain: velocity, delay, attack: 0.018 })
  playTone(ctx, scope, out, {
    type: 'triangle',
    freq: freq * 2,
    duration: duration * 0.7,
    gain: velocity * 0.3,
    delay,
    attack: 0.014,
  })
  playTone(ctx, scope, out, {
    type: 'sine',
    freq: freq * 3,
    duration: duration * 0.42,
    gain: velocity * 0.1,
    delay,
    attack: 0.01,
  })
}

const PENTATONIC = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25] as const

export function createSynthVoice(
  ctx: AudioContext,
  id: SoundId,
  destination: AudioNode,
  noiseFor: NoiseProvider,
): VoiceHandle {
  const scope = new VoiceScope()
  const out = scope.track(ctx.createGain())
  out.gain.value = 1
  out.connect(destination)

  switch (id) {
    case 'rain': {
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'pink',
        type: 'bandpass',
        frequency: 1450,
        q: 0.45,
        gain: 0.26,
        lfo: { hz: 0.13, target: 'gain', depth: 0.05 },
      })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'white',
        type: 'highpass',
        frequency: 900,
        gain: 0.06,
      })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'brown',
        type: 'lowpass',
        frequency: 280,
        gain: 0.07,
      })
      scope.loop(140, 420, () => {
        playNoiseBurst(ctx, scope, out, noiseFor, {
          noise: 'white',
          filterType: 'bandpass',
          frequency: randomBetween(1900, 4200),
          q: 2.4,
          duration: randomBetween(0.035, 0.08),
          gain: randomBetween(0.035, 0.075),
        })
      })
      break
    }
    case 'heavy-rain': {
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'white',
        type: 'lowpass',
        frequency: 3600,
        gain: 0.17,
      })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'pink',
        type: 'bandpass',
        frequency: 950,
        q: 0.3,
        gain: 0.31,
        lfo: { hz: 0.09, target: 'gain', depth: 0.07 },
      })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'brown',
        type: 'lowpass',
        frequency: 190,
        gain: 0.17,
      })
      scope.loop(70, 220, () => {
        playNoiseBurst(ctx, scope, out, noiseFor, {
          noise: 'white',
          filterType: 'bandpass',
          frequency: randomBetween(1200, 3200),
          q: 1.8,
          duration: randomBetween(0.03, 0.07),
          gain: randomBetween(0.05, 0.1),
        })
      })
      break
    }
    case 'thunderstorm': {
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'white',
        type: 'lowpass',
        frequency: 3100,
        gain: 0.13,
      })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'pink',
        type: 'bandpass',
        frequency: 1050,
        q: 0.35,
        gain: 0.24,
        lfo: { hz: 0.11, target: 'gain', depth: 0.05 },
      })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'brown',
        type: 'lowpass',
        frequency: 200,
        gain: 0.15,
      })
      scope.loop(90, 270, () => {
        playNoiseBurst(ctx, scope, out, noiseFor, {
          noise: 'white',
          filterType: 'bandpass',
          frequency: randomBetween(1300, 3200),
          q: 1.8,
          duration: randomBetween(0.03, 0.07),
          gain: randomBetween(0.035, 0.075),
        })
      })
      scope.loop(9000, 17000, () => {
        thunder(ctx, scope, out, noiseFor, randomBetween(0.25, 0.5))
      })
      break
    }
    case 'forest': {
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'pink',
        type: 'bandpass',
        frequency: 520,
        q: 0.5,
        gain: 0.12,
        lfo: { hz: 0.05, target: 'gain', depth: 0.04 },
      })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'white',
        type: 'highpass',
        frequency: 3600,
        gain: 0.03,
        lfo: { hz: 0.17, target: 'gain', depth: 0.018 },
      })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'brown',
        type: 'lowpass',
        frequency: 240,
        gain: 0.06,
      })
      scope.loop(1900, 4600, () => birdPhrase(ctx, scope, out, 0.75))
      break
    }
    case 'birds': {
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'pink',
        type: 'lowpass',
        frequency: 1200,
        gain: 0.045,
      })
      scope.loop(750, 2200, () => birdPhrase(ctx, scope, out, 1))
      break
    }
    case 'ocean': {
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'brown',
        type: 'lowpass',
        frequency: 460,
        q: 0.7,
        gain: 0.29,
        lfo: { hz: 0.09, target: 'gain', depth: 0.2 },
      })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'pink',
        type: 'bandpass',
        frequency: 900,
        q: 0.5,
        gain: 0.12,
        lfo: { hz: 0.09, target: 'gain', depth: 0.08 },
      })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'white',
        type: 'bandpass',
        frequency: 2500,
        q: 0.4,
        gain: 0.035,
        lfo: { hz: 0.09, target: 'gain', depth: 0.025 },
      })
      break
    }
    case 'river': {
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'pink',
        type: 'bandpass',
        frequency: 1200,
        q: 0.6,
        gain: 0.22,
        lfo: { hz: 0.35, target: 'gain', depth: 0.04 },
      })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'white',
        type: 'highpass',
        frequency: 1500,
        gain: 0.065,
      })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'brown',
        type: 'lowpass',
        frequency: 250,
        gain: 0.08,
      })
      scope.loop(90, 320, () => {
        const freq = randomBetween(520, 1400)
        playTone(ctx, scope, out, {
          freq,
          endFreq: freq * 1.28,
          duration: randomBetween(0.05, 0.12),
          gain: randomBetween(0.022, 0.045),
          attack: 0.012,
        })
      })
      break
    }
    case 'wind': {
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'pink',
        type: 'bandpass',
        frequency: 430,
        q: 0.8,
        gain: 0.17,
        lfo: { hz: 0.07, target: 'frequency', depth: 160 },
      })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'pink',
        type: 'bandpass',
        frequency: 430,
        q: 0.8,
        gain: 0.16,
        lfo: { hz: 0.07, target: 'gain', depth: 0.09 },
      })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'white',
        type: 'bandpass',
        frequency: 950,
        q: 4,
        gain: 0.045,
        lfo: { hz: 0.11, target: 'frequency', depth: 250 },
      })
      break
    }
    case 'fireplace': {
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'brown',
        type: 'lowpass',
        frequency: 270,
        q: 0.7,
        gain: 0.26,
        lfo: { hz: 0.18, target: 'gain', depth: 0.05 },
      })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'white',
        type: 'highpass',
        frequency: 1200,
        gain: 0.018,
      })
      scope.loop(45, 190, () => fireCrackle(ctx, scope, out, noiseFor))
      scope.loop(1300, 3400, () => {
        playNoiseBurst(ctx, scope, out, noiseFor, {
          noise: 'white',
          filterType: 'bandpass',
          frequency: randomBetween(700, 1600),
          q: 1.1,
          duration: randomBetween(0.05, 0.11),
          gain: randomBetween(0.08, 0.16),
        })
      })
      break
    }
    case 'coffee-shop': {
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'brown',
        type: 'lowpass',
        frequency: 430,
        gain: 0.13,
        lfo: { hz: 0.12, target: 'gain', depth: 0.035 },
      })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'pink',
        type: 'bandpass',
        frequency: 650,
        q: 0.9,
        gain: 0.07,
        lfo: { hz: 0.08, target: 'gain', depth: 0.025 },
      })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'pink',
        type: 'bandpass',
        frequency: 980,
        q: 1.2,
        gain: 0.05,
        lfo: { hz: 0.15, target: 'gain', depth: 0.02 },
      })
      scope.loop(3600, 9200, () => coffeeClink(ctx, scope, out))
      scope.loop(12000, 22000, () => {
        playNoiseBurst(ctx, scope, out, noiseFor, {
          noise: 'white',
          filterType: 'highpass',
          frequency: 2400,
          duration: 1.5,
          gain: 0.04,
          swell: true,
        })
      })
      scope.loop(6500, 14000, () => {
        playNoiseBurst(ctx, scope, out, noiseFor, {
          noise: 'brown',
          filterType: 'bandpass',
          frequency: randomBetween(260, 420),
          q: 1,
          duration: 0.13,
          gain: randomBetween(0.035, 0.06),
        })
      })
      break
    }
    case 'rainy-window': {
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'pink',
        type: 'bandpass',
        frequency: 1700,
        q: 0.4,
        gain: 0.17,
        lfo: { hz: 0.1, target: 'gain', depth: 0.04 },
      })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'white',
        type: 'highpass',
        frequency: 1300,
        gain: 0.045,
      })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'brown',
        type: 'lowpass',
        frequency: 220,
        gain: 0.12,
      })
      scope.loop(170, 700, () => {
        const freq = randomBetween(760, 1600)
        playTone(ctx, scope, out, {
          freq,
          endFreq: freq * 0.82,
          duration: randomBetween(0.025, 0.06),
          gain: randomBetween(0.018, 0.045),
          attack: 0.005,
        })
      })
      scope.loop(2200, 5200, () => {
        playNoiseBurst(ctx, scope, out, noiseFor, {
          noise: 'white',
          filterType: 'bandpass',
          frequency: randomBetween(700, 1500),
          q: 2.5,
          duration: 0.05,
          gain: randomBetween(0.025, 0.05),
        })
      })
      break
    }
    case 'cozy-cabin': {
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'brown',
        type: 'lowpass',
        frequency: 260,
        q: 0.7,
        gain: 0.23,
        lfo: { hz: 0.16, target: 'gain', depth: 0.045 },
      })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'pink',
        type: 'bandpass',
        frequency: 310,
        q: 0.8,
        gain: 0.1,
        lfo: { hz: 0.06, target: 'gain', depth: 0.045 },
      })
      scope.loop(55, 210, () => fireCrackle(ctx, scope, out, noiseFor))
      scope.loop(9000, 18000, () => {
        const freq = randomBetween(115, 150)
        playTone(ctx, scope, out, {
          type: 'triangle',
          freq,
          endFreq: freq * 0.78,
          duration: 0.5,
          gain: 0.022,
          attack: 0.12,
        })
      })
      break
    }
    case 'library': {
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'brown',
        type: 'lowpass',
        frequency: 190,
        gain: 0.1,
      })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'pink',
        type: 'lowpass',
        frequency: 520,
        gain: 0.024,
      })
      scope.loop(5200, 11000, () => {
        playNoiseBurst(ctx, scope, out, noiseFor, {
          noise: 'white',
          filterType: 'bandpass',
          frequency: randomBetween(1100, 1900),
          q: 0.7,
          duration: randomBetween(0.35, 0.55),
          gain: 0.032,
          swell: true,
        })
      })
      scope.loop(9000, 21000, () => {
        playTone(ctx, scope, out, {
          type: 'sine',
          freq: randomBetween(95, 130),
          endFreq: 70,
          duration: 0.18,
          gain: 0.018,
          attack: 0.03,
        })
      })
      break
    }
    case 'night': {
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'pink',
        type: 'bandpass',
        frequency: 390,
        q: 0.6,
        gain: 0.1,
        lfo: { hz: 0.05, target: 'gain', depth: 0.04 },
      })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'brown',
        type: 'lowpass',
        frequency: 200,
        gain: 0.08,
      })
      scope.loop(950, 2400, () => {
        const freq = randomBetween(3800, 4600)
        const pulses = Math.floor(randomBetween(3, 5.99))
        for (let i = 0; i < pulses; i += 1) {
          playTone(ctx, scope, out, {
            freq,
            duration: 0.026,
            gain: 0.016,
            delay: i * 0.05,
            attack: 0.006,
          })
        }
      })
      scope.loop(16000, 32000, () => {
        const base = randomBetween(330, 380)
        playTone(ctx, scope, out, {
          freq: base,
          endFreq: base * 0.92,
          duration: 0.32,
          gain: 0.024,
          delay: 0,
          attack: 0.05,
        })
        playTone(ctx, scope, out, {
          freq: base,
          endFreq: base * 0.92,
          duration: 0.32,
          gain: 0.022,
          delay: 0.46,
          attack: 0.05,
        })
      })
      break
    }
    case 'deep-ambient': {
      addDrone(ctx, scope, out, {
        type: 'sine',
        freq: 65.41,
        gain: 0.075,
        lowpass: 180,
        lfo: { hz: 0.05, depth: 0.025, target: 'gain' },
      })
      addDrone(ctx, scope, out, {
        type: 'triangle',
        freq: 98,
        gain: 0.045,
        detune: 4,
        lowpass: 240,
        lfo: { hz: 0.07, depth: 0.018, target: 'gain' },
      })
      addDrone(ctx, scope, out, {
        type: 'sine',
        freq: 130.81,
        gain: 0.035,
        detune: -5,
        lowpass: 300,
      })
      addDrone(ctx, scope, out, {
        type: 'sine',
        freq: 164.81,
        gain: 0.022,
        detune: 6,
        lowpass: 360,
        lfo: { hz: 0.04, depth: 0.012, target: 'gain' },
      })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'pink',
        type: 'lowpass',
        frequency: 620,
        gain: 0.04,
        lfo: { hz: 0.04, target: 'gain', depth: 0.02 },
      })
      scope.loop(6500, 12000, () => {
        playTone(ctx, scope, out, {
          freq: pick([523.25, 659.25, 783.99]),
          duration: 2.8,
          gain: 0.02,
          attack: 0.06,
        })
      })
      break
    }
    case 'space': {
      addDrone(ctx, scope, out, {
        type: 'sine',
        freq: 55,
        gain: 0.08,
        lowpass: 180,
        lfo: { hz: 0.03, depth: 0.03, target: 'gain' },
      })
      addDrone(ctx, scope, out, {
        type: 'triangle',
        freq: 82.41,
        gain: 0.035,
        detune: 5,
        lowpass: 220,
      })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'pink',
        type: 'bandpass',
        frequency: 620,
        q: 1.3,
        gain: 0.12,
        lfo: { hz: 0.03, target: 'frequency', depth: 380 },
      })
      scope.loop(2600, 6200, () => {
        playTone(ctx, scope, out, {
          freq: randomBetween(1250, 2400),
          duration: 1.3,
          gain: 0.018,
          attack: 0.05,
        })
      })
      break
    }
    case 'brown-noise': {
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'brown',
        type: 'lowpass',
        frequency: 7000,
        gain: 0.55,
      })
      break
    }
    case 'white-noise': {
      addNoiseBed(ctx, scope, out, noiseFor, { noise: 'white', gain: 0.17 })
      break
    }
    case 'pink-noise': {
      addNoiseBed(ctx, scope, out, noiseFor, { noise: 'pink', gain: 0.33 })
      break
    }
    case 'soft-piano': {
      const echo = addEcho(ctx, scope, out, { time: 0.37, feedback: 0.26, tone: 2100, wet: 0.35 })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'pink',
        type: 'lowpass',
        frequency: 480,
        gain: 0.02,
      })
      scope.loop(1500, 3600, () => {
        const freq = pick(PENTATONIC)
        const velocity = randomBetween(0.045, 0.08)
        pianoNote(ctx, scope, echo, freq, velocity, randomBetween(2.4, 3.8))
        if (Math.random() < 0.28) {
          pianoNote(ctx, scope, echo, freq * 1.5, velocity * 0.55, randomBetween(2, 3), 0.28)
        }
      })
      break
    }
    case 'minimal-ambient': {
      addDrone(ctx, scope, out, {
        type: 'sine',
        freq: 130.81,
        gain: 0.03,
        lowpass: 260,
        lfo: { hz: 0.05, depth: 0.03, target: 'gain' },
      })
      addDrone(ctx, scope, out, {
        type: 'triangle',
        freq: 196,
        gain: 0.025,
        lowpass: 420,
        detune: -4,
        lfo: { hz: 0.04, depth: 0.015, target: 'gain' },
      })
      addDrone(ctx, scope, out, {
        type: 'sine',
        freq: 329.63,
        gain: 0.015,
        lowpass: 500,
        detune: 5,
      })
      const echo = addEcho(ctx, scope, out, { time: 0.52, feedback: 0.3, tone: 1800, wet: 0.4 })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'pink',
        type: 'lowpass',
        frequency: 560,
        gain: 0.028,
        lfo: { hz: 0.035, target: 'gain', depth: 0.012 },
      })
      scope.loop(2300, 4800, () => {
        playTone(ctx, scope, echo, {
          freq: pick(PENTATONIC),
          duration: 2.2,
          gain: randomBetween(0.02, 0.035),
          attack: 0.05,
        })
      })
      break
    }
    case 'study-room': {
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'brown',
        type: 'lowpass',
        frequency: 200,
        gain: 0.1,
      })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'pink',
        type: 'lowpass',
        frequency: 700,
        gain: 0.024,
      })
      let tick = 0
      scope.loop(980, 1020, () => {
        tick += 1
        playNoiseBurst(ctx, scope, out, noiseFor, {
          noise: 'white',
          filterType: 'bandpass',
          frequency: tick % 2 === 0 ? 2100 : 1750,
          q: 3.2,
          duration: 0.018,
          gain: 0.022,
        })
      })
      scope.loop(7200, 14000, () => {
        playNoiseBurst(ctx, scope, out, noiseFor, {
          noise: 'white',
          filterType: 'bandpass',
          frequency: randomBetween(1100, 1800),
          q: 0.7,
          duration: 0.42,
          gain: 0.028,
          swell: true,
        })
      })
      break
    }
    case 'keyboard': {
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'brown',
        type: 'lowpass',
        frequency: 210,
        gain: 0.07,
      })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'pink',
        type: 'lowpass',
        frequency: 700,
        gain: 0.018,
      })
      scope.loop(1500, 5200, () => typingBurst(ctx, scope, out, noiseFor, 1))
      break
    }
    case 'cafe-background': {
      addDrone(ctx, scope, out, {
        type: 'sine',
        freq: 110,
        gain: 0.03,
        lowpass: 300,
        lfo: { hz: 0.06, depth: 0.015, target: 'gain' },
      })
      addDrone(ctx, scope, out, {
        type: 'triangle',
        freq: 164.81,
        gain: 0.022,
        lowpass: 500,
        detune: 4,
      })
      addDrone(ctx, scope, out, { type: 'sine', freq: 196, gain: 0.017, lowpass: 520, detune: -4 })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'brown',
        type: 'lowpass',
        frequency: 450,
        gain: 0.11,
        lfo: { hz: 0.1, target: 'gain', depth: 0.03 },
      })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'pink',
        type: 'bandpass',
        frequency: 720,
        q: 0.9,
        gain: 0.06,
        lfo: { hz: 0.13, target: 'gain', depth: 0.02 },
      })
      scope.loop(4200, 10500, () => coffeeClink(ctx, scope, out))
      scope.loop(14000, 25000, () => {
        playNoiseBurst(ctx, scope, out, noiseFor, {
          noise: 'white',
          filterType: 'highpass',
          frequency: 2400,
          duration: 1.4,
          gain: 0.032,
          swell: true,
        })
      })
      break
    }
    case 'quiet-office': {
      addDrone(ctx, scope, out, { type: 'sine', freq: 60, gain: 0.032, lowpass: 140 })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'brown',
        type: 'lowpass',
        frequency: 180,
        gain: 0.12,
      })
      addNoiseBed(ctx, scope, out, noiseFor, {
        noise: 'white',
        type: 'highpass',
        frequency: 1100,
        gain: 0.011,
      })
      scope.loop(4200, 12000, () => typingBurst(ctx, scope, out, noiseFor, 0.36))
      scope.loop(16000, 32000, () => {
        playTone(ctx, scope, out, {
          type: 'triangle',
          freq: randomBetween(130, 160),
          endFreq: 118,
          duration: 0.28,
          gain: 0.011,
          attack: 0.09,
        })
      })
      break
    }
    case 'lofi-ambient': {
      addDrone(ctx, scope, out, {
        type: 'sine',
        freq: 130.81,
        gain: 0.036,
        lowpass: 260,
        lfo: { hz: 0.05, depth: 0.018, target: 'gain' },
      })
      addDrone(ctx, scope, out, {
        type: 'triangle',
        freq: 164.81,
        gain: 0.03,
        lowpass: 520,
        detune: 5,
        lfo: { hz: 0.5, depth: 5, target: 'detune' },
      })
      addDrone(ctx, scope, out, {
        type: 'triangle',
        freq: 196,
        gain: 0.028,
        lowpass: 560,
        detune: -5,
        lfo: { hz: 0.42, depth: 4, target: 'detune' },
      })
      addDrone(ctx, scope, out, {
        type: 'sine',
        freq: 246.94,
        gain: 0.024,
        lowpass: 620,
        detune: 3,
        lfo: { hz: 0.07, depth: 0.012, target: 'gain' },
      })
      scope.loop(60, 260, () => {
        playNoiseBurst(ctx, scope, out, noiseFor, {
          noise: 'white',
          filterType: 'highpass',
          frequency: 1800,
          duration: randomBetween(0.01, 0.035),
          gain: randomBetween(0.012, 0.03),
        })
      })
      scope.loop(900, 2400, () => {
        playNoiseBurst(ctx, scope, out, noiseFor, {
          noise: 'white',
          filterType: 'bandpass',
          frequency: randomBetween(1500, 3000),
          q: 1.5,
          duration: 0.02,
          gain: randomBetween(0.03, 0.055),
        })
      })
      break
    }
  }

  return {
    dispose: () => scope.dispose(),
  }
}
