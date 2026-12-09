import cors from 'cors'
import express from 'express'
import { login, me, register, requireAuth } from './auth'
import { dashboardRouter } from './routes/dashboard'
import { exercisesRouter } from './routes/exercises'
import { inventoryRouter } from './routes/inventory'
import { progressRouter } from './routes/progress'
import { routinesRouter } from './routes/routines'
import { workoutsRouter } from './routes/workouts'
import { seedDefaultRoutines } from './db'

const app = express()
const PORT = Number(process.env.PORT ?? 3001)

app.use(cors())
app.use(express.json({ limit: '1mb' }))

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'fitgame-api' })
})

app.post('/auth/register', register)
app.post('/auth/login', (req, res) => {
  login(req, res)
})
app.get('/auth/me', requireAuth, (req, res) => {
  seedDefaultRoutines((req as any).user.id)
  me(req as any, res)
})

app.use('/api/dashboard', requireAuth, dashboardRouter)
app.use('/api/exercises', requireAuth, exercisesRouter)
app.use('/api/routines', requireAuth, routinesRouter)
app.use('/api/workouts', requireAuth, workoutsRouter)
app.use('/api/progress', requireAuth, progressRouter)
app.use('/api/inventory', requireAuth, inventoryRouter)

app.listen(PORT, '0.0.0.0', () => {
  console.log(`FitGame API listening on http://0.0.0.0:${PORT}`)
})
