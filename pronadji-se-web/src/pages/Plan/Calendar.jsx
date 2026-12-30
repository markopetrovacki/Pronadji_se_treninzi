import { useState } from 'react'
import Icon from '../../components/Icon.jsx'
import {
  DAY_SHORT, addDays, addMonths, dayNumber, daysBetween, longDay, mondayOf, monthTitle,
  today, weekTitle, weekday,
} from '../../dates.js'
import { ownPlan } from '../../planApi.js'
import { STATUSES, TYPE_COLORS, describe, isDone } from '../../training.js'
import DayPanel from './DayPanel.jsx'
import { planFor } from './planFor.js'
import styles from './Calendar.module.css'

const VIEWS = [['week', 'nedelja', 'Nedelja'], ['month', 'mesec', 'Mesec']]
const LEGEND = [['done', 'Završen'], ['planned', 'Planiran'], ['proposed', 'Čeka odobrenje'], ['missed', 'Propušten'], ['rest', 'Odmor']]

/** Jedan znak za ceo dan, za telefon gde nema mesta za nazive treninga. */
function dayStatus(workouts) {
  if (!workouts.length) return 'rest'
  if (workouts.some((item) => item.status === 'missed')) return 'missed'
  if (workouts.every((item) => item.status === 'proposed')) return 'proposed'
  if (workouts.every(isDone)) return workouts.every((item) => item.status === 'done') ? 'done' : 'partial'
  return 'planned'
}

/**
 * Sedmični i mesečni prikaz. Na računaru trening može da se prevuče na drugi dan.
 * workouts: treninzi i termini bez treninga; appointments: svi termini, zbog podataka uz trening
 * client: { calls, page, canMove, canEdit } kad trener gleda kalendar klijenta
 */
export default function Calendar({
  view, day, range, workouts, appointments = [], upcoming, templates, plans, client, onShow, onAdd, onMove, onChanged,
}) {
  const [dragged, setDragged] = useState(null) // { template } ili { workout }
  const [error, setError] = useState('')
  const now = today()
  const calls = client?.calls ?? ownPlan
  const canMove = client?.canMove ?? ((item) => !item.appointment && ['planned', 'missed'].includes(item.status))
  const days = daysBetween(...range)
  const byDay = Object.groupBy(workouts, (item) => item.scheduled_on)
  const shift = (direction) =>
    onShow({ dan: view === 'week' ? addDays(day, direction * 7) : addMonths(day, direction) })
  const next = upcoming.filter((item) =>
    item.status === 'planned' && item.scheduled_on > (day < now ? now : day))

  const drop = async (on) => {
    const { template, workout } = dragged
    setDragged(null)
    if (workout?.scheduled_on === on) return
    setError('')
    try {
      if (template) {
        await calls.addWorkout({ template_id: template.id, scheduled_on: on, plan_id: planFor(plans, on) })
      } else {
        await calls.moveWorkout(workout.id, { scheduled_on: on, scheduled_time: workout.scheduled_time })
      }
      onShow({ dan: on })
      await onChanged()
    } catch (problem) {
      setError(problem.message)
    }
  }

  return (
    <section className={`container ${styles.calendar}`} aria-label="Kalendar">
      <div className={styles.toolbar}>
        <div className={styles.views} role="group" aria-label="Prikaz">
          {VIEWS.map(([value, param, label]) => (
            <button key={value} type="button" aria-pressed={view === value} onClick={() => onShow({ prikaz: param })}>
              {label}
            </button>
          ))}
        </div>
        <div className={styles.period}>
          <button type="button" className={styles.arrow} aria-label={view === 'week' ? 'Prethodna nedelja' : 'Prethodni mesec'} onClick={() => shift(-1)}>
            <Icon name="levo" />
          </button>
          <h2 aria-live="polite">{view === 'week' ? weekTitle(mondayOf(day)) : monthTitle(day)}</h2>
          <button type="button" className={styles.arrow} aria-label={view === 'week' ? 'Sledeća nedelja' : 'Sledeći mesec'} onClick={() => shift(1)}>
            <Icon name="desno-ljubicasta" />
          </button>
          <button type="button" className={styles.today} onClick={() => onShow({ dan: now })}>Danas</button>
        </div>
        <ul className={styles.legend}>
          {LEGEND.map(([status, label]) => (
            <li key={status} className={styles[status]}><Mark status={status} />{label}</li>
          ))}
        </ul>
      </div>

      {templates.length > 0 && (
        <div className={styles.quick}>
          <p>Brzo dodavanje – prevuci trening na dan:</p>
          {templates.slice(0, 6).map((template) => (
            <span
              key={template.id}
              className={styles.template}
              style={{ '--type': TYPE_COLORS[template.type] }}
              draggable
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = 'move'
                event.dataTransfer.setData('text/plain', template.name)
                setDragged({ template })
              }}
              onDragEnd={() => setDragged(null)}
            >
              <Icon name="prevuci" />{template.name}
            </span>
          ))}
        </div>
      )}
      {error && <p className={styles.error} role="alert">{error}</p>}

      <div className={styles.body}>
        <div className={styles.main}>
          <div className={`${styles.grid} ${styles[view]}`}>
            {DAY_SHORT.map((name) => (
              <span key={name} className={styles.dayName} aria-hidden="true">
                {name[0]}<span>{name.slice(1)}</span>
              </span>
            ))}
            {days.map((on) => (
              <Day
                key={on}
                day={on}
                workouts={byDay[on] ?? []}
                selected={on === day}
                now={now}
                outside={view === 'month' && on.slice(0, 7) !== day.slice(0, 7)}
                detailed={view === 'week'}
                dragged={dragged}
                canMove={canMove}
                onDrag={setDragged}
                onDrop={() => drop(on)}
                onSelect={() => onShow({ dan: on })}
              />
            ))}
          </div>
          {view === 'week' && <Progress workouts={workouts.filter((item) => !item.appointment && item.status !== 'proposed')} current={mondayOf(day) === mondayOf(now)} />}
        </div>
        <DayPanel
          day={day}
          workouts={byDay[day] ?? []}
          appointments={appointments}
          next={next}
          client={client}
          canMove={canMove}
          onChanged={onChanged}
          onAdd={() => onAdd(day)}
          onMove={onMove}
        />
      </div>
    </section>
  )
}

function Mark({ status }) {
  return (
    <span className={styles.mark} aria-hidden="true">
      {status === 'done' && <Icon name="znak-zavrsen" />}
      {status === 'missed' && <Icon name="znak-propusten" />}
      {status === 'partial' && '◐'}
      {(status === 'planned' || status === 'proposed') && '•'}
      {status === 'rest' && '–'}
    </span>
  )
}

function Day({ day, workouts, selected, now, outside, detailed, dragged, canMove, onDrag, onDrop, onSelect }) {
  const [over, setOver] = useState(false)
  // Trening se ne planira u prošlosti
  const canDrop = dragged && day >= now
  const status = dayStatus(workouts)
  const label = workouts.length
    ? workouts.map((item) => `${item.name}, ${STATUSES[item.status].toLowerCase()}`).join('; ')
    : 'odmor'

  return (
    <div
      className={[
        styles.day, styles[status], selected && styles.selected, day === now && styles.now,
        outside && styles.outside, canDrop && over && styles.over,
      ].filter(Boolean).join(' ')}
      onDragOver={(event) => { if (canDrop) { event.preventDefault(); setOver(true) } }}
      onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOver(false) }}
      onDrop={(event) => { event.preventDefault(); setOver(false); if (canDrop) onDrop() }}
    >
      <button type="button" className={styles.select} aria-pressed={selected} aria-label={`${longDay(day)}: ${label}`} onClick={onSelect} />
      <span className={styles.letter} aria-hidden="true">{DAY_SHORT[weekday(day)][0]}</span>
      <span className={styles.number} aria-hidden="true">{dayNumber(day)}</span>
      <Mark status={status} />
      <div className={styles.chips} aria-hidden="true">
        {workouts.map((item) => (
          <div
            key={item.id}
            className={`${styles.chip} ${styles[item.status]}`}
            draggable={canMove(item)}
            onDragStart={(event) => {
              event.dataTransfer.effectAllowed = 'move'
              event.dataTransfer.setData('text/plain', item.name)
              onDrag({ workout: item })
            }}
            onDragEnd={() => onDrag(null)}
            onClick={onSelect}
          >
            <strong>{item.name}</strong>
            {detailed && describe(item).slice(item.type ? 1 : 0).map((text) => <small key={text}>{text}</small>)}
            {detailed && !item.appointment && <small>{item.sets_done} / {item.sets_planned} serija</small>}
          </div>
        ))}
        {!workouts.length && !outside && <div className={`${styles.chip} ${styles.rest}`}><strong>Odmor</strong></div>}
        {canDrop && over && <div className={styles.drop}>+ {(dragged.template ?? dragged.workout).name}</div>}
      </div>
    </div>
  )
}

/** Samo na telefonu: 4 od 6 treninga ove nedelje */
function Progress({ workouts, current }) {
  if (!workouts.length) return null
  const done = workouts.filter(isDone).length
  return (
    <div className={styles.progress}>
      <p>{done} od {workouts.length} treninga {current ? 'ove nedelje' : 'u nedelji'}<strong>{Math.round((done / workouts.length) * 100)} %</strong></p>
      <div aria-hidden="true">
        {workouts.map((item, index) => <span key={item.id} className={index < done ? styles.full : undefined} />)}
      </div>
    </div>
  )
}

