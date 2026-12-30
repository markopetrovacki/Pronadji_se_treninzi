// Stanje editora treninga: iz podataka backenda u tekst u poljima, i nazad.
import { parseNumber } from '../../format.js'
import { SET_FIELDS, fromText, short, toText } from '../../training.js'

let lastKey = 0
const nextKey = () => ++lastKey

const emptySet = (measure) => Object.fromEntries(SET_FIELDS[measure].map((field) => [field.name, '']))

export const emptyForm = () => ({
  name: '', type: 'strength', place: '', duration: '', note: '', exercises: [],
})

/** item: šablon ili zakazan trening (njegove serije imaju prefiks „planned_“) */
export function formFrom(item, prefix = '') {
  return {
    name: item.name,
    type: item.type,
    place: item.place ?? '',
    duration: item.duration_min ? String(item.duration_min) : '',
    note: item.note ?? '',
    exercises: item.exercises.map((row) => ({
      key: nextKey(),
      exercise: row.exercise,
      rest: row.rest_seconds ?? '',
      note: row.note ?? '',
      sets: row.sets.map((set) => Object.fromEntries(
        SET_FIELDS[row.exercise.measure].map((field) => [field.name, toText(field, set[prefix + field.name])]),
      )),
    })),
  }
}

/** Nova vežba kreće sa 3 prazne serije i pauzom od 1:30 */
export const newRow = (exercise) => ({
  key: nextKey(),
  exercise,
  rest: exercise.measure === 'distance' ? '' : 90,
  note: '',
  sets: Array.from({ length: exercise.measure === 'distance' ? 1 : 3 }, () => emptySet(exercise.measure)),
})

export const setErrorKey = (row, index, field) => `${row.key}-${index}-${field.name}`

export function formErrors(form) {
  const errors = {}
  if (!form.name.trim()) errors.name = 'Upiši naziv treninga.'
  if (form.duration.trim() && !(Number.isInteger(Number(form.duration)) && form.duration >= 1 && form.duration <= 600)) {
    errors.duration = 'Upiši broj minuta, od 1 do 600.'
  }
  if (!form.exercises.length) errors.exercises = 'Dodaj bar jednu vežbu.'
  for (const row of form.exercises) {
    row.sets.forEach((set, index) => {
      SET_FIELDS[row.exercise.measure].forEach((field, position) => {
        const value = fromText(field, set[field.name])
        if (value === undefined || (position === 0 && value === null)) {
          errors[setErrorKey(row, index, field)] = true
          const number = parseNumber(set[field.name])
          errors.exercises = field.whole && number && !Number.isInteger(number)
            ? `${field.label} se upisuju kao ceo broj. Decimale mogu samo u težini, u polju „kg“.`
            : 'Proveri crvena polja: svaka serija mora da ima ispravnu vrednost.'
        }
      })
    })
  }
  return errors
}

export const contentFrom = (form) => ({
  name: form.name.trim(),
  type: form.type,
  place: form.place || null,
  duration_min: form.duration.trim() ? Number(form.duration) : null,
  note: form.note.trim() || null,
  exercises: form.exercises.map((row) => ({
    exercise_id: row.exercise.id,
    rest_seconds: row.rest === '' ? null : Number(row.rest),
    note: row.note.trim() || null,
    sets: row.sets.map((set) => Object.fromEntries(
      SET_FIELDS[row.exercise.measure].map((field) => [field.name, fromText(field, set[field.name])]),
    )),
  })),
})

/** Zbir za jednu vežbu; obim = ponavljanja × kilogrami */
export function rowTotals(row) {
  const [main, extra] = SET_FIELDS[row.exercise.measure]
  let total = 0
  let volume = 0
  for (const set of row.sets) {
    const value = fromText(main, set[main.name]) || 0
    total += value
    if (main.name === 'reps') volume += value * (fromText(extra, set[extra.name]) || 0)
  }
  return { sets: row.sets.length, total, volume, text: `${short(total / main.factor)} ${main.unit}` }
}
