import { ReactNode } from 'react'
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  ViewStyle,
  TextStyle,
} from 'react-native'
import { colors, rarityColor, rankColor } from '../theme'

export function Screen({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.screen, style]}>{children}</View>
}

export function Title({ children }: { children: ReactNode }) {
  return <Text style={styles.title}>{children}</Text>
}

export function Subtitle({ children }: { children: ReactNode }) {
  return <Text style={styles.subtitle}>{children}</Text>
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>
}

export function PrimaryButton({
  label,
  onPress,
  disabled,
}: {
  label: string
  onPress: () => void
  disabled?: boolean
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[styles.primaryBtn, disabled && { opacity: 0.45 }]}
    >
      <Text style={styles.primaryBtnText}>{label}</Text>
    </Pressable>
  )
}

export function GhostButton({
  label,
  onPress,
  danger,
}: {
  label: string
  onPress: () => void
  danger?: boolean
}) {
  return (
    <Pressable onPress={onPress} style={styles.ghostBtn}>
      <Text style={[styles.ghostBtnText, danger && { color: colors.danger }]}>{label}</Text>
    </Pressable>
  )
}

export function Field({
  value,
  onChangeText,
  placeholder,
  keyboardType,
  secureTextEntry,
}: {
  value: string
  onChangeText: (t: string) => void
  placeholder?: string
  keyboardType?: 'default' | 'numeric' | 'email-address' | 'number-pad'
  secureTextEntry?: boolean
}) {
  return (
    <TextInput
      style={styles.input}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={colors.muted}
      keyboardType={keyboardType}
      secureTextEntry={secureTextEntry}
      autoCapitalize="none"
    />
  )
}

export function RankBadge({ rank, label }: { rank: string; label?: string }) {
  const c = rankColor[rank] ?? colors.accent
  return (
    <View style={[styles.badge, { backgroundColor: `${c}22` }]}>
      <Text style={[styles.badgeText, { color: c }]}>{(label ?? rank).toUpperCase()}</Text>
    </View>
  )
}

export function RarityBadge({ rarity }: { rarity: string }) {
  return (
    <Text style={[styles.rarity, { color: rarityColor[rarity] ?? colors.muted }]}>
      {rarity.toUpperCase()}
    </Text>
  )
}

export function ProgressBar({ percent }: { percent: number }) {
  const width = Math.max(0, Math.min(100, percent))
  return (
    <View style={styles.barTrack}>
      <View style={[styles.barFill, { width: width === 0 ? 0 : `${Math.max(width, 4)}%` }]} />
    </View>
  )
}

type RankStats = {
  rank: string
  label: string
  percent: number
  remaining: number
  lifetimePounds?: number
  lifetimeReps?: number
  next: { rank: string; label: string; min: number } | null
}

export function RankProgress({ stats }: { stats: RankStats }) {
  const pounds = stats.lifetimePounds ?? stats.lifetimeReps ?? 0
  const nextLabel = stats.next?.label ?? 'Max'
  const goal = stats.next?.min ?? pounds
  const shownPercent = stats.next ? stats.percent : 100

  return (
    <View style={styles.rankProgress}>
      <View style={styles.rankProgressLabels}>
        <Text style={styles.rankProgressLabel}>{stats.label}</Text>
        <Text style={styles.rankProgressPct}>{shownPercent}%</Text>
        <Text style={styles.rankProgressLabel}>{nextLabel}</Text>
      </View>
      <View style={styles.barTrackTall}>
        <View
          style={[
            styles.barFill,
            { width: shownPercent === 0 ? 0 : `${Math.max(shownPercent, 3)}%` },
          ]}
        />
      </View>
      <Text style={styles.rankProgressMeta}>
        {pounds.toLocaleString()} lbs
        {stats.next
          ? ` / ${goal.toLocaleString()} · ${stats.remaining.toLocaleString()} to go`
          : ' · Maxed'}
      </Text>
    </View>
  )
}

export function BarChart({
  data,
  valueKey = 'workouts',
}: {
  data: { label: string; workouts?: number; volume?: number }[]
  valueKey?: 'workouts' | 'volume'
}) {
  const max = Math.max(1, ...data.map((d) => Number(d[valueKey] ?? 0)))
  return (
    <View style={styles.chartRow}>
      {data.map((d) => {
        const value = Number(d[valueKey] ?? 0)
        const h = Math.max(3, Math.round((value / max) * 72))
        return (
          <View key={d.label + String(value)} style={styles.chartCol}>
            <View style={[styles.chartBar, { height: h }]} />
            <Text style={styles.chartLabel}>{d.label}</Text>
          </View>
        )
      })}
    </View>
  )
}

export function formatDuration(sec?: number | null) {
  if (!sec) return '0m'
  const m = Math.floor(sec / 60)
  const s = sec % 60
  if (m >= 60) {
    const h = Math.floor(m / 60)
    return `${h}h ${m % 60}m`
  }
  return s ? `${m}m ${s}s` : `${m}m`
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  subtitle: {
    color: colors.muted,
    marginTop: 2,
    marginBottom: 16,
    fontSize: 14,
    fontWeight: '400',
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  primaryBtn: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
    letterSpacing: 0.2,
  },
  ghostBtn: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
    backgroundColor: colors.card,
  },
  ghostBtnText: {
    color: colors.text,
    fontWeight: '600',
  },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    color: colors.text,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 10,
    fontSize: 16,
  },
  badge: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  rarity: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  barTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: colors.line,
    overflow: 'hidden',
    width: '100%',
  },
  barTrackTall: {
    height: 8,
    borderRadius: 999,
    backgroundColor: colors.line,
    overflow: 'hidden',
    width: '100%',
  },
  barFill: {
    height: '100%',
    backgroundColor: colors.accent,
    borderRadius: 999,
  },
  rankProgress: {
    marginTop: 6,
  },
  rankProgressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  rankProgressLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '600',
  },
  rankProgressPct: {
    color: colors.text,
    fontSize: 11,
    fontWeight: '600',
  },
  rankProgressMeta: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 6,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 96,
    gap: 4,
  },
  chartCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  chartBar: {
    width: '55%',
    borderRadius: 3,
    backgroundColor: colors.accent,
    marginBottom: 6,
  },
  chartLabel: {
    color: colors.muted2,
    fontSize: 10,
    fontWeight: '500',
  },
})

export type { TextStyle }
