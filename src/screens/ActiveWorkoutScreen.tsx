import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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
import { api, type Exercise, type Workout } from '../api'
import { useAuth } from '../auth/AuthContext'
import {
  Card,
  GhostButton,
  PrimaryButton,
  RankBadge,
  Screen,
  Subtitle,
  Title,
  formatDuration,
} from '../components/ui'
import { colors } from '../theme'

type Draft = { weight: string; reps: string }

export function ActiveWorkoutScreen() {
  const { token } = useAuth()
  const [workout, setWorkout] = useState<Workout | null>(null)
  const [loading, setLoading] = useState(true)
  const [restLeft, setRestLeft] = useState(0)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [search, setSearch] = useState('')
  const [tick, setTick] = useState(0)
  const [rewardMsg, setRewardMsg] = useState<string | null>(null)
  const [drafts, setDrafts] = useState<Record<number, Draft>>({})
  const draftsRef = useRef(drafts)
  draftsRef.current = drafts
  /** Serialize PATCHes per set so blur + Done can't race and overwrite lbs with 0. */
  const patchChainRef = useRef<Record<number, Promise<unknown>>>({})

  const elapsed = useMemo(() => {
    if (!workout) return 0
    return Math.max(0, Math.floor((Date.now() - Date.parse(workout.startedAt)) / 1000))
  }, [workout, tick])

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (restLeft <= 0) return
    const id = setInterval(() => setRestLeft((r) => Math.max(0, r - 1)), 1000)
    return () => clearInterval(id)
  }, [restLeft])

  const load = useCallback(async () => {
    if (!token) return
    try {
      const data = await api.activeWorkout(token)
      setWorkout(data.workout)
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

  async function ensureStarted() {
    if (!token) return
    const active = await api.activeWorkout(token)
    if (active.workout) {
      setWorkout(active.workout)
      return
    }
    const started = await api.startWorkout(token, { name: 'Workout' })
    setWorkout(started.workout)
  }

  async function openPicker() {
    if (!token) return
    const data = await api.exercises(token, search)
    setExercises(data.exercises)
    setPickerOpen(true)
  }

  async function addExercise(ex: Exercise) {
    if (!token || !workout) return
    const updated = await api.addExercise(token, workout.id, {
      exerciseId: ex.id,
      sets: 3,
      reps: 10,
      weight: 0,
    })
    setWorkout(updated.workout)
    setPickerOpen(false)
  }

  function draftFor(set: { id: number; weight: number; reps: number }): Draft {
    return draftsRef.current[set.id] ?? { weight: String(set.weight), reps: String(set.reps) }
  }

  function valuesForSet(set: { id: number; weight: number; reps: number }) {
    const d = draftFor(set)
    let weight = Number(d.weight)
    let reps = Number(d.reps)
    if (!Number.isFinite(weight) || weight < 0) weight = set.weight
    if (!Number.isFinite(reps) || reps < 0) reps = set.reps
    return { weight, reps }
  }

  function setDraft(setId: number, field: 'weight' | 'reps', value: string) {
    setDrafts((prev) => {
      const base =
        prev[setId] ??
        (() => {
          for (const ex of workout?.exercises ?? []) {
            const s = ex.sets.find((x) => x.id === setId)
            if (s) return { weight: String(s.weight), reps: String(s.reps) }
          }
          return { weight: '0', reps: '0' }
        })()
      const next = { ...prev, [setId]: { ...base, [field]: value } }
      draftsRef.current = next
      return next
    })
  }

  function enqueuePatch(
    setId: number,
    patch: { weight?: number; reps?: number; completed?: boolean },
  ) {
    if (!token) return Promise.resolve()
    const prev = patchChainRef.current[setId] ?? Promise.resolve()
    const next = prev
      .catch(() => undefined)
      .then(async () => {
        const updated = await api.patchSet(token, setId, patch)
        setWorkout(updated.workout)
        return updated
      })
    patchChainRef.current[setId] = next
    return next
  }

  async function toggleSet(setId: number, completed: boolean) {
    if (!token || !workout) return
    let weight = 0
    let reps = 0
    for (const ex of workout.exercises) {
      const s = ex.sets.find((x) => x.id === setId)
      if (s) {
        ;({ weight, reps } = valuesForSet(s))
        break
      }
    }

    const nextCompleted = !completed
    // Keep drafts in sync with what we save — never drop typed lbs before the server ack.
    setDrafts((prev) => {
      const next = {
        ...prev,
        [setId]: { weight: String(weight), reps: String(reps) },
      }
      draftsRef.current = next
      return next
    })

    setWorkout((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        exercises: prev.exercises.map((ex) => ({
          ...ex,
          sets: ex.sets.map((s) =>
            s.id === setId ? { ...s, weight, reps, completed: nextCompleted } : s,
          ),
        })),
      }
    })

    try {
      await enqueuePatch(setId, { weight, reps, completed: nextCompleted })
    } catch {
      const data = await api.activeWorkout(token)
      setWorkout(data.workout)
    }
    if (nextCompleted) setRestLeft(90)
  }

  async function blurSet(setId: number, field: 'weight' | 'reps', value: string) {
    // Prefer the live draft (onChangeText) over blur event text — RN web can
    // fire blur with a stale/empty value right as Done is pressed.
    const draftVal = draftsRef.current[setId]?.[field] ?? value
    const n = Number(draftVal)
    if (!Number.isFinite(n) || n < 0) return
    setDraft(setId, field, String(n))
    // Do not clear drafts here — clearing caused Done to PATCH weight: 0.
    await enqueuePatch(setId, { [field]: n })
  }

  function localVolume(w: Workout) {
    return w.exercises.reduce((sum, ex) => {
      return (
        sum +
        ex.sets.reduce((s, set) => {
          if (!set.completed) return s
          const { weight, reps } = valuesForSet(set)
          return s + weight * reps
        }, 0)
      )
    }, 0)
  }

  /** Push every on-screen lbs/reps value to the API before finish. */
  async function flushAllSets(w: Workout) {
    if (!token) return w
    let latest = w
    for (const ex of w.exercises) {
      for (const set of ex.sets) {
        // Wait for any in-flight blur/Done patches first
        await (patchChainRef.current[set.id] ?? Promise.resolve()).catch(() => undefined)
        const current =
          latest.exercises.flatMap((e) => e.sets).find((s) => s.id === set.id) ?? set
        const { weight: nextWeight, reps: nextReps } = valuesForSet(current)
        if (
          nextWeight !== current.weight ||
          nextReps !== current.reps ||
          current.completed !== set.completed
        ) {
          const updated = await api.patchSet(token, set.id, {
            weight: nextWeight,
            reps: nextReps,
            completed: current.completed,
          })
          latest = updated.workout
        }
      }
    }
    setDrafts({})
    draftsRef.current = {}
    setWorkout(latest)
    return latest
  }

  async function finish() {
    if (!token || !workout) return
    const synced = await flushAllSets(workout)
    const previewLbs = Math.round(localVolume(synced))
    const result = await api.finishWorkout(token, synced.id)
    setWorkout(null)
    const pounds = Math.round(
      result.totalPounds || result.workout.totalVolume || previewLbs || 0,
    ).toLocaleString()
    if (result.chestsAwarded.length) {
      setRewardMsg(
        `You lifted ${pounds} lbs. Rank up! ${result.chestsAwarded.length} chest${result.chestsAwarded.length > 1 ? 's' : ''} earned — open them in Loot.`,
      )
    } else {
      setRewardMsg(`Workout saved — you lifted ${pounds} lbs.`)
    }
  }

  if (loading) {
    return (
      <Screen style={styles.center}>
        <ActivityIndicator color={colors.accent} size="large" />
      </Screen>
    )
  }

  if (!workout) {
    return (
      <Screen>
        <Title>Log workout</Title>
        <Subtitle>Start empty or pick a routine on Home.</Subtitle>
        {rewardMsg ? (
          <Card>
            <Text style={{ color: colors.text, fontWeight: '600' }}>{rewardMsg}</Text>
          </Card>
        ) : null}
        <PrimaryButton
          label="Start empty workout"
          onPress={async () => {
            setLoading(true)
            try {
              await ensureStarted()
            } finally {
              setLoading(false)
            }
          }}
        />
      </Screen>
    )
  }

  const volume = workout.exercises.reduce((sum, ex) => {
    return (
      sum +
      ex.sets.reduce((s, set) => {
        if (!set.completed) return s
        const d = draftFor(set)
        const w = Number(d.weight)
        const r = Number(d.reps)
        const weight = Number.isFinite(w) ? w : set.weight
        const reps = Number.isFinite(r) ? r : set.reps
        return s + weight * reps
      }, 0)
    )
  }, 0)

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Title>{workout.name}</Title>
            <Subtitle>
              {formatDuration(elapsed)} · {Math.round(volume).toLocaleString()} lbs
            </Subtitle>
          </View>
          {restLeft > 0 ? (
            <View style={styles.restChip}>
              <Text style={styles.restText}>Rest {restLeft}s</Text>
            </View>
          ) : null}
          <Pressable style={styles.finishBtn} onPress={finish}>
            <Text style={styles.finishText}>Finish</Text>
          </Pressable>
        </View>

        {workout.exercises.map((ex) => (
          <View key={ex.id} style={styles.exBlock}>
            <Text style={styles.exName}>{ex.name}</Text>
            <Text style={styles.exMeta}>{ex.muscleGroup}</Text>

            <View style={styles.tableHead}>
              <Text style={[styles.cell, styles.colSet]}>SET</Text>
              <Text style={[styles.cell, styles.colNum]}>PREVIOUS</Text>
              <Text style={[styles.cell, styles.colNum]}>LBS</Text>
              <Text style={[styles.cell, styles.colNum]}>REPS</Text>
              <Text style={[styles.cell, styles.colDone]} />
            </View>

            {ex.sets.map((set, idx) => {
              const draft = draftFor(set)
              return (
                <View key={set.id} style={styles.tableRow}>
                  <Text style={[styles.cell, styles.colSet, { color: colors.text }]}>{idx + 1}</Text>
                  <Text style={[styles.cell, styles.colNum, styles.prevCell]}>-</Text>
                  <TextInput
                    style={[styles.cellInput, styles.colNum]}
                    keyboardType="numeric"
                    value={draft.weight}
                    onChangeText={(t) => setDraft(set.id, 'weight', t)}
                    onEndEditing={(e) => blurSet(set.id, 'weight', e.nativeEvent.text)}
                  />
                  <TextInput
                    style={[styles.cellInput, styles.colNum]}
                    keyboardType="number-pad"
                    value={draft.reps}
                    onChangeText={(t) => setDraft(set.id, 'reps', t)}
                    onEndEditing={(e) => blurSet(set.id, 'reps', e.nativeEvent.text)}
                  />
                  <Pressable
                    onPress={() => toggleSet(set.id, set.completed)}
                    style={[styles.doneBtn, set.completed && styles.doneOn]}
                  >
                    <Text
                      style={{
                        color: set.completed ? '#fff' : colors.muted2,
                        fontWeight: '700',
                        fontSize: 14,
                      }}
                    >
                      {set.completed ? '✓' : ''}
                    </Text>
                  </Pressable>
                </View>
              )
            })}

            <View style={styles.rowActions}>
              <Pressable
                style={styles.linkBtn}
                onPress={async () => {
                  if (!token) return
                  const updated = await api.addSet(token, ex.id)
                  setWorkout(updated.workout)
                }}
              >
                <Text style={styles.linkBtnText}>+ Add Set</Text>
              </Pressable>
              {ex.sets.length > 1 ? (
                <Pressable
                  style={styles.linkBtn}
                  onPress={async () => {
                    if (!token) return
                    const last = ex.sets[ex.sets.length - 1]
                    const updated = await api.deleteSet(token, last.id)
                    setWorkout(updated.workout)
                  }}
                >
                  <Text style={[styles.linkBtnText, { color: colors.danger }]}>Remove</Text>
                </Pressable>
              ) : null}
            </View>

            <TextInput
              style={styles.notes}
              placeholder="Add notes here..."
              placeholderTextColor={colors.muted2}
              defaultValue={ex.notes}
              onEndEditing={async (e) => {
                if (!token) return
                const updated = await api.setNotes(token, ex.id, e.nativeEvent.text)
                setWorkout(updated.workout)
              }}
            />
          </View>
        ))}

        <Pressable style={styles.addExBtn} onPress={openPicker}>
          <Text style={styles.addExText}>Add Exercise</Text>
        </Pressable>

        <Pressable
          style={styles.cancelLink}
          onPress={async () => {
            const ok =
              typeof window !== 'undefined' && window.confirm
                ? window.confirm('Cancel workout? Progress for this session will be discarded.')
                : true
            if (!ok || !token || !workout) return
            await api.cancelWorkout(token, workout.id)
            setWorkout(null)
          }}
        >
          <Text style={styles.cancelText}>Discard Workout</Text>
        </Pressable>
        <View style={{ height: 28 }} />
      </ScrollView>

      <Modal visible={pickerOpen} animationType="slide">
        <Screen>
          <Title>Add exercise</Title>
          <TextInput
            style={styles.search}
            placeholder="Search exercises"
            placeholderTextColor={colors.muted}
            value={search}
            onChangeText={async (t) => {
              setSearch(t)
              if (!token) return
              const data = await api.exercises(token, t)
              setExercises(data.exercises)
            }}
          />
          <ScrollView>
            {exercises.map((ex) => (
              <Pressable key={ex.id} style={styles.pickRow} onPress={() => addExercise(ex)}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.exName}>{ex.name}</Text>
                  <Text style={styles.exMeta}>
                    {ex.muscleGroup} · {ex.equipment}
                  </Text>
                </View>
                <RankBadge rank={ex.stats.rank} label={ex.stats.label} />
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
  center: { alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  finishBtn: {
    backgroundColor: colors.accent,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  finishText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  restChip: {
    backgroundColor: colors.accentSoft,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  restText: { color: colors.accent, fontWeight: '700', fontSize: 13 },
  exBlock: {
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    paddingBottom: 16,
    marginBottom: 16,
  },
  exName: { color: colors.text, fontWeight: '700', fontSize: 16 },
  exMeta: { color: colors.muted, marginBottom: 12, marginTop: 2, fontSize: 12 },
  tableHead: { flexDirection: 'row', marginBottom: 8, alignItems: 'center' },
  tableRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  cell: { color: colors.muted2, fontSize: 11, fontWeight: '700', letterSpacing: 0.3 },
  prevCell: { color: colors.muted2, fontSize: 13, textAlign: 'center' },
  colSet: { width: 28 },
  colNum: { flex: 1, marginHorizontal: 3 },
  colDone: { width: 36 },
  cellInput: {
    backgroundColor: colors.card,
    borderRadius: 6,
    color: colors.text,
    paddingVertical: 10,
    paddingHorizontal: 6,
    textAlign: 'center',
    fontWeight: '600',
    fontSize: 15,
  },
  doneBtn: {
    width: 32,
    height: 32,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  rowActions: { flexDirection: 'row', gap: 16, marginTop: 6 },
  linkBtn: { paddingVertical: 6 },
  linkBtnText: { color: colors.accent, fontWeight: '700', fontSize: 14 },
  notes: {
    marginTop: 8,
    color: colors.muted,
    fontSize: 13,
    paddingVertical: 4,
  },
  addExBtn: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  addExText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  cancelLink: { alignItems: 'center', paddingVertical: 18 },
  cancelText: { color: colors.danger, fontWeight: '600', fontSize: 14 },
  search: {
    backgroundColor: colors.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.line,
    color: colors.text,
    padding: 12,
    marginBottom: 10,
  },
  pickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
})
