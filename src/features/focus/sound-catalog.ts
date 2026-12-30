export const SOUND_CATEGORIES = ['nature', 'cozy', 'ambient', 'study'] as const
export type SoundCategory = (typeof SOUND_CATEGORIES)[number]

export const SOUND_IDS = [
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
] as const
export type SoundId = (typeof SOUND_IDS)[number]

export interface SoundDef {
  id: SoundId
  category: SoundCategory
}

export const SOUND_DEFS: readonly SoundDef[] = [
  { id: 'rain', category: 'nature' },
  { id: 'heavy-rain', category: 'nature' },
  { id: 'thunderstorm', category: 'nature' },
  { id: 'forest', category: 'nature' },
  { id: 'birds', category: 'nature' },
  { id: 'ocean', category: 'nature' },
  { id: 'river', category: 'nature' },
  { id: 'wind', category: 'nature' },
  { id: 'fireplace', category: 'cozy' },
  { id: 'coffee-shop', category: 'cozy' },
  { id: 'rainy-window', category: 'cozy' },
  { id: 'cozy-cabin', category: 'cozy' },
  { id: 'library', category: 'cozy' },
  { id: 'night', category: 'cozy' },
  { id: 'deep-ambient', category: 'ambient' },
  { id: 'space', category: 'ambient' },
  { id: 'brown-noise', category: 'ambient' },
  { id: 'white-noise', category: 'ambient' },
  { id: 'pink-noise', category: 'ambient' },
  { id: 'soft-piano', category: 'ambient' },
  { id: 'minimal-ambient', category: 'ambient' },
  { id: 'study-room', category: 'study' },
  { id: 'keyboard', category: 'study' },
  { id: 'cafe-background', category: 'study' },
  { id: 'quiet-office', category: 'study' },
  { id: 'lofi-ambient', category: 'study' },
]

const SOUND_ID_SET: ReadonlySet<string> = new Set(SOUND_IDS)

export function isSoundId(value: unknown): value is SoundId {
  return typeof value === 'string' && SOUND_ID_SET.has(value)
}

export function soundCategoryOf(id: SoundId): SoundCategory {
  return SOUND_DEFS.find((def) => def.id === id)?.category ?? 'ambient'
}

export interface BuiltInMix {
  id: string
  nameKey:
    | 'focus.mix.deepFocus'
    | 'focus.mix.rainyStudy'
    | 'focus.mix.cozyNight'
    | 'focus.mix.forestConcentration'
    | 'focus.mix.coffeeShopWork'
  sounds: ReadonlyArray<{ soundId: SoundId; volume: number; muted?: boolean }>
}

export const BUILT_IN_MIXES: readonly BuiltInMix[] = [
  {
    id: 'builtin:deep-focus',
    nameKey: 'focus.mix.deepFocus',
    sounds: [
      { soundId: 'deep-ambient', volume: 0.55 },
      { soundId: 'brown-noise', volume: 0.38 },
      { soundId: 'rain', volume: 0.32 },
    ],
  },
  {
    id: 'builtin:rainy-study',
    nameKey: 'focus.mix.rainyStudy',
    sounds: [
      { soundId: 'rain', volume: 0.55 },
      { soundId: 'library', volume: 0.38 },
      { soundId: 'soft-piano', volume: 0.3 },
    ],
  },
  {
    id: 'builtin:cozy-night',
    nameKey: 'focus.mix.cozyNight',
    sounds: [
      { soundId: 'fireplace', volume: 0.52 },
      { soundId: 'night', volume: 0.42 },
      { soundId: 'rainy-window', volume: 0.34 },
    ],
  },
  {
    id: 'builtin:forest-concentration',
    nameKey: 'focus.mix.forestConcentration',
    sounds: [
      { soundId: 'forest', volume: 0.52 },
      { soundId: 'birds', volume: 0.34 },
      { soundId: 'river', volume: 0.38 },
    ],
  },
  {
    id: 'builtin:coffee-shop-work',
    nameKey: 'focus.mix.coffeeShopWork',
    sounds: [
      { soundId: 'coffee-shop', volume: 0.5 },
      { soundId: 'keyboard', volume: 0.32 },
      { soundId: 'lofi-ambient', volume: 0.34 },
    ],
  },
]

export const SOUND_ART_IDS = [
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
] as const
export type SoundArtId = (typeof SOUND_ART_IDS)[number]

export function soundMessageKey(id: SoundId, part: 'name' | 'desc') {
  return `focus.sound.${id}.${part}` as const
}

export function soundCategoryMessageKey(category: SoundCategory) {
  return `focus.category.${category}` as const
}
