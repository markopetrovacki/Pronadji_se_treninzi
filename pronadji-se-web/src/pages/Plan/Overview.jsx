import Icon from '../../components/Icon.jsx'
import { addDays, dayName, mondayOf, today } from '../../dates.js'
import { count, duration, isDone } from '../../training.js'
import styles from './Overview.module.css'

const RADIUS = 77
const LENGTH = 2 * Math.PI * RADIUS

/** Realizacija ove nedelje i četiri kartice sa brojevima. workouts: poslednjih 8 nedelja */
export default function Overview({ workouts }) {
  const now = today()
  const monday = mondayOf(now)
  const inWeek = (start) =>
    workouts.filter((item) => item.scheduled_on >= start && item.scheduled_on <= addDays(start, 6))
  const minutes = (items) => items.filter(isDone).reduce((sum, item) => sum + (item.duration_min ?? 0), 0)

  const week = inWeek(monday)
  const done = week.filter(isDone).length
  const missed = week.filter((item) => item.status === 'missed').length
  const left = week.filter((item) => ['planned', 'in_progress'].includes(item.status))
  const percent = week.length ? Math.round((done / week.length) * 100) : 0

  const month = workouts.filter((item) => item.scheduled_on.startsWith(now.slice(0, 7)))
  const monthDone = month.filter(isDone).length
  // Od najstarije do tekuće nedelje: da li je bilo bar jednog treninga
  const weeks = Array.from({ length: 8 }, (_, index) => inWeek(addDays(monday, (index - 7) * 7)).some(isDone))
  // Tekuća nedelja još traje, pa ne prekida niz dok u njoj nema treninga
  const past = (weeks.at(-1) ? weeks : weeks.slice(0, -1)).toReversed()
  const streak = past.includes(false) ? past.indexOf(false) : past.length

  return (
    <section className={`container ${styles.overview}`} aria-label="Pregled">
      <div className={styles.ringCard}>
        <h2>Realizacija nedeljnog plana</h2>
        <div className={styles.ring}>
          <svg viewBox="0 0 170 170" aria-hidden="true">
            <circle cx="85" cy="85" r={RADIUS} />
            {percent > 0 && (
              <circle className={styles.value} cx="85" cy="85" r={RADIUS} strokeDasharray={`${(LENGTH * percent) / 100} ${LENGTH}`} />
            )}
          </svg>
          <p><strong>{percent}%</strong>{done} od {week.length} treninga</p>
        </div>
        <ul>
          <li>{count(done, 'završen', 'završena', 'završenih')}</li>
          <li>{count(left.length, 'preostao', 'preostala', 'preostalih')}</li>
          <li>{count(missed, 'propušten', 'propuštena', 'propuštenih')}</li>
        </ul>
      </div>

      <div className={styles.cards}>
        <Card icon="kalendar-zeleni" label="Treninzi ove nedelje" value={`${done} / ${week.length}`}
          note={left.length ? `Sledeći: ${dayName(left[0].scheduled_on)}, ${left[0].name}` : week.length ? 'Nema više planiranih za ovu nedelju' : 'Još ništa nije planirano'}>
          <div className={styles.bar}><span style={{ width: `${percent}%` }} /></div>
        </Card>
        <Card icon="stubici" label="Treninzi ovog meseca" value={monthDone}
          note={`od planiranih: ${month.length}`} />
        <Card icon="sat" label="Vreme u treningu" value={duration(minutes(week))}
          note={`ove nedelje · ${duration(minutes(month))} ovog meseca, po proceni trajanja`} />
        <Card icon="plamen" label="Kontinuitet" value={count(streak, 'nedelja', 'nedelje', 'nedelja')}
          note={streak === 8 ? 'najmanje, zaredom sa bar jednim treningom' : 'zaredom sa bar jednim treningom'}>
          <div className={styles.weeks} aria-hidden="true">
            {weeks.map((active, index) => <span key={index} className={active ? styles.active : undefined} />)}
          </div>
        </Card>
      </div>
    </section>
  )
}

function Card({ icon, label, value, note, children }) {
  return (
    <div className={styles.card}>
      <span className={styles.icon}><Icon name={icon} /></span>
      <div>
        <h3>{label}</h3>
        <strong>{value}</strong>
        <p>{note}</p>
        {children}
      </div>
    </div>
  )
}
