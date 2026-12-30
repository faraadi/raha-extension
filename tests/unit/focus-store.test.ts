import { describe, expect, it } from 'vitest'
import {
  activeToMixItems,
  applyMixToActive,
  createCustomMix,
  DEFAULT_MASTER_VOLUME,
  DEFAULT_SOUND_VOLUME,
  defaultFocusState,
  enabledSoundIds,
  FOCUS_KEY,
  MAX_CUSTOM_MIXES,
  normalizeFocusState,
  normalizeSoundState,
  playingSoundIds,
} from '@/features/focus/focus-store'
import {
  BUILT_IN_MIXES,
  isSoundId,
  SOUND_CATEGORIES,
  SOUND_DEFS,
  SOUND_IDS,
} from '@/features/focus/sound-catalog'
import { addDaysKey } from '@/lib/time'

function requireMix<T>(value: T | undefined): T {
  if (value === undefined) throw new Error('expected mix to exist')
  return value
}

describe('focus store', () => {
  it('starts with sane defaults and no active sounds or mixes', () => {
    const state = defaultFocusState()
    expect(FOCUS_KEY).toBe('raha.focus')
    expect(state.timer.remainingMs).toBe(25 * 60_000)
    expect(state.sound.masterVolume).toBe(DEFAULT_MASTER_VOLUME)
    expect(state.sound.active).toEqual({})
    expect(state.sound.favorites).toEqual([])
    expect(state.sound.mixes).toEqual([])
    expect(normalizeFocusState(undefined)).toEqual(state)
    expect(normalizeFocusState(defaultFocusState())).toEqual(state)
  })

  it('normalizes active sound entries, favorites and custom mixes', () => {
    const sound = normalizeSoundState({
      masterVolume: 3,
      active: {
        rain: { volume: 0.4, muted: true, enabled: true },
        ocean: { volume: -1, muted: false, enabled: false },
        nope: { volume: 0.5, muted: false, enabled: true },
      },
      favorites: ['rain', 'rain', 'bad', 'forest'],
      mixes: [
        {
          id: 'builtin:hijack',
          name: '  Rain + Fire  ',
          sounds: [
            { soundId: 'rain', volume: 0.5, muted: false },
            { soundId: 'rain', volume: 0.9, muted: true },
            { soundId: 'fireplace', volume: 4, muted: 'yes' },
            { soundId: 'bad', volume: 0.5 },
          ],
        },
        { name: '', sounds: [{ soundId: 'rain', volume: 0.5 }] },
        { name: 'Empty', sounds: [] },
        'junk',
      ],
    })
    expect(sound.masterVolume).toBe(1)
    expect(sound.active.rain).toEqual({ volume: 0.4, muted: true, enabled: true })
    expect(sound.active.ocean).toEqual({ volume: 0, muted: false, enabled: false })
    expect((sound.active as Record<string, unknown>).nope).toBeUndefined()
    expect(sound.favorites).toEqual(['rain', 'forest'])
    expect(sound.mixes).toHaveLength(1)
    const mix = requireMix(sound.mixes[0])
    expect(mix.id.startsWith('builtin:')).toBe(false)
    expect(mix.name).toBe('Rain + Fire')
    expect(mix.sounds).toEqual([
      { soundId: 'rain', volume: 0.5, muted: false },
      { soundId: 'fireplace', volume: 1, muted: false },
    ])
  })

  it('derives enabled and audible sound lists', () => {
    const active = {
      rain: { volume: 0.5, muted: false, enabled: true },
      ocean: { volume: 0.4, muted: true, enabled: true },
      wind: { volume: 0.3, muted: false, enabled: false },
      forest: { volume: 0, muted: false, enabled: true },
    }
    expect(enabledSoundIds(active)).toEqual(['rain', 'forest', 'ocean'])
    expect(playingSoundIds(active)).toEqual(['rain'])
  })

  it('applies built-in and custom mixes and saves the active mix', () => {
    const deepFocus = requireMix(BUILT_IN_MIXES[0])
    const active = applyMixToActive(deepFocus.sounds)
    expect(Object.keys(active)).toHaveLength(3)
    for (const item of deepFocus.sounds) {
      expect(active[item.soundId]).toEqual({
        volume: item.volume,
        muted: false,
        enabled: true,
      })
    }
    const items = activeToMixItems(active)
    expect(items.map((item) => item.soundId)).toEqual(deepFocus.sounds.map((item) => item.soundId))

    const mix = createCustomMix([], '  Night rain  ', active)
    expect(mix).not.toBeNull()
    expect(mix?.name).toBe('Night rain')
    expect(mix?.sounds).toEqual(items)
    expect(createCustomMix([], '   ', active)).toBeNull()
    expect(createCustomMix([], 'Empty', {})).toBeNull()

    const full = Array.from({ length: MAX_CUSTOM_MIXES }, (_, index) => ({
      id: `mix_${index}`,
      name: `Mix ${index}`,
      sounds: items,
    }))
    expect(createCustomMix(full, 'One more', active)).toBeNull()
  })

  it('round-trips a valid state and bounds large collections', () => {
    const active = applyMixToActive(requireMix(BUILT_IN_MIXES[1]).sounds)
    const state = {
      ...defaultFocusState(),
      sound: {
        ...defaultFocusState().sound,
        active,
        favorites: ['rain' as const, 'fireplace' as const],
        mixes: [{ id: 'mix_1', name: 'My mix', sounds: activeToMixItems(active) }],
      },
    }
    const normalized = normalizeFocusState(state)
    expect(normalized.sound).toEqual(state.sound)
    expect(normalizeFocusState(normalized)).toEqual(normalized)

    const days: Record<string, { focusSeconds: number; sessions: number }> = {}
    for (let offset = 0; offset < 405; offset += 1) {
      const key = addDaysKey('2024-01-01', offset)
      if (key) days[key] = { focusSeconds: offset + 1, sessions: 1 }
    }
    const pruned = normalizeFocusState({ ...state, stats: { days, tasks: {} } })
    expect(Object.keys(pruned.stats.days)).toHaveLength(400)
    expect(pruned.stats.days['2024-01-01']).toBeUndefined()
    expect(pruned.stats.days[addDaysKey('2024-01-01', 404) ?? '']).toBeDefined()
  })
})

describe('sound catalog', () => {
  it('lists all 26 requested sounds across the four categories', () => {
    expect(SOUND_IDS).toHaveLength(26)
    expect(new Set(SOUND_IDS).size).toBe(26)
    expect(SOUND_DEFS).toHaveLength(26)
    expect(SOUND_CATEGORIES).toEqual(['nature', 'cozy', 'ambient', 'study'])
    const counts: Record<string, number> = {}
    for (const def of SOUND_DEFS) counts[def.category] = (counts[def.category] ?? 0) + 1
    expect(counts).toEqual({ nature: 8, cozy: 6, ambient: 7, study: 5 })
    for (const expected of [
      'rain',
      'heavy-rain',
      'thunderstorm',
      'forest',
      'birds',
      'ocean',
      'river',
      'wind',
      'fireplace',
      'coffee-shop',
      'rainy-window',
      'cozy-cabin',
      'library',
      'night',
      'deep-ambient',
      'space',
      'brown-noise',
      'white-noise',
      'pink-noise',
      'soft-piano',
      'minimal-ambient',
      'study-room',
      'keyboard',
      'cafe-background',
      'quiet-office',
      'lofi-ambient',
    ]) {
      expect(isSoundId(expected)).toBe(true)
    }
    expect(isSoundId('youtube')).toBe(false)
  })

  it('defines five valid predefined mixes', () => {
    expect(BUILT_IN_MIXES).toHaveLength(5)
    expect(BUILT_IN_MIXES.map((mix) => mix.nameKey)).toEqual([
      'focus.mix.deepFocus',
      'focus.mix.rainyStudy',
      'focus.mix.cozyNight',
      'focus.mix.forestConcentration',
      'focus.mix.coffeeShopWork',
    ])
    for (const mix of BUILT_IN_MIXES) {
      expect(mix.sounds.length).toBeGreaterThanOrEqual(2)
      expect(mix.sounds.length).toBeLessThanOrEqual(8)
      for (const item of mix.sounds) {
        expect(isSoundId(item.soundId)).toBe(true)
        expect(item.volume).toBeGreaterThan(0)
        expect(item.volume).toBeLessThanOrEqual(1)
      }
    }
  })

  it('uses a sensible default sound volume', () => {
    expect(DEFAULT_SOUND_VOLUME).toBeGreaterThan(0.3)
    expect(DEFAULT_SOUND_VOLUME).toBeLessThan(0.8)
  })
})
