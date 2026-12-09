import { Platform } from 'react-native'

const DEFAULT_HOST = Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1'
export const API_URL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') ?? `http://${DEFAULT_HOST}:3001`

export type User = {
  id: number
  email: string
  displayName: string
  createdAt: string
}

type AuthResponse = { token: string; user: User }

async function parseError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string }
    if (data.error) return data.error
  } catch {
    // ignore
  }
  return `Request failed (${res.status})`
}

async function request<T>(
  path: string,
  options: RequestInit & { token?: string | null } = {},
): Promise<T> {
  const { token, headers, ...rest } = options
  const res = await fetch(`${API_URL}${path}`, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  })
  if (!res.ok) throw new Error(await parseError(res))
  return res.json() as Promise<T>
}

export async function registerAccount(input: {
  email: string
  password: string
  displayName: string
}): Promise<AuthResponse> {
  return request('/auth/register', { method: 'POST', body: JSON.stringify(input) })
}

export async function loginAccount(input: {
  email: string
  password: string
}): Promise<AuthResponse> {
  return request('/auth/login', { method: 'POST', body: JSON.stringify(input) })
}

export async function fetchMe(token: string): Promise<User> {
  const data = await request<{ user: User }>('/auth/me', { token })
  return data.user
}

export type DashboardData = {
  welcomeName: string
  stats: {
    totalWorkouts: number
    totalVolume: number
    streak: number
    unopenedChests: number
  }
  weeklyActivity: { day: string; label: string; workouts: number; volume: number }[]
  recentWorkouts: {
    id: number
    name: string
    finishedAt: string
    durationSec: number
    totalVolume: number
  }[]
  routines: { id: number; name: string }[]
}

export type Exercise = {
  id: number
  name: string
  muscleGroup: string
  equipment: string
  instructions: string
  stats: {
    lifetimePounds: number
    lifetimeReps: number
    rank: string
    label: string
    percent: number
    remaining: number
    next: { rank: string; label: string; min: number } | null
  }
}

export type Routine = {
  id: number
  name: string
  createdAt: string
  exercises: {
    id: number
    exerciseId: number
    name: string
    muscleGroup: string
    orderIndex: number
    defaultSets: number
    defaultReps: number
    defaultWeight: number
  }[]
}

export type WorkoutSet = {
  id: number
  setIndex: number
  weight: number
  reps: number
  completed: boolean
}

export type WorkoutExercise = {
  id: number
  exerciseId: number
  name: string
  muscleGroup: string
  orderIndex: number
  notes: string
  sets: WorkoutSet[]
}

export type Workout = {
  id: number
  name: string
  startedAt: string
  finishedAt: string | null
  durationSec: number | null
  totalVolume: number
  notes: string
  exercises: WorkoutExercise[]
}

export type InventoryItem = {
  id: string
  name: string
  rarity: string
  description: string
  emoji: string
  quantity: number
  owned: boolean
}

export const api = {
  dashboard: (token: string) => request<DashboardData>('/api/dashboard', { token }),
  exercises: (token: string, q = '', muscle = 'All') =>
    request<{ exercises: Exercise[] }>(
      `/api/exercises?q=${encodeURIComponent(q)}&muscle=${encodeURIComponent(muscle)}`,
      { token },
    ),
  muscleGroups: (token: string) =>
    request<{ groups: string[] }>('/api/exercises/muscle-groups', { token }),
  routines: (token: string) => request<{ routines: Routine[] }>('/api/routines', { token }),
  createRoutine: (token: string, name: string) =>
    request<{ routine: Routine }>('/api/routines', {
      method: 'POST',
      token,
      body: JSON.stringify({ name }),
    }),
  updateRoutine: (token: string, id: number, body: unknown) =>
    request<{ routine: Routine }>(`/api/routines/${id}`, {
      method: 'PUT',
      token,
      body: JSON.stringify(body),
    }),
  deleteRoutine: (token: string, id: number) =>
    request<{ ok: boolean }>(`/api/routines/${id}`, { method: 'DELETE', token }),
  activeWorkout: (token: string) =>
    request<{ workout: Workout | null }>('/api/workouts/active', { token }),
  workouts: (token: string) => request<{ workouts: Workout[] }>('/api/workouts', { token }),
  workout: (token: string, id: number) =>
    request<{ workout: Workout }>(`/api/workouts/${id}`, { token }),
  startWorkout: (token: string, body: { name?: string; routineId?: number }) =>
    request<{ workout: Workout }>('/api/workouts/start', {
      method: 'POST',
      token,
      body: JSON.stringify(body),
    }),
  addExercise: (
    token: string,
    workoutId: number,
    body: { exerciseId: number; sets?: number; reps?: number; weight?: number },
  ) =>
    request<{ workout: Workout }>(`/api/workouts/${workoutId}/exercises`, {
      method: 'POST',
      token,
      body: JSON.stringify(body),
    }),
  patchSet: (
    token: string,
    setId: number,
    body: { weight?: number; reps?: number; completed?: boolean },
  ) =>
    request<{ workout: Workout }>(`/api/workouts/sets/${setId}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify(body),
    }),
  addSet: (token: string, workoutExerciseId: number) =>
    request<{ workout: Workout }>(`/api/workouts/exercises/${workoutExerciseId}/sets`, {
      method: 'POST',
      token,
    }),
  deleteSet: (token: string, setId: number) =>
    request<{ workout: Workout }>(`/api/workouts/sets/${setId}`, {
      method: 'DELETE',
      token,
    }),
  setNotes: (token: string, workoutExerciseId: number, notes: string) =>
    request<{ workout: Workout }>(`/api/workouts/exercises/${workoutExerciseId}/notes`, {
      method: 'PATCH',
      token,
      body: JSON.stringify({ notes }),
    }),
  finishWorkout: (token: string, id: number) =>
    request<{
      workout: Workout
      totalPounds: number
      rankUps: { exerciseId: number; from: string; to: string }[]
      chestsAwarded: number[]
    }>(`/api/workouts/${id}/finish`, { method: 'POST', token }),
  cancelWorkout: (token: string, id: number) =>
    request<{ ok: boolean }>(`/api/workouts/${id}`, { method: 'DELETE', token }),
  progress: (token: string) => request<any>('/api/progress', { token }),
  exerciseProgress: (token: string, exerciseId: number) =>
    request<any>(`/api/progress/exercise/${exerciseId}`, { token }),
  addBodyWeight: (token: string, weight: number) =>
    request<any>('/api/progress/body-weight', {
      method: 'POST',
      token,
      body: JSON.stringify({ weight }),
    }),
  inventory: (token: string) =>
    request<{ items: InventoryItem[]; chests: any[]; unopenedCount: number }>(
      '/api/inventory',
      { token },
    ),
  openChest: (token: string, id: number) =>
    request<{ item: InventoryItem; inventory: InventoryItem[]; unopenedCount: number }>(
      `/api/inventory/chests/${id}/open`,
      { method: 'POST', token },
    ),
}
