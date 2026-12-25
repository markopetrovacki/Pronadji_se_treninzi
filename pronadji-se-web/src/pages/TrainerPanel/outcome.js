// Poređenje urađenog sa planom, za jednu vežbu.
import { isExtra, isSetDone, progressOf } from '../Workout/log.js'

const LESS = { reps: 'Manje ponavljanja', seconds: 'Kraće trajanje', distance: 'Kraća razdaljina' }

/** [tekst, 'good' | 'less' | 'none'] */
export function outcomeOf(item) {
  const { measure } = item.exercise
  const planned = item.sets.filter((set) => !isExtra(set, measure))
  const done = item.sets.filter(isSetDone)
  if (!done.length) return ['Nije urađeno', 'none']
  const missing = planned.filter((set) => !isSetDone(set)).length
  if (missing) return [`Urađeno ${planned.length - missing} od ${planned.length} serija`, 'less']

  const lighter = measure !== 'distance' && planned.some((set) =>
    (set.done_weight_kg ?? 0) < (set.planned_weight_kg ?? 0))
  if (lighter) return ['Manja težina', 'less']
  const { difference } = progressOf(item)
  if (difference < 0) return [LESS[measure], 'less']
  const heavier = measure !== 'distance' && planned.some((set) =>
    set.planned_weight_kg !== null && (set.done_weight_kg ?? 0) > set.planned_weight_kg)
  return difference > 0 || heavier ? ['Više od plana', 'good'] : ['Po planu', 'good']
}
