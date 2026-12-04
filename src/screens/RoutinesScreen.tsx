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
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import { api, type Exercise, type Routine } from '../api'
import { useAuth } from '../auth/AuthContext'
import { Card, GhostButton, PrimaryButton, Screen, Subtitle, Title } from '../components/ui'
import { colors } from '../theme'

export function RoutinesScreen() {
  const { token } = useAuth()
  const nav = useNavigation<any>()
  const [routines, setRoutines] = useState<Routine[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<Routine | null>(null)
  const [name, setName] = useState('')
  const [pickerOpen, setPickerOpen] = useState(false)
  const [library, setLibrary] = useState<Exercise[]>([])

  const load = useCallback(async () => {
    if (!token) return
    setLoading(true)
    try {
      const data = await api.routines(token)
      setRoutines(data.routines)
    } finally {
      setLoading(false)
    }
  }, [token])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  async function createRoutine() {
    if (!token) return
    const created = await api.createRoutine(token, 'New Routine')
    setEditing(created.routine)
    setName(created.routine.name)
    await load()
  }

  async function saveEditing() {
    if (!token || !editing) return
    await api.updateRoutine(token, editing.id, {
      name: name.trim() || editing.name,
      exercises: editing.exercises.map((e, idx) => ({
        exerciseId: e.exerciseId,
        orderIndex: idx,
        defaultSets: e.defaultSets,
        defaultReps: e.defaultReps,
        defaultWeight: e.defaultWeight,
      })),
    })
    setEditing(null)
    await load()
  }

  async function startRoutine(routine: Routine) {
    if (!token) return
    const active = await api.activeWorkout(token)
    if (!active.workout) {
      await api.startWorkout(token, { routineId: routine.id })
    }
    nav.navigate('Workout')
  }

  return (
    <Screen>
      <Title>Routines</Title>
      <Subtitle>Build reusable templates and launch them fast.</Subtitle>
      <PrimaryButton label="Create routine" onPress={createRoutine} />

      {loading ? (
        <ActivityIndicator style={{ marginTop: 20 }} color={colors.purpleBright} />
      ) : (
        <ScrollView style={{ marginTop: 12 }} showsVerticalScrollIndicator={false}>
          {routines.map((r) => (
            <Card key={r.id}>
              <Text style={styles.name}>{r.name}</Text>
              <Text style={styles.meta}>{r.exercises.length} exercises</Text>
              {r.exercises.slice(0, 4).map((e) => (
                <Text key={e.id} style={styles.item}>
                  · {e.name} ({e.defaultSets}×{e.defaultReps})
                </Text>
              ))}
              <View style={styles.actions}>
                <PrimaryButton label="Start" onPress={() => startRoutine(r)} />
                <GhostButton
                  label="Edit"
                  onPress={() => {
                    setEditing(r)
                    setName(r.name)
                  }}
                />
                <GhostButton
                  label="Delete"
                  danger
                  onPress={async () => {
                    if (!token) return
                    await api.deleteRoutine(token, r.id)
                    await load()
                  }}
                />
              </View>
            </Card>
          ))}
          <View style={{ height: 24 }} />
        </ScrollView>
      )}

      <Modal visible={!!editing} animationType="slide">
        <Screen>
          <Title>Edit routine</Title>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Routine name"
            placeholderTextColor={colors.muted}
          />
          <ScrollView>
            {(editing?.exercises ?? []).map((e, idx) => (
              <Card key={`${e.exerciseId}-${idx}`}>
                <Text style={styles.name}>{e.name}</Text>
                <View style={styles.editRow}>
                  <Text style={styles.meta}>Sets</Text>
                  <TextInput
                    style={styles.smallInput}
                    keyboardType="number-pad"
                    value={String(e.defaultSets)}
                    onChangeText={(t) => {
                      const n = Number(t) || 1
                      setEditing((prev) =>
                        prev
                          ? {
                              ...prev,
                              exercises: prev.exercises.map((x, i) =>
                                i === idx ? { ...x, defaultSets: n } : x,
                              ),
                            }
                          : prev,
                      )
                    }}
                  />
                  <Text style={styles.meta}>Reps</Text>
                  <TextInput
                    style={styles.smallInput}
                    keyboardType="number-pad"
                    value={String(e.defaultReps)}
                    onChangeText={(t) => {
                      const n = Number(t) || 1
                      setEditing((prev) =>
                        prev
                          ? {
                              ...prev,
                              exercises: prev.exercises.map((x, i) =>
                                i === idx ? { ...x, defaultReps: n } : x,
                              ),
                            }
                          : prev,
                      )
                    }}
                  />
                </View>
                <View style={styles.actions}>
                  <GhostButton
                    label="Up"
                    onPress={() => {
                      if (idx === 0) return
                      setEditing((prev) => {
                        if (!prev) return prev
                        const next = [...prev.exercises]
                        ;[next[idx - 1], next[idx]] = [next[idx], next[idx - 1]]
                        return { ...prev, exercises: next }
                      })
                    }}
                  />
                  <GhostButton
                    label="Down"
                    onPress={() => {
                      setEditing((prev) => {
                        if (!prev || idx >= prev.exercises.length - 1) return prev
                        const next = [...prev.exercises]
                        ;[next[idx + 1], next[idx]] = [next[idx], next[idx + 1]]
                        return { ...prev, exercises: next }
                      })
                    }}
                  />
                  <GhostButton
                    label="Remove"
                    danger
                    onPress={() =>
                      setEditing((prev) =>
                        prev
                          ? { ...prev, exercises: prev.exercises.filter((_, i) => i !== idx) }
                          : prev,
                      )
                    }
                  />
                </View>
              </Card>
            ))}
          </ScrollView>
          <PrimaryButton
            label="Add exercise"
            onPress={async () => {
              if (!token) return
              const data = await api.exercises(token)
              setLibrary(data.exercises)
              setPickerOpen(true)
            }}
          />
          <View style={{ height: 8 }} />
          <PrimaryButton label="Save" onPress={saveEditing} />
          <View style={{ height: 8 }} />
          <GhostButton label="Close" onPress={() => setEditing(null)} />
        </Screen>
      </Modal>

      <Modal visible={pickerOpen} animationType="slide">
        <Screen>
          <Title>Pick exercise</Title>
          <ScrollView>
            {library.map((ex) => (
              <Pressable
                key={ex.id}
                style={styles.pick}
                onPress={() => {
                  setEditing((prev) =>
                    prev
                      ? {
                          ...prev,
                          exercises: [
                            ...prev.exercises,
                            {
                              id: Date.now(),
                              exerciseId: ex.id,
                              name: ex.name,
                              muscleGroup: ex.muscleGroup,
                              orderIndex: prev.exercises.length,
                              defaultSets: 3,
                              defaultReps: 10,
                              defaultWeight: 0,
                            },
                          ],
                        }
                      : prev,
                  )
                  setPickerOpen(false)
                }}
              >
                <Text style={styles.name}>{ex.name}</Text>
                <Text style={styles.meta}>{ex.muscleGroup}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <GhostButton label="Close" onPress={() => setPickerOpen(false)} />
        </Screen>
      </Modal>
    </Screen>
  )
}

const styles = StyleSheet.create({
  name: { color: colors.text, fontWeight: '800', fontSize: 16 },
  meta: { color: colors.muted, fontSize: 12, marginTop: 2 },
  item: { color: colors.muted, marginTop: 4, fontSize: 13 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  input: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    color: colors.text,
    padding: 12,
    marginBottom: 10,
  },
  editRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  smallInput: {
    width: 56,
    backgroundColor: colors.bgElevated,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.line,
    color: colors.text,
    textAlign: 'center',
    paddingVertical: 6,
  },
  pick: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
})
