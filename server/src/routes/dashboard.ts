import { Router } from 'express'
import type { AuthedRequest } from '../auth'
import { db, getUnopenedChests, seedDefaultRoutines } from '../db'

export const dashboardRouter = Router()

dashboardRouter.get('/', (req: AuthedRequest, res) => {
  const userId = req.user!.id
  seedDefaultRoutines(userId)

  const totalWorkouts = (
    db
      .prepare(
        `SELECT COUNT(*) AS c FROM workouts
         WHERE user_id = ? AND finished_at IS NOT NULL`,
      )
      .get(userId) as { c: number }
  ).c

  const totalVolume = (
    db
      .prepare(
        `SELECT COALESCE(SUM(total_volume), 0) AS v FROM workouts
         WHERE user_id = ? AND finished_at IS NOT NULL`,
      )
      .get(userId) as { v: number }
  ).v

  // Weekly activity (last 7 days)
  const weekly = db
    .prepare(
      `SELECT date(finished_at) AS day, COUNT(*) AS workouts,
              COALESCE(SUM(total_volume), 0) AS volume
       FROM workouts
       WHERE user_id = ? AND finished_at IS NOT NULL
         AND date(finished_at) >= date('now', '-6 days')
       GROUP BY date(finished_at)
       ORDER BY day`,
    )
    .all(userId) as { day: string; workouts: number; volume: number }[]

  const weekMap = new Map(weekly.map((w) => [w.day, w]))
  const weeklyActivity = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const key = d.toISOString().slice(0, 10)
    const row = weekMap.get(key)
    weeklyActivity.push({
      day: key,
      label: d.toLocaleDateString('en-US', { weekday: 'short' }),
      workouts: row?.workouts ?? 0,
      volume: row?.volume ?? 0,
    })
  }

  // Streak: consecutive days with a finished workout ending today or yesterday
  const days = db
    .prepare(
      `SELECT DISTINCT date(finished_at) AS day
       FROM workouts
       WHERE user_id = ? AND finished_at IS NOT NULL
       ORDER BY day DESC
       LIMIT 60`,
    )
    .all(userId) as { day: string }[]

  let streak = 0
  if (days.length) {
    const daySet = new Set(days.map((d) => d.day))
    const cursor = new Date()
    const today = cursor.toISOString().slice(0, 10)
    const yesterdayDate = new Date()
    yesterdayDate.setDate(yesterdayDate.getDate() - 1)
    const yesterday = yesterdayDate.toISOString().slice(0, 10)

    if (daySet.has(today) || daySet.has(yesterday)) {
      if (!daySet.has(today)) cursor.setDate(cursor.getDate() - 1)
      while (true) {
        const key = cursor.toISOString().slice(0, 10)
        if (!daySet.has(key)) break
        streak += 1
        cursor.setDate(cursor.getDate() - 1)
      }
    }
  }

  const recent = db
    .prepare(
      `SELECT id, name, finished_at, duration_sec, total_volume
       FROM workouts
       WHERE user_id = ? AND finished_at IS NOT NULL
       ORDER BY finished_at DESC
       LIMIT 5`,
    )
    .all(userId)

  const routines = db
    .prepare(
      `SELECT id, name FROM routines WHERE user_id = ? ORDER BY created_at DESC LIMIT 5`,
    )
    .all(userId)

  const unopenedChests = getUnopenedChests(userId)

  res.json({
    welcomeName: req.user!.displayName,
    stats: {
      totalWorkouts,
      totalVolume,
      streak,
      unopenedChests: unopenedChests.length,
    },
    weeklyActivity,
    recentWorkouts: recent.map((w: any) => ({
      id: w.id,
      name: w.name,
      finishedAt: w.finished_at,
      durationSec: w.duration_sec,
      totalVolume: w.total_volume,
    })),
    routines: routines.map((r: any) => ({ id: r.id, name: r.name })),
  })
})
