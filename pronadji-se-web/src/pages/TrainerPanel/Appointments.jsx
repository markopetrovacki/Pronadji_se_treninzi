import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import {
  APPOINTMENT_STATUSES, byDay, hoursText, isOpen, minutesOf, needsAnswer, weekOf,
} from '../../appointments.js'
import Icon from '../../components/Icon.jsx'
import {
  DAY_SHORT, addDays, addMonths, dayNumber, dayOf, daysBetween, firstOfMonth, isDay, lastOfMonth,
  longDay, mondayOf, monthTitle, timeOf, today, weekTitle, weekday,
} from '../../dates.js'
import { formatDate } from '../../format.js'
import { getWorkouts } from '../../planApi.js'
import { getAppointments } from '../../trainerApi.js'
import { STATUSES, count } from '../../training.js'
import { useLoad } from '../../useLoad.js'
import { useLogPage } from '../Workout/logPage.js'
import AppointmentDetails, { Status } from './AppointmentDetails.jsx'
import AppointmentForm from './AppointmentForm.jsx'
import panel from './Panel.module.css'
import styles from './Appointments.module.css'

const HOUR = 60 // visina jednog sata u kalendaru
const two = (number) => String(number).padStart(2, '0')
/** 9:30 -> 9.5 */
const hourOf = (moment) => new Date(moment).getHours() + new Date(moment).getMinutes() / 60
/** Termin preko ponoći se crta do kraja dana */
const endHour = (item) => (dayOf(item.ends_at) === dayOf(item.starts_at) ? hourOf(item.ends_at) : 24)

/** Sve što je potrebno da se nacrta mesec: od ponedeljka pre prvog do nedelje posle poslednjeg dana */
const monthDays = (day) =>
  daysBetween(mondayOf(firstOfMonth(day)), addDays(mondayOf(lastOfMonth(day)), 6))

/**
 * Trenerov sopstveni trening u istom obliku kao termin, da bi stajao u istom kalendaru.
 * Bez upisanog vremena nema gde da stoji među satima, pa je onda u zaglavlju dana.
 */
function asItem(workout) {
  const starts = new Date(`${workout.scheduled_on}T${workout.scheduled_time ?? '00:00'}`)
  return {
    id: `moj-${workout.id}`,
    own: workout,
    untimed: !workout.scheduled_time,
    other_name: `Moj trening: ${workout.name}`,
    status: 'own',
    starts_at: starts.toISOString(),
    ends_at: new Date(starts.getTime() + (workout.duration_min ?? 60) * 60_000).toISOString(),
  }
}
const statusText = (item) => (item.own ? STATUSES[item.own.status] : APPOINTMENT_STATUSES[item.status])
const whenText = (item) => (item.untimed ? 'bez vremena' : hoursText(item))

/**
 * Termini koji se preklapaju stoje jedan pored drugog.
 * Vraća mapu: termin -> { lane, lanes }, koja je kolona i od koliko.
 */
function lanesOf(items) {
  const result = new Map()
  const starts = (item) => new Date(item.starts_at).getTime()
  // Kratak termin zauzima bar pola sata visine
  const ends = (item) => Math.max(new Date(item.ends_at).getTime(), starts(item) + 30 * 60_000)
  let group = [] // termini koji se međusobno dodiruju
  let until = 0
  const close = () => {
    const lanes = Math.max(...group.map((item) => result.get(item).lane)) + 1
    group.forEach((item) => { result.get(item).lanes = lanes })
    group = []
  }
  for (const item of items.toSorted((a, b) => starts(a) - starts(b) || ends(b) - ends(a))) {
    if (group.length && starts(item) >= until) close()
    const busy = group.filter((other) => ends(other) > starts(item)).map((other) => result.get(other).lane)
    let lane = 0
    while (busy.includes(lane)) lane += 1
    result.set(item, { lane, lanes: 1 })
    until = group.length ? Math.max(until, ends(item)) : ends(item)
    group.push(item)
  }
  if (group.length) close()
  return result
}

/** Kalendar termina trenera, nedelja ili mesec. onChanged: javlja pregledu da osveži brojke */
export default function Appointments({ clients, location, onChanged }) {
  const [params, setParams] = useSearchParams()
  const [open, setOpen] = useState(null) // { name: 'form' | 'details', ... }
  const now = today()
  const day = isDay(params.get('dan')) ? params.get('dan') : now
  const month = params.get('prikaz') === 'mesec'
  const days = month ? monthDays(day) : weekOf(day)
  const { data, error, reload } = useLoad(
    async () => {
      const [appointments, workouts] = await Promise.all([
        getAppointments(`${days[0]}T00:00`, `${addDays(days.at(-1), 1)}T00:00`),
        getWorkouts(days[0], days.at(-1)),
      ])
      return { appointments, own: workouts.map(asItem) }
    },
    `${days[0]}-${days.length}`,
  )
  const items = data ? [...data.appointments, ...data.own].toSorted((a, b) => a.starts_at.localeCompare(b.starts_at)) : []
  const navigate = useNavigate()
  const logPage = useLogPage()

  const show = (changes) => setParams(
    { dan: day, ...(month && { prikaz: 'mesec' }), ...changes },
    { replace: true, preventScrollReset: true },
  )
  const done = async () => {
    await Promise.all([reload(), onChanged()])
    setOpen(null)
  }
  const add = (start) => setOpen({ name: 'form', start })
  const details = (item) => (item.own ? navigate(logPage(item.own)) : setOpen({ name: 'details', appointment: item }))
  const step = (direction) => show({ dan: month ? addMonths(day, direction) : addDays(day, direction * 7) })
  const canAdd = clients.length > 0
  const views = [[false, 'Nedelja'], [true, 'Mesec']]

  return (
    <section id="termini" className={styles.section}>
      <div className="container">
        <div className={styles.head}>
          <div>
            <h2>Kalendar termina</h2>
            <p>Zakaži termin, a klijent ga potvrđuje. Možeš da radiš sa više klijenata u isto vreme, a tvoji treninzi se vide ovde.</p>
          </div>
          <div className={styles.tools}>
            <div className={panel.tabs} role="group" aria-label="Prikaz">
              {views.map(([value, label]) => (
                <button key={label} type="button" aria-pressed={month === value} onClick={() => setParams({ dan: day, ...(value && { prikaz: 'mesec' }) }, { replace: true, preventScrollReset: true })}>{label}</button>
              ))}
            </div>
            <div className={styles.period}>
              <button type="button" aria-label={month ? 'Prethodni mesec' : 'Prethodna nedelja'} onClick={() => step(-1)}><Icon name="levo" /></button>
              <strong aria-live="polite">{month ? monthTitle(day) : weekTitle(days[0])}</strong>
              <button type="button" aria-label={month ? 'Sledeći mesec' : 'Sledeća nedelja'} onClick={() => step(1)}><Icon name="desno-ljubicasta" /></button>
            </div>
            <button type="button" className={`button button-dark ${styles.today}`} onClick={() => show({ dan: now })}>Danas</button>
            {canAdd && (
              <button type="button" className={`button button-coral ${styles.add}`} onClick={() => add(day > now ? { day } : undefined)}>
                <Icon name="plus-beli" />Zakaži termin
              </button>
            )}
          </div>
        </div>
        <ul className={styles.legend}>
          {Object.entries(APPOINTMENT_STATUSES).map(([status, label]) => (
            <li key={status} className={styles[status]}>{label}</li>
          ))}
          <li className={styles.own}>Moj trening</li>
        </ul>
        {error && <p className={panel.error} role="alert">{error}</p>}

        {month ? (
          <Month days={days} day={day} now={now} items={items} onOpen={details} onSelect={(on) => setParams({ dan: on }, { replace: true, preventScrollReset: true })} />
        ) : (
          <>
            <Week days={days} now={now} items={items} canAdd={canAdd} onOpen={details} onAdd={add} />
            <PhoneWeek days={days} day={day} now={now} items={items} canAdd={canAdd} onSelect={(on) => show({ dan: on })} onOpen={details} onAdd={add} />
            {data && <Summary items={data.appointments} />}
          </>
        )}
      </div>

      {open?.name === 'form' && (
        <AppointmentForm
          appointment={open.appointment}
          clients={clients}
          start={open.start}
          location={location}
          onClose={() => setOpen(null)}
          onSaved={done}
        />
      )}
      {open?.name === 'details' && (
        <AppointmentDetails
          appointment={open.appointment}
          client={clients.find((client) => client.collaboration_id === open.appointment.collaboration_id)}
          onEdit={() => setOpen({ name: 'form', appointment: open.appointment })}
          onClose={() => setOpen(null)}
          onChanged={done}
        />
      )}
    </section>
  )
}

function Summary({ items }) {
  const number = (test) => items.filter(test).length
  const waiting = number(needsAnswer)
  const texts = [
    `Ukupno: ${count(items.length, 'termin', 'termina', 'termina')}`,
    `održano ${number((item) => item.status === 'done')}`,
    `predstoji ${number((item) => isOpen(item) && !needsAnswer(item))}`,
    `otkazano ${number((item) => item.status === 'cancelled')}`,
    waiting > 0 && `nije označeno ${waiting}`,
  ]
  return <p className={styles.summary}>{texts.filter(Boolean).join(' · ')}</p>
}

/** Mesto svakog termina u danu. Otkazan termin ne sme da pokrije drugi, zakazan u isto vreme. */
function placed(items) {
  const covered = items.filter((item) => item.status === 'cancelled' && items.some((other) => other !== item
    && other.status !== 'cancelled' && new Date(other.starts_at) < new Date(item.ends_at) && new Date(other.ends_at) > new Date(item.starts_at)))
  const lanes = lanesOf(items.filter((item) => !covered.includes(item)))
  return items.map((item) => ({ item, covered: covered.includes(item), lanes: 1, ...lanes.get(item) }))
}

/** Nedelja sa satima, za tablet i računar. */
function Week({ days, now, items, canAdd, onOpen, onAdd }) {
  const [clock, setClock] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setClock(new Date()), 60_000)
    return () => clearInterval(timer)
  }, [])

  const timed = items.filter((item) => !item.untimed)
  // Od 8 do 20 h, a šire samo ako ima ranijih ili kasnijih termina
  const first = Math.floor(Math.min(8, ...timed.map((item) => hourOf(item.starts_at))))
  const last = Math.ceil(Math.max(20, ...timed.map(endHour)))
  const hours = Array.from({ length: last - first }, (_, index) => first + index)
  const grouped = byDay(timed)
  const line = hourOf(clock)

  const addAt = (day, event) => {
    if (event.target !== event.currentTarget) return
    const hour = first + Math.floor(event.nativeEvent.offsetY / HOUR)
    const time = `${two(hour)}:00`
    if (new Date(`${day}T${time}`) > new Date()) onAdd({ day, time })
  }

  return (
    <div className={styles.week}>
      <div className={styles.corner}><Icon name="termin-sat" /></div>
      {days.map((day) => (
        <div key={day} className={`${styles.dayHead} ${day === now ? styles.now : ''}`}>
          <strong>{DAY_SHORT[weekday(day)]}{day === now && <span>Danas</span>}</strong>
          <small>{formatDate(day, { year: false })}</small>
          {items.filter((item) => item.untimed && dayOf(item.starts_at) === day).map((item) => (
            <button key={item.id} type="button" className={`${styles.chip} ${styles.own}`} title={item.other_name} onClick={() => onOpen(item)}>{item.other_name}</button>
          ))}
        </div>
      ))}
      <div className={styles.hours} aria-hidden="true">
        {hours.map((hour) => <span key={hour} style={{ height: HOUR }}>{two(hour)}:00</span>)}
      </div>
      {days.map((day) => (
        // Klik na prazno mesto je prečica; isto radi i dugme „Zakaži termin“
        <div
          key={day}
          className={`${styles.column} ${day === now ? styles.now : ''} ${canAdd && day >= now ? styles.free : ''}`}
          style={{ height: hours.length * HOUR }}
          onClick={canAdd && day >= now ? (event) => addAt(day, event) : undefined}
        >
          {placed(grouped[day] ?? []).map(({ item, covered, lane, lanes }) => {
            const top = (hourOf(item.starts_at) - first) * HOUR
            const height = Math.max((endHour(item) - hourOf(item.starts_at)) * HOUR, 24)
            return (
              <button
                key={item.id}
                type="button"
                className={`${styles.item} ${styles[item.status]} ${height < 44 ? styles.short : ''} ${covered ? styles.covered : ''} ${lanes > 1 ? styles.narrow : ''}`}
                style={{
                  top: top + 2,
                  height: height - 4,
                  ...(lanes > 1 && { left: `calc(${(lane / lanes) * 100}% + 3px)`, right: `calc(${100 - ((lane + 1) / lanes) * 100}% + 2px)` }),
                }}
                title={`${item.other_name}, ${hoursText(item)}`}
                aria-label={`${item.other_name}, ${longDay(day)}, ${hoursText(item)}, ${statusText(item).toLowerCase()}`}
                onClick={() => onOpen(item)}
              >
                <small>{lanes > 1 ? timeOf(item.starts_at) : hoursText(item)}</small>
                <strong>{item.other_name}</strong>
                {minutesOf(item) >= 75 && (item.workout_name || item.focus) && <em>{item.workout_name ?? item.focus}</em>}
              </button>
            )
          })}
          {day === now && line >= first && line <= last && (
            <span className={styles.line} style={{ top: (line - first) * HOUR }} />
          )}
        </div>
      ))}
    </div>
  )
}

/** Na telefonu: sedam dugmića i lista za izabrani dan. */
function PhoneWeek({ days, day, now, items, canAdd, onSelect, onOpen, onAdd }) {
  const grouped = byDay(items)
  const list = grouped[day] ?? []
  return (
    <div className={styles.phone}>
      <div className={styles.strip} role="group" aria-label="Dan">
        {days.map((on) => {
          const busy = (grouped[on] ?? []).filter((item) => item.status !== 'cancelled').length
          return (
            <button key={on} type="button" aria-pressed={on === day} aria-label={`${longDay(on)}, termina: ${busy}`} className={on === now ? styles.now : undefined} onClick={() => onSelect(on)}>
              <small>{DAY_SHORT[weekday(on)]}</small>
              <strong>{dayNumber(on)}</strong>
              <span>{busy || ''}</span>
            </button>
          )
        })}
      </div>
      <h3>{longDay(day)}</h3>
      <DayList items={list} onOpen={onOpen} />
      {!list.length && <p className={styles.none}>Nema termina ovog dana.</p>}
      {canAdd && day >= now && (
        <button type="button" className="button button-outline" onClick={() => onAdd(day > now ? { day, time: '09:00' } : undefined)}>
          + Zakaži za ovaj dan
        </button>
      )}
    </div>
  )
}

function DayList({ items, onOpen }) {
  return (
    <ul className={styles.list}>
      {items.map((item) => (
        <li key={item.id}>
          <button type="button" className={styles[item.status]} onClick={() => onOpen(item)}>
            <span><strong>{item.other_name}</strong><small>{[whenText(item), item.location, item.workout_name].filter(Boolean).join(' · ')}</small></span>
            {item.own ? <span>{statusText(item)}</span> : <Status value={item.status} />}
          </button>
        </li>
      ))}
    </ul>
  )
}

function Month({ days, day, now, items, onSelect, onOpen }) {
  const grouped = byDay(items)
  return (
    <div className={styles.month}>
      {DAY_SHORT.map((name) => <span key={name} className={styles.dayName} aria-hidden="true">{name}</span>)}
      {days.map((on) => {
        const list = grouped[on] ?? []
        return (
          <div key={on} className={[styles.cell, on === now && styles.now, on.slice(0, 7) !== day.slice(0, 7) && styles.outside].filter(Boolean).join(' ')}>
            <button type="button" className={styles.select} aria-label={`${longDay(on)}, termina: ${list.length}. Otvori nedelju`} onClick={() => onSelect(on)} />
            <strong>{dayNumber(on)}</strong>
            {list.slice(0, 3).map((item) => (
              <button key={item.id} type="button" className={`${styles.chip} ${styles[item.status]}`} aria-label={`${item.other_name}, ${whenText(item)}`} onClick={() => onOpen(item)}>
                {!item.untimed && timeOf(item.starts_at)} <span>{item.other_name}</span>
              </button>
            ))}
            {list.length > 3 && <small>još {list.length - 3}</small>}
            {list.length > 0 && <span className={styles.dots} aria-hidden="true">{list.length}</span>}
          </div>
        )
      })}
    </div>
  )
}
