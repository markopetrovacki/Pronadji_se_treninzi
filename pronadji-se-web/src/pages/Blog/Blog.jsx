import { useRef } from 'react'
import { Link, useSearchParams } from 'react-router'
import { getPosts } from '../../blogApi.js'
import { FilterSelect, Pages, SearchField } from '../../components/filters.jsx'
import Icon from '../../components/Icon.jsx'
import PostCard, { PostGrid, SportBadge } from '../../components/PostCard.jsx'
import { formatDate } from '../../format.js'
import { SPORT_COLORS, SPORT_NAMES, coverOf, mainTag, readingTime } from '../../posts.js'
import { count } from '../../training.js'
import { useLoad } from '../../useLoad.js'
import Loading from '../Profile/Loading.jsx'
import styles from './Blog.module.css'

const PAGE_SIZE = 20

/** Sve objave. Filteri su u adresi: /blog?sport=trcanje&tema=Oprema&search=patike&red=starije&strana=2 */
export default function Blog() {
  const [params, setParams] = useSearchParams()
  const list = useRef(null)
  const get = (name) => params.get(name) ?? ''
  const sport = get('sport') in SPORT_NAMES ? get('sport') : ''
  const page = /^[1-9]\d{0,5}$/.test(get('strana')) ? Number(get('strana')) : 1
  const search = get('search').slice(0, 80)
  const tag = get('tema').slice(0, 60)

  const filters = {
    category: sport,
    tag,
    search,
    sort: get('red') === 'starije' ? 'oldest' : '',
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  }
  const { data, error, reload } = useLoad(() => getPosts(filters), JSON.stringify(filters))

  const change = (changes, options) => setParams((old) => {
    const next = new URLSearchParams(old)
    for (const [name, value] of Object.entries({ strana: '', ...changes })) {
      if (value) next.set(name, value)
      else next.delete(name)
    }
    return next
  }, { preventScrollReset: true, ...options })
  const goTo = (number) => {
    change({ strana: number > 1 ? String(number) : '' })
    list.current?.scrollIntoView()
  }
  const filtered = Boolean(sport || tag || search)

  return (
    <>
      <title>{`${sport ? `${SPORT_NAMES[sport]} | ` : ''}Blog | Pronađi se`}</title>
      <div className="container">
        <div className={styles.hero}>
          <p className={styles.path}><Link to="/">Početna</Link> / Blog</p>
          <h1>Blog</h1>
          <p>Sve objave o treningu na jednom mestu – teretana, trening kod kuće, street workout i trčanje. Najnovije objave su uvek na vrhu.</p>
        </div>

        <div ref={list} className={styles.filters}>
          <div className={styles.sports} role="group" aria-label="Sport">
            <button type="button" aria-pressed={!sport} onClick={() => change({ sport: '' })}>Sve</button>
            {Object.entries(SPORT_NAMES).map(([slug, name]) => (
              <button key={slug} type="button" aria-pressed={sport === slug} onClick={() => change({ sport: slug })}>
                <span style={{ background: SPORT_COLORS[slug] }} />{name}
              </button>
            ))}
          </div>
          <div className={styles.tools}>
            <FilterSelect label="Redosled" all="Najnovije prvo" options={[['starije', 'Najstarije prvo']]} value={get('red') === 'starije' ? 'starije' : ''} onChange={(red) => change({ red })} />
            <SearchField label="Pretraži objave" placeholder="Pretraži objave..." value={search} onChange={(text) => change({ search: text }, { replace: true })} />
          </div>
        </div>
        {tag && (
          <button type="button" className={styles.topic} onClick={() => change({ tema: '' })} aria-label={`Ukloni temu ${tag}`}>
            Tema: {tag} <span aria-hidden="true">×</span>
          </button>
        )}

        {!data || error ? <Loading error={error} onRetry={reload} /> : (
          <>
            <p className={styles.found} role="status">
              {filtered && `Pronađeno: ${count(data.total, 'objava', 'objave', 'objava')}`}
            </p>
            {data.items.length > 0 ? (
              <PostList posts={data.items} plain={Boolean(search)} />
            ) : (
              <div className={styles.empty}>
                <h2>{filtered || page > 1 ? 'Nema objava za ovaj izbor' : 'Prve objave uskoro stižu'}</h2>
                <p>{filtered || page > 1 ? 'Probaj sa drugom rečju ili drugim sportom.' : 'Do tada pogledaj osnove za svoj sport.'}</p>
                {filtered || page > 1
                  ? <button type="button" className="button button-outline" onClick={() => setParams({}, { preventScrollReset: true })}>Prikaži sve objave</button>
                  : <Link to="/sportovi/teretana" className="button button-outline">Osnove treninga</Link>}
              </div>
            )}
            {data.total > PAGE_SIZE && data.items.length > 0 && (
              <Pages page={page} pages={Math.ceil(data.total / PAGE_SIZE)} onGo={goTo} />
            )}
          </>
        )}
      </div>
    </>
  )
}

/** Istaknute objave idu preko cele širine, naizmenično sa slikom levo i desno. plain: bez istaknutih */
function PostList({ posts, plain }) {
  const featured = posts.filter((post) => post.is_featured)
  return (
    <div className={styles.list}>
      <PostGrid>
        {posts.map((post) => post.is_featured && !plain
          ? <Featured key={post.id} post={post} flipped={featured.indexOf(post) % 2 === 1} />
          : <PostCard key={post.id} post={post} bySport />)}
      </PostGrid>
    </div>
  )
}

function Featured({ post, flipped }) {
  const tag = mainTag(post)
  return (
    <article className={`${styles.featured} ${flipped ? styles.flipped : ''}`}>
      <img src={coverOf(post)} alt="" loading="lazy" />
      <div>
        <p className={styles.badges}><span>Izdvojeno</span><SportBadge slug={post.category.slug} /></p>
        {tag && <p className={styles.tag}>{tag}</p>}
        <h2><Link to={`/blog/${post.slug}`}>{post.title}</Link></h2>
        {post.excerpt && <p className={styles.excerpt}>{post.excerpt}</p>}
        <p className={styles.meta}>{formatDate(post.published_at)} · {readingTime(post)}</p>
        <span className={`button button-coral ${styles.read}`} aria-hidden="true">Pročitaj objavu <Icon name="strelica-desno-bela" /></span>
      </div>
    </article>
  )
}
