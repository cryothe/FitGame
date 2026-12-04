import { useCallback, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import { api, type DashboardData } from '../api'
import { useAuth } from '../auth/AuthContext'
import {
  BarChart,
  Card,
  PrimaryButton,
  Screen,
  formatDuration,
} from '../components/ui'
import { colors } from '../theme'

export function DashboardScreen() {
  const { token, user, logout } = useAuth()
  const nav = useNavigation<any>()
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!token) return
    try {
      setError(null)
      setData(await api.dashboard(token))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load')
    } finally {
      setLoading(false)
    }
  }, [token])

  useFocusEffect(
    useCallback(() => {
      setLoading(true)
      load()
    }, [load]),
  )

  async function quickStart(routineId?: number) {
    if (!token) return
    try {
      const active = await api.activeWorkout(token)
      if (active.workout) {
        nav.navigate('Workout')
        return
      }
      if (routineId) await api.startWorkout(token, { routineId })
      else await api.startWorkout(token, { name: 'Workout' })
      nav.navigate('Workout')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start workout')
    }
  }

  if (loading && !data) {
    return (
      <Screen style={styles.center}>
        <ActivityIndicator color={colors.accent} size="large" />
      </Screen>
    )
  }

  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.accent} />
        }
      >
        <View style={styles.top}>
          <View style={{ flex: 1 }}>
            <Text style={styles.hello}>Hey, {data?.welcomeName ?? user?.displayName}</Text>
            <Text style={styles.brand}>FitGame</Text>
          </View>
          <Pressable onPress={logout} hitSlop={8}>
            <Text style={styles.logout}>Log out</Text>
          </Pressable>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{data?.stats.totalWorkouts ?? 0}</Text>
            <Text style={styles.statLabel}>Workouts</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>
              {Math.round(data?.stats.totalVolume ?? 0).toLocaleString()}
            </Text>
            <Text style={styles.statLabel}>Lbs</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>{data?.stats.streak ?? 0}</Text>
            <Text style={styles.statLabel}>Streak</Text>
          </View>
        </View>

        <PrimaryButton label="Start empty workout" onPress={() => quickStart()} />

        {(data?.stats.unopenedChests ?? 0) > 0 ? (
          <Pressable onPress={() => nav.navigate('Collection')} style={styles.banner}>
            <Text style={styles.bannerText}>
              {data!.stats.unopenedChests} unopened chest
              {data!.stats.unopenedChests > 1 ? 's' : ''} — tap to open
            </Text>
          </Pressable>
        ) : null}

        <Text style={styles.section}>This week</Text>
        <Card>
          <BarChart data={data?.weeklyActivity ?? []} />
        </Card>

        <Text style={styles.section}>Routines</Text>
        {(data?.routines ?? []).map((r) => (
          <Pressable key={r.id} style={styles.row} onPress={() => quickStart(r.id)}>
            <View style={styles.routineIcon}>
              <Text style={styles.routineIconText}>{(r.name[0] ?? 'R').toUpperCase()}</Text>
            </View>
            <Text style={styles.rowTitle}>{r.name}</Text>
            <Text style={styles.rowAction}>Start</Text>
          </Pressable>
        ))}

        <Text style={styles.section}>Recent</Text>
        {(data?.recentWorkouts ?? []).length === 0 ? (
          <Text style={styles.empty}>No workouts yet</Text>
        ) : (
          data!.recentWorkouts.map((w) => (
            <Pressable key={w.id} style={styles.row} onPress={() => nav.navigate('History')}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>{w.name}</Text>
                <Text style={styles.rowMeta}>
                  {formatDuration(w.durationSec)} · {Math.round(w.totalVolume).toLocaleString()} lbs
                </Text>
              </View>
              <Text style={styles.rowMeta}>
                {new Date(w.finishedAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                })}
              </Text>
            </Pressable>
          ))
        )}
        <View style={{ height: 28 }} />
      </ScrollView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 18,
    marginTop: 4,
  },
  hello: { color: colors.muted, fontSize: 14 },
  brand: { color: colors.text, fontSize: 28, fontWeight: '700', marginTop: 2 },
  logout: { color: colors.muted, fontSize: 13, marginTop: 8 },
  error: { color: colors.danger, marginBottom: 8 },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: 12,
    paddingVertical: 14,
    marginBottom: 14,
  },
  stat: { flex: 1, alignItems: 'center' },
  statDivider: { width: 1, backgroundColor: colors.line },
  statValue: { color: colors.text, fontSize: 20, fontWeight: '700' },
  statLabel: { color: colors.muted, fontSize: 11, marginTop: 2 },
  banner: {
    marginTop: 12,
    backgroundColor: colors.accentSoft,
    borderRadius: 10,
    padding: 12,
  },
  bannerText: { color: colors.accent, fontWeight: '600', fontSize: 13 },
  section: {
    color: colors.muted,
    fontWeight: '600',
    fontSize: 13,
    marginTop: 20,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    gap: 12,
  },
  routineIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  routineIconText: { color: colors.accent, fontWeight: '700' },
  rowTitle: { color: colors.text, fontWeight: '600', fontSize: 15, flex: 1 },
  rowAction: { color: colors.accent, fontWeight: '700', fontSize: 13 },
  rowMeta: { color: colors.muted, fontSize: 12 },
  empty: { color: colors.muted, paddingVertical: 8 },
})
