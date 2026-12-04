import { Router } from 'express'
import type { AuthedRequest } from '../auth'
import { db, getExercise } from '../db'

export const routinesRouter = Router()

function mapRoutine(row: { id: number; name: string; created_at: string }, userId: number) {
  const items = db
    .prepare(
      `SELECT re.*, e.name AS exercise_name, e.muscle_group
       FROM routine_exercises re
       JOIN exercises e ON e.id = re.exercise_id
       WHERE re.routine_id = ?
       ORDER BY re.order_index`,
    )
    .all(row.id) as {
    id: number
    exercise_id: number
    order_index: number
    default_sets: number
    default_reps: number
    default_weight: number
    exercise_name: string
    muscle_group: string
  }[]

  return {
    id: row.id,
    name: row.name,
    createdAt: row.created_at,
    exercises: items.map((i) => ({
      id: i.id,
      exerciseId: i.exercise_id,
      name: i.exercise_name,
      muscleGroup: i.muscle_group,
      orderIndex: i.order_index,
      defaultSets: i.default_sets,
      defaultReps: i.default_reps,
      defaultWeight: i.default_weight,
    })),
  }
}

routinesRouter.get('/', (req: AuthedRequest, res) => {
  const rows = db
    .prepare('SELECT * FROM routines WHERE user_id = ? ORDER BY created_at DESC')
    .all(req.user!.id) as { id: number; name: string; created_at: string }[]
  res.json({ routines: rows.map((r) => mapRoutine(r, req.user!.id)) })
})

routinesRouter.post('/', (req: AuthedRequest, res) => {
  const name = String(req.body?.name ?? '').trim()
  if (!name) {
    res.status(400).json({ error: 'Routine name is required' })
    return
  }
  const r = db.prepare('INSERT INTO routines (user_id, name) VALUES (?, ?)').run(req.user!.id, name)
  const row = db.prepare('SELECT * FROM routines WHERE id = ?').get(Number(r.lastInsertRowid)) as {
    id: number
    name: string
    created_at: string
  }
  res.status(201).json({ routine: mapRoutine(row, req.user!.id) })
})

routinesRouter.put('/:id', (req: AuthedRequest, res) => {
  const id = Number(req.params.id)
  const existing = db
    .prepare('SELECT * FROM routines WHERE id = ? AND user_id = ?')
    .get(id, req.user!.id)
  if (!existing) {
    res.status(404).json({ error: 'Routine not found' })
    return
  }

  const name = String(req.body?.name ?? '').trim()
  const exercises = Array.isArray(req.body?.exercises) ? req.body.exercises : null

  const tx = db.transaction(() => {
    if (name) {
      db.prepare('UPDATE routines SET name = ? WHERE id = ?').run(name, id)
    }
    if (exercises) {
      db.prepare('DELETE FROM routine_exercises WHERE routine_id = ?').run(id)
      const insert = db.prepare(
        `INSERT INTO routine_exercises
          (routine_id, exercise_id, order_index, default_sets, default_reps, default_weight)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      exercises.forEach((ex: any, idx: number) => {
        const exerciseId = Number(ex.exerciseId)
        if (!getExercise(exerciseId)) return
        insert.run(
          id,
          exerciseId,
          Number(ex.orderIndex ?? idx),
          Math.max(1, Number(ex.defaultSets ?? 3)),
          Math.max(1, Number(ex.defaultReps ?? 10)),
          Math.max(0, Number(ex.defaultWeight ?? 0)),
        )
      })
    }
  })
  tx()

  const row = db.prepare('SELECT * FROM routines WHERE id = ?').get(id) as {
    id: number
    name: string
    created_at: string
  }
  res.json({ routine: mapRoutine(row, req.user!.id) })
})

routinesRouter.delete('/:id', (req: AuthedRequest, res) => {
  const id = Number(req.params.id)
  const result = db
    .prepare('DELETE FROM routines WHERE id = ? AND user_id = ?')
    .run(id, req.user!.id)
  if (!result.changes) {
    res.status(404).json({ error: 'Routine not found' })
    return
  }
  res.json({ ok: true })
})
