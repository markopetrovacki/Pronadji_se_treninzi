import { useState } from 'react'
import Icon from '../../components/Icon.jsx'
import WeekBars from '../../components/WeekBars.jsx'
import { addDays, dayName, mondayOf, tinyDate, today } from '../../dates.js'
import { formatDate } from '../../format.js'
import { count } from '../../training.js'
import { inWeek, sumUp } from './ownTraining.js'
import styles from './Training.module.css'

const PERIODS = [[8, '8 nedelja', 'u 8 nedelja'], [13, '3 meseca', 'u 3 meseca'], [26, '6 meseci', 'u 6 meseci']]
const RADIUS = 34
const LENGTH = 2 * Math.PI * RADIUS
const word = (number) => count(number, 'trening', 'treninga', 'treninga').replace(/^\d+ /, '')

/** „Moja statistika treninga“: ova nedelja, ukupno i stubići po nedeljama. */
export default function Statistics({ workouts, totals }) {
  const monday = mondayOf(today())
  const week = inWeek(workouts, monday)
  const total = sumUp(week)
  const daysOf = (test) => [...new Set(week.filter(test).map((item) => dayName(item.scheduled_on)))].join(', ')
  const left = daysOf((item) => ['planned', 'in_progress'].includes(item.status))
  const missed = daysOf((item) => item.status === 'missed')

  return (
    <>
      <div className={styles.stats}>
        <Stat icon="odradjeno" title="Odrađeni treninzi ove nedelje" value={total.done} note={`Završeno od ${tinyDate(monday)} do ${tinyDate(addDays(monday, 6))}`} />
        <Stat icon="kalendar" title="Planirani treninzi ove nedelje" value={total.planned} note="Prema tvom planu za ovu nedelju" />
        <article>
          <div className={styles.ringRow}>
            <div className={styles.ring}>
              <svg viewBox="0 0 80 80" aria-hidden="true">
                <circle cx="40" cy="40" r={RADIUS} />
                {total.percent > 0 && <circle className={styles.value} cx="40" cy="40" r={RADIUS} strokeDasharray={`${(LENGTH * total.percent) / 100} ${LENGTH}`} />}
              </svg>
              <strong>{total.percent} %</strong>
            </div>
            <div><h3>Realizacija plana</h3><p>{total.done} od {total.planned} {word(total.planned)}</p></div>
          </div>
          <small>
            {[total.left > 0 && `${total.left} predstoji (${left})`, total.missed > 0 && `${total.missed} propušteno (${missed})`].filter(Boolean).join(' · ')
              || (total.planned ? 'Sve planirano je urađeno.' : 'Za ovu nedelju još ništa nije planirano.')}
          </small>
        </article>
        <Stat icon="pehar" title="Ukupno odrađenih treninga" value={totals.done} note={totals.first_on ? `Od prvog treninga, ${formatDate(totals.first_on)}` : 'Prvi trening te čeka'} />
      </div>
      {totals.done > 0 && <Activity workouts={workouts} monday={monday} />}
    </>
  )
}

function Stat({ icon, title, value, note }) {
  return (
    <article>
      <span className={styles.icon}><Icon name={icon} size={20} /></span>
      <h3>{title}</h3>
      <p><strong>{value}</strong> {word(value)}</p>
      <small>{note}</small>
    </article>
  )
}

/** Planirani i odrađeni treninzi, po nedeljama. */
function Activity({ workouts, monday }) {
  const [period, setPeriod] = useState(8)
  const weeks = Array.from({ length: period }, (_, index) => {
    const start = addDays(monday, (index - period + 1) * 7)
    return { start, ...sumUp(inWeek(workouts, start)) }
  })

  // Budući treninzi ove nedelje ne kvare prosek
  const due = weeks.reduce((sum, week) => sum + week.done + week.missed, 0)
  const done = weeks.reduce((sum, week) => sum + week.done, 0)
  const best = weeks.reduce((old, week) => (week.done > 0 && week.done >= (old?.done ?? 0) ? week : old), null)

  return (
    <div className={styles.activity}>
      <div className={styles.activityHead}>
        <div>
          <h3>Moja aktivnost tokom vremena</h3>
          <p>Planirani i odrađeni treninzi po nedeljama</p>
        </div>
        <ul className={styles.colors}><li>Planirani</li><li>Odrađeni</li></ul>
        <div className={styles.switch} role="group" aria-label="Period">
          {PERIODS.map(([value, label]) => <button key={value} type="button" aria-pressed={period === value} onClick={() => setPeriod(value)}>{label}</button>)}
        </div>
      </div>
      <WeekBars weeks={weeks} current={monday} />
      <dl className={styles.summary}>
        <div><dt>Odrađeno {PERIODS.find(([value]) => value === period)[2]}</dt><dd>{done} od {due}</dd></div>
        <div><dt>Prosečna realizacija</dt><dd>{due ? `${Math.round((done / due) * 100)} %` : '–'}</dd></div>
        <div><dt>Najbolja nedelja</dt><dd>{best ? `${tinyDate(best.start)} · ${best.done} od ${best.planned}` : '–'}</dd></div>
      </dl>
    </div>
  )
}
