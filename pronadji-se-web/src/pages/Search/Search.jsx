import { Link, useSearchParams } from 'react-router'
import { useAuth } from '../../auth.jsx'
import { getPosts } from '../../blogApi.js'
import { SearchField } from '../../components/filters.jsx'
import PostCard, { PostGrid } from '../../components/PostCard.jsx'
import { SPORTS } from '../../navigation.js'
import { getParks } from '../../parksApi.js'
import { getSuggestedPlans, searchExercises } from '../../planApi.js'
import { query } from '../../request.js'
import { plain } from '../../text.js'
import { fullName, modesText } from '../../trainers.js'
import { getTrainers } from '../../trainersApi.js'
import { useLoad } from '../../useLoad.js'
import { PARKS_PAGE } from '../Parks/parks.js'
import Loading from '../Profile/Loading.jsx'
import styles from './Search.module.css'

const LIMIT = 6

const PAGES = [
  ...SPORTS.map((sport) => ({ to: sport.to, title: sport.label, text: sport.text })),
  { to: PARKS_PAGE, title: 'Parkovi u Srbiji', text: 'Mapa i ocene parkova za vežbanje' },
  { to: '/sportovi/trcanje#plan', title: 'Od kauča do 5 km', text: 'Plan trčanja za početnike, 8 nedelja' },
]

const matching = (items, words, textOf) =>
  items.filter((item) => {
    const text = plain(textOf(item))
    return words.every((word) => text.includes(word))
  })

/** Traži na svim mestima odjednom. Vežbe vidi samo prijavljen korisnik. */
async function searchAll(text, user) {
  const words = plain(text).split(/\s+/)
  const [posts, trainers, plans, parks, exercises] = await Promise.all([
    getPosts({ search: text, limit: LIMIT }),
    getTrainers({ search: text, sort: 'name', limit: LIMIT }),
    getSuggestedPlans(),
    getParks(),
    user ? searchExercises({}) : [],
  ])
  const found = matching(exercises, words, (item) => `${item.name} ${item.muscle_group ?? ''}`)
  return {
    posts,
    groups: [
      { title: 'Stranice', items: matching(PAGES, words, (page) => `${page.title} ${page.text}`) },
      {
        title: 'Vežbe',
        items: found.slice(0, LIMIT).map((item) => ({ to: '/moj-plan/treninzi/novi', title: item.name, text: item.muscle_group ?? 'Dodaj u svoj trening' })),
      },
      {
        title: 'Gotovi planovi',
        items: matching(plans, words, (plan) => plan.name).map((plan) => ({ to: '/moj-plan/gotovi', title: plan.name, text: `${plan.days_per_week} puta nedeljno` })),
      },
      {
        title: 'Treneri',
        items: trainers.items.map((trainer) => ({ to: `/treneri/${trainer.id}`, title: fullName(trainer), text: [trainer.city, modesText(trainer)].filter(Boolean).join(' · ') })),
        all: trainers.total > LIMIT && `/treneri${query({ ime: text })}`,
      },
      {
        title: 'Parkovi',
        items: matching(parks, words, (park) => `${park.name} ${park.city}`).slice(0, LIMIT).map((park) => ({ to: `${PARKS_PAGE}?park=${park.id}`, title: park.name, text: park.city })),
      },
    ].filter((group) => group.items.length),
  }
}

/** Pretraga iz headera: /pretraga?q=čučanj */
export default function Search() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const text = (params.get('q') ?? '').trim().slice(0, 80)
  const { data, error, reload } = useLoad(async () => (text && user !== undefined ? { text, ...(await searchAll(text, user)) } : null), `${text} ${user?.id}`)
  const nothing = data && data.text === text && !data.posts.total && !data.groups.length

  return (
    <div className={`container ${styles.page}`}>
      <title>{`${text ? `${text} | ` : ''}Pretraga | Pronađi se`}</title>
      <h1>Pretraga</h1>
      <div className={styles.field}>
        <SearchField label="Pretraži sajt" placeholder="Pretraži vežbe, planove i članke..." value={text} onChange={(q) => setParams(q ? { q } : {}, { replace: true })} />
      </div>
      {!text && <p className={styles.hint}>Upiši vežbu, temu, ime trenera ili grad.</p>}
      {text && error && <Loading error={error} onRetry={reload} />}
      {text && !data && !error && <Loading />}
      {nothing && (
        <div className={styles.hint} role="status">
          <p>Nema rezultata za „{text}“. Proveri da li je reč dobro napisana, ili probaj sa kraćom.</p>
          <Link to="/blog" className="button button-outline">Pogledaj sve objave</Link>
        </div>
      )}
      {text && data && (
        <>
          <div className={styles.groups}>
            {data.groups.map((group) => (
              <section key={group.title}>
                <h2>{group.title}</h2>
                <ul>
                  {group.items.map((item) => <li key={item.to + item.title}><Link to={item.to}><strong>{item.title}</strong><span>{item.text}</span></Link></li>)}
                </ul>
                {group.all && <Link to={group.all} className={styles.all}>Prikaži sve</Link>}
              </section>
            ))}
          </div>
          {data.posts.total > 0 && (
            <section>
              <h2>Objave</h2>
              <PostGrid>{data.posts.items.map((post) => <PostCard key={post.id} post={post} bySport />)}</PostGrid>
              {data.posts.total > LIMIT && <Link to={`/blog${query({ search: text })}`} className={styles.all}>Prikaži sve objave ({data.posts.total})</Link>}
            </section>
          )}
          {user === null && <p className={styles.hint}><Link to={`/prijava?dalje=${encodeURIComponent(`/pretraga?q=${encodeURIComponent(text)}`)}`}>Prijavi se</Link> da pretražiš i vežbe za svoj trening.</p>}
        </>
      )}
    </div>
  )
}
