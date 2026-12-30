import { type ActiveSound, DEFAULT_MASTER_VOLUME, playingSoundIds } from './focus-store'
import type { SoundId } from './sound-catalog'
import { createSynthVoice, type NoiseKind } from './synth-voices'

export type AudioFailureReason = 'unsupported' | 'blocked' | 'error'

export interface PlayOutcome {
  ok: boolean
  reason?: AudioFailureReason
}

interface VoiceEntry {
  gain: GainNode
  dispose: () => void
}

interface PendingStop {
  timer: ReturnType<typeof setTimeout>
  gain: GainNode
  dispose: () => void
}

export interface AudioEngineOptions {
  contextFactory?: () => AudioContext | null
}

function defaultContextFactory(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const scope = window as Window & { webkitAudioContext?: typeof AudioContext }
  const Ctor = typeof AudioContext !== 'undefined' ? AudioContext : scope.webkitAudioContext
  if (!Ctor) return null
  try {
    return new Ctor()
  } catch {
    return null
  }
}

export class AudioEngine {
  private readonly contextFactory: () => AudioContext | null
  private readonly hasCustomFactory: boolean
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private voices = new Map<SoundId, VoiceEntry>()
  private pendingStops = new Set<PendingStop>()
  private buffers = new Map<NoiseKind, AudioBuffer>()
  private active: Partial<Record<SoundId, ActiveSound>> = {}
  private masterVolume = DEFAULT_MASTER_VOLUME
  private playing = false
  private chimes = new Set<AudioScheduledSourceNode>()

  constructor(options: AudioEngineOptions = {}) {
    this.hasCustomFactory = options.contextFactory !== undefined
    this.contextFactory = options.contextFactory ?? defaultContextFactory
  }

  isSupported(): boolean {
    if (this.ctx) return true
    if (this.hasCustomFactory) return true
    if (typeof window === 'undefined') return false
    const scope = window as Window & { webkitAudioContext?: typeof AudioContext }
    return typeof AudioContext !== 'undefined' || scope.webkitAudioContext !== undefined
  }

  isPlaying(): boolean {
    return this.playing
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx && this.ctx.state !== 'closed') return this.ctx
    const ctx = this.contextFactory()
    if (!ctx) return null
    this.ctx = ctx
    this.master = ctx.createGain()
    this.master.gain.value = this.masterVolume
    this.master.connect(ctx.destination)
    return ctx
  }

  private rampMaster(): void {
    if (!this.ctx || !this.master) return
    const now = this.ctx.currentTime
    this.master.gain.cancelScheduledValues(now)
    this.master.gain.setTargetAtTime(Math.max(0, Math.min(1, this.masterVolume)), now, 0.04)
  }

  private noiseBuffer(kind: NoiseKind): AudioBuffer {
    const cached = this.buffers.get(kind)
    if (cached) return cached
    const ctx = this.ensureContext()
    if (!ctx) throw new Error('AudioContext unavailable')
    const length = Math.floor(ctx.sampleRate * 4)
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    if (kind === 'white') {
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * 0.6
    } else if (kind === 'pink') {
      let b0 = 0
      let b1 = 0
      let b2 = 0
      let b3 = 0
      let b4 = 0
      let b5 = 0
      let b6 = 0
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1
        b0 = 0.99886 * b0 + white * 0.0555179
        b1 = 0.99332 * b1 + white * 0.0750759
        b2 = 0.969 * b2 + white * 0.153852
        b3 = 0.8665 * b3 + white * 0.3104856
        b4 = 0.55 * b4 + white * 0.5329522
        b5 = -0.7616 * b5 - white * 0.016898
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11
        b6 = white * 0.115926
      }
    } else {
      let last = 0
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1
        last = (last + 0.02 * white) / 1.02
        data[i] = last * 3.2
      }
    }
    this.buffers.set(kind, buffer)
    return buffer
  }

  private startVoice(id: SoundId, volume: number): void {
    if (!this.ctx || !this.master) return
    const ctx = this.ctx
    const gain = ctx.createGain()
    const now = ctx.currentTime
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume), now + 0.22)
    gain.connect(this.master)
    try {
      const handle = createSynthVoice(ctx, id, gain, (kind) => this.noiseBuffer(kind))
      this.voices.set(id, { gain, dispose: handle.dispose })
    } catch {
      try {
        gain.disconnect()
      } catch {
        // Ignore a partially built voice.
      }
    }
  }

  private stopVoice(id: SoundId, immediate: boolean): void {
    const entry = this.voices.get(id)
    if (!entry) return
    this.voices.delete(id)
    if (immediate || !this.ctx) {
      entry.dispose()
      try {
        entry.gain.disconnect()
      } catch {
        // Already disconnected.
      }
      return
    }
    const now = this.ctx.currentTime
    try {
      entry.gain.gain.cancelScheduledValues(now)
      entry.gain.gain.setTargetAtTime(0.0001, now, 0.035)
    } catch {
      // Ignore automation errors on a tearing-down voice.
    }
    const stop: PendingStop = {
      timer: setTimeout(() => {
        this.pendingStops.delete(stop)
        entry.dispose()
        try {
          entry.gain.disconnect()
        } catch {
          // Already disconnected.
        }
      }, 130),
      gain: entry.gain,
      dispose: entry.dispose,
    }
    this.pendingStops.add(stop)
  }

  private syncVoices(): void {
    const desired = new Set(
      playingSoundIds(this.active).filter((id) => (this.active[id]?.volume ?? 0) > 0),
    )
    for (const id of [...this.voices.keys()]) {
      if (!desired.has(id)) this.stopVoice(id, false)
    }
    for (const id of desired) {
      const volume = this.active[id]?.volume ?? 0
      const existing = this.voices.get(id)
      if (existing) {
        if (this.ctx) {
          existing.gain.gain.setTargetAtTime(Math.max(0.0001, volume), this.ctx.currentTime, 0.05)
        }
      } else {
        this.startVoice(id, volume)
      }
    }
  }

  private stopAllVoices(immediate: boolean): void {
    for (const stop of [...this.pendingStops]) {
      clearTimeout(stop.timer)
      stop.dispose()
      try {
        stop.gain.disconnect()
      } catch {
        // Already disconnected.
      }
    }
    this.pendingStops.clear()
    for (const id of [...this.voices.keys()]) this.stopVoice(id, immediate)
  }

  async play(
    active: Partial<Record<SoundId, ActiveSound>>,
    masterVolume: number,
  ): Promise<PlayOutcome> {
    this.active = active
    this.masterVolume = masterVolume
    const ctx = this.ensureContext()
    if (!ctx) {
      this.playing = false
      return { ok: false, reason: 'unsupported' }
    }
    this.playing = true
    try {
      if (ctx.state === 'suspended') await ctx.resume()
    } catch {
      this.playing = false
      return { ok: false, reason: 'blocked' }
    }
    if (!this.playing) return { ok: false, reason: 'blocked' }
    if (ctx.state !== 'running') {
      this.playing = false
      return { ok: false, reason: 'blocked' }
    }
    this.rampMaster()
    this.syncVoices()
    return { ok: true }
  }

  update(active: Partial<Record<SoundId, ActiveSound>>, masterVolume: number): void {
    this.active = active
    this.masterVolume = masterVolume
    if (!this.playing || !this.ctx || this.ctx.state !== 'running') return
    this.rampMaster()
    this.syncVoices()
  }

  pause(): void {
    this.playing = false
    this.stopAllVoices(true)
    const ctx = this.ctx
    if (ctx && ctx.state === 'running') {
      try {
        void ctx.suspend().catch(() => undefined)
      } catch {
        // Suspension is best-effort.
      }
    }
  }

  unlock(): void {
    const ctx = this.ensureContext()
    if (!ctx) return
    if (ctx.state !== 'suspended') return
    try {
      void ctx.resume().catch(() => undefined)
    } catch {
      // Unlocking is best-effort; playback still reports a blocked state.
    }
  }

  async playChime(): Promise<boolean> {
    const ctx = this.ensureContext()
    if (!ctx) return false
    try {
      if (ctx.state === 'suspended') await ctx.resume()
    } catch {
      return false
    }
    if (ctx.state !== 'running') return false
    const t0 = ctx.currentTime + 0.02
    const notes: Array<[number, number]> = [
      [523.25, 0],
      [659.25, 0.18],
      [783.99, 0.36],
    ]
    for (const [freq, offset] of notes) {
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = freq
      const gain = ctx.createGain()
      const start = t0 + offset
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.16, start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.1)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 1.2)
      this.chimes.add(osc)
      osc.onended = () => {
        this.chimes.delete(osc)
        try {
          osc.disconnect()
          gain.disconnect()
        } catch {
          // Already disconnected.
        }
      }
    }
    return true
  }

  dispose(): void {
    this.pause()
    for (const osc of this.chimes) {
      try {
        osc.stop()
        osc.disconnect()
      } catch {
        // Already stopped.
      }
    }
    this.chimes.clear()
    const ctx = this.ctx
    this.ctx = null
    this.master = null
    this.buffers.clear()
    this.voices.clear()
    this.pendingStops.clear()
    if (ctx && ctx.state !== 'closed') {
      try {
        void ctx.close().catch(() => undefined)
      } catch {
        // Closing is best-effort during teardown.
      }
    }
  }
}

let sharedEngine: AudioEngine | null = null

export function getAudioEngine(): AudioEngine {
  if (!sharedEngine) sharedEngine = new AudioEngine()
  return sharedEngine
}
