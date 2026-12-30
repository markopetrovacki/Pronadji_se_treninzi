// Nazivi, boje i pravila za treninge i serije. Vrednosti su iste kao na backendu.
import { PLACES } from './body.js'
import { parseNumber } from './format.js'

const toOptions = (labels) => Object.entries(labels).map(([value, label]) => ({ value, label }))

export const TYPES = {
  strength: 'Snaga',
  cardio: 'Kardio',
  street_workout: 'Street workout',
  running: 'Trčanje',
  mobility: 'Pokretljivost',
  other: 'Ostalo',
}
export const TYPE_OPTIONS = toOptions(TYPES)
export const TYPE_COLORS = {
  strength: 'var(--blue)',
  cardio: 'var(--coral)',
  street_workout: 'var(--violet)',
  running: 'var(--gold)',
  mobility: 'var(--green)',
  other: 'var(--gray)',
}
export const STATUSES = {
  proposed: 'Čeka odobrenje', // trener predložio, a klijent još nije odgovorio
  planned: 'Planiran',
  in_progress: 'U toku',
  done: 'Završen',
  partial: 'Delimično',
  missed: 'Propušten',
}
export const FEELINGS = { easy: 'Lako', right: 'Taman', hard: 'Teško' }
export const FEELING_OPTIONS = toOptions(FEELINGS)
export const MEASURES = { reps: 'Ponavljanja', seconds: 'Trajanje u sekundama', distance: 'Razdaljina' }
export const MEASURE_OPTIONS = toOptions(MEASURES)
export const MUSCLE_GROUPS = ['Noge', 'Zadnja loža', 'Leđa', 'Gluteus', 'Listovi', 'Grudi', 'Ramena', 'Ruke', 'Trbuh', 'Kondicija', 'Celo telo']

/** Trening koji još nije započet, pa sme da se menja */
export const isUnstarted = (workout) => ['planned', 'missed', 'proposed'].includes(workout.status)
export const isDone = (workout) => ['done', 'partial'].includes(workout.status)

/** 1 vežba, 2 vežbe, 5 vežbi, 21 vežba */
export function count(number, one, few, many) {
  const last = number % 10
  const teen = number % 100 > 10 && number % 100 < 15
  const word = teen || last === 0 || last > 4 ? many : last === 1 ? one : few
  return `${number} ${word}`
}
export const exerciseCount = (number) => count(number, 'vežba', 'vežbe', 'vežbi')
export const setCount = (number) => count(number, 'serija', 'serije', 'serija')
export const dayCount = (number) => count(number, 'dan', 'dana', 'dana')
export const workoutCount = (number) => count(number, 'trening', 'treninga', 'treninga')

export const duration = (minutes) => {
  const hours = Math.floor(minutes / 60)
  return [hours && `${hours} h`, (minutes % 60 || !hours) && `${minutes % 60} min`].filter(Boolean).join(' ')
}
/** 90 -> 1:30, a sa satima 1:02:03 */
export function clock(seconds) {
  const two = (value) => String(value).padStart(2, '0')
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor(seconds / 60) % 60
  return hours ? `${hours}:${two(minutes)}:${two(seconds % 60)}` : `${minutes}:${two(seconds % 60)}`
}

/** Snaga · teretana · 18:00 · 45 min */
export const describe = (item) => [
  TYPES[item.type],
  item.place && PLACES[item.place].toLowerCase(),
  item.scheduled_time?.slice(0, 5),
  item.duration_min && duration(item.duration_min),
].filter(Boolean)

// ---------- SERIJE ----------

/**
 * Šta se upisuje za svaku meru vežbe; prvo polje je obavezno.
 * factor: koliko jedinica backenda ima u jednoj prikazanoj (km -> m, min -> s)
 */
export const SET_FIELDS = {
  reps: [
    { name: 'reps', unit: 'pon.', label: 'Ponavljanja', question: 'koliko ponavljanja?', factor: 1, step: 1, max: 1000, whole: true },
    { name: 'weight_kg', unit: 'kg', label: 'Težina', empty: '—', add: '+ Dodaj težinu', factor: 1, step: 2.5, max: 1000 },
  ],
  seconds: [
    { name: 'seconds', unit: 's', label: 'Sekunde', question: 'koliko sekundi?', factor: 1, step: 5, max: 86400, whole: true },
    { name: 'weight_kg', unit: 'kg', label: 'Težina', empty: '—', add: '+ Dodaj težinu', factor: 1, step: 2.5, max: 1000 },
  ],
  distance: [
    { name: 'distance_m', unit: 'km', label: 'Razdaljina', question: 'koliko kilometara?', factor: 1000, step: 0.5, max: 500 },
    { name: 'seconds', unit: 'min', label: 'Vreme', empty: 'vreme', add: '+ Dodaj vreme', factor: 60, step: 1, max: 1440 },
  ],
}

/** 62.5 -> „62,5“; najviše dve decimale */
export const short = (value) =>
  value.toLocaleString('sr-Latn', { maximumFractionDigits: 2, useGrouping: false })

/** Vrednost iz backenda -> tekst u polju */
export const toText = (field, value) =>
  value === null || value === undefined ? '' : short(value / field.factor)

/** Tekst iz polja -> vrednost za backend; undefined znači da unos nije ispravan */
export function fromText(field, text) {
  const value = parseNumber(text)
  if (value === null) return null
  if (Number.isNaN(value) || value > field.max) return undefined
  if (field.whole && !Number.isInteger(value)) return undefined
  // Obavezna vrednost je bar 1, a težina može biti i 0
  const saved = field.name === 'weight_kg' ? Math.round(value * 100) / 100 : Math.round(value * field.factor)
  return field.name !== 'weight_kg' && saved < 1 ? undefined : saved
}

/** Dugmad − i + : prazno polje kreće od `start` */
export function step(field, text, direction, start) {
  const value = parseNumber(text) ?? parseNumber(start)
  if (value === null || Number.isNaN(value)) return short(Math.max(field.step * direction, field.whole ? 1 : 0))
  const next = Math.round((value + direction * field.step) * 100) / 100
  return short(Math.min(field.max, Math.max(next, field.whole ? 1 : 0)))
}

/** „4 × 8“, „3 × 45 s“ ili „8/6/6/4“ kada serije nisu iste */
export function planText(measure, sets, prefix = '') {
  const [main] = SET_FIELDS[measure]
  const values = sets.map((set) => set[prefix + main.name]).filter((value) => value !== null)
  if (!values.length) return ''
  const unit = main.name === 'reps' ? '' : ` ${main.unit}`
  const texts = values.map((value) => toText(main, value))
  const same = texts.every((text) => text === texts[0])
  if (same && texts.length === 1 && main.name === 'distance_m') return texts[0] + unit
  return (same ? `${texts.length} × ${texts[0]}` : texts.join('/')) + unit
}

/** „60–62,5 kg“, ili prazno kada težina nije upisana */
export function weightText(measure, sets, prefix = '') {
  if (measure === 'distance') return ''
  const weights = sets.map((set) => set[`${prefix}weight_kg`]).filter(Boolean)
  if (!weights.length) return ''
  const [low, high] = [Math.min(...weights), Math.max(...weights)]
  return `${low === high ? short(low) : `${short(low)}–${short(high)}`} kg`
}
