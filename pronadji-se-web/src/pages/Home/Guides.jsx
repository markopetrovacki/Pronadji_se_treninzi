import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api } from '../../api.js'
import styles from './Guides.module.css'
import Section from './Section.jsx'

const TABS = [
  { label: 'Sve', query: '' },
  { label: 'Kod kuće', query: '&category=kod-kuce' },
  { label: 'U teretani', query: '&category=teretana' },
  { label: 'Početnici', query: '&tag=Početnici' },
]

const COLORS = {
  'kod-kuce': '#2ecc71',
  teretana: '#0088ff',
  'street-workout': '#a56cbd',
  trcanje: '#997c00',
}

// Primeri iz dizajna. Prikazuju se samo dok u bazi nema nijedne objavljene objave.
const EXAMPLES = [
  { id: 'p1', tab: 'Kod kuće', slug: 'kod-kuce', image: 'moj-plan', title: 'Trening celog tela kod kuće, bez opreme', excerpt: 'Jednostavan plan od pet vežbi koji možeš da uradiš u dnevnoj sobi, za samo 30 minuta.' },
  { id: 'p2', tab: 'U teretani', slug: 'teretana', image: 'teretana', title: 'Prvi dolazak u teretanu: kako da počneš pametno', excerpt: 'Koje sprave prvo upoznati, koliko ponavljanja raditi i kako izbeći najčešće greške.' },
  { id: 'p3', tab: 'Početnici', slug: 'street-workout', image: 'zagrevanje', title: 'Zagrevanje: 10 minuta koji menjaju ceo trening', excerpt: 'Zašto je zagrevanje važno i koje pokrete da uradiš pre svakog treninga.' },
]

const exampleCards = (tab) =>
  EXAMPLES.filter((post) => tab === 'Sve' || post.tab === tab).map((post) => ({
    ...post,
    to: '/blog',
    label: post.tab,
    color: COLORS[post.slug],
    image: `/slike/${post.image}.png`,
    author: 'Tim Pronađi se',
    minutes: 6,
  }))

const postCard = (post) => ({
  id: post.id,
  to: `/blog/${post.slug}`,
  title: post.title,
  excerpt: post.excerpt,
  label: post.category.name,
  color: COLORS[post.category.slug] ?? '#4f378a',
  image: post.cover_url ?? '/slike/teretana.png',
  author: post.author ?? 'Tim Pronađi se',
  minutes: post.reading_minutes,
})

/** Učitava tri najnovije objave za izabranu karticu. */
function usePosts(tab) {
  const [cards, setCards] = useState(() => exampleCards('Sve'))
  useEffect(() => {
    const controller = new AbortController()
    const load = async () => {
      try {
        const posts = await api(`/posts?limit=3${tab.query}`, { signal: controller.signal })
        const blogIsEmpty =
          posts.length === 0 &&
          (!tab.query || (await api('/posts?limit=1', { signal: controller.signal })).length === 0)
        setCards(blogIsEmpty ? exampleCards(tab.label) : posts.map(postCard))
      } catch (error) {
        if (error.name !== 'AbortError') setCards(exampleCards(tab.label))
      }
    }
    load()
    return () => controller.abort()
  }, [tab])
  return cards
}

export default function Guides() {
  const [tab, setTab] = useState(TABS[0])
  const cards = usePosts(tab)
  return (
    <Section
      title="Smernice za treninge"
      text="Kod kuće ili u teretani, jasno objašnjeno korak po korak."
      link={{ to: '/blog', label: 'Pogledaj sve', phoneLabel: 'Pogledaj sve objave' }}
    >
      <div className={styles.tabs} role="group" aria-label="Vrsta objava">
        {TABS.map((item) => (
          <button
            key={item.label}
            type="button"
            aria-pressed={item === tab}
            onClick={() => setTab(item)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {cards.length === 0 && <p className={styles.empty}>Još nema objava u ovom delu.</p>}
      <ul className={styles.grid}>
        {cards.map((card) => (
          <li key={card.id}>
            <Link to={card.to} className={styles.card}>
              <div className={styles.image}>
                <img src={card.image} alt="" loading="lazy" />
                <span className="pill" style={{ background: card.color }}>{card.label}</span>
              </div>
              <p className={styles.meta}>
                <span className={styles.author}>{card.author}</span>
                <span className={styles.label}>{card.label}</span>
                {' · '}{card.minutes} min čitanja
              </p>
              <h3>{card.title}</h3>
              <p className={styles.excerpt}>{card.excerpt}</p>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  )
}
