import { useState } from 'react'
import { DIRECTION_TEXT, GIRTHS, activeGoal, directionOf, latestOf, rateChange } from '../../body.js'
import { sinceMonth, today } from '../../dates.js'
import { formatChange, formatDate, formatNumber, isoDate } from '../../format.js'
import { Badge } from './BodyData.jsx'
import LineChart from './LineChart.jsx'
import styles from './Progress.module.css'

const DAY = 86_400_000
const TABS = [
  ['Struk', ['waist_cm']],
  ['Ramena', ['shoulders_cm']],
  ['Grudi', ['chest_cm']],
  ['Ruke', ['left_arm_cm', 'right_arm_cm']],
  ['Kukovi', ['hips_cm']],
  ['Butine', ['left_thigh_cm', 'right_thigh_cm']],
  ['List', ['calf_cm']],
]
const SHOWN = 4 // toliko promena stoji pored grafikona obima

const time = (day) => new Date(`${day}T00:00`).getTime()
/** Vrednosti od najstarije, bez merenja u kojima taj podatak ne postoji */
const pointsOf = (measurements, field) => measurements
  .filter((m) => m[field] !== null)
  .map((m) => ({ date: m.measured_on, value: m[field] }))
  .toReversed()
const kg = (value) => `${formatNumber(value, 1)} kg`

/** „Moj napredak“: masa, ciljevi i obimi kroz vreme. */
export default function Progress({ data, onGoal, onMeasure, viewer = false }) {
  const { measurements, goals, profile } = data
  const goal = activeGoal(goals, 'weight_kg')
  const fatGoal = activeGoal(goals, 'body_fat_pct')
  const weights = pointsOf(measurements, 'weight_kg')
  const girths = GIRTHS.map((girth) => ({ ...girth, points: pointsOf(measurements, girth.field) }))
    .filter((girth) => hasLine(girth.points))

  return (
    <>
      <div className={styles.row}>
        <Weight points={weights} goal={goal} profile={profile} onMeasure={onMeasure} />
        <section className={`${styles.card} ${styles.goals}`}>
          <h3>Napredak prema cilju</h3>
          <p className={styles.sub}>Svaki pokazatelj prati se posebno</p>
          {goal && (
            <Goal
              kicker="Glavni cilj"
              title={goal.target_value < goal.start_value ? 'Smanjenje telesne mase' : 'Povećanje telesne mase'}
              goal={goal}
              unit="kg"
              verb={goal.target_value < goal.start_value ? 'Smanjeno' : 'Dobijeno'}
              note={forecast(weights, goal)}
            />
          )}
          {fatGoal && (
            <Goal
              kicker={goal ? 'Dodatni pokazatelj' : 'Glavni cilj'}
              title="Procenat telesnih masti"
              goal={fatGoal}
              unit="%"
              verb={fatGoal.target_value < fatGoal.start_value ? 'Smanjeno' : 'Povećano'}
              note="Prati se odvojeno od telesne mase, jer na masu utiče i rast mišića."
            />
          )}
          {!goal && !fatGoal && (
            <div className={styles.noGoal}>
              <p>{viewer ? 'Klijent nema cilj za masu ili masti, ili ga ne deli.' : 'Postavi ciljnu masu ili procenat masti, pa ovde pratiš koliko si blizu.'}</p>
              {!viewer && <button type="button" className="button button-coral" onClick={onGoal}>Postavi cilj</button>}
            </div>
          )}
          {(goal || fatGoal) && !viewer && <button type="button" className={styles.link} onClick={onGoal}>Izmeni cilj</button>}
        </section>
      </div>
      {girths.length > 0 && <Girths girths={girths} goal={profile.goal} />}
    </>
  )
}

/** Za liniju su potrebna dva različita dana */
const hasLine = (points) => points.length > 1 && points[0].date !== points.at(-1).date

function Weight({ points, goal, profile, onMeasure }) {
  const [first, last] = [points[0], points.at(-1)]
  const change = first && last.value - first.value
  const rating = first && rateChange('weight_kg', change, directionOf('weight_kg', profile.goal, goal))
  return (
    <section className={styles.card}>
      <h3>Napredak telesne mase</h3>
      {hasLine(points) ? (
        <>
          <p className={styles.sub}>Merenja od {formatDate(first.date)} do {formatDate(last.date)}</p>
          <dl className={styles.tiles}>
            <div><dt>Početna</dt><dd>{kg(first.value)}</dd><dd>{formatDate(first.date)}</dd></div>
            <div><dt>Trenutna</dt><dd className={styles.purple}>{kg(last.value)}</dd><dd>{formatDate(last.date)}</dd></div>
            <div><dt>Ciljna</dt><dd>{goal ? kg(goal.target_value) : '–'}</dd><dd>{goal ? 'cilj' : 'nije postavljena'}</dd></div>
            <div className={styles[rating]}><dt>Promena</dt><dd>{formatChange(change, 1)} kg</dd><dd>od početka</dd></div>
          </dl>
          <LineChart label="Telesna masa" points={points} unit="kg" digits={1} goal={goal?.target_value ?? null} />
        </>
      ) : (
        <div className={styles.noGoal}>
          <p>{points.length ? 'Posle još jednog merenja ovde će se videti linija napretka. Sledeće merenje je za 1 do 3 meseca.' : 'Unesi telesnu masu da bi počeo/la da pratiš napredak.'}</p>
          {onMeasure && <button type="button" className="button button-outline" onClick={onMeasure}>Unesi merenje</button>}
        </div>
      )}
    </section>
  )
}

/**
 * Kada je cilj dostižan ako se nastavi istim tempom. Tempo se računa iz poslednjih pola godine.
 * Bez procene kada je tempo suprotan od cilja, kad je cilj ispod zdravog raspona ili je podataka malo.
 */
function forecast(points, goal) {
  if (goal.reached) return 'Cilj je dostignut. Označi ga kao ostvaren na kartici „Tvoja figura“.'
  const last = points.at(-1)
  if (!last) return null
  const left = goal.target_value - last.value
  const rest = `Preostalo ${kg(Math.abs(left))}.`
  if (goal.warning) return rest
  const start = points.find((point) => time(last.date) - time(point.date) <= 183 * DAY)
  const months = (time(last.date) - time(start.date)) / DAY / 30.4
  const pace = months >= 1 ? (last.value - start.value) / months : 0
  const needed = pace && left / pace
  if (Math.abs(pace) < 0.1 || needed <= 0 || needed > 36) return rest
  const when = isoDate(new Date(time(today()) + needed * 30.4 * DAY))
  return `${rest} Uz trenutni tempo (oko ${formatChange(pace, 1)} kg mesečno) cilj je dostižan oko ${sinceMonth(when)}`
}

function Goal({ kicker, title, goal, unit, verb, note }) {
  const text = (value) => (value === null ? '–' : `${formatNumber(value, 1)} ${unit}`)
  const percent = goal.progress_pct ?? 0
  const all = Math.abs(goal.target_value - goal.start_value)
  // Ako se otišlo na suprotnu stranu, još ništa nije pređeno
  const passed = percent > 0 && goal.current_value !== null ? Math.abs(goal.current_value - goal.start_value) : 0
  return (
    <article className={styles.goal}>
      <p className={styles.kicker}>{kicker}</p>
      <h4>{title}</h4>
      <div className={styles.track}><span style={{ width: `${percent}%`, '--full': `${10000 / Math.max(percent, 1)}%` }} /></div>
      <dl>
        <div><dt>Početno</dt><dd>{text(goal.start_value)}</dd></div>
        <div><dt>Trenutno</dt><dd className={styles.purple}>{text(goal.current_value)}</dd></div>
        <div><dt>Cilj</dt><dd className={styles.green}>{text(goal.target_value)}</dd></div>
      </dl>
      <p className={styles.passed}><span>{verb} {formatNumber(passed, 1)} od {text(all)}</span><strong>Ostvareno {percent} %</strong></p>
      {note && <small>{note}</small>}
    </article>
  )
}

/** Obimi: grafikon izabranog merenja i promene od početka. */
function Girths({ girths, goal }) {
  const [field, setField] = useState(girths.find((girth) => girth.field === 'waist_cm')?.field ?? girths[0].field)
  const selected = girths.find((girth) => girth.field === field) ?? girths[0]
  const tabs = TABS.map(([label, fields]) => [label, girths.filter((girth) => fields.includes(girth.field))]).filter(([, items]) => items.length)
  // Izabrano merenje je uvek u listi, a ostala stoje svojim redom
  const group = tabs.find(([, items]) => items.includes(selected))[1]
  const shown = girths.filter((girth) => group.includes(girth) || girths.filter((item) => !group.includes(item)).indexOf(girth) < SHOWN - group.length)
  return (
    <section className={`${styles.card} ${styles.girths}`}>
      <div className={styles.girthHead}>
        <div>
          <h3>Napredak telesnih merenja</h3>
          <p className={styles.sub}>Izaberi merenje koje želiš da pratiš</p>
        </div>
        <div className={styles.tabs} role="group" aria-label="Izbor merenja">
          {tabs.map(([label, items]) => <button key={label} type="button" aria-pressed={items.includes(selected)} onClick={() => setField(items[0].field)}>{label}</button>)}
        </div>
      </div>
      <div className={styles.girthBody}>
        <LineChart key={selected.field} label={selected.label} points={selected.points} unit="cm" />
        <div>
          <p className={styles.kicker}>Promena od prvog merenja</p>
          <ul>
            {shown.map((girth) => <Change key={girth.field} girth={girth} goal={goal} active={girth === selected} onClick={() => setField(girth.field)} />)}
          </ul>
        </div>
      </div>
    </section>
  )
}

function Change({ girth, goal, active, onClick }) {
  const [first, last] = [girth.points[0], girth.points.at(-1)]
  const direction = directionOf(girth.field, goal)
  const change = last.value - first.value
  return (
    <li>
      <button type="button" aria-pressed={active} onClick={onClick}>
        <span>
          {girth.label}
          <strong>{formatNumber(first.value)} → {formatNumber(last.value)} cm</strong>
          <small>{direction ? `Cilj: ${DIRECTION_TEXT[direction]}` : `od ${formatDate(first.date)}`}</small>
        </span>
        <Badge rating={rateChange(girth.field, change, direction)}>{formatChange(change)} cm</Badge>
      </button>
    </li>
  )
}

export const hasProgress = (data) => latestOf(data.measurements, 'weight_kg') !== null
