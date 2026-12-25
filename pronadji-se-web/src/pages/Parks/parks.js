// Pravila za prikaz parkova i čitanje lokacije.

export const PARKS_PAGE = '/sportovi/street-workout/parkovi'

export const SURFACES = ['Gumena', 'Trava', 'Pesak', 'Beton', 'Zemlja', 'Drugo']

const BOUNDS = { west: 18.8, east: 23.1, north: 46.2, south: 41.85 }

/** Mesto na mapi u procentima, ili null ako park nema koordinate ili je van mape */
export function positionOf({ latitude, longitude }) {
  if (latitude === null || longitude === null) return null
  const left = ((longitude - BOUNDS.west) / (BOUNDS.east - BOUNDS.west)) * 100
  const top = ((BOUNDS.north - latitude) / (BOUNDS.north - BOUNDS.south)) * 100
  return left >= 0 && left <= 100 && top >= 0 && top <= 100 ? { left: `${left}%`, top: `${top}%` } : null
}

const isLink = (text) => /^https?:\/\//i.test(text)

/** Adresa za prikaz. Predlog može umesto adrese da ima link, a on se ne prikazuje kao tekst. */
export const placeOf = (park) => (park.address && !isLink(park.address) ? park.address : '')

export const googleMapsUrl = (park) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    park.latitude !== null && park.longitude !== null
      ? `${park.latitude},${park.longitude}`
      : [park.name, placeOf(park), park.city].filter(Boolean).join(', '),
  )}`

const NUMBER = '(-?\\d{1,3}\\.\\d+)'
const COORDINATES = [
  new RegExp(`!3d${NUMBER}!4d${NUMBER}`), // tačno mesto iz linka
  new RegExp(`[?&](?:q|query|ll|destination)=${NUMBER}(?:,|%2C)(?:\\+|%20)?${NUMBER}`, 'i'),
  new RegExp(`@${NUMBER},${NUMBER}`), // sredina mape
  new RegExp(`^${NUMBER}[,\\s]+${NUMBER}$`), // samo koordinate
]

/** Iz adrese ili Google Maps linka: { address, latitude, longitude } */
export function readLocation(text) {
  const value = text.trim()
  for (const pattern of COORDINATES) {
    const [, latitude, longitude] = value.match(pattern) ?? []
    if (latitude) return { address: null, latitude: Number(latitude).toFixed(6), longitude: Number(longitude).toFixed(6) }
  }
  return { address: value || null, latitude: null, longitude: null }
}
