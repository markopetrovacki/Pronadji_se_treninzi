import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { addDays, firstOfMonth, isDay, lastOfMonth, mondayOf, planWeek, today } from '../../dates.js'
import { getPlans, getTemplates, getWorkouts } from '../../planApi.js'
import { useLoad } from '../../useLoad.js'
import { usePhone } from '../../usePhone.js'
import Loading from '../Profile/Loading.jsx'
import AddWorkoutModal from './AddWorkoutModal.jsx'
import Calendar from './Calendar.jsx'
import MoveModal from './MoveModal.jsx'
import Overview from './Overview.jsx'
import PlanHead from './PlanHead.jsx'
import PlanModal from './PlanModal.jsx'
import Start from './Start.jsx'
import TrainerAppointments from './TrainerAppointments.jsx'
import styles from './Plan.module.css'

/** Prvi i poslednji dan koji se vide u kalendaru. Mesec se dopunjava do celih nedelja. */
const visibleRange = (view, day) => view === 'week'
  ? [mondayOf(day), addDays(mondayOf(day), 6)]
  : [mondayOf(firstOfMonth(day)), addDays(mondayOf(lastOfMonth(day)), 6)]

/** Za pregled: poslednjih 8 nedelja, ceo tekući mesec i najbliži treninzi. */
function overviewRange(day) {
  const first = [addDays(mondayOf(day), -49), firstOfMonth(day)].sort()[0]
  return [first, [addDays(day, 14), lastOfMonth(day)].sort()[1]]
}

export default function Plan() {
  const phone = usePhone()
  const [params, setParams] = useSearchParams()
  const [open, setOpen] = useState(null) // { name: 'add' | 'move' | 'plan', ... }
  const now = today()
  const view = { nedelja: 'week', mesec: 'month' }[params.get('prikaz')] ?? (phone ? 'week' : 'month')
  const day = isDay(params.get('dan')) ? params.get('dan') : now

  const base = useLoad(async () => {
    const [plans, templates, recent] = await Promise.all([
      getPlans(), getTemplates(), getWorkouts(...overviewRange(now)),
    ])
    return { plans, templates, recent }
  }, now)
  const range = visibleRange(view, day)
  const shown = useLoad(() => getWorkouts(...range), range.join())

  if (!base.data || !shown.data) {
    return (
      <Loading
        error={base.error || shown.error}
        onRetry={() => { base.reload(); shown.reload() }}
      />
    )
  }

  const { plans, templates, recent } = base.data
  const plan = plans.find((item) => item.status === 'active')
  const reload = () => Promise.all([base.reload(), shown.reload()])
  const done = async () => {
    await reload()
    setOpen(null)
  }
  const show = (changes) => setParams(
    { prikaz: view === 'week' ? 'nedelja' : 'mesec', dan: day, ...changes },
    { replace: true, preventScrollReset: true },
  )
  const isNew = !plans.length && !recent.length && !shown.data.length
  const error = base.error || shown.error

  return (
    <>
      <title>Moj plan treninga | Pronađi se</title>
      {isNew ? (
        <>
          <TrainerAppointments />
          <Start onTaken={reload} onCreate={() => setOpen({ name: 'plan' })} onAdd={() => setOpen({ name: 'add', day: now })} />
        </>
      ) : (
        <>
          <PlanHead
            phoneTitle="Moj plan"
            text={(
              <>
                <span className={styles.wide}>
                  Planiraj treninge, upisuj šta si stvarno odradio/la i prati napredak kroz kalendar.
                </span>
                <span className={styles.phoneOnly}>
                  {plan ? `${plan.name} · ${planWeek(plan)}` : 'Trenutno nemaš aktivan plan.'}
                </span>
              </>
            )}
          >
            <button type="button" className={styles.planPill} onClick={() => setOpen({ name: 'plan', plan })}>
              {plan ? <><span className={styles.wide}>Plan: {plan.name} · {planWeek(plan)}</span><span className={styles.phoneOnly}>Izmeni plan</span></> : 'Napravi plan'}
            </button>
            <TodayButton workouts={recent.filter((item) => item.scheduled_on === now)} />
            <button
              type="button"
              className={`button button-purple ${styles.wide}`}
              onClick={() => setOpen({ name: 'add', day: day < now ? now : day })}
            >
              + Dodaj trening
            </button>
          </PlanHead>
          <div className={styles.content}>
            {error && <p className={`container ${styles.error}`} role="alert">{error}</p>}
            <TrainerAppointments />
            <Overview workouts={recent} />
            <Calendar
              view={view}
              day={day}
              range={range}
              workouts={shown.data}
              upcoming={recent}
              templates={templates}
              plans={plans}
              onShow={show}
              onAdd={(on) => setOpen({ name: 'add', day: on })}
              onMove={(workout) => setOpen({ name: 'move', workout })}
              onChanged={reload}
            />
            <More count={templates.filter((item) => !item.is_official).length} />
          </div>
        </>
      )}

      {open?.name === 'add' && (
        <AddWorkoutModal day={open.day} templates={templates} plans={plans} onClose={() => setOpen(null)} onSaved={done} />
      )}
      {open?.name === 'move' && (
        <MoveModal workout={open.workout} onClose={() => setOpen(null)} onSaved={done} />
      )}
      {open?.name === 'plan' && (
        <PlanModal plan={open.plan} onClose={() => setOpen(null)} onSaved={done} />
      )}
    </>
  )
}

/** Prečica do današnjeg treninga, dok nije završen. */
function TodayButton({ workouts }) {
  const next = workouts.find((item) => ['planned', 'in_progress'].includes(item.status))
  if (!next) return null
  return (
    <Link to={`/moj-plan/trening/${next.id}`} className={`button button-outline ${styles.wide}`}>
      {next.status === 'planned' ? 'Započni trening' : 'Nastavi trening'}
    </Link>
  )
}

/** Samo na telefonu, gde nema kartica na vrhu. */
function More({ count }) {
  const links = [
    { to: '/moj-plan/treninzi', label: 'Moji treninzi', note: count ? `sačuvano: ${count}` : 'napravi prvi' },
    { to: '/moj-plan/gotovi', label: 'Gotovi planovi' },
    { to: '/moj-profil#cilj', label: 'Moji ciljevi' },
  ]
  return (
    <div className={`container ${styles.more}`}>
      <h2>Više</h2>
      <ul>
        {links.map((link) => (
          <li key={link.to}>
            <Link to={link.to}>{link.label}<span>{link.note}</span></Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
