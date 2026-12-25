import { Link } from 'react-router'
import { addDays, dayOf, mondayOf } from '../../dates.js'
import { formatDate } from '../../format.js'
import { fullName } from '../../trainers.js'
import { count } from '../../training.js'
import styles from './Statistics.module.css'

const WEEKS = 8

/** Održani termini, prosečan napredak i najaktivniji klijenti. */
export default function Statistics({ clients, appointments, now }) {
  const monday = mondayOf(now)
  const weeks = Array.from({ length: WEEKS }, (_, index) => {
    const first = addDays(monday, (index - WEEKS + 1) * 7)
    const last = addDays(first, 6)
    const number = appointments.filter((item) => {
      const day = dayOf(item.starts_at)
      return item.status === 'done' && day >= first && day <= last
    }).length
    return { first, last, number }
  })
  const sum = (list) => list.reduce((all, week) => all + week.number, 0)
  const recent = sum(weeks.slice(4))
  const difference = recent - sum(weeks.slice(0, 4))
  const highest = Math.max(...weeks.map((week) => week.number), 1)

  const withGoal = clients.filter((client) => client.progress_pct !== null)
    .toSorted((a, b) => b.progress_pct - a.progress_pct)
  const average = withGoal.length
    && Math.round(withGoal.reduce((all, client) => all + client.progress_pct, 0) / withGoal.length)
  const active = clients.filter((client) => client.workouts_30_days > 0)
    .toSorted((a, b) => b.workouts_30_days - a.workouts_30_days).slice(0, 5)

  return (
    <section className={styles.section}>
      <div className="container">
        <h2>Statistika i napredak</h2>
        <div className={styles.cards}>
          <article>
            <h3>Održani termini</h3>
            <p>Poslednje 4 nedelje</p>
            <div className={styles.total}>
              <strong>{recent}</strong>
              {difference !== 0 && (
                <span className={difference < 0 ? styles.less : undefined}>
                  {Math.abs(difference)} {difference > 0 ? 'više' : 'manje'} nego u prethodne 4
                </span>
              )}
            </div>
            <ol className={styles.bars}>
              {weeks.map((week) => (
                <li key={week.first} aria-label={`${formatDate(week.first)} – ${formatDate(week.last)}: ${count(week.number, 'termin', 'termina', 'termina')}`}>
                  <b>{week.number || ''}</b>
                  <span className={week.first === monday ? styles.current : undefined} style={{ height: `${(week.number / highest) * 100}%` }} />
                  <small>{formatDate(week.first, { year: false })}</small>
                </li>
              ))}
            </ol>
            <p className={styles.legend}><i />Tekuća nedelja</p>
          </article>

          <article>
            <h3>Napredak ka cilju</h3>
            <p>Prosek klijenata koji imaju cilj i dele ga sa tobom</p>
            {withGoal.length ? (
              <>
                <div className={styles.total}><strong>{average} %</strong></div>
                <Ranking items={withGoal.slice(0, 5).map((client) => [client, client.progress_pct, `${client.progress_pct} %`])} max={100} />
              </>
            ) : <p className={styles.none}>Još nema podeljenih ciljeva.</p>}
          </article>

          <article>
            <h3>Aktivnost klijenata</h3>
            <p>Završeni treninzi iz plana u poslednjih 30 dana</p>
            {active.length ? (
              <Ranking items={active.map((client) => [client, client.workouts_30_days, client.workouts_30_days])} max={active[0].workouts_30_days} />
            ) : <p className={styles.none}>U poslednjih 30 dana nema završenih treninga.</p>}
          </article>
        </div>
      </div>
    </section>
  )
}

function Ranking({ items, max }) {
  return (
    <ol className={styles.ranking}>
      {items.map(([client, value, text]) => (
        <li key={client.collaboration_id}>
          <Link to={`/trener/klijenti/${client.collaboration_id}`}>{fullName(client)}</Link>
          <strong>{text}</strong>
          <span aria-hidden="true"><i style={{ width: `${(value / max) * 100}%` }} /></span>
        </li>
      ))}
    </ol>
  )
}
