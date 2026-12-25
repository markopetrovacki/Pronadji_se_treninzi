// Lični podaci koje imaju i prvi unos i prozor „Izmeni profil“.
import { isoDate } from '../../format.js'

export const cityOptions = (cities) =>
  cities
    .map(({ id, name }) => ({ value: id, label: name }))
    .sort((a, b) => a.label.localeCompare(b.label, 'sr-Latn'))

export const personalErrors = (data) => {
  const born = data.get('birth_date')
  const phone = data.get('phone').trim()
  return {
    birth_date: born && (born < '1900-01-01' || born > isoDate())
      ? 'Datum rođenja nije ispravan.'
      : undefined,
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
