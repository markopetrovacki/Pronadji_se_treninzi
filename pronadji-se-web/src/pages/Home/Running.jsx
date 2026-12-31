import { Link } from 'react-router'
import styles from './Running.module.css'
import Section from './Section.jsx'

const STATS = [
  ['42,195 km', 'zvanična dužina maratona'],
  ['150 min', 'preporučena nedeljna umerena aktivnost (SZO)'],
]
// to: adresa objave, koja nastaje iz njenog naslova
const POSTS = [
  { label: 'Zanimljivosti', color: 'var(--violet)', image: 'maraton', to: '/blog/zasto-je-maraton-bas-42-195-km', title: 'Zašto je maraton baš 42,195 km?', text: 'Priča o nastanku najpoznatije trkačke dužine.' },
  { label: 'Benefiti', color: 'var(--green)', image: 'trcanje', to: '/blog/za-sta-je-trcanje-dobro', title: 'Za šta je trčanje dobro?', text: 'Srce, pluća, raspoloženje i san: šta trčanje radi za telo i glavu.' },
]

export default function Running() {
  return (
    <Section
      theme="mint"
      title="Trčanje"
      text="Zašto je maraton baš 42 km i za šta je trčanje dobro."
      link={{ to: '/sportovi/trcanje', label: 'Pogledaj sve', phoneLabel: 'Pogledaj trčanje' }}
    >
      <div className={styles.content}>
        <div className={styles.left}>
          <ul className={styles.stats}>
            {STATS.map(([value, text]) => (
              <li key={value}><strong>{value}</strong><p>{text}</p></li>
            ))}
          </ul>
          {POSTS.map((post) => (
            <Link key={post.title} to={post.to} className={styles.post}>
              <img src={`/slike/${post.image}.webp`} alt="" loading="lazy" />
              <div>
                <span className="pill" style={{ background: post.color }}>{post.label}</span>
                <h3>{post.title}</h3>
                <p>{post.text}</p>
              </div>
            </Link>
          ))}
        </div>
        <div className={styles.quote}>
          <img src="/slike/maraton-trkaci.webp" alt="" loading="lazy" />
          <p>Svaki maraton počinje prvim kilometrom.</p>
        </div>
      </div>
    </Section>
  )
}
