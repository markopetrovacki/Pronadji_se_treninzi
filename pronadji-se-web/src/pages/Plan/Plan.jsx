import { Suspense, lazy, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { addDays, firstOfMonth, isDay, lastOfMonth, mondayOf, planWeek, today, weekTitle } from '../../dates.js'
import { asWorkouts } from '../../appointments.js'
import { getPlans, getStats, getTemplates, getWorkouts } from '../../planApi.js'
import { getMyAppointments } from '../../trainerApi.js'
import { useLoad } from '../../useLoad.js'
import { usePhone } from '../../usePhone.js'
import Loading from '../Profile/Loading.jsx'
import Schedule from '../Training/Schedule.jsx'
import Trainings from '../Training/Trainings.jsx'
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

const termName = (item) => `Termin: ${item.other_name}`
/** Termini sa trenerom, od prvog do poslednjeg dana */
const appointmentsIn = (first, last) => getMyAppointments(`${first}T00:00`, `${addDays(last, 1)}T00:00`)

/** Moj plan treninga: pregled, kalendar, moji treninzi, evidencija, ciljevi, istorija i statistika, jedno ispod drugog. */
export default function Plan() {
  const phone = usePhone()
  const [params, setParams] = useSearchParams()
  const [open, setOpen] = useState(null) // { name: 'add' | 'move' | 'plan', ... }
  const [version, setVersion] = useState(0) // raste posle svake izmene, pa se svi delovi osveže
  const now = today()
  const view = { nedelja: 'week', mesec: 'month' }[params.get('prikaz')] ?? (phone ? 'week' : 'month')
  const day = isDay(params.get('dan')) ? params.get('dan') : now

  const base = useLoad(async () => {
    const [plans, templates, recent, stats, soon] = await Promise.all([
      getPlans(), getTemplates(), getWorkouts(...overviewRange(now)), getStats(1), appointmentsIn(now, addDays(now, 14)),
    ])
    // „Sledeće“: treninzi i termini zajedno, po vremenu
    const upcoming = [...recent, ...asWorkouts(soon, termName)]
      .toSorted((a, b) => `${a.scheduled_on}${a.scheduled_time ?? '99'}`.localeCompare(`${b.scheduled_on}${b.scheduled_time ?? '99'}`))
    return { plans, templates, recent, upcoming, streak: stats.streak }
  }, now)
  const range = visibleRange(view, day)
  const shown = useLoad(async () => {
    const [workouts, appointments] = await Promise.all([
      getWorkouts(...range, { proposed: true }), appointmentsIn(...range),
    ])
    return { workouts, appointments }
  }, range.join())

  if (!base.data || !shown.data) {
    return (
      <Loading
        error={base.error || shown.error}
        onRetry={() => { base.reload(); shown.reload() }}
      />
    )
  }

  const { plans, templates, recent, upcoming, streak } = base.data
  const { workouts, appointments } = shown.data
  const plan = plans.find((item) => item.status === 'active')
  const reload = () => {
    setVersion((old) => old + 1)
    return Promise.all([base.reload(), shown.reload()])
  }
  const done = async () => {
    await reload()
    setOpen(null)
  }
  const template = params.get('sablon') // otvoren u delu Moji treninzi
  const show = (changes) => setParams(
    { prikaz: view === 'week' ? 'nedelja' : 'mesec', dan: day, ...(template && { sablon: template }), ...changes },
    { replace: true, preventScrollReset: true },
  )
  const isNew = !plans.length && !recent.length && !workouts.length && !appointments.length
  const error = base.error || shown.error
  const trainings = (
    <PlanSection id="treninzi" title="Moji treninzi" text="Napravi trening jednom, pa ga zakaži za sve dane koji ti odgovaraju.">
      <Trainings
        templates={templates}
        after={(item, dirty) => <Schedule template={item} plans={plans} dirty={dirty} onAdded={reload} />}
        onChanged={reload}
      />
    </PlanSection>
  )

  return (
    <>
      <title>Moj plan treninga | Pronađi se</title>
      {isNew ? (
        <>
          <TrainerAppointments version={version} onChanged={reload} />
          <Start onCreate={() => setOpen({ name: 'plan' })} onAdd={() => setOpen({ name: 'add', day: now })} />
          {trainings}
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
              {plan ? <><span className={styles.wide}>Plan: {plan.name} · {planWeek(plan)} · <u>Izmeni</u></span><span className={styles.phoneOnly}>Izmeni plan</span></> : 'Napravi plan'}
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
            <TrainerAppointments version={version} onChanged={reload} />
            <Overview workouts={recent} streak={streak} />
          </PlanSection>
          <PlanSection id="kalendar" white quiet title="Kalendar treninga" text="Klikni na dan da vidiš detalje treninga.">
            <Calendar
              view={view}
              day={day}
              range={range}
              workouts={[...workouts, ...asWorkouts(appointments, termName)]}
              appointments={appointments}
              upcoming={upcoming}
              templates={templates}
              plans={plans}
              onShow={show}
              onAdd={(on) => setOpen({ name: 'add', day: on })}
              onMove={(workout) => setOpen({ name: 'move', workout })}
              onChanged={reload}
            />
          </PlanSection>
          {trainings}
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
