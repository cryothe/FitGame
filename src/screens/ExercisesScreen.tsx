import { useCallback, useState } from 'react'
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import { api, type Exercise } from '../api'
import { useAuth } from '../auth/AuthContext'
import { Card, ProgressBar, RankBadge, Screen, Subtitle, Title } from '../components/ui'
import { colors } from '../theme'

export function ExercisesScreen() {
  const { token } = useAuth()
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [groups, setGroups] = useState<string[]>(['All'])
  const [muscle, setMuscle] = useState('All')
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Exercise | null>(null)

  const load = useCallback(async () => {
    if (!token) return
    setLoading(true)
    try {
      const [g, list] = await Promise.all([
        api.muscleGroups(token),
        api.exercises(token, q, muscle),
      ])
      setGroups(g.groups)
      setExercises(list.exercises)
    } finally {
      setLoading(false)
    }
  }, [token, q, muscle])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  return (
    <Screen>
      <Title>Exercises</Title>
      <Subtitle>Search the library and check your ranks.</Subtitle>

      <TextInput
        style={styles.search}
        placeholder="Search by name or muscle"
        placeholderTextColor={colors.muted}
        value={q}
        onChangeText={setQ}
        onSubmitEditing={load}
      />

      <View style={styles.chipRow}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipContent}
        >
          {groups.map((g) => (
            <Pressable
              key={g}
              onPress={() => setMuscle(g)}
              style={[styles.chip, muscle === g && styles.chipOn]}
            >
              <Text style={[styles.chipText, muscle === g && styles.chipTextOn]}>{g}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.purpleBright} style={{ marginTop: 20 }} />
      ) : (
        <ScrollView
          style={styles.list}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        >
          {exercises.map((ex) => (
            <Pressable key={ex.id} onPress={() => setSelected(ex)}>
              <Card>
                <View style={styles.row}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.name}>{ex.name}</Text>
                    <Text style={styles.meta}>
                      {ex.muscleGroup} · {ex.equipment}
                    </Text>
                  </View>
                  <RankBadge rank={ex.stats.rank} label={ex.stats.label} />
                </View>
                <View style={styles.progressWrap}>
                  <ProgressBar percent={ex.stats.percent} />
                </View>
                <Text style={styles.progressMeta}>
                  {(ex.stats.lifetimePounds ?? ex.stats.lifetimeReps).toLocaleString()} lbs
                  {ex.stats.next
                    ? ` · ${ex.stats.remaining.toLocaleString()} lbs to ${ex.stats.next.label}`
                    : ' · Max rank'}
                </Text>
              </Card>
            </Pressable>
          ))}
        </ScrollView>
      )}

      <Modal visible={!!selected} animationType="slide" transparent>
        <View style={styles.modalWrap}>
          <View style={styles.modalCard}>
            {selected ? (
              <>
                <Text style={styles.name}>{selected.name}</Text>
                <Text style={styles.meta}>
                  {selected.muscleGroup} · {selected.equipment}
                </Text>
                <RankBadge rank={selected.stats.rank} label={selected.stats.label} />
                <Text style={[styles.meta, { marginTop: 12 }]}>{selected.instructions}</Text>
                <Pressable style={styles.close} onPress={() => setSelected(null)}>
                  <Text style={{ color: colors.text, fontWeight: '800' }}>Close</Text>
                </Pressable>
              </>
            ) : null}
          </View>
        </View>
      </Modal>
    </Screen>
  )
}

const styles = StyleSheet.create({
  search: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    color: colors.text,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
    minHeight: 48,
  },
  chipRow: {
    height: 44,
    marginBottom: 12,
    flexGrow: 0,
    flexShrink: 0,
  },
  chipContent: {
    alignItems: 'center',
    paddingRight: 8,
  },
  chip: {
    flexGrow: 0,
    flexShrink: 0,
    paddingHorizontal: 14,
    height: 36,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
    marginRight: 8,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipOn: { backgroundColor: colors.purple, borderColor: colors.purple },
  chipText: {
    color: colors.muted,
    fontWeight: '700',
    fontSize: 13,
    includeFontPadding: false,
  },
  chipTextOn: { color: colors.text },
  list: { flex: 1 },
  listContent: { paddingBottom: 28 },
  row: { flexDirection: 'row', gap: 10, alignItems: 'center', marginBottom: 10 },
  name: { color: colors.text, fontWeight: '800', fontSize: 16 },
  meta: { color: colors.muted, fontSize: 12, marginTop: 2 },
  progressWrap: { marginTop: 2 },
  progressMeta: { color: colors.muted, fontSize: 12, marginTop: 8 },
  modalWrap: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.line,
  },
  close: {
    marginTop: 18,
    backgroundColor: colors.purple,
    borderRadius: 999,
    alignItems: 'center',
    paddingVertical: 12,
  },
})
