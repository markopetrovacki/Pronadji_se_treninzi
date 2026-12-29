// Ciljevi vezani za trening. Ciljna masa i procenat masti se postavljaju na profilu.
import { formatDate, formatNumber } from '../../format.js'
import { count, short, workoutCount } from '../../training.js'
import { lastOfMonth, today } from '../../dates.js'

const weekCount = (number) => count(number, 'nedelja', 'nedelje', 'nedelja')

/**
 * kicker: oznaka na kartici, option: naziv u formi, label: naziv polja
 * measures: koje vežbe mogu da imaju ovaj cilj; factor: koliko jedinica backenda ima u prikazanoj
 */
export const GOAL_TYPES = {
  workouts_per_week: { kicker: 'Nedeljno', option: 'Broj treninga nedeljno', label: 'Treninga nedeljno', whole: true, title: (value) => `${workoutCount(value)} nedeljno` },
  workouts_per_month: { kicker: 'Mesečno', option: 'Broj treninga mesečno', label: 'Treninga mesečno', whole: true, title: (value) => `${workoutCount(value)} mesečno` },
  weeks_in_row: { kicker: 'Kontinuitet', option: 'Nedelje zaredom sa treningom', label: 'Nedelja zaredom', whole: true, title: (value) => `${weekCount(value)} zaredom` },
  exercise_weight: { kicker: 'Radna težina', option: 'Težina na vežbi', label: 'Ciljna težina', unit: 'kg', measures: ['reps', 'seconds'], title: (value, name) => `${name} ${value} kg` },
  exercise_reps: { kicker: 'Vežba', option: 'Ponavljanja u jednoj seriji', label: 'Ponavljanja', unit: 'pon.', whole: true, measures: ['reps'], title: (value, name) => `${name}: ${count(Number(value), 'ponavljanje', 'ponavljanja', 'ponavljanja')}` },
  exercise_seconds: { kicker: 'Vežba', option: 'Izdržaj u sekundama', label: 'Sekunde', unit: 's', whole: true, measures: ['seconds'], title: (value, name) => `${name} ${value} s` },
  exercise_distance: { kicker: 'Vežba', option: 'Razdaljina', label: 'Kilometri', unit: 'km', factor: 1000, measures: ['distance'], title: (value, name) => `${name} ${value} km` },
}
export const isTrainingGoal = (goal) => goal.metric in GOAL_TYPES

const shown = (goal, value) => short(value / (GOAL_TYPES[goal.metric].factor ?? 1))

/** „13 od 16 treninga“ ili „Sada 75 od 80 kg“ */
export function valueText(goal) {
  const { unit } = GOAL_TYPES[goal.metric]
  const now = goal.current_value ?? 0
  if (goal.metric === 'weeks_in_row') return `${now} od ${count(goal.target_value, 'nedelje', 'nedelje', 'nedelja')}`
  if (!unit) return `${now} od ${goal.target_value} treninga`
  return `Sada ${shown(goal, now)} od ${shown(goal, goal.target_value)} ${unit}`
}

/** Sitan tekst na dnu kartice. record: najduži niz nedelja */
export function noteText(goal, record) {
  const left = goal.target_value - (goal.current_value ?? 0)
  if (goal.metric === 'workouts_per_week') return goal.reached ? 'Ostvareno ove nedelje' : `Još ${workoutCount(left)} do nedelje`
  if (goal.metric === 'workouts_per_month') return goal.reached ? 'Ostvareno ovog meseca' : `Još ${workoutCount(left)} do ${formatDate(lastOfMonth(today()), { year: false })}`
  if (goal.metric === 'weeks_in_row') return record ? `Rekord: ${weekCount(record)}` : 'Bar jedan trening svake nedelje'
  if (!goal.due_on) return `Početak: ${shown(goal, goal.start_value ?? 0)} ${GOAL_TYPES[goal.metric].unit}`
  return `${goal.due_on < today() && !goal.reached ? 'Rok je prošao' : 'Rok'}: ${formatDate(goal.due_on)}`
}

/** Nedeljni i mesečni cilj se ponavlja, a ostali se jednom ostvare. */
export const repeats = (goal) => ['workouts_per_week', 'workouts_per_month'].includes(goal.metric)
export const targetInput = (goal) => formatNumber(goal.target_value / (GOAL_TYPES[goal.metric].factor ?? 1))
