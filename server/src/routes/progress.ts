import { Router } from 'express'
import type { AuthedRequest } from '../auth'
import { db, getExerciseStats, rankForPounds } from '../db'

export const progressRouter = Router()

progressRouter.get('/', (req: AuthedRequest, res) => {
  const userId = req.user!.id

  const volumeOverTime = db
    .prepare(
      `SELECT date(finished_at) AS day, COALESCE(SUM(total_volume), 0) AS volume,
              COUNT(*) AS workouts
       FROM workouts
       WHERE user_id = ? AND finished_at IS NOT NULL
         AND date(finished_at) >= date('now', '-29 days')
       GROUP BY date(finished_at)
       ORDER BY day`,
    )
    .all(userId)

  const frequency = db
    .prepare(
      `SELECT strftime('%W', finished_at) AS week, COUNT(*) AS workouts
       FROM workouts
       WHERE user_id = ? AND finished_at IS NOT NULL
         AND date(finished_at) >= date('now', '-56 days')
       GROUP BY week
       ORDER BY week`,
    )
    .all(userId)

  const bodyWeights = db
    .prepare(
      `SELECT id, weight, recorded_at FROM body_weights
       WHERE user_id = ? ORDER BY recorded_at DESC LIMIT 30`,
    )
    .all(userId)

  const ranks = db
    .prepare(
      `SELECT es.exercise_id, es.lifetime_reps, es.current_rank, e.name
       FROM exercise_stats es
       JOIN exercises e ON e.id = es.exercise_id
       WHERE es.user_id = ?
       ORDER BY es.lifetime_reps DESC`,
    )
    .all(userId) as {
    exercise_id: number
    lifetime_reps: number
    current_rank: string
    name: string
  }[]

  // Personal records: max weight*reps set and max weight per exercise
  const prs = db
    .prepare(
      `SELECT e.id AS exercise_id, e.name,
              MAX(ws.weight) AS max_weight,
              MAX(ws.weight * ws.reps) AS max_set_volume
       FROM workout_sets ws
       JOIN workout_exercises we ON we.id = ws.workout_exercise_id
       JOIN workouts w ON w.id = we.workout_id
       JOIN exercises e ON e.id = we.exercise_id
       WHERE w.user_id = ? AND ws.completed = 1 AND w.finished_at IS NOT NULL
       GROUP BY e.id
       ORDER BY max_weight DESC
       LIMIT 20`,
    )
    .all(userId)

  res.json({
    volumeOverTime: volumeOverTime.map((v: any) => ({
      day: v.day,
      volume: v.volume,
      workouts: v.workouts,
    })),
    frequency: frequency.map((f: any) => ({ week: f.week, workouts: f.workouts })),
    bodyWeights: bodyWeights.map((b: any) => ({
      id: b.id,
      weight: b.weight,
      recordedAt: b.recorded_at,
    })),
    ranks: ranks.map((r) => ({
      exerciseId: r.exercise_id,
      name: r.name,
      lifetimePounds: r.lifetime_reps,
      lifetimeReps: r.lifetime_reps,
      ...rankForPounds(r.lifetime_reps),
    })),
    personalRecords: prs.map((p: any) => ({
      exerciseId: p.exercise_id,
      name: p.name,
      maxWeight: p.max_weight,
      maxSetVolume: p.max_set_volume,
    })),
  })
})

progressRouter.get('/exercise/:exerciseId', (req: AuthedRequest, res) => {
  const userId = req.user!.id
  const exerciseId = Number(req.params.exerciseId)

  const history = db
    .prepare(
      `SELECT date(w.finished_at) AS day,
              MAX(ws.weight) AS max_weight,
              SUM(CASE WHEN ws.completed = 1 THEN ws.reps ELSE 0 END) AS total_reps,
              SUM(CASE WHEN ws.completed = 1 THEN ws.weight * ws.reps ELSE 0 END) AS volume
       FROM workout_sets ws
       JOIN workout_exercises we ON we.id = ws.workout_exercise_id
       JOIN workouts w ON w.id = we.workout_id
       WHERE w.user_id = ? AND we.exercise_id = ? AND w.finished_at IS NOT NULL
       GROUP BY date(w.finished_at)
       ORDER BY day`,
    )
    .all(userId, exerciseId)

  res.json({
    stats: getExerciseStats(userId, exerciseId),
    history: history.map((h: any) => ({
      day: h.day,
      maxWeight: h.max_weight,
      totalReps: h.total_reps,
      volume: h.volume,
    })),
  })
})

progressRouter.post('/body-weight', (req: AuthedRequest, res) => {
  const weight = Number(req.body?.weight)
  if (!Number.isFinite(weight) || weight <= 0) {
    res.status(400).json({ error: 'Enter a valid weight' })
    return
  }
  const r = db
    .prepare('INSERT INTO body_weights (user_id, weight) VALUES (?, ?)')
    .run(req.user!.id, weight)
  const row = db.prepare('SELECT * FROM body_weights WHERE id = ?').get(Number(r.lastInsertRowid)) as {
    id: number
    weight: number
    recorded_at: string
  }
  res.status(201).json({
    entry: { id: row.id, weight: row.weight, recordedAt: row.recorded_at },
  })
})
