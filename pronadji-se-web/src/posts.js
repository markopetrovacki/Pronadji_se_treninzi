// Nazivi, boje i teme za objave. Ključevi su slugovi kategorija na backendu.

export const SPORT_NAMES = {
  teretana: 'Trening u teretani',
  'kod-kuce': 'Trening kod kuće',
  'street-workout': 'Street workout',
  trcanje: 'Trčanje',
}
export const SPORT_COLORS = {
  teretana: 'var(--blue)',
  'kod-kuce': 'var(--green)',
  'street-workout': 'var(--violet)',
  trcanje: 'var(--gold)',
}
/** Teme za filtere na stranicama sportova. Tema je tag objave, isto napisan. */
export const SPORT_TAGS = {
  teretana: ['Tehnika', 'Ishrana', 'Oporavak', 'Novosti'],
  'kod-kuce': ['Bez opreme', 'Sa rekvizitima', 'Mobilnost', 'Kratki treninzi'],
  'street-workout': ['Početnici', 'Veštine', 'Snaga', 'Događaji'],
  trcanje: ['Početnici', 'Trke', 'Oprema', 'Oporavak'],
}

const GREEN = { background: 'var(--mint)', color: '#17713d' }
const GRAY = { background: '#f6f6f6', color: 'var(--ink)' }
const CORAL = { background: '#feeceb', color: '#c4282c' }
const TAG_STYLES = {
  Ishrana: GREEN, 'Sa rekvizitima': GREEN, Početnici: GREEN,
  Oporavak: GRAY, Mobilnost: GRAY, Snaga: GRAY,
  Novosti: CORAL, 'Kratki treninzi': CORAL, Događaji: CORAL, Trke: CORAL,
}
export const tagStyle = (tag) => TAG_STYLES[tag] ?? { background: 'var(--purple-soft)', color: 'var(--purple)' }

/** Tema koja se piše na kartici: prva iz filtera tog sporta, ili bilo koja druga */
export const mainTag = (post) =>
  SPORT_TAGS[post.category.slug]?.find((tag) => post.tags.includes(tag)) ?? post.tags[0]

const COVERS = {
  teretana: '/slike/teretana.webp',
  'kod-kuce': '/slike/moj-plan.webp',
  'street-workout': '/slike/street-workout.webp',
  trcanje: '/slike/trcanje.webp',
}
/** Objava bez svoje slike dobija sliku sporta */
export const coverOf = (post) => post.cover_url ?? COVERS[post.category.slug] ?? COVERS.teretana

export const readingTime = (post) => `${post.reading_minutes} min čitanja`
