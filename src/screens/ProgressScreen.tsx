import { useCallback, useState } from 'react'
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import { api } from '../api'
import { useAuth } from '../auth/AuthContext'
import {
  BarChart,
  Card,
  PrimaryButton,
  ProgressBar,
  RankBadge,
  Screen,
  Subtitle,
  Title,
} from '../components/ui'
import { colors } from '../theme'

export function ProgressScreen() {
  const { token } = useAuth()
  const [data, setData] = useState<any>(null)
  const [weight, setWeight] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!token) return
    setLoading(true)
    try {
      setData(await api.progress(token))
    } finally {
      setLoading(false)
    }
  }, [token])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  if (loading && !data) {
    return (
      <Screen style={{ alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.purpleBright} size="large" />
      </Screen>
    )
  }

  const volumeChart = (data?.volumeOverTime ?? []).slice(-7).map((d: any) => ({
    label: d.day.slice(5),
    volume: d.volume,
    workouts: d.workouts,
  }))

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Title>Progress</Title>
        <Subtitle>Strength, volume, PRs, and ranks.</Subtitle>

        <Card>
          <Text style={styles.section}>Volume (7 days)</Text>
          <BarChart data={volumeChart.length ? volumeChart : [{ label: '-', volume: 0 }]} valueKey="volume" />
        </Card>

        <Card>
          <Text style={styles.section}>Personal records</Text>
          {(data?.personalRecords ?? []).slice(0, 8).map((p: any) => (
            <View key={p.exerciseId} style={styles.row}>
              <Text style={styles.name}>{p.name}</Text>
              <Text style={styles.meta}>{Math.round(p.maxWeight)} kg</Text>
            </View>
          ))}
          {(data?.personalRecords ?? []).length === 0 ? (
            <Text style={styles.meta}>Complete workouts to unlock PRs.</Text>
          ) : null}
        </Card>

        <Card>
          <Text style={styles.section}>Exercise ranks</Text>
          {(data?.ranks ?? []).map((r: any) => (
            <View key={r.exerciseId} style={{ marginBottom: 12 }}>
              <View style={styles.row}>
                <Text style={styles.name}>{r.name}</Text>
                <RankBadge rank={r.rank} label={r.label} />
              </View>
              <ProgressBar percent={r.percent} />
              <Text style={styles.meta}>
                {(r.lifetimePounds ?? r.lifetimeReps).toLocaleString()} lifetime lbs
                {r.next ? ` · ${r.remaining.toLocaleString()} lbs to ${r.next.label}` : ''}
              </Text>
            </View>
          ))}
          {(data?.ranks ?? []).length === 0 ? (
            <Text style={styles.meta}>Ranks fill in as you log completed sets.</Text>
          ) : null}
        </Card>

        <Card>
          <Text style={styles.section}>Body weight</Text>
          {(data?.bodyWeights ?? []).slice(0, 5).map((b: any) => (
            <Text key={b.id} style={styles.meta}>
              {b.weight} kg · {new Date(b.recordedAt).toLocaleDateString()}
            </Text>
          ))}
          <TextInput
            style={styles.input}
            placeholder="Log weight (kg)"
            placeholderTextColor={colors.muted}
            keyboardType="numeric"
            value={weight}
            onChangeText={setWeight}
          />
          <PrimaryButton
            label="Save weight"
            onPress={async () => {
              if (!token) return
              const n = Number(weight)
              if (!n) return
              await api.addBodyWeight(token, n)
              setWeight('')
              await load()
            }}
          />
        </Card>
        <View style={{ height: 24 }} />
      </ScrollView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  section: { color: colors.text, fontWeight: '800', marginBottom: 10, fontSize: 15 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  name: { color: colors.text, fontWeight: '700', flex: 1, marginRight: 8 },
  meta: { color: colors.muted, fontSize: 12, marginTop: 2 },
  input: {
    marginTop: 10,
    marginBottom: 10,
    backgroundColor: colors.bgElevated,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    color: colors.text,
    padding: 10,
  },
})
