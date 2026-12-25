// Nazivi i pravila za termine sa trenerom. Vrednosti su iste kao na backendu.
import { addDays, dayOf, daysBetween, mondayOf, timeOf } from './dates.js'
import { isoDate } from './format.js'

export const APPOINTMENT_STATUSES = {
  pending: 'Na čekanju',
  confirmed: 'Potvrđen',
  done: 'Održan',
  cancelled: 'Otkazan',
}

export const isOpen = (item) => ['pending', 'confirmed'].includes(item.status)
export const hasStarted = (item) => new Date(item.starts_at) <= new Date()
/** Termin koji tek predstoji */
export const isUpcoming = (item) => isOpen(item) && !hasStarted(item)
/** Termin je počeo, a trener još nije upisao da li je održan */
export const needsAnswer = (item) => isOpen(item) && hasStarted(item)

export const minutesOf = (item) => Math.round((new Date(item.ends_at) - new Date(item.starts_at)) / 60_000)
/** 17:00 – 18:30 */
export const hoursText = (item) => `${timeOf(item.starts_at)} – ${timeOf(item.ends_at)}`

/** Sedam dana nedelje u kojoj je izabrani dan */
export const weekOf = (day) => daysBetween(mondayOf(day), addDays(mondayOf(day), 6))
export const byDay = (items) => Object.groupBy(items, (item) => dayOf(item.starts_at))

/** Prvi ceo sat od sada, za nov termin */
export function nextHour() {
  const date = new Date()
  date.setHours(date.getHours() + 1, 0, 0, 0)
  return { day: isoDate(date), time: timeOf(date) }
}
