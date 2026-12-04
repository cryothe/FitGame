export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary'

export type CatalogItem = {
  id: string
  name: string
  rarity: Rarity
  description: string
  emoji: string
}

export const ITEM_CATALOG: CatalogItem[] = [
  {
    id: 'protein_shake',
    name: 'Protein Shake',
    rarity: 'common',
    description: 'A smiling shaker bottle ready to fuel your next set.',
    emoji: '🥤',
  },
  {
    id: 'dumbbell',
    name: 'Dumbbell',
    rarity: 'common',
    description: 'A cheerful little dumbbell with a goofy grin.',
    emoji: '🏋️',
  },
  {
    id: 'creatine',
    name: 'Creatine',
    rarity: 'uncommon',
    description: 'A tub of creatine with sparkly eyes and big dreams.',
    emoji: '🧪',
  },
  {
    id: 'lifting_straps',
    name: 'Lifting Straps',
    rarity: 'rare',
    description: 'Winky straps that never let a deadlift slip away.',
    emoji: '🎀',
  },
  {
    id: 'lifting_belt',
    name: 'Lifting Belt',
    rarity: 'epic',
    description: 'A heroic belt that hugs your core and smiles proudly.',
    emoji: '🥋',
  },
  {
    id: 'gym_plushie',
    name: 'Gym Plushie',
    rarity: 'legendary',
    description: 'The ultimate gym buddy plush — soft, rare, and jacked.',
    emoji: '🧸',
  },
]

/** Drop weights when opening a rank-up chest */
export const CHEST_WEIGHTS: Record<Rarity, number> = {
  common: 50,
  uncommon: 28,
  rare: 14,
  epic: 6,
  legendary: 2,
}

export function rollChestItem(): CatalogItem {
  const pool = ITEM_CATALOG.flatMap((item) =>
    Array.from({ length: CHEST_WEIGHTS[item.rarity] }, () => item),
  )
  return pool[Math.floor(Math.random() * pool.length)]!
}

/** Rank cutoffs by lifetime pounds lifted (weight × reps) for that exercise. */
export const RANK_TIERS = [
  { rank: 'bronze', label: 'Bronze', min: 0 },
  { rank: 'silver', label: 'Silver', min: 2_500 },
  { rank: 'gold', label: 'Gold', min: 10_000 },
  { rank: 'diamond', label: 'Diamond', min: 50_000 },
  { rank: 'champion', label: 'Champion', min: 150_000 },
] as const

export type Rank = (typeof RANK_TIERS)[number]['rank']

export function rankForPounds(pounds: number) {
  let current: (typeof RANK_TIERS)[number] = RANK_TIERS[0]
  for (const tier of RANK_TIERS) {
    if (pounds >= tier.min) current = tier
  }
  const idx = RANK_TIERS.findIndex((t) => t.rank === current.rank)
  const next = idx < RANK_TIERS.length - 1 ? RANK_TIERS[idx + 1] : null
  if (!next) {
    return { rank: current.rank, label: current.label, next: null, percent: 100, remaining: 0 }
  }
  const span = next.min - current.min
  const into = pounds - current.min
  return {
    rank: current.rank,
    label: current.label,
    next: { rank: next.rank, label: next.label, min: next.min },
    percent: Math.min(100, Math.round((into / span) * 100)),
    remaining: Math.max(0, next.min - pounds),
  }
}

/** @deprecated use rankForPounds */
export const rankForReps = rankForPounds
