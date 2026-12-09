# FitGame

Hevy-inspired workout tracker with ranks and loot chests.

## Stack

- **App:** React Native (Expo) — web + mobile
- **API:** Node.js (Express) + SQLite
- **Auth:** JWT accounts

## Features

- Dashboard (streak, volume, weekly chart, quick start)
- Live workout tracker (sets / reps / weight / rest timer / notes)
- Exercise library by muscle group + per-exercise ranks
- Custom routines (Push / Pull / Leg starters included)
- Progress (PRs, volume, body weight, ranks)
- Workout history
- Rank-up chests with RNG characterized loot

### Ranks (per exercise, lifetime pounds lifted = weight × reps)

Bronze 0 · Silver 2,500 · Gold 10,000 · Diamond 50,000 · Champion 150,000 lbs

### Chest loot

Common: Protein Shake, Dumbbell · Uncommon: Creatine · Rare: Lifting Straps · Epic: Lifting Belt · Legendary: Gym Plushie

## Run (web)

```bash
# Terminal 1
cd server && npm install && npm run dev

# Terminal 2
cd .. && npm install && npm start
```

Open **http://localhost:8081**
