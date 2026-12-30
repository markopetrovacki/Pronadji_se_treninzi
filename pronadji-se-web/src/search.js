// Zajedničko za predloge u headeru i za stranicu Pretraga.
import { getPosts } from './blogApi.js'
import { BLOG_READY, SPORTS } from './navigation.js'
import { PARKS_PAGE } from './pages/Parks/parks.js'
import { getAllExercises } from './planApi.js'
import { plain } from './text.js'

const PAGES = [
  { to: '/o-nama', title: 'O nama', text: 'Ko stoji iza sajta i zašto je nastao' },
  { to: '/politika-privatnosti', title: 'Politika privatnosti', text: 'Koje podatke čuvamo i zašto' },
  { to: '/uslovi-koriscenja', title: 'Uslovi korišćenja', text: 'Pravila za korišćenje sajta' },
  ...SPORTS.map((sport) => ({ to: sport.to, title: sport.label, text: sport.text })),
  { to: PARKS_PAGE, title: 'Parkovi u Srbiji', text: 'Mapa i ocene parkova za vežbanje' },
  { to: '/sportovi/trcanje#plan', title: 'Od kauča do 5 km', text: 'Plan trčanja za početnike, 8 nedelja' },
]

export const wordsOf = (text) => plain(text).split(/\s+/).filter(Boolean)

export const matching = (items, words, textOf) =>
  items.filter((item) => {
    const text = plain(textOf(item))
    return words.every((word) => text.includes(word))
  })

export const matchingPages = (words) => matching(PAGES, words, (page) => `${page.title} ${page.text}`)
export const searchPage = (text) => `/pretraga?q=${encodeURIComponent(text)}`

// Vežbe se preuzimaju jednom, pa se dok korisnik kuca pretražuju u browseru
const FRESH = 60_000
let exercises = { user: null, at: 0, list: null }

function loadExercises(user) {
  if (exercises.user !== user.id || Date.now() - exercises.at > FRESH) {
    const list = getAllExercises()
    exercises = { user: user.id, at: Date.now(), list }
    list.catch(() => { exercises = { user: null, at: 0, list: null } })
  }
  return exercises.list
}

/** Predlozi dok korisnik kuca: vežbe i naslovi. Gleda se samo naziv, a vežbe vidi prijavljen korisnik. */
export async function suggest(text, user) {
  const words = wordsOf(text)
  const [posts, all] = await Promise.all([
    BLOG_READY ? getPosts({ search: text, title_only: true, limit: 5 }) : { items: [] },
    user ? loadExercises(user) : [],
  ])
  // Prvo ono što počinje onim što je ukucano
  const starts = (item) => (plain(item.name).startsWith(words[0]) ? 0 : 1)
  const found = matching(all, words, (item) => item.name).toSorted((a, b) => starts(a) - starts(b))
  return [
    ...found.slice(0, 5).map((item) => ({ key: `v${item.id}`, kind: 'Vežba', title: item.name, to: searchPage(item.name) })),
    ...posts.items.map((post) => ({ key: `o${post.id}`, kind: 'Objava', title: post.title, to: `/blog/${post.slug}` })),
    ...matching(PAGES, words, (page) => page.title).slice(0, 3)
      .map((page) => ({ key: page.to, kind: 'Stranica', title: page.title, to: page.to })),
  ]
}
