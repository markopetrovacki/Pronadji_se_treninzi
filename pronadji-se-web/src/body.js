// Nazivi i pravila za ciljeve i telesne podatke. Vrednosti su iste kao na backendu.

const toOptions = (labels) => Object.entries(labels).map(([value, label]) => ({ value, label }))

export const GOALS = {
  weight_loss: 'Mršavljenje',
  recomposition: 'Smanjenje masti i jačanje mišića',
  muscle_gain: 'Povećanje mišićne mase',
  strength: 'Povećanje snage',
  endurance: 'Bolja kondicija i izdržljivost',
  general_health: 'Opšte zdravlje i pokretljivost',
  race: 'Priprema za trku (5 km, 10 km, maraton)',
  comeback: 'Povratak treningu nakon pauze',
}
export const EXPERIENCE = { beginner: 'Početnik', intermediate: 'Srednji', advanced: 'Napredni' }
export const PLACES = { home: 'Kod kuće', gym: 'Teretana', outdoor: 'Napolju' }
export const FIGURES = { male: 'Muška', female: 'Ženska' }

export const GOAL_OPTIONS = toOptions(GOALS)
export const EXPERIENCE_OPTIONS = toOptions(EXPERIENCE)
export const PLACE_OPTIONS = toOptions(PLACES)
export const FIGURE_OPTIONS = toOptions(FIGURES)
export const DAYS_OPTIONS = ['2', '3', '4', '5', '6'].map((value) => ({ value, label: value }))

export const GIRTHS = [
  { field: 'shoulders_cm', label: 'Obim ramena' },
  { field: 'chest_cm', label: 'Obim grudi' },
  { field: 'waist_cm', label: 'Obim struka' },
  { field: 'hips_cm', label: 'Obim kukova' },
  { field: 'left_arm_cm', label: 'Obim leve ruke' },
  { field: 'right_arm_cm', label: 'Obim desne ruke' },
  { field: 'left_thigh_cm', label: 'Obim leve butine' },
  { field: 'right_thigh_cm', label: 'Obim desne butine' },
  { field: 'calf_cm', label: 'Obim lista' },
]

export const UNITS = { weight_kg: 'kg', body_fat_pct: '%', muscle_mass_kg: 'kg', bmi: 'kg/m²' }
export const unitOf = (field) => UNITS[field] ?? 'cm'
/** Masa, masti i mišići uvek imaju jednu decimalu (84,0), a obimi samo kad treba. */
export const digitsOf = (field) => (field in UNITS ? 1 : undefined)

// ---------- DA LI PROMENA VODI KA CILJU ----------

const LEFT_RIGHT = { left_arm_cm: 'arms', right_arm_cm: 'arms', left_thigh_cm: 'thighs', right_thigh_cm: 'thighs' }

// Kuda svaka vrednost treba da ide za izabrani cilj. Čega nema, to se ne ocenjuje.
const DIRECTIONS = {
  weight_loss: { weight_kg: 'down', body_fat_pct: 'down', chest_cm: 'down', waist_cm: 'down', hips_cm: 'down', thighs: 'down' },
  recomposition: { weight_kg: 'down', body_fat_pct: 'down', muscle_mass_kg: 'up', shoulders_cm: 'up', chest_cm: 'up', waist_cm: 'down', hips_cm: 'down', arms: 'up', thighs: 'down' },
  muscle_gain: { weight_kg: 'up', muscle_mass_kg: 'up', shoulders_cm: 'up', chest_cm: 'up', arms: 'up', thighs: 'up', calf_cm: 'up' },
  strength: { muscle_mass_kg: 'up', shoulders_cm: 'up', chest_cm: 'up', arms: 'up', thighs: 'up' },
}

export const DIRECTION_TEXT = { up: '↑ povećanje', down: '↓ smanjenje' }

/** target: aktivan cilj za masu; ako postoji, on određuje smer mase i BMI */
export function directionOf(field, goal, target) {
  if (field === 'bmi') return directionOf('weight_kg', goal, target)
  if (field === 'weight_kg' && target) {
    return target.target_value < target.start_value ? 'down' : 'up'
  }
  return DIRECTIONS[goal]?.[LEFT_RIGHT[field] ?? field]
}

// Manje promene su u granicama greške pri merenju
const SMALL_CHANGE = { weight_kg: 0.3, body_fat_pct: 0.3, muscle_mass_kg: 0.3, bmi: 0.1 }

/** good = u skladu sa ciljem, bad = suprotno od cilja, neutral = bez značajne promene */
export function rateChange(field, change, direction) {
  // Zaokruživanje, jer je u računaru 36.5 - 36.2 = 0.2999...
  const size = Math.round(Math.abs(change) * 100) / 100
  if (!direction || size < (SMALL_CHANGE[field] ?? 0.5)) return 'neutral'
  return (change > 0) === (direction === 'up') ? 'good' : 'bad'
}

/** Poslednja vrednost i ona pre nje. measurements su poređana od najnovijeg. */
export function latestOf(measurements, field) {
  const filled = measurements.filter((m) => m[field] !== null)
  if (!filled.length) return null
  const [current, previous] = filled
  return {
    value: current[field],
    date: current.measured_on,
    previous: previous && { value: previous[field], date: previous.measured_on },
    change: previous ? current[field] - previous[field] : null,
    measurement: current,
  }
}

export const activeGoal = (goals, metric) =>
  goals.find((goal) => goal.metric === metric && goal.status === 'active') ?? null

export const bmiFrom = (weight, height) => weight / (height / 100) ** 2

export function bmiText(bmi) {
  if (bmi < 18.5) return 'Ispod zdravog raspona'
  if (bmi < 25) return 'Zdrav raspon · 18,5–24,9'
  if (bmi < 30) return 'Blago povišen · 25–29,9'
  return 'Povišen · 30 i više'
}
