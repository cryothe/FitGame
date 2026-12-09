import { Router } from 'express'
import { MUSCLE_GROUPS } from '../data/exercises'
import type { AuthedRequest } from '../auth'
import { getExercise, getExerciseStats, listExercises } from '../db'

export const exercisesRouter = Router()

exercisesRouter.get('/muscle-groups', (_req, res) => {
  res.json({ groups: ['All', ...MUSCLE_GROUPS] })
})

exercisesRouter.get('/', (req: AuthedRequest, res) => {
  const q = String(req.query.q ?? '')
  const muscle = String(req.query.muscle ?? 'All')
  const rows = listExercises(q, muscle) as {
    id: number
    name: string
    muscle_group: string
    equipment: string
    instructions: string
  }[]

  const userId = req.user!.id
  const data = rows.map((ex) => ({
    id: ex.id,
    name: ex.name,
    muscleGroup: ex.muscle_group,
    equipment: ex.equipment,
    instructions: ex.instructions,
    stats: getExerciseStats(userId, ex.id),
  }))
  res.json({ exercises: data })
})

exercisesRouter.get('/:id', (req: AuthedRequest, res) => {
  const id = Number(req.params.id)
  const ex = getExercise(id) as
    | { id: number; name: string; muscle_group: string; equipment: string; instructions: string }
    | undefined
  if (!ex) {
    res.status(404).json({ error: 'Exercise not found' })
    return
  }
  res.json({
    exercise: {
      id: ex.id,
      name: ex.name,
      muscleGroup: ex.muscle_group,
      equipment: ex.equipment,
      instructions: ex.instructions,
      stats: getExerciseStats(req.user!.id, ex.id),
    },
  })
})
