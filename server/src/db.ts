import Database from 'better-sqlite3'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { SEED_EXERCISES } from './data/exercises'
import { ITEM_CATALOG, rankForPounds, type Rank } from './data/items'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.join(__dirname, '..', 'data')
fs.mkdirSync(dataDir, { recursive: true })

export const db = new Database(path.join(dataDir, 'fitgame.sqlite'))
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    display_name TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS exercises (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    muscle_group TEXT NOT NULL,
    equipment TEXT NOT NULL,
    instructions TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS exercise_stats (
    user_id INTEGER NOT NULL,
    exercise_id INTEGER NOT NULL,
    lifetime_reps INTEGER NOT NULL DEFAULT 0,
    current_rank TEXT NOT NULL DEFAULT 'bronze',
    PRIMARY KEY (user_id, exercise_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS routines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS routine_exercises (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    routine_id INTEGER NOT NULL,
    exercise_id INTEGER NOT NULL,
    order_index INTEGER NOT NULL DEFAULT 0,
    default_sets INTEGER NOT NULL DEFAULT 3,
    default_reps INTEGER NOT NULL DEFAULT 10,
    default_weight REAL NOT NULL DEFAULT 0,
    FOREIGN KEY (routine_id) REFERENCES routines(id) ON DELETE CASCADE,
    FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS workouts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    started_at TEXT NOT NULL,
    finished_at TEXT,
    duration_sec INTEGER,
    total_volume REAL NOT NULL DEFAULT 0,
    notes TEXT NOT NULL DEFAULT '',
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS workout_exercises (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    workout_id INTEGER NOT NULL,
    exercise_id INTEGER NOT NULL,
    order_index INTEGER NOT NULL DEFAULT 0,
    notes TEXT NOT NULL DEFAULT '',
    FOREIGN KEY (workout_id) REFERENCES workouts(id) ON DELETE CASCADE,
    FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS workout_sets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    workout_exercise_id INTEGER NOT NULL,
    set_index INTEGER NOT NULL,
    weight REAL NOT NULL DEFAULT 0,
    reps INTEGER NOT NULL DEFAULT 0,
    completed INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (workout_exercise_id) REFERENCES workout_exercises(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS body_weights (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    weight REAL NOT NULL,
    recorded_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS inventory (
    user_id INTEGER NOT NULL,
    item_id TEXT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, item_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS chests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    reason TEXT NOT NULL,
    exercise_id INTEGER,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    opened_at TEXT,
    reward_item_id TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS user_flags (
    user_id INTEGER PRIMARY KEY,
    seeded_routines INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`)

function seedExercises() {
  const count = db.prepare('SELECT COUNT(*) AS c FROM exercises').get() as { c: number }
  if (count.c > 0) return
  const insert = db.prepare(
    'INSERT INTO exercises (name, muscle_group, equipment, instructions) VALUES (?, ?, ?, ?)',
  )
  const tx = db.transaction(() => {
    for (const ex of SEED_EXERCISES) {
      insert.run(ex.name, ex.muscleGroup, ex.equipment, ex.instructions)
    }
  })
  tx()
}

seedExercises()

export type UserRow = {
  id: number
  email: string
  password_hash: string
  display_name: string
  created_at: string
}

export function findUserByEmail(email: string): UserRow | undefined {
  return db
    .prepare('SELECT * FROM users WHERE email = ? COLLATE NOCASE')
    .get(email.trim()) as UserRow | undefined
}

export function findUserById(id: number): UserRow | undefined {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined
}

export function createUser(email: string, passwordHash: string, displayName: string): UserRow {
  const result = db
    .prepare('INSERT INTO users (email, password_hash, display_name) VALUES (?, ?, ?)')
    .run(email.trim().toLowerCase(), passwordHash, displayName.trim())
  const user = findUserById(Number(result.lastInsertRowid))
  if (!user) throw new Error('Failed to create user')
  db.prepare('INSERT INTO user_flags (user_id, seeded_routines) VALUES (?, 0)').run(user.id)
  seedDefaultRoutines(user.id)
  return user
}

export function publicUser(user: UserRow) {
  return {
    id: user.id,
    email: user.email,
    displayName: user.display_name,
    createdAt: user.created_at,
  }
}

function findExerciseIdByName(name: string): number | undefined {
  const row = db.prepare('SELECT id FROM exercises WHERE name = ?').get(name) as
    | { id: number }
    | undefined
  return row?.id
}

export function seedDefaultRoutines(userId: number) {
  const flag = db.prepare('SELECT seeded_routines FROM user_flags WHERE user_id = ?').get(userId) as
    | { seeded_routines: number }
    | undefined
  if (flag?.seeded_routines) return

  const templates: { name: string; items: { exercise: string; sets: number; reps: number; weight: number }[] }[] = [
    {
      name: 'Push Day',
      items: [
        { exercise: 'Barbell Bench Press', sets: 4, reps: 8, weight: 135 },
        { exercise: 'Incline Dumbbell Press', sets: 3, reps: 10, weight: 50 },
        { exercise: 'Overhead Press', sets: 3, reps: 8, weight: 95 },
        { exercise: 'Lateral Raise', sets: 3, reps: 12, weight: 20 },
        { exercise: 'Tricep Pushdown', sets: 3, reps: 12, weight: 40 },
      ],
    },
    {
      name: 'Pull Day',
      items: [
        { exercise: 'Deadlift', sets: 3, reps: 5, weight: 185 },
        { exercise: 'Pull-Up', sets: 3, reps: 8, weight: 0 },
        { exercise: 'Seated Cable Row', sets: 3, reps: 10, weight: 100 },
        { exercise: 'Face Pull', sets: 3, reps: 15, weight: 30 },
        { exercise: 'Barbell Curl', sets: 3, reps: 10, weight: 65 },
      ],
    },
    {
      name: 'Leg Day',
      items: [
        { exercise: 'Back Squat', sets: 4, reps: 6, weight: 185 },
        { exercise: 'Romanian Deadlift', sets: 3, reps: 8, weight: 135 },
        { exercise: 'Leg Press', sets: 3, reps: 12, weight: 270 },
        { exercise: 'Walking Lunge', sets: 3, reps: 10, weight: 40 },
        { exercise: 'Calf Raise', sets: 3, reps: 15, weight: 100 },
      ],
    },
  ]

  // Fix deadlift name to match seed
  templates[1]!.items[0]!.exercise = 'Barbell Deadlift'

  const insertRoutine = db.prepare('INSERT INTO routines (user_id, name) VALUES (?, ?)')
  const insertItem = db.prepare(
    `INSERT INTO routine_exercises
      (routine_id, exercise_id, order_index, default_sets, default_reps, default_weight)
     VALUES (?, ?, ?, ?, ?, ?)`,
  )

  const tx = db.transaction(() => {
    for (const tpl of templates) {
      const r = insertRoutine.run(userId, tpl.name)
      const routineId = Number(r.lastInsertRowid)
      tpl.items.forEach((item, idx) => {
        const exId = findExerciseIdByName(item.exercise)
        if (!exId) return
        insertItem.run(routineId, exId, idx, item.sets, item.reps, item.weight)
      })
    }
    db.prepare(
      `INSERT INTO user_flags (user_id, seeded_routines) VALUES (?, 1)
       ON CONFLICT(user_id) DO UPDATE SET seeded_routines = 1`,
    ).run(userId)
  })
  tx()
}

export function listExercises(q?: string, muscle?: string) {
  let sql = 'SELECT * FROM exercises WHERE 1=1'
  const params: string[] = []
  if (muscle && muscle !== 'All') {
    sql += ' AND muscle_group = ?'
    params.push(muscle)
  }
  if (q?.trim()) {
    sql += ' AND (name LIKE ? OR muscle_group LIKE ? OR equipment LIKE ?)'
    const like = `%${q.trim()}%`
    params.push(like, like, like)
  }
  sql += ' ORDER BY muscle_group, name'
  return db.prepare(sql).all(...params)
}

export function getExercise(id: number) {
  return db.prepare('SELECT * FROM exercises WHERE id = ?').get(id)
}

export function getExerciseStats(userId: number, exerciseId: number) {
  const row = db
    .prepare('SELECT * FROM exercise_stats WHERE user_id = ? AND exercise_id = ?')
    .get(userId, exerciseId) as
    | { lifetime_reps: number; current_rank: string }
    | undefined
  // lifetime_reps column stores lifetime pounds lifted (weight × reps)
  const pounds = row?.lifetime_reps ?? 0
  return { lifetimePounds: pounds, lifetimeReps: pounds, ...rankForPounds(pounds) }
}

export function addLifetimePounds(userId: number, exerciseId: number, pounds: number): {
  previousRank: Rank
  newRank: Rank
  rankedUp: boolean
  lifetimePounds: number
} {
  const existing = db
    .prepare('SELECT lifetime_reps, current_rank FROM exercise_stats WHERE user_id = ? AND exercise_id = ?')
    .get(userId, exerciseId) as { lifetime_reps: number; current_rank: Rank } | undefined

  const previousPounds = existing?.lifetime_reps ?? 0
  const previousRank = (existing?.current_rank ?? rankForPounds(previousPounds).rank) as Rank
  const lifetimePounds = previousPounds + Math.max(0, Math.round(pounds))
  const newRank = rankForPounds(lifetimePounds).rank as Rank

  db.prepare(
    `INSERT INTO exercise_stats (user_id, exercise_id, lifetime_reps, current_rank)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id, exercise_id) DO UPDATE SET
       lifetime_reps = excluded.lifetime_reps,
       current_rank = excluded.current_rank`,
  ).run(userId, exerciseId, lifetimePounds, newRank)

  return {
    previousRank,
    newRank,
    rankedUp: previousRank !== newRank,
    lifetimePounds,
  }
}

/** @deprecated use addLifetimePounds */
export const addLifetimeReps = addLifetimePounds

export function createChest(userId: number, reason: string, exerciseId?: number) {
  const r = db
    .prepare('INSERT INTO chests (user_id, reason, exercise_id) VALUES (?, ?, ?)')
    .run(userId, reason, exerciseId ?? null)
  return Number(r.lastInsertRowid)
}

export function listChests(userId: number) {
  return db
    .prepare(
      `SELECT c.*, e.name AS exercise_name
       FROM chests c
       LEFT JOIN exercises e ON e.id = c.exercise_id
       WHERE c.user_id = ?
       ORDER BY c.created_at DESC`,
    )
    .all(userId)
}

export function getUnopenedChests(userId: number) {
  return db
    .prepare('SELECT * FROM chests WHERE user_id = ? AND opened_at IS NULL ORDER BY created_at')
    .all(userId)
}

export function openChest(userId: number, chestId: number, itemId: string) {
  const chest = db
    .prepare('SELECT * FROM chests WHERE id = ? AND user_id = ?')
    .get(chestId, userId) as { id: number; opened_at: string | null } | undefined
  if (!chest) return { error: 'Chest not found' as const }
  if (chest.opened_at) return { error: 'Chest already opened' as const }

  const tx = db.transaction(() => {
    db.prepare(
      `UPDATE chests SET opened_at = datetime('now'), reward_item_id = ? WHERE id = ?`,
    ).run(itemId, chestId)
    db.prepare(
      `INSERT INTO inventory (user_id, item_id, quantity) VALUES (?, ?, 1)
       ON CONFLICT(user_id, item_id) DO UPDATE SET quantity = quantity + 1`,
    ).run(userId, itemId)
  })
  tx()
  const item = ITEM_CATALOG.find((i) => i.id === itemId)!
  return { item }
}

export function getInventory(userId: number) {
  const owned = db
    .prepare('SELECT item_id, quantity FROM inventory WHERE user_id = ?')
    .all(userId) as { item_id: string; quantity: number }[]
  const map = new Map(owned.map((o) => [o.item_id, o.quantity]))
  return ITEM_CATALOG.map((item) => ({
    ...item,
    quantity: map.get(item.id) ?? 0,
    owned: (map.get(item.id) ?? 0) > 0,
  }))
}

export { ITEM_CATALOG, rankForPounds, rankForPounds as rankForReps }
