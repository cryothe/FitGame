/**
 * Hevy-inspired palette: flat dark UI, cool blue accent, no neon purple.
 */
export const colors = {
  bg: '#0E0E0E',
  bgElevated: '#141414',
  card: '#1A1A1A',
  cardSoft: '#222222',
  line: '#2A2A2A',
  lineStrong: '#3A3A3A',
  text: '#F5F5F5',
  muted: '#8B8B8B',
  muted2: '#5C5C5C',
  accent: '#2F80ED',
  accentSoft: 'rgba(47, 128, 237, 0.15)',
  success: '#2ECC71',
  danger: '#FF5A5F',
  warning: '#F5A623',
  bronze: '#C48A3A',
  silver: '#A8B0B8',
  gold: '#D4AF37',
  diamond: '#5EB1FF',
  champion: '#2F80ED',
  // Back-compat aliases used across screens
  purple: '#2F80ED',
  purpleBright: '#4B94F7',
  purpleDeep: '#1B4F9C',
  pink: '#2F80ED',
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
  uncommon: '#2ECC71',
  rare: '#5EB1FF',
  epic: '#9B6DFF',
  legendary: '#F5A623',
}
