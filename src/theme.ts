export const colors = {
  bg: '#0B0614',
  bgElevated: '#140A22',
  card: '#1A0F2E',
  cardSoft: '#22153A',
  line: 'rgba(196, 151, 255, 0.18)',
  text: '#F4ECFF',
  muted: '#A690C7',
  purple: '#A855F7',
  purpleBright: '#C084FC',
  purpleDeep: '#7C3AED',
  pink: '#E879F9',
  success: '#34D399',
  danger: '#FB7185',
  warning: '#FBBF24',
  bronze: '#CD7F32',
  silver: '#C0C7D1',
  gold: '#E2B23A',
  diamond: '#7DD3FC',
  champion: '#C084FC',
} as const

export const rankColor: Record<string, string> = {
  bronze: colors.bronze,
  silver: colors.silver,
  gold: colors.gold,
  diamond: colors.diamond,
  champion: colors.champion,
}

export const rarityColor: Record<string, string> = {
  common: '#9CA3AF',
  uncommon: '#34D399',
  rare: '#60A5FA',
  epic: '#A855F7',
  legendary: '#FBBF24',
}
