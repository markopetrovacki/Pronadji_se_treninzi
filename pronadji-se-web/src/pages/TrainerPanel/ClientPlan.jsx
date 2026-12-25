import { useState } from 'react'
import { Link } from 'react-router'
import ConfirmButton from '../../components/ConfirmButton.jsx'
import { FormError } from '../../components/form/fields.jsx'
import Icon from '../../components/Icon.jsx'
import { weekOf } from '../../appointments.js'
import { DAY_SHORT, addDays, longDay, planWeek, today, weekTitle, weekday } from '../../dates.js'
import { formatDate } from '../../format.js'
import { clientPlan, getTemplates } from '../../planApi.js'
import { FEELINGS, STATUSES, describe, isDone, planText, weightText } from '../../training.js'
import { useLoad } from '../../useLoad.js'
import AddWorkoutModal from '../Plan/AddWorkoutModal.jsx'
import MoveModal from '../Plan/MoveModal.jsx'
import PlanModal from '../Plan/PlanModal.jsx'
import { planFor } from '../Plan/planFor.js'
import { outcomeOf } from './outcome.js'
import panel from './Panel.module.css'
import styles from './ClientPlan.module.css'

/** Klijentov plan po nedeljama. Trener dodaje i menja treninge, a urađeno upisuje samo klijent. */
export default function ClientPlan({ id, client }) {
  const calls = clientPlan(id)
  const now = today()
  const [day, setDay] = useState(now)
  const [open, setOpen] = useState(null) // { name: 'add' | 'move' | 'plan', workout }
  const days = weekOf(day)
  const base = useLoad(async () => {
    const [plans, templates] = await Promise.all([calls.getPlans(), getTemplates()])
    return { plans, templates }
  }, id)
  const week = useLoad(() => calls.getWorkouts(days[0], days[6]), `${id}-${days[0]}`)
  const error = base.error || week.error
  if (!base.data || !week.data) {
    return <section className={panel.card}><h2>Plan treninga</h2>{error ? <FormError>{error}</FormError> : <p className={styles.none}>Učitavam...</p>}</section>
  }

  const { plans, templates } = base.data
  const plan = plans.find((item) => item.status === 'active')
  const byDay = Object.groupBy(week.data, (item) => item.scheduled_on)
  const list = byDay[day] ?? []
  const canAdd = day >= now && planFor(plans, day)
  const done = async () => {
    await Promise.all([base.reload(), week.reload()])
    setOpen(null)
  }

  return (
    <section className={panel.card}>
      <div className={panel.cardHead}>
        <div>
          <h2>Plan treninga</h2>
          <p>{plan ? `${plan.name} · ${planWeek(plan)}. Plan vidite i ti i ${client.first_name}.` : `${client.first_name} trenutno nema aktivan plan.`}</p>
        </div>
        <button type="button" className={`button ${plan ? 'button-outline' : 'button-coral'} button-small`} onClick={() => setOpen({ name: 'plan', plan })}>
          {plan ? 'Izmeni plan' : 'Napravi plan'}
        </button>
      </div>
      {error && <FormError>{error}</FormError>}

      <div className={styles.period}>
        <button type="button" aria-label="Prethodna nedelja" onClick={() => setDay(addDays(day, -7))}><Icon name="levo" /></button>
        <strong aria-live="polite">{weekTitle(days[0])}</strong>
        <button type="button" aria-label="Sledeća nedelja" onClick={() => setDay(addDays(day, 7))}><Icon name="desno-ljubicasta" /></button>
        {day !== now && <button type="button" className={styles.today} onClick={() => setDay(now)}>Danas</button>}
      </div>
      <div className={styles.days} role="group" aria-label="Dan">
        {days.map((on) => {
          const items = byDay[on] ?? []
          return (
            <button key={on} type="button" aria-pressed={on === day} aria-label={`${longDay(on)}: ${items.map((item) => `${item.name}, ${STATUSES[item.status].toLowerCase()}`).join('; ') || 'odmor'}`} className={items.length ? styles.busy : undefined} onClick={() => setDay(on)}>
              <span><b>{DAY_SHORT[weekday(on)]}</b> {formatDate(on, { year: false })}</span>
              <strong>{items[0]?.name ?? 'Odmor'}</strong>
              {items.length > 0 && <small className={styles[items[0].status]}>{items.length > 1 ? `još ${items.length - 1}` : STATUSES[items[0].status]}</small>}
            </button>
          )
        })}
      </div>

      {list.map((workout) => (
        <DayWorkout key={`${workout.id}-${workout.status}-${workout.sets_done}`} card={workout} calls={calls} id={id} onMove={() => setOpen({ name: 'move', workout })} onDeleted={done} />
      ))}
      {!list.length && <p className={styles.none}>{longDay(day)}: nema treninga.</p>}
      {canAdd && (
        <button type="button" className={`button button-purple ${styles.add}`} onClick={() => setOpen({ name: 'add' })}>+ Dodaj trening za ovaj dan</button>
      )}
      {!canAdd && plan && day >= now && <p className={styles.none}>Ovaj dan je van datuma plana. Produži plan da bi dodao/la trening.</p>}

      {open?.name === 'add' && (
        <AddWorkoutModal day={day} templates={templates} plans={plans} calls={calls} onClose={() => setOpen(null)} onSaved={done} />
      )}
      {open?.name === 'move' && (
        <MoveModal workout={open.workout} calls={calls} onClose={() => setOpen(null)} onSaved={async (moved) => { await done(); setDay(moved.scheduled_on) }} />
      )}
      {open?.name === 'plan' && (
        <PlanModal plan={open.plan} calls={calls} onClose={() => setOpen(null)} onSaved={done} />
      )}
    </section>
  )
}

function DayWorkout({ card, calls, id, onMove, onDeleted }) {
  const { data, error } = useLoad(() => calls.getWorkout(card.id), card.id)
  // Klijentove treninge van plana trener samo vidi
  const editable = ['planned', 'missed'].includes(card.status) && card.plan_id
  const showDone = isDone(card) || card.status === 'in_progress'
  const text = (item, sets, prefix) =>
    [planText(item.exercise.measure, sets, prefix), weightText(item.exercise.measure, sets, prefix)].filter(Boolean).join(' · ') || '—'

  return (
    <article className={styles.workout}>
      <div className={styles.title}>
        <h3>{card.name}</h3>
        <span className={styles[card.status]}>{STATUSES[card.status]}</span>
      </div>
      <p className={styles.info}>{describe(card).join(' · ')}{!card.plan_id && ' · klijentov trening van plana'}</p>
      <FormError>{error}</FormError>
      {data && (
        <table className={styles.table}>
          <thead><tr><th>Vežba</th><th>Planirano</th>{showDone && <><th>Urađeno</th><th>Ishod</th></>}</tr></thead>
          <tbody>
            {data.exercises.map((item) => {
              const [outcome, tone] = outcomeOf(item)
              return (
                <tr key={item.id}>
                  <td>{item.exercise.name}</td>
                  <td data-label="Planirano">{text(item, item.sets, 'planned_')}</td>
                  {showDone && <td data-label="Urađeno">{text(item, item.sets, 'done_')}</td>}
                  {showDone && <td data-label="Ishod" className={styles[tone]}>{outcome}</td>}
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
      {data && (data.feeling || data.user_note) && (
        <p className={styles.note}>
          <strong>Klijent kaže:</strong> {[data.feeling && `bilo je ${FEELINGS[data.feeling].toLowerCase()}`, data.user_note].filter(Boolean).join(' · ')}
        </p>
      )}
      {editable && (
        <div className={styles.actions}>
          <Link to={`/trener/klijenti/${id}/trening/${card.id}`} className="button button-outline button-small">Izmeni vežbe</Link>
          <button type="button" className="button button-outline button-small" onClick={onMove}>Premesti</button>
          <ConfirmButton question="Trening se briše iz klijentovog plana." onConfirm={async () => { await calls.deleteWorkout(card.id); await onDeleted() }}>Obriši</ConfirmButton>
        </div>
      )}
    </article>
  )
}
