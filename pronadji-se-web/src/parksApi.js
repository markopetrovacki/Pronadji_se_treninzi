// Pozivi backenda za parkove.
import { api } from './api.js'
import { query } from './request.js'

const LIMIT = 100

/** Svi parkovi odjednom, jer mapa, rang lista i filteri rade nad celom listom. */
export async function getParks() {
  const parks = []
  for (;;) {
    const part = await api(`/parks${query({ limit: LIMIT, offset: parks.length })}`)
    parks.push(...part)
    if (part.length < LIMIT) return byRank(parks)
  }
}

/** Najbolje ocenjeni su prvi; park bez ocena ide na kraj. rank: mesto na listi */
const byRank = (parks) =>
  parks
    .toSorted((a, b) =>
      (b.rating ?? 0) - (a.rating ?? 0) || b.rating_count - a.rating_count || a.name.localeCompare(b.name, 'sr-Latn'))
    .map((park, index) => ({ ...park, rank: index + 1 }))

export const getEquipment = () => api('/equipment')
export const suggestPark = (data) => api('/parks', { method: 'POST', body: data })
/** Uz svoj predlog, dok čeka proveru. Administrator može svakom parku. */
export const addParkImage = (id, image) => api(`/parks/${id}/images`, { method: 'POST', body: image })
export const ratePark = (id, rating) => api(`/parks/${id}/rating`, { method: 'PUT', body: { rating } })
