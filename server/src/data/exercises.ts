export type SeedExercise = {
  name: string
  muscleGroup: string
  equipment: string
  instructions: string
}

export const MUSCLE_GROUPS = [
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Legs',
  'Glutes',
  'Abs',
  'Cardio',
  'Full Body',
] as const

export const SEED_EXERCISES: SeedExercise[] = [
  { name: 'Barbell Bench Press', muscleGroup: 'Chest', equipment: 'Barbell', instructions: 'Lie on a flat bench, lower the bar to mid-chest, press up until arms lock out. Keep feet planted and scapula retracted.' },
  { name: 'Incline Dumbbell Press', muscleGroup: 'Chest', equipment: 'Dumbbells', instructions: 'Set bench to ~30–45°. Press dumbbells up and slightly together without banging them.' },
  { name: 'Cable Fly', muscleGroup: 'Chest', equipment: 'Cable', instructions: 'With a slight bend in the elbows, bring handles together in an arc, squeeze chest, return slowly.' },
  { name: 'Push-Up', muscleGroup: 'Chest', equipment: 'Bodyweight', instructions: 'Hands under shoulders, body straight, lower chest near floor, press up.' },
  { name: 'Chest Dip', muscleGroup: 'Chest', equipment: 'Dip bars', instructions: 'Lean slightly forward, lower until upper arms are parallel, press up.' },

  { name: 'Barbell Deadlift', muscleGroup: 'Back', equipment: 'Barbell', instructions: 'Hinge at hips, grip bar, brace core, drive through floor to stand tall. Keep bar close.' },
  { name: 'Pull-Up', muscleGroup: 'Back', equipment: 'Pull-up bar', instructions: 'Hang with arms extended, pull chin above bar, lower with control.' },
  { name: 'Lat Pulldown', muscleGroup: 'Back', equipment: 'Cable', instructions: 'Pull bar to upper chest, elbows down and back, squeeze lats, return slowly.' },
  { name: 'Seated Cable Row', muscleGroup: 'Back', equipment: 'Cable', instructions: 'Pull handle to torso, squeeze shoulder blades, avoid shrugging.' },
  { name: 'Dumbbell Row', muscleGroup: 'Back', equipment: 'Dumbbells', instructions: 'Hinge support on bench, row dumbbell to hip, keep torso stable.' },

  { name: 'Overhead Press', muscleGroup: 'Shoulders', equipment: 'Barbell', instructions: 'Press bar from front rack to overhead lockout. Brace core, avoid excessive lean.' },
  { name: 'Lateral Raise', muscleGroup: 'Shoulders', equipment: 'Dumbbells', instructions: 'Raise dumbbells to sides until arms are parallel, lead with elbows, lower slowly.' },
  { name: 'Face Pull', muscleGroup: 'Shoulders', equipment: 'Cable', instructions: 'Pull rope to face with elbows high, externally rotate at the end.' },
  { name: 'Arnold Press', muscleGroup: 'Shoulders', equipment: 'Dumbbells', instructions: 'Start palms facing you, rotate out while pressing overhead.' },

  { name: 'Barbell Curl', muscleGroup: 'Biceps', equipment: 'Barbell', instructions: 'Curl bar to shoulders without swinging, squeeze, lower under control.' },
  { name: 'Dumbbell Curl', muscleGroup: 'Biceps', equipment: 'Dumbbells', instructions: 'Curl with palms up, keep elbows pinned, alternate or simultaneous.' },
  { name: 'Hammer Curl', muscleGroup: 'Biceps', equipment: 'Dumbbells', instructions: 'Neutral grip curls emphasizing brachialis and forearms.' },
  { name: 'Cable Curl', muscleGroup: 'Biceps', equipment: 'Cable', instructions: 'Curl cable attachment, keep constant tension through the range.' },

  { name: 'Tricep Pushdown', muscleGroup: 'Triceps', equipment: 'Cable', instructions: 'Push cable down to lockout, keep elbows tucked, squeeze triceps.' },
  { name: 'Skull Crusher', muscleGroup: 'Triceps', equipment: 'Barbell', instructions: 'Lower bar toward forehead by bending elbows, extend back up.' },
  { name: 'Overhead Tricep Extension', muscleGroup: 'Triceps', equipment: 'Dumbbells', instructions: 'Lower weight behind head, extend arms overhead without flaring elbows wide.' },
  { name: 'Close-Grip Bench Press', muscleGroup: 'Triceps', equipment: 'Barbell', instructions: 'Hands just inside shoulder width, lower to chest, press up focusing on triceps.' },

  { name: 'Back Squat', muscleGroup: 'Legs', equipment: 'Barbell', instructions: 'Bar on upper back, sit hips down and back, knees track toes, drive up.' },
  { name: 'Leg Press', muscleGroup: 'Legs', equipment: 'Machine', instructions: 'Feet mid-platform, lower until knees ~90°, press without locking harshly.' },
  { name: 'Romanian Deadlift', muscleGroup: 'Legs', equipment: 'Barbell', instructions: 'Soft knees, hinge hips back, feel hamstrings, return to stand.' },
  { name: 'Walking Lunge', muscleGroup: 'Legs', equipment: 'Dumbbells', instructions: 'Step forward into lunge, back knee nearly touches, drive through front heel.' },
  { name: 'Leg Curl', muscleGroup: 'Legs', equipment: 'Machine', instructions: 'Curl heels toward glutes, control the eccentric.' },
  { name: 'Leg Extension', muscleGroup: 'Legs', equipment: 'Machine', instructions: 'Extend knees fully without slamming, squeeze quads at top.' },
  { name: 'Calf Raise', muscleGroup: 'Legs', equipment: 'Machine', instructions: 'Rise onto toes, pause, lower heels through full stretch.' },

  { name: 'Hip Thrust', muscleGroup: 'Glutes', equipment: 'Barbell', instructions: 'Upper back on bench, drive hips up, squeeze glutes at top, chin tucked.' },
  { name: 'Glute Bridge', muscleGroup: 'Glutes', equipment: 'Bodyweight', instructions: 'Lie on back, drive hips up, squeeze glutes, lower with control.' },
  { name: 'Cable Kickback', muscleGroup: 'Glutes', equipment: 'Cable', instructions: 'Kick leg back against cable resistance without arching lower back.' },

  { name: 'Hanging Leg Raise', muscleGroup: 'Abs', equipment: 'Pull-up bar', instructions: 'Raise legs with controlled tempo, avoid swinging, lower slowly.' },
  { name: 'Cable Crunch', muscleGroup: 'Abs', equipment: 'Cable', instructions: 'Kneel, crunch elbows toward hips, flex spine, return controlled.' },
  { name: 'Plank', muscleGroup: 'Abs', equipment: 'Bodyweight', instructions: 'Hold a straight line from head to heels, brace core, breathe steadily.' },
  { name: 'Ab Wheel Rollout', muscleGroup: 'Abs', equipment: 'Ab wheel', instructions: 'Roll forward while keeping ribs down, pull back using abs.' },

  { name: 'Treadmill Run', muscleGroup: 'Cardio', equipment: 'Treadmill', instructions: 'Steady or interval running. Track time and intensity.' },
  { name: 'Rowing Machine', muscleGroup: 'Cardio', equipment: 'Rower', instructions: 'Drive with legs, then hips, then arms. Reverse on return.' },
  { name: 'Jump Rope', muscleGroup: 'Cardio', equipment: 'Jump rope', instructions: 'Light bounces on balls of feet, relaxed shoulders, steady rhythm.' },
  { name: 'Assault Bike', muscleGroup: 'Cardio', equipment: 'Bike', instructions: 'Drive arms and legs together. Use for intervals or steady state.' },

  { name: 'Burpee', muscleGroup: 'Full Body', equipment: 'Bodyweight', instructions: 'Squat, plank, push-up optional, jump up. Keep a sustainable pace.' },
  { name: 'Kettlebell Swing', muscleGroup: 'Full Body', equipment: 'Kettlebell', instructions: 'Hinge and snap hips to swing bell to chest height. Arms stay loose.' },
  { name: 'Thruster', muscleGroup: 'Full Body', equipment: 'Barbell', instructions: 'Front squat into an overhead press in one fluid motion.' },
  { name: 'Farmer Carry', muscleGroup: 'Full Body', equipment: 'Dumbbells', instructions: 'Walk tall with heavy weights at sides. Brace core, short steps.' },
]
