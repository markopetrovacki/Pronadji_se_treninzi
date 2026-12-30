// Lični podaci koje imaju i prvi unos i prozor „Izmeni profil“.
import { isoDate } from '../../format.js'

/** Najmlađi kome je dozvoljen nalog, isto kao na backendu (app/config.py) */
export const MIN_AGE = 16

/** Ko je rođen posle ovog dana, još nema dovoljno godina. */
export function latestBirthDate() {
  const now = new Date()
  // 29. februara, kad te godine ne postoji taj dan, ovo daje 1. mart
  return isoDate(new Date(now.getFullYear() - MIN_AGE, now.getMonth(), now.getDate()))
}

/** required: polje ne sme da ostane prazno */
export function birthDateError(value, required) {
  if (!value) return required ? 'Upiši datum rođenja.' : undefined
  if (value < '1900-01-01' || value > isoDate()) return 'Datum rođenja nije ispravan.'
  if (value > latestBirthDate()) return `Za nalog je potrebno da imaš najmanje ${MIN_AGE} godina.`
}

export const cityOptions = (cities) =>
  cities
    .map(({ id, name }) => ({ value: id, label: name }))
    .sort((a, b) => a.label.localeCompare(b.label, 'sr-Latn'))

export const personalErrors = (data, { birthRequired = false } = {}) => {
  const phone = data.get('phone').trim()
  return {
    birth_date: birthDateError(data.get('birth_date'), birthRequired),
    phone: phone && !/^\+?[0-9 /()-]{6,29}$/.test(phone)
      ? 'Upiši broj, na primer +381 64 123 4567.'
      : undefined,
  }
}

/** Prazna polja šaljemo kao null, što na backendu briše vrednost. */
export const personalFrom = (data) => ({
  birth_date: data.get('birth_date') || null,
  city_id: Number(data.get('city_id')) || null,
  figure: data.get('figure'),
  phone: data.get('phone').trim() || null,
})
