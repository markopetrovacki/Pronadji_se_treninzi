import { Suspense, lazy, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { addDays, firstOfMonth, isDay, lastOfMonth, mondayOf, planWeek, today, weekTitle } from '../../dates.js'
import { getPlans, getStats, getTemplates, getWorkouts } from '../../planApi.js'
import { useLoad } from '../../useLoad.js'
import { usePhone } from '../../usePhone.js'
import Loading from '../Profile/Loading.jsx'
import { useLogPage } from '../Workout/logPage.js'
import AddWorkoutModal from './AddWorkoutModal.jsx'
import Calendar from './Calendar.jsx'
import Goals from './Goals.jsx'
import MoveModal from './MoveModal.jsx'
import Overview from './Overview.jsx'
import PlanHead from './PlanHead.jsx'
import PlanModal from './PlanModal.jsx'
import PlanSection from './PlanSection.jsx'
import Start from './Start.jsx'
import TrainerAppointments from './TrainerAppointments.jsx'
import TrainingHistory from './TrainingHistory.jsx'
import TrainingStats from './TrainingStats.jsx'
import styles from './Plan.module.css'

const DayLog = lazy(() => import('../Workout/DayLog.jsx'))

/** Prvi i poslednji dan koji se vide u kalendaru. Mesec se dopunjava do celih nedelja. */
const visibleRange = (view, day) => view === 'week'
  ? [mondayOf(day), addDays(mondayOf(day), 6)]
  : [mondayOf(firstOfMonth(day)), addDays(mondayOf(lastOfMonth(day)), 6)]

/** Za pregled: poslednjih 8 nedelja, ceo tekući mesec i najbliži treninzi. */
function overviewRange(day) {
  const first = [addDays(mondayOf(day), -49), firstOfMonth(day)].sort()[0]
  return [first, [addDays(day, 14), lastOfMonth(day)].sort()[1]]
}

/** Moj plan treninga: pregled, kalendar, evidencija, ciljevi, istorija i statistika, jedno ispod drugog. */
export default function Plan() {
  const phone = usePhone()
  const [params, setParams] = useSearchParams()
  const [open, setOpen] = useState(null) // { name: 'add' | 'move' | 'plan', ... }
  const [version, setVersion] = useState(0) // raste posle svake izmene, pa se svi delovi osveže
  const now = today()
  const view = { nedelja: 'week', mesec: 'month' }[params.get('prikaz')] ?? (phone ? 'week' : 'month')
  const day = isDay(params.get('dan')) ? params.get('dan') : now

  const base = useLoad(async () => {
    const [plans, templates, recent, stats] = await Promise.all([
      getPlans(), getTemplates(), getWorkouts(...overviewRange(now)), getStats(1),
    ])
    return { plans, templates, recent, streak: stats.streak }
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

  const { plans, templates, recent, streak } = base.data
  const plan = plans.find((item) => item.status === 'active')
  const reload = () => {
    setVersion((old) => old + 1)
    return Promise.all([base.reload(), shown.reload()])
  }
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
          {error && <p className={`container ${styles.error}`} role="alert">{error}</p>}
          <PlanSection id="pregled" quiet title="Pregled" text={`Nedelja ${weekTitle(mondayOf(now))}`}>
            <TrainerAppointments />
            <Overview workouts={recent} streak={streak} />
          </PlanSection>
          <PlanSection id="kalendar" white quiet title="Kalendar treninga" text="Klikni na dan da vidiš detalje treninga.">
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
          </PlanSection>
          {/* Na telefonu se evidencija otvara preko celog ekrana, iz kalendara */}
          {!phone && (
            <PlanSection id="evidencija" title="Evidencija treninga" text="Izaberi dan u nedelji, pogledaj planirani trening i upiši svaku seriju posebno.">
              <Suspense fallback={<Loading />}>
                <DayLog
                  day={day}
                  trainingId={Number(params.get('trening'))}
                  version={version}
                  onPick={(on, id) => show({ dan: on, ...(id && { trening: id }) })}
                  onAdd={() => setOpen({ name: 'add', day })}
                  onChanged={reload}
                />
              </Suspense>
            </PlanSection>
          )}
          <Goals id="ciljevi" version={version} />
          <TrainingHistory id="istorija" version={version} />
          <TrainingStats id="statistika" version={version} />
          <More count={templates.filter((item) => !item.is_official).length} />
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
  const logPage = useLogPage()
  const next = workouts.find((item) => ['planned', 'in_progress'].includes(item.status))
  if (!next) return null
  return (
    <Link to={logPage(next)} className={`button button-outline ${styles.wide}`}>
      {next.status === 'planned' ? 'Započni trening' : 'Nastavi trening'}
    </Link>
  )
}

/** Samo na telefonu, gde nema kartica na vrhu. */
function More({ count }) {
  const links = [
    { to: '/moj-plan/treninzi', label: 'Moji treninzi', note: count ? `sačuvano: ${count}` : 'napravi prvi' },
    { to: '/moj-plan/gotovi', label: 'Gotovi planovi' },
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
