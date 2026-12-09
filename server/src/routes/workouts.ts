import { Router } from 'express'
import type { AuthedRequest } from '../auth'
import {
  addLifetimePounds,
  createChest,
  db,
  getExercise,
} from '../db'

export const workoutsRouter = Router()

function loadWorkout(id: number, userId: number) {
  const workout = db
    .prepare('SELECT * FROM workouts WHERE id = ? AND user_id = ?')
    .get(id, userId) as
    | {
        id: number
        name: string
        started_at: string
        finished_at: string | null
        duration_sec: number | null
        total_volume: number
        notes: string
      }
    | undefined
  if (!workout) return null

  const exercises = db
    .prepare(
      `SELECT we.*, e.name AS exercise_name, e.muscle_group
       FROM workout_exercises we
       JOIN exercises e ON e.id = we.exercise_id
       WHERE we.workout_id = ?
       ORDER BY we.order_index`,
    )
    .all(id) as {
    id: number
    exercise_id: number
    order_index: number
    notes: string
    exercise_name: string
    muscle_group: string
  }[]

  return {
    id: workout.id,
    name: workout.name,
    startedAt: workout.started_at,
    finishedAt: workout.finished_at,
    durationSec: workout.duration_sec,
    totalVolume: workout.total_volume,
    notes: workout.notes,
    exercises: exercises.map((ex) => {
      const sets = db
        .prepare(
          'SELECT * FROM workout_sets WHERE workout_exercise_id = ? ORDER BY set_index',
        )
        .all(ex.id) as {
        id: number
        set_index: number
        weight: number
        reps: number
        completed: number
      }[]
      return {
        id: ex.id,
        exerciseId: ex.exercise_id,
        name: ex.exercise_name,
        muscleGroup: ex.muscle_group,
        orderIndex: ex.order_index,
        notes: ex.notes,
        sets: sets.map((s) => ({
          id: s.id,
          setIndex: s.set_index,
          weight: s.weight,
          reps: s.reps,
          completed: Boolean(s.completed),
        })),
      }
    }),
  }
}

workoutsRouter.get('/', (req: AuthedRequest, res) => {
  const rows = db
    .prepare(
      `SELECT id FROM workouts
       WHERE user_id = ? AND finished_at IS NOT NULL
       ORDER BY finished_at DESC
       LIMIT 50`,
    )
    .all(req.user!.id) as { id: number }[]
  res.json({ workouts: rows.map((r) => loadWorkout(r.id, req.user!.id)) })
})

workoutsRouter.get('/active', (req: AuthedRequest, res) => {
  const row = db
    .prepare(
      `SELECT id FROM workouts
       WHERE user_id = ? AND finished_at IS NULL
       ORDER BY started_at DESC LIMIT 1`,
    )
    .get(req.user!.id) as { id: number } | undefined
  if (!row) {
    res.json({ workout: null })
    return
  }
  res.json({ workout: loadWorkout(row.id, req.user!.id) })
})

workoutsRouter.get('/:id', (req: AuthedRequest, res) => {
  const workout = loadWorkout(Number(req.params.id), req.user!.id)
  if (!workout) {
    res.status(404).json({ error: 'Workout not found' })
    return
  }
  res.json({ workout })
})

workoutsRouter.post('/start', (req: AuthedRequest, res) => {
  const userId = req.user!.id
  const existing = db
    .prepare('SELECT id FROM workouts WHERE user_id = ? AND finished_at IS NULL')
    .get(userId) as { id: number } | undefined
  if (existing) {
    res.status(409).json({
      error: 'You already have an active workout',
      workout: loadWorkout(existing.id, userId),
    })
    return
  }

  const routineId = req.body?.routineId ? Number(req.body.routineId) : null
  let name = String(req.body?.name ?? '').trim() || 'Workout'
  let routineItems: {
    exercise_id: number
    order_index: number
    default_sets: number
    default_reps: number
    default_weight: number
  }[] = []

  if (routineId) {
    const routine = db
      .prepare('SELECT * FROM routines WHERE id = ? AND user_id = ?')
      .get(routineId, userId) as { id: number; name: string } | undefined
    if (!routine) {
      res.status(404).json({ error: 'Routine not found' })
      return
    }
    name = routine.name
    routineItems = db
      .prepare(
        'SELECT * FROM routine_exercises WHERE routine_id = ? ORDER BY order_index',
      )
      .all(routineId) as typeof routineItems
  }

  const startedAt = new Date().toISOString()
  const tx = db.transaction(() => {
    const w = db
      .prepare(
        'INSERT INTO workouts (user_id, name, started_at) VALUES (?, ?, ?)',
      )
      .run(userId, name, startedAt)
    const workoutId = Number(w.lastInsertRowid)

    routineItems.forEach((item, idx) => {
      const we = db
        .prepare(
          `INSERT INTO workout_exercises (workout_id, exercise_id, order_index)
           VALUES (?, ?, ?)`,
        )
        .run(workoutId, item.exercise_id, item.order_index ?? idx)
      const weId = Number(we.lastInsertRowid)
      for (let s = 0; s < item.default_sets; s++) {
        db.prepare(
          `INSERT INTO workout_sets
            (workout_exercise_id, set_index, weight, reps, completed)
           VALUES (?, ?, ?, ?, 0)`,
        ).run(weId, s, item.default_weight, item.default_reps)
      }
    })

    return workoutId
  })

  const workoutId = tx()
  res.status(201).json({ workout: loadWorkout(workoutId, userId) })
})

workoutsRouter.post('/:id/exercises', (req: AuthedRequest, res) => {
  const workoutId = Number(req.params.id)
  const workout = db
    .prepare('SELECT * FROM workouts WHERE id = ? AND user_id = ? AND finished_at IS NULL')
    .get(workoutId, req.user!.id)
  if (!workout) {
    res.status(404).json({ error: 'Active workout not found' })
    return
  }

  const exerciseId = Number(req.body?.exerciseId)
  if (!getExercise(exerciseId)) {
    res.status(404).json({ error: 'Exercise not found' })
    return
  }

  const sets = Math.max(1, Number(req.body?.sets ?? 3))
  const reps = Math.max(0, Number(req.body?.reps ?? 10))
  const weight = Math.max(0, Number(req.body?.weight ?? 0))
  const maxOrder = db
    .prepare(
      'SELECT COALESCE(MAX(order_index), -1) AS m FROM workout_exercises WHERE workout_id = ?',
    )
    .get(workoutId) as { m: number }

  const tx = db.transaction(() => {
    const we = db
      .prepare(
        `INSERT INTO workout_exercises (workout_id, exercise_id, order_index)
         VALUES (?, ?, ?)`,
      )
      .run(workoutId, exerciseId, maxOrder.m + 1)
    const weId = Number(we.lastInsertRowid)
    for (let s = 0; s < sets; s++) {
      db.prepare(
        `INSERT INTO workout_sets
          (workout_exercise_id, set_index, weight, reps, completed)
         VALUES (?, ?, ?, ?, 0)`,
      ).run(weId, s, weight, reps)
    }
  })
  tx()
  res.status(201).json({ workout: loadWorkout(workoutId, req.user!.id) })
})

workoutsRouter.patch('/sets/:setId', (req: AuthedRequest, res) => {
  const setId = Number(req.params.setId)
  const row = db
    .prepare(
      `SELECT ws.*, w.id AS workout_id, w.user_id, w.finished_at
       FROM workout_sets ws
       JOIN workout_exercises we ON we.id = ws.workout_exercise_id
       JOIN workouts w ON w.id = we.workout_id
       WHERE ws.id = ?`,
    )
    .get(setId) as
    | {
        id: number
        workout_id: number
        user_id: number
        finished_at: string | null
        weight: number
        reps: number
        completed: number
      }
    | undefined

  if (!row || row.user_id !== req.user!.id) {
    res.status(404).json({ error: 'Set not found' })
    return
  }
  if (row.finished_at) {
    res.status(400).json({ error: 'Workout already finished' })
    return
  }

  let weight = req.body?.weight != null ? Number(req.body.weight) : row.weight
  const reps = req.body?.reps != null ? Number(req.body.reps) : row.reps
  const completed =
    req.body?.completed != null ? (req.body.completed ? 1 : 0) : row.completed

  // Guard against a common client race: blur saves real lbs, then Done
  // immediately PATCHes completed with a stale weight of 0.
  if (
    req.body?.weight != null &&
    Number(req.body.weight) === 0 &&
    row.weight > 0 &&
    req.body?.completed === true
  ) {
    weight = row.weight
  }

  db.prepare(
    'UPDATE workout_sets SET weight = ?, reps = ?, completed = ? WHERE id = ?',
  ).run(weight, reps, completed, setId)

  res.json({ workout: loadWorkout(row.workout_id, req.user!.id) })
})

workoutsRouter.post('/exercises/:workoutExerciseId/sets', (req: AuthedRequest, res) => {
  const weId = Number(req.params.workoutExerciseId)
  const row = db
    .prepare(
      `SELECT we.*, w.user_id, w.finished_at, w.id AS workout_id
       FROM workout_exercises we
       JOIN workouts w ON w.id = we.workout_id
       WHERE we.id = ?`,
    )
    .get(weId) as
    | { id: number; user_id: number; finished_at: string | null; workout_id: number }
    | undefined

  if (!row || row.user_id !== req.user!.id || row.finished_at) {
    res.status(404).json({ error: 'Workout exercise not found' })
    return
  }

  const max = db
    .prepare(
      'SELECT COALESCE(MAX(set_index), -1) AS m FROM workout_sets WHERE workout_exercise_id = ?',
    )
    .get(weId) as { m: number }

  const last = db
    .prepare(
      'SELECT weight, reps FROM workout_sets WHERE workout_exercise_id = ? ORDER BY set_index DESC LIMIT 1',
    )
    .get(weId) as { weight: number; reps: number } | undefined

  db.prepare(
    `INSERT INTO workout_sets (workout_exercise_id, set_index, weight, reps, completed)
     VALUES (?, ?, ?, ?, 0)`,
  ).run(weId, max.m + 1, last?.weight ?? 0, last?.reps ?? 10)

  res.status(201).json({ workout: loadWorkout(row.workout_id, req.user!.id) })
})

workoutsRouter.delete('/sets/:setId', (req: AuthedRequest, res) => {
  const setId = Number(req.params.setId)
  const row = db
    .prepare(
      `SELECT ws.id, w.id AS workout_id, w.user_id, w.finished_at
       FROM workout_sets ws
       JOIN workout_exercises we ON we.id = ws.workout_exercise_id
       JOIN workouts w ON w.id = we.workout_id
       WHERE ws.id = ?`,
    )
    .get(setId) as
    | { id: number; workout_id: number; user_id: number; finished_at: string | null }
    | undefined

  if (!row || row.user_id !== req.user!.id || row.finished_at) {
    res.status(404).json({ error: 'Set not found' })
    return
  }
  db.prepare('DELETE FROM workout_sets WHERE id = ?').run(setId)
  res.json({ workout: loadWorkout(row.workout_id, req.user!.id) })
})

workoutsRouter.patch('/exercises/:workoutExerciseId/notes', (req: AuthedRequest, res) => {
  const weId = Number(req.params.workoutExerciseId)
  const notes = String(req.body?.notes ?? '')
  const row = db
    .prepare(
      `SELECT we.id, w.id AS workout_id, w.user_id, w.finished_at
       FROM workout_exercises we
       JOIN workouts w ON w.id = we.workout_id
       WHERE we.id = ?`,
    )
    .get(weId) as
    | { id: number; workout_id: number; user_id: number; finished_at: string | null }
    | undefined

  if (!row || row.user_id !== req.user!.id || row.finished_at) {
    res.status(404).json({ error: 'Workout exercise not found' })
    return
  }
  db.prepare('UPDATE workout_exercises SET notes = ? WHERE id = ?').run(notes, weId)
  res.json({ workout: loadWorkout(row.workout_id, req.user!.id) })
})

workoutsRouter.post('/:id/finish', (req: AuthedRequest, res) => {
  const workoutId = Number(req.params.id)
  const userId = req.user!.id
  const workout = db
    .prepare('SELECT * FROM workouts WHERE id = ? AND user_id = ? AND finished_at IS NULL')
    .get(workoutId, userId) as
    | { id: number; started_at: string }
    | undefined

  if (!workout) {
    res.status(404).json({ error: 'Active workout not found' })
    return
  }

  const finishedAt = new Date().toISOString()
  const durationSec = Math.max(
    0,
    Math.round((Date.parse(finishedAt) - Date.parse(workout.started_at)) / 1000),
  )

  const sets = db
    .prepare(
      `SELECT ws.weight, ws.reps, ws.completed, we.exercise_id
       FROM workout_sets ws
       JOIN workout_exercises we ON we.id = ws.workout_exercise_id
       WHERE we.workout_id = ?`,
    )
    .all(workoutId) as {
    weight: number
    reps: number
    completed: number
    exercise_id: number
  }[]

  let totalVolume = 0
  const poundsByExercise = new Map<number, number>()
  for (const s of sets) {
    if (!s.completed) continue
    const setPounds = s.weight * s.reps
    totalVolume += setPounds
    poundsByExercise.set(
      s.exercise_id,
      (poundsByExercise.get(s.exercise_id) ?? 0) + setPounds,
    )
  }

  const chestsAwarded: number[] = []
  const rankUps: { exerciseId: number; from: string; to: string }[] = []

  const tx = db.transaction(() => {
    db.prepare(
      `UPDATE workouts
       SET finished_at = ?, duration_sec = ?, total_volume = ?
       WHERE id = ?`,
    ).run(finishedAt, durationSec, totalVolume, workoutId)

    for (const [exerciseId, pounds] of poundsByExercise) {
      const result = addLifetimePounds(userId, exerciseId, pounds)
      if (result.rankedUp) {
        rankUps.push({
          exerciseId,
          from: result.previousRank,
          to: result.newRank,
        })
        const chestId = createChest(
          userId,
          `Ranked up to ${result.newRank}`,
          exerciseId,
        )
        chestsAwarded.push(chestId)
      }
    }
  })
  tx()

  res.json({
    workout: loadWorkout(workoutId, userId),
    totalPounds: Math.round(totalVolume),
    rankUps,
    chestsAwarded,
  })
})

workoutsRouter.delete('/:id', (req: AuthedRequest, res) => {
  const id = Number(req.params.id)
  const result = db
    .prepare('DELETE FROM workouts WHERE id = ? AND user_id = ? AND finished_at IS NULL')
    .run(id, req.user!.id)
  if (!result.changes) {
    res.status(404).json({ error: 'Active workout not found' })
    return
  }
  res.json({ ok: true })
})
