import { Link } from 'react-router'
import Avatar from '../../components/Avatar.jsx'
import Icon from '../../components/Icon.jsx'
import Stars from '../../components/Stars.jsx'
import { AREA_COLORS, AVAILABILITY, colorOf, experienceText, fullName, modesText } from '../../trainers.js'
import styles from './TrainerCard.module.css'

export default function TrainerCard({ trainer }) {
  const name = fullName(trainer)
  const experience = experienceText(trainer)
  return (
    <article className={styles.card}>
      <div className={styles.top} style={{ background: colorOf(trainer.id) }}>
        <Avatar name={name} url={trainer.avatar_url} className={styles.avatar} />
        <Availability value={trainer.availability} />
      </div>
      <div className={styles.body}>
        <div>
          <h3>{name}</h3>
          <p className={styles.place}>{[trainer.city, modesText(trainer)].filter(Boolean).join(' · ')}</p>
        </div>
        <Areas areas={trainer.specialties} limit={3} />
        <div className={styles.facts}>
          <strong>{experience && `Iskustvo: ${experience}`}</strong>
          {trainer.has_verified_certificate && <Verified>Proverena diploma</Verified>}
        </div>
        {trainer.review_count > 0 && (
          <p className={styles.rating}><Stars rating={trainer.rating} /> ({trainer.review_count})</p>
        )}
        <Link to={`/treneri/${trainer.id}`} className="button button-purple" aria-label={`Pogledaj profil: ${name}`}>
          Pogledaj profil
        </Link>
      </div>
    </article>
  )
}

export function Availability({ value }) {
  return <span className={`${styles.availability} ${styles[value]}`}>{AVAILABILITY[value]}</span>
}

export function Verified({ children }) {
  return <span className={styles.verified}><Icon name="provereno" />{children}</span>
}

/** Oblasti rada; preko `limit` se vidi samo koliko ih još ima. */
export function Areas({ areas, limit = Infinity }) {
  // Oblasti sa bojom idu prve, da se odmah vidi glavni sport
  const sorted = areas.toSorted((a, b) => (b.name in AREA_COLORS) - (a.name in AREA_COLORS))
  return (
    <ul className={styles.areas}>
      {sorted.slice(0, limit).map((area) => (
        <li key={area.id}>
          {AREA_COLORS[area.name] && <span style={{ background: AREA_COLORS[area.name] }} />}
          {area.name}
        </li>
      ))}
      {areas.length > limit && <li>+{areas.length - limit}</li>}
    </ul>
  )
}
