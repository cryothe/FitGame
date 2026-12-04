import { useCallback, useState } from 'react'
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import { api, type DashboardData } from '../api'
import { useAuth } from '../auth/AuthContext'
import { BarChart, Card, PrimaryButton, Screen, Subtitle, Title, formatDuration } from '../components/ui'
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
      const d = await api.dashboard(token)
      setData(d)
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

  async function quickStart() {
    if (!token) return
    try {
      const active = await api.activeWorkout(token)
      if (active.workout) {
        nav.navigate('Workout')
        return
      }
      await api.startWorkout(token, { name: 'Quick Workout' })
      nav.navigate('Workout')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start workout')
    }
  }

  if (loading && !data) {
    return (
      <Screen style={styles.center}>
        <ActivityIndicator color={colors.purpleBright} size="large" />
      </Screen>
    )
  }

  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.purple} />}
      >
        <View style={styles.top}>
          <View style={{ flex: 1 }}>
            <Title>FitGame</Title>
            <Subtitle>Welcome back, {data?.welcomeName ?? user?.displayName}</Subtitle>
          </View>
          <Pressable onPress={logout} style={styles.logout}>
            <Text style={styles.logoutText}>Log out</Text>
          </Pressable>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.statsRow}>
          <Card style={styles.statCard}>
            <Text style={styles.statValue}>{data?.stats.totalWorkouts ?? 0}</Text>
            <Text style={styles.statLabel}>Workouts</Text>
          </Card>
          <Card style={styles.statCard}>
            <Text style={styles.statValue}>
              {Math.round(data?.stats.totalVolume ?? 0).toLocaleString()}
            </Text>
            <Text style={styles.statLabel}>Lbs lifted</Text>
          </Card>
          <Card style={styles.statCard}>
            <Text style={styles.statValue}>{data?.stats.streak ?? 0}</Text>
            <Text style={styles.statLabel}>Streak</Text>
          </Card>
        </View>

        <PrimaryButton label="Start workout" onPress={quickStart} />

        {(data?.stats.unopenedChests ?? 0) > 0 ? (
          <Pressable onPress={() => nav.navigate('Collection')} style={styles.chestBanner}>
            <Text style={styles.chestText}>
              🎁 {data!.stats.unopenedChests} rank-up chest{data!.stats.unopenedChests > 1 ? 's' : ''} waiting
            </Text>
          </Pressable>
        ) : null}

        <Card style={{ marginTop: 14 }}>
          <Text style={styles.section}>Weekly activity</Text>
          <BarChart data={data?.weeklyActivity ?? []} />
        </Card>

        <Text style={styles.section}>Quick routines</Text>
        {(data?.routines ?? []).map((r) => (
          <Pressable
            key={r.id}
            style={styles.routineRow}
            onPress={async () => {
              if (!token) return
              try {
                const active = await api.activeWorkout(token)
                if (active.workout) {
                  nav.navigate('Workout')
                  return
                }
                await api.startWorkout(token, { routineId: r.id })
                nav.navigate('Workout')
              } catch (e) {
                setError(e instanceof Error ? e.message : 'Could not start')
              }
            }}
          >
            <Text style={styles.routineName}>{r.name}</Text>
            <Text style={styles.routineCta}>Start →</Text>
          </Pressable>
        ))}

        <Text style={[styles.section, { marginTop: 8 }]}>Recent workouts</Text>
        {(data?.recentWorkouts ?? []).length === 0 ? (
          <Card>
            <Text style={{ color: colors.muted }}>No workouts yet. Hit Start workout.</Text>
          </Card>
        ) : (
          data!.recentWorkouts.map((w) => (
            <Pressable key={w.id} onPress={() => nav.navigate('History')} style={styles.historyRow}>
              <View>
                <Text style={styles.routineName}>{w.name}</Text>
                <Text style={styles.meta}>
                  {formatDuration(w.durationSec)} · {Math.round(w.totalVolume).toLocaleString()} lbs
                </Text>
              </View>
              <Text style={styles.meta}>{new Date(w.finishedAt).toLocaleDateString()}</Text>
            </Pressable>
          ))
        )}
        <View style={{ height: 24 }} />
      </ScrollView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  logout: {
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
  },
  logoutText: { color: colors.muted, fontWeight: '700', fontSize: 12 },
  error: { color: colors.danger, marginBottom: 8 },
  statsRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  statCard: { flex: 1, marginBottom: 0, alignItems: 'center' },
  statValue: { color: colors.purpleBright, fontSize: 22, fontWeight: '800' },
  statLabel: { color: colors.muted, fontSize: 11, marginTop: 2, fontWeight: '600' },
  section: {
    color: colors.text,
    fontWeight: '800',
    fontSize: 16,
    marginBottom: 8,
    marginTop: 6,
  },
  chestBanner: {
    marginTop: 12,
    backgroundColor: '#2A1748',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.purple,
    padding: 12,
  },
  chestText: { color: colors.purpleBright, fontWeight: '700' },
  routineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    marginBottom: 8,
  },
  routineName: { color: colors.text, fontWeight: '700' },
  routineCta: { color: colors.purpleBright, fontWeight: '700' },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    marginBottom: 8,
  },
  meta: { color: colors.muted, fontSize: 12, marginTop: 2 },
})
