import { useCallback, useState } from 'react'
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import { api, type Workout } from '../api'
import { useAuth } from '../auth/AuthContext'
import { Card, GhostButton, Screen, Subtitle, Title, formatDuration } from '../components/ui'
import { colors } from '../theme'

export function HistoryScreen() {
  const { token } = useAuth()
  const [workouts, setWorkouts] = useState<Workout[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Workout | null>(null)

  const load = useCallback(async () => {
    if (!token) return
    setLoading(true)
    try {
      const data = await api.workouts(token)
      setWorkouts(data.workouts.filter(Boolean) as Workout[])
    } finally {
      setLoading(false)
    }
  }, [token])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  return (
    <Screen>
      <Title>History</Title>
      <Subtitle>Review past sessions, sets, and volume.</Subtitle>

      {loading ? (
        <ActivityIndicator color={colors.purpleBright} />
      ) : (
        <ScrollView showsVerticalScrollIndicator={false}>
          {workouts.length === 0 ? (
            <Card>
              <Text style={{ color: colors.muted }}>No finished workouts yet.</Text>
            </Card>
          ) : (
            workouts.map((w) => (
              <Pressable key={w.id} onPress={() => setSelected(w)}>
                <Card>
                  <Text style={styles.name}>{w.name}</Text>
                  <Text style={styles.meta}>
                    {w.finishedAt ? new Date(w.finishedAt).toLocaleString() : ''}
                  </Text>
                  <Text style={styles.meta}>
                    {formatDuration(w.durationSec)} · {Math.round(w.totalVolume).toLocaleString()} lbs ·{' '}
                    {w.exercises.length} exercises
                  </Text>
                </Card>
              </Pressable>
            ))
          )}
          <View style={{ height: 24 }} />
        </ScrollView>
      )}

      <Modal visible={!!selected} animationType="slide">
        <Screen>
          <Title>{selected?.name}</Title>
          <Subtitle>
            {selected?.finishedAt ? new Date(selected.finishedAt).toLocaleString() : ''} ·{' '}
            {formatDuration(selected?.durationSec)} ·{' '}
            {Math.round(selected?.totalVolume ?? 0).toLocaleString()} lbs
          </Subtitle>
          <ScrollView>
            {selected?.exercises.map((ex) => (
              <Card key={ex.id}>
                <Text style={styles.name}>{ex.name}</Text>
                {ex.sets.map((s, i) => (
                  <Text key={s.id} style={styles.meta}>
                    Set {i + 1}: {s.weight} lbs × {s.reps}
                    {s.completed ? '' : ' (skipped)'}
                  </Text>
                ))}
                {ex.notes ? <Text style={styles.notes}>Note: {ex.notes}</Text> : null}
              </Card>
            ))}
          </ScrollView>
          <GhostButton label="Close" onPress={() => setSelected(null)} />
        </Screen>
      </Modal>
    </Screen>
  )
}

const styles = StyleSheet.create({
  name: { color: colors.text, fontWeight: '800', fontSize: 16 },
  meta: { color: colors.muted, fontSize: 12, marginTop: 3 },
  notes: { color: colors.purpleBright, marginTop: 8, fontSize: 12 },
})
