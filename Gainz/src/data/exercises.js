// Fixed lists used across the app: the kinds of exercise, the categories,
// and the pre-made exercises loaded into the database the first time the app opens.

// Kinds of exercise (see CLAUDE.md → Kinds of exercise).
// The key (e.g. 'weights') is what's stored in the database; the label is what you see.
export const KINDS = {
  weights: 'Weights',
  bodyweight: 'Bodyweight',
  cardio: 'Cardio',
  duration: 'Duration',
};

// Which values each kind records per set (see the sets table in src/db/database.js).
// For bodyweight exercises, 'weight' means the extra weight on top of my body weight.
export const SET_FIELDS = {
  weights: ['reps', 'weight'],
  bodyweight: ['reps', 'weight'],
  cardio: ['duration', 'distance'],
  duration: ['duration'],
};

// Column headings above the set fields
export const FIELD_LABELS = {
  weights: { reps: 'Reps', weight: 'kg' },
  bodyweight: { reps: 'Reps', weight: '+kg' },
  cardio: { duration: 'Time', distance: 'km' },
  duration: { duration: 'Time' },
};

// How many empty sets a new exercise gets when added to a day or template
export const DEFAULT_SET_COUNT = { weights: 3, bodyweight: 3, cardio: 1, duration: 1 };

// One-line explanation of each kind, shown when creating an exercise.
export const KIND_HINTS = {
  weights: 'Each set records reps × weight (kg).',
  bodyweight: 'Each set records reps, plus optional extra weight (kg). Your body weight counts towards volume.',
  cardio: 'Records time and distance (km).',
  duration: 'Records time only. Good for sports like badminton or tennis.',
};

export const CATEGORIES = [
  'Chest',
  'Back',
  'Legs',
  'Shoulders',
  'Arms',
  'Core',
  'Full body',
  'Cardio',
  'Sports',
];

// The first version of the pre-made list (42 exercises).
export const PREMADE_EXERCISES = [
  // Weights: reps × kg
  { name: 'Bench press', kind: 'weights', category: 'Chest' },
  { name: 'Incline dumbbell press', kind: 'weights', category: 'Chest' },
  { name: 'Barbell squat', kind: 'weights', category: 'Legs' },
  { name: 'Deadlift', kind: 'weights', category: 'Back' },
  { name: 'Romanian deadlift', kind: 'weights', category: 'Legs' },
  { name: 'Leg press', kind: 'weights', category: 'Legs' },
  { name: 'Overhead press', kind: 'weights', category: 'Shoulders' },
  { name: 'Dumbbell shoulder press', kind: 'weights', category: 'Shoulders' },
  { name: 'Lateral raise', kind: 'weights', category: 'Shoulders' },
  { name: 'Barbell row', kind: 'weights', category: 'Back' },
  { name: 'Lat pulldown', kind: 'weights', category: 'Back' },
  { name: 'Seated cable row', kind: 'weights', category: 'Back' },
  { name: 'Bicep curl', kind: 'weights', category: 'Arms' },
  { name: 'Tricep pushdown', kind: 'weights', category: 'Arms' },
  { name: 'Hip thrust', kind: 'weights', category: 'Legs' },
  { name: 'Calf raise', kind: 'weights', category: 'Legs' },
  { name: 'Dumbbell lunge', kind: 'weights', category: 'Legs' },

  // Bodyweight: reps (+ optional extra kg)
  { name: 'Push-ups', kind: 'bodyweight', category: 'Chest' },
  { name: 'Pull-ups', kind: 'bodyweight', category: 'Back' },
  { name: 'Chin-ups', kind: 'bodyweight', category: 'Back' },
  { name: 'Dips', kind: 'bodyweight', category: 'Chest' },
  { name: 'Bodyweight squat', kind: 'bodyweight', category: 'Legs' },
  { name: 'Sit-ups', kind: 'bodyweight', category: 'Core' },
  { name: 'Crunches', kind: 'bodyweight', category: 'Core' },
  { name: 'Leg raises', kind: 'bodyweight', category: 'Core' },
  { name: 'Burpees', kind: 'bodyweight', category: 'Full body' },
  { name: 'Mountain climbers', kind: 'bodyweight', category: 'Full body' },
  { name: 'Jumping jacks', kind: 'bodyweight', category: 'Full body' },

  // Cardio: duration + km
  { name: 'Running', kind: 'cardio', category: 'Cardio' },
  { name: 'Walking', kind: 'cardio', category: 'Cardio' },
  { name: 'Cycling', kind: 'cardio', category: 'Cardio' },
  { name: 'Swimming', kind: 'cardio', category: 'Cardio' },
  { name: 'Rowing machine', kind: 'cardio', category: 'Cardio' },
  { name: 'Elliptical', kind: 'cardio', category: 'Cardio' },

  // Duration: time only
  { name: 'Plank', kind: 'duration', category: 'Core' },
  { name: 'Side plank', kind: 'duration', category: 'Core' },
  { name: 'Yoga', kind: 'duration', category: 'Full body' },
  { name: 'Stretching', kind: 'duration', category: 'Full body' },
  { name: 'Climbing', kind: 'duration', category: 'Sports' },
  { name: 'Badminton', kind: 'duration', category: 'Sports' },
  { name: 'Tennis', kind: 'duration', category: 'Sports' },
  { name: 'Football', kind: 'duration', category: 'Sports' },
];
