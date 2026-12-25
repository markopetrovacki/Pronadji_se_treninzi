// Prikaz datuma i brojeva na naš način: 14.03.1994. i 84,5

/** Datum iz backenda je tekst „1994-03-14“, ili sa vremenom. */
export function formatDate(value, { year = true } = {}) {
  const date = value.length === 10 ? new Date(`${value}T00:00`) : new Date(value)
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return `${day}.${month}.${year ? `${date.getFullYear()}.` : ''}`
}

/** Datum za polje i za backend: „2026-12-25“, po satu korisnika. */
export function isoDate(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${String(date.getDate()).padStart(2, '0')}`
}

export function monthsAgo(count) {
  const date = new Date()
  date.setMonth(date.getMonth() - count)
  return isoDate(date)
}

/** digits: tačan broj decimala; bez njega najviše jedna, i to samo ako treba */
export const formatNumber = (value, digits) =>
  value.toLocaleString('sr-Latn', {
    minimumFractionDigits: digits ?? 0,
    maximumFractionDigits: digits ?? 1,
    useGrouping: false,
  })

/** Promena uvek ima znak: +1,5 ili −0,5 */
export function formatChange(value, digits) {
  const sign = value > 0 ? '+' : value < 0 ? '−' : ''
  return sign + formatNumber(Math.abs(value), digits)
}

/** „84,5“ ili „84.5“ -> 84.5; prazno -> null; ako nije broj -> NaN */
export function parseNumber(text) {
  const value = (text ?? '').toString().trim().replace(',', '.')
  if (!value) return null
  return /^\d+(\.\d+)?$/.test(value) ? Number(value) : NaN
}

export function ageFrom(birthDate) {
  const born = new Date(`${birthDate}T00:00`)
  const now = new Date()
  const beforeBirthday =
    now.getMonth() < born.getMonth() ||
    (now.getMonth() === born.getMonth() && now.getDate() < born.getDate())
  return now.getFullYear() - born.getFullYear() - (beforeBirthday ? 1 : 0)
}
