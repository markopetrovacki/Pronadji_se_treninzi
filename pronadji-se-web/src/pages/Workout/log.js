// Pomoćne funkcije za upis urađenog treninga.
import { SET_FIELDS, fromText, toText } from '../../training.js'

export const allSets = (workout) => workout.exercises.flatMap((item) => item.sets)
export const isSetDone = (set) => set.done_at !== null
export const isExerciseDone = (item) => item.sets.every(isSetDone)
/** Serija koju korisnik radi preko plana nema planirane vrednosti */
export const isExtra = (set, measure) => set[`planned_${SET_FIELDS[measure][0].name}`] === null

/** Prva neupisana serija, počev od zadate vežbe pa ukrug: { item, set, index } */
export function nextSet(workout, fromId) {
  const start = Math.max(workout.exercises.findIndex((item) => item.id === fromId), 0)
  const ordered = [...workout.exercises.slice(start), ...workout.exercises.slice(0, start)]
  for (const item of ordered) {
    const index = item.sets.findIndex((set) => !isSetDone(set))
    if (index >= 0) return { item, index, set: item.sets[index] }
  }
  return null
}

/** Početni tekst u poljima: upisano, a dok nije upisano ono što je planirano */
export function initialTexts(measure, set) {
  const prefix = set && isSetDone(set) ? 'done_' : 'planned_'
  return Object.fromEntries(
    SET_FIELDS[measure].map((field) => [field.name, set ? toText(field, set[prefix + field.name]) : '']),
  )
}

/** Tekst iz polja -> podaci za backend, ili null ako nešto nije ispravno */
export function valuesFrom(measure, texts) {
  const values = Object.fromEntries(
    SET_FIELDS[measure].map((field) => [field.name, fromText(field, texts[field.name])]),
  )
  const main = values[SET_FIELDS[measure][0].name]
  return main === null || Object.values(values).includes(undefined) ? null : values
}

/** Zbir urađenog i planiranog za vežbu, na primer 45 / 40 ponavljanja */
export function progressOf(item) {
  const [main] = SET_FIELDS[item.exercise.measure]
  const sum = (sets, prefix) => sets.reduce((all, set) => all + (set[prefix + main.name] ?? 0), 0)
  const done = item.sets.filter(isSetDone)
  const total = sum(done, 'done_')
  // Poređenje samo sa serijama koje su upisane, da se nezavršena vežba ne računa kao slabija
  const difference = total - sum(done, 'planned_')
  return {
    unit: main.unit,
    done: toText(main, total) || '0',
    planned: toText(main, sum(item.sets, 'planned_')),
    ratio: sum(item.sets, 'planned_') ? total / sum(item.sets, 'planned_') : 0,
    difference,
    differenceText: toText(main, Math.abs(difference)),
    sets: done.length,
  }
}
