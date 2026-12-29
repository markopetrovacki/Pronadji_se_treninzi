// Računanje sa danima. Dan je svuda tekst „2026-12-25“, kao na backendu.
import { formatDate, isoDate } from './format.js'
import { dayCount } from './training.js'

export const DAY_SHORT = ['Pon', 'Uto', 'Sre', 'Čet', 'Pet', 'Sub', 'Ned']
const DAY_LONG = ['ponedeljak', 'utorak', 'sreda', 'četvrtak', 'petak', 'subota', 'nedelja']
const MONTHS = ['januar', 'februar', 'mart', 'april', 'maj', 'jun', 'jul', 'avgust', 'septembar', 'oktobar', 'novembar', 'decembar']

const toDate = (day) => new Date(`${day}T00:00`)

export const today = () => isoDate()

export function addDays(day, count) {
  const date = toDate(day)
  date.setDate(date.getDate() + count)
  return isoDate(date)
}

/** Isti dan u drugom mesecu; 31. postaje poslednji dan kraćeg meseca. */
export function addMonths(day, count) {
  const date = toDate(day)
  const wanted = date.getDate()
  date.setDate(1)
  date.setMonth(date.getMonth() + count)
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  date.setDate(Math.min(wanted, last))
  return isoDate(date)
}

/** 0 = ponedeljak, 6 = nedelja */
export const weekday = (day) => (toDate(day).getDay() + 6) % 7
export const mondayOf = (day) => addDays(day, -weekday(day))
export const firstOfMonth = (day) => `${day.slice(0, 7)}-01`
export const lastOfMonth = (day) => addDays(addMonths(firstOfMonth(day), 1), -1)

/** Svi dani od prvog do poslednjeg, uključujući oba */
export function daysBetween(first, last) {
  const days = []
  for (let day = first; day <= last; day = addDays(day, 1)) days.push(day)
  return days
}

export const isDay = (text) => /^\d{4}-\d{2}-\d{2}$/.test(text ?? '') && !Number.isNaN(toDate(text).getTime())

const monthOf = (day) => MONTHS[toDate(day).getMonth()]
const capital = (text) => text[0].toUpperCase() + text.slice(1)

/** Petak, 18. decembar */
export const longDay = (day) => `${capital(DAY_LONG[weekday(day)])}, ${dayNumber(day)}. ${monthOf(day)}`
/** Sub 19.12. */
export const shortDay = (day) => `${DAY_SHORT[weekday(day)]} ${formatDate(day, { year: false })}`
/** 2.11. */
export const tinyDate = (day) => `${dayNumber(day)}.${toDate(day).getMonth() + 1}.`
export const dayNumber = (day) => toDate(day).getDate()
export const dayName = (day) => DAY_LONG[weekday(day)]
/** „decembra 2026.“, za „klijent od decembra 2026.“ */
export const sinceMonth = (day) => `${ofMonth(day)} ${day.slice(0, 4)}.`
/** „2. novembra“, za „od 2. novembra“ */
export const sinceDay = (day) => `${dayNumber(day)}. ${ofMonth(day)}`

function ofMonth(day) {
  const month = monthOf(day)
  return `${month.endsWith('bar') ? `${month.slice(0, -2)}r` : month}a`
}

/** 18. decembar 2026. */
export const fullDate = (day) => `${dayNumber(day)}. ${monthOf(day)} ${day.slice(0, 4)}.`

/** Danas, juče, pre 3 dana, sutra, a dalje od toga dan u nedelji */
export function relativeDay(day) {
  const difference = Math.round((toDate(day) - toDate(today())) / 86_400_000)
  if (difference === 0) return 'danas'
  if (difference === -1) return 'juče'
  if (difference === 1) return 'sutra'
  return difference < 0 ? `pre ${dayCount(-difference)}` : dayName(day)
}

/** Dan i sat iz vremena sa backenda, po satu korisnika */
export const dayOf = (moment) => isoDate(new Date(moment))
export const timeOf = (moment) => {
  const date = new Date(moment)
  return [date.getHours(), date.getMinutes()].map((part) => String(part).padStart(2, '0')).join(':')
}
export const toMoment = (day, time) => new Date(`${day}T${time}`).toISOString()

/** pre 15 min, pre 3 h, juče... */
export function ago(moment) {
  const minutes = Math.floor((Date.now() - new Date(moment)) / 60_000)
  if (minutes < 1) return 'upravo sada'
  if (minutes < 60) return `pre ${minutes} min`
  return dayOf(moment) === today() ? `pre ${Math.floor(minutes / 60)} h` : relativeDay(dayOf(moment))
}

/** Decembar 2026. */
export const monthTitle = (day) => `${capital(monthOf(day))} ${day.slice(0, 4)}.`

/** Dec */
export const monthShort = (day) => capital(monthOf(day)).slice(0, 3)

/** 14.–20. decembar, ili 28. decembar – 3. januar */
export function weekTitle(monday) {
  const sunday = addDays(monday, 6)
  return monthOf(monday) === monthOf(sunday)
    ? `${dayNumber(monday)}.–${dayNumber(sunday)}. ${monthOf(sunday)}`
    : `${dayNumber(monday)}. ${monthOf(monday)} – ${dayNumber(sunday)}. ${monthOf(sunday)}`
}

/** Redni broj nedelje u planu: 9 od 12. Bez kraja plana nema „od“. */
export function planWeek(plan, day = today()) {
  if (day < plan.starts_on) return `počinje ${formatDate(plan.starts_on)}`
  const weeks = (to) => Math.floor(Math.round((toDate(to) - toDate(plan.starts_on)) / 86_400_000) / 7) + 1
  if (!plan.ends_on) return `nedelja ${weeks(day)}`
  if (day > plan.ends_on) return `završio se ${formatDate(plan.ends_on)}`
  return `nedelja ${weeks(day)} od ${weeks(plan.ends_on)}`
}
