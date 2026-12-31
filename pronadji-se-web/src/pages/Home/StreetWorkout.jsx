import { Link } from 'react-router'
import Section from './Section.jsx'
import styles from './StreetWorkout.module.css'

const TIPS = [
  'Savladaj osnove: sklekovi, zgibovi, propadanja i čučnjevi.',
  'Zagrej zglobove i ramena pre svakog treninga.',
  'Napreduj postepeno: tehnika je važnija od broja ponavljanja.',
]
// to: adresa objave, koja nastaje iz njenog naslova
const CARDS = [
  { label: 'Osnove', color: 'var(--coral)', image: 'street-workout', to: '/blog/sta-je-street-workout-i-odakle-da-pocnes', title: 'Šta je street workout i odakle da počneš', text: 'Prva pravila, prva vežba i kako da napraviš nedeljni raspored.' },
  { label: 'Benefiti', color: 'var(--blue)', image: 'street-benefiti', to: '/blog/snaga-kontrola-tela-i-zajednica', title: 'Snaga, kontrola tela i zajednica', text: 'Zašto je trening na otvorenom koristan za telo, glavu i društvo.' },
]

export default function StreetWorkout() {
  return (
    <Section
      theme="purple"
      title="Street workout"
      text="Trening sa sopstvenom težinom, napolju i besplatno."
      link={{ to: '/sportovi/street-workout', label: 'Pogledaj sve', phoneLabel: 'Pogledaj street workout' }}
    >
      <div className={styles.content}>
        <div className={styles.tips}>
          <h3>Saveti za početak</h3>
          <ol>
            {TIPS.map((tip, index) => (
              <li key={tip}><span>{index + 1}</span><p>{tip}</p></li>
            ))}
          </ol>
        </div>
        {CARDS.map((card) => (
          <Link key={card.label} to={card.to} className={styles.card}>
            <img src={`/slike/${card.image}.webp`} alt="" loading="lazy" />
            <span className="pill" style={{ background: card.color }}>{card.label}</span>
            <div>
              <small>Tim Pronađi se</small>
              <h3>{card.title}</h3>
              <p>{card.text}</p>
            </div>
          </Link>
        ))}
      </div>
    </Section>
  )
}
