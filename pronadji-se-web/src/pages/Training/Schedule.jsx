import { useState } from 'react'
import { Link } from 'react-router'
import { FormError, TextField } from '../../components/form/fields.jsx'
import { DAY_SHORT, addDays, dayName, daysBetween, mondayOf, shortDay, today, weekday } from '../../dates.js'
import { addWorkout, getWorkouts } from '../../planApi.js'
import { count } from '../../training.js'
import { useLoad } from '../../useLoad.js'
import { planFor } from '../Plan/planFor.js'
import styles from './Schedule.module.css'

const REPEATS = [['once', 'Jednom'], ['weekly', 'Svake nedelje'], ['biweekly', 'Na 2 nedelje']]
const MAX_DAYS = 182 // pola godine

const terms = (number) => count(number, 'termin', 'termina', 'termina')

/** Dani za koje se trening zakazuje. Kod „Jednom“ uzima se prvi izabrani dan u nedelji. */
function plannedDays({ weekdays, repeat, from, to }) {
  if (!from || !weekdays.length) return []
  const last = repeat === 'once' ? addDays(from, 6) : to
  if (!last || last < from || last > addDays(from, MAX_DAYS)) return []
  const start = mondayOf(from)
  const weekOf = (day) => Math.round((new Date(mondayOf(day)) - new Date(start)) / (7 * 86_400_000))
  return daysBetween(from, last).filter((day) =>
    weekdays.includes(weekday(day)) && (repeat !== 'biweekly' || weekOf(day) % 2 === 0))
}

/** Zakazivanje istog treninga za jedan ili više dana. onAdded: osvežava kalendar */
export default function Schedule({ template, plans, dirty, onAdded }) {
  const now = today()
  const active = plans.find((plan) => plan.status === 'active' && (!plan.ends_on || plan.ends_on >= now))
  const [weekdays, setWeekdays] = useState([weekday(now)])
  const [repeat, setRepeat] = useState('weekly')
  const [time, setTime] = useState('')
  const [from, setFrom] = useState(active && active.starts_on > now ? active.starts_on : now)
  const [to, setTo] = useState(active?.ends_on ?? addDays(now, 27))
  const [sending, setSending] = useState(0) // koliko je termina upisano, dok traje
  const [error, setError] = useState('')
  const [added, setAdded] = useState(0)

  const days = plannedDays({ weekdays, repeat, from, to })
  const period = days.length ? [days[0], days.at(-1)] : null
  const { data: existing, reload } = useLoad(async () => (period ? getWorkouts(...period) : []), period?.join() ?? '')
  const busy = days.filter((day) => existing?.some((item) => item.scheduled_on === day))
  const problem = !weekdays.length ? 'Izaberi bar jedan dan.'
    : !from || from < now ? 'Početak ne može biti u prošlosti.'
      : repeat !== 'once' && (!to || to < from) ? 'Kraj ne može biti pre početka.'
        : repeat !== 'once' && to > addDays(from, MAX_DAYS) ? 'Period može trajati najviše pola godine.'
          : ''

  const change = (set) => (value) => {
    set(value)
    setAdded(0)
    setError('')
  }

  const add = async () => {
    setError('')
    let saved = 0
    try {
      for (const day of days) {
        setSending(saved + 1)
        await addWorkout({
          template_id: template.id,
          scheduled_on: day,
          scheduled_time: time || null,
          plan_id: planFor(plans, day),
        })
        saved += 1
      }
      setAdded(saved)
    } catch (failure) {
      setError(saved
        ? `Upisano je ${terms(saved)}, do ${shortDay(days[saved - 1])}. ${failure.message}`
        : failure.message)
      // Ponovni pokušaj nastavlja od prvog neupisanog dana
      if (saved) setFrom(days[saved])
    }
    setSending(0)
    reload()
    if (saved) onAdded()
  }

  return (
    <section className={styles.schedule}>
      <h3>Raspored u kalendaru</h3>
      <p>Izaberi jedan ili više dana – trening se dodaje u kalendar na sve izabrane dane.</p>
      <div className={styles.settings}>
        <div role="group" aria-label="Dani u nedelji">
          <span className={styles.label}>Dani u nedelji</span>
          <div className={styles.days}>
            {DAY_SHORT.map((name, index) => (
              <button
                key={name}
                type="button"
                aria-label={dayName(addDays(mondayOf(now), index))}
                aria-pressed={weekdays.includes(index)}
                onClick={() => change(setWeekdays)(weekdays.includes(index) ? weekdays.filter((day) => day !== index) : [...weekdays, index])}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        <div role="group" aria-label="Ponavljanje">
          <span className={styles.label}>Ponavljanje</span>
          <div className={styles.repeat}>
            {REPEATS.map(([value, label]) => (
              <button key={value} type="button" aria-pressed={repeat === value} onClick={() => change(setRepeat)(value)}>{label}</button>
            ))}
          </div>
        </div>
      </div>
      <div className={styles.fields}>
        <TextField label="Od" type="date" min={now} value={from} onChange={(event) => change(setFrom)(event.target.value)} />
        {repeat !== 'once' && <TextField label="Do" type="date" min={from || now} value={to} onChange={(event) => change(setTo)(event.target.value)} />}
        <TextField label="Vreme (nije obavezno)" type="time" value={time} onChange={(event) => change(setTime)(event.target.value)} />
      </div>

      {added > 0 ? (
        <p className={styles.added} role="status">
          Dodato u kalendar: {terms(added)}. <Link to={`/moj-plan/kalendar?dan=${days[0]}&sablon=${template.id}#kalendar`}>Pogledaj kalendar</Link>
        </p>
      ) : (
        <>
          {days.length > 0 && (
            <>
              <p className={styles.count}>Biće dodato: {terms(days.length)}</p>
              <ul className={styles.terms}>
                {days.slice(0, 8).map((day) => <li key={day}>{shortDay(day)}</li>)}
                {days.length > 8 && <li className={styles.rest}>+ još {days.length - 8}</li>}
              </ul>
            </>
          )}
          {busy.length > 0 && (
            <p className={styles.busy}>
              Već imaš trening: {busy.slice(0, 4).map(shortDay).join(', ')}{busy.length > 4 && ` i još ${busy.length - 4}`}. Novi se dodaje uz postojeći.
            </p>
          )}
          <FormError>{error}</FormError>
          <div className={styles.actions}>
            <button type="button" className="button button-green" disabled={dirty || !!problem || !days.length || sending > 0} onClick={add}>
              {sending ? `Upisujem ${sending} od ${days.length}...` : `Dodaj u kalendar${days.length ? ` · ${terms(days.length)}` : ''}`}
            </button>
            <p>{dirty ? 'Prvo sačuvaj izmene treninga.' : problem || 'Termini se mogu menjati pojedinačno u kalendaru.'}</p>
          </div>
        </>
      )}
    </section>
  )
}
