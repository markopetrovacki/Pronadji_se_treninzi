import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { asWorkouts } from '../../appointments.js'
import { GOALS } from '../../body.js'
import Icon from '../../components/Icon.jsx'
import { addDays, dayOf, firstOfMonth, lastOfMonth, mondayOf, planWeek, sinceMonth, today } from '../../dates.js'
import { clientPlan, getTemplates } from '../../planApi.js'
import { addClientMeasurement, getAppointments, getClientGoals, getClientMeasurements } from '../../trainerApi.js'
import { SCOPES, fullName, initialsOf } from '../../trainers.js'
import { isUnstarted } from '../../training.js'
import { useLoad } from '../../useLoad.js'
import { usePhone } from '../../usePhone.js'
import AddWorkoutModal from '../Plan/AddWorkoutModal.jsx'
import Calendar from '../Plan/Calendar.jsx'
import MoveModal from '../Plan/MoveModal.jsx'
import BodyData from '../Profile/BodyData.jsx'
import FigureCard from '../Profile/FigureCard.jsx'
import Loading from '../Profile/Loading.jsx'
import MeasurementModal from '../Profile/MeasurementModal.jsx'
import profileStyles from '../Profile/Profile.module.css'
import ProfileSection from '../Profile/ProfileSection.jsx'
import Progress, { hasProgress } from '../Profile/Progress.jsx'
import { NoClient, loadClient } from './ClientPage.jsx'
import styles from './ClientView.module.css'

const AHEAD = 14
const termName = () => 'Termin sa tobom'

/** Klijentova stranica kako je vidi trener: samo ono što je podeljeno, a treninzi se predlažu. */
export default function ClientView() {
  const { id } = useParams()
  return <Page key={id} id={id} />
}

function Page({ id }) {
  const calls = clientPlan(id)
  const phone = usePhone()
  const now = today()
  const [day, setDay] = useState(now)
  const [view, setView] = useState(phone ? 'week' : 'month')
  const [open, setOpen] = useState(null) // { name: 'add' | 'move' | 'measure', day, workout }

  const range = view === 'week'
    ? [mondayOf(day), addDays(mondayOf(day), 6)]
    : [mondayOf(firstOfMonth(day)), addDays(mondayOf(lastOfMonth(day)), 6)]
  /** Treninzi i termini ovog klijenta u periodu */
  const load = async (first, last, collaborationId) => {
    const [workouts, appointments] = await Promise.all([
      calls.getWorkouts(first, last, { proposed: true }),
      getAppointments(`${first}T00:00`, `${addDays(last, 1)}T00:00`),
    ])
    return { workouts, appointments: appointments.filter((item) => item.collaboration_id === collaborationId) }
  }

  const base = useLoad(async () => {
    const client = await loadClient(id)
    if (!client) return { client }
    const [goals, measurements, plans, templates, soon] = await Promise.all([
      getClientGoals(id), getClientMeasurements(id), calls.getPlans(), getTemplates(),
      load(now, addDays(now, AHEAD), client.collaboration_id),
    ])
    return { client, goals, measurements, plans, templates, soon }
  }, id)
  const shown = useLoad(() => load(...range, Number(id)), range.join())
  const error = base.error || shown.error

  if (base.data && !base.data.client) return <NoClient />
  if (!base.data || !shown.data) return <Loading error={error} onRetry={() => { base.reload(); shown.reload() }} />

  const { client, goals, measurements, plans, templates, soon } = base.data
  const name = fullName(client)
  const page = `/trener/klijenti/${id}`
  const has = (scope) => client.shared.includes(scope)
  const plan = plans.find((item) => item.status === 'active')
  const data = { profile: client, measurements, goals }
  const reload = () => Promise.all([base.reload(), shown.reload()])
  const close = () => setOpen(null)
  const done = async () => {
    await reload()
    close()
  }
  const all = ({ workouts, appointments }) => [...workouts, ...asWorkouts(appointments, termName)]
  // Klijentove treninge van plana trener samo vidi, a trening uz termin pomera se zajedno sa terminom
  const linked = new Set([...shown.data.appointments, ...soon.appointments].map((item) => item.workout_id))
  const canMove = (item) => !item.appointment && isUnstarted(item) && Boolean(item.plan_id || item.by_trainer)
  const upcoming = all(soon).toSorted((a, b) =>
    `${a.scheduled_on}${a.scheduled_time ?? '99'}`.localeCompare(`${b.scheduled_on}${b.scheduled_time ?? '99'}`))

  return (
    <>
      <title>{`${name}, pogled klijenta | Pronađi se`}</title>
      <div className={styles.banner}>
        <div className="container">
          <p><strong>Gledaš stranicu klijenta.</strong> Vidiš samo ono što {client.first_name} deli sa tobom. Trening koji predložiš važi kad ga klijent prihvati.</p>
          <Link to={page} className="button button-outline button-small">Nazad na stranicu klijenta</Link>
        </div>
      </div>

      <div className={profileStyles.header}>
        <div className={`container ${profileStyles.headerRow}`}>
          <span className={profileStyles.photo} aria-hidden="true">{initialsOf(name)}</span>
          <div className={profileStyles.identity}>
            <p className={profileStyles.kicker}>Profil klijenta</p>
            <h1>{name}</h1>
            <ul>
              <li>Klijent od {sinceMonth(dayOf(client.started_at))}</li>
              <li>{client.goal ? GOALS[client.goal] : 'Cilj nije izabran'}</li>
            </ul>
          </div>
          <ul className={styles.scopes} aria-label="Šta klijent deli sa tobom">
            {Object.entries(SCOPES).map(([scope, label]) => (
              <li key={scope} className={has(scope) ? styles.shared : undefined}>
                <span aria-hidden="true">{has(scope) ? '✓' : '✕'}</span>{label}{!has(scope) && <small>ne deli</small>}
              </li>
            ))}
          </ul>
        </div>
      </div>
      {error && <p className={`container ${styles.error}`} role="alert">{error}</p>}

      <ProfileSection
        id="plan"
        title="Plan treninga"
        text={plan ? `${plan.name} · ${planWeek(plan)}` : `${client.first_name} trenutno nema aktivan plan.`}
        theme="mint"
      >
        <div className={styles.calendar}>
          <Calendar
            view={view}
            day={day}
            range={range}
            workouts={all(shown.data)}
            appointments={shown.data.appointments}
            upcoming={upcoming}
            templates={templates}
            plans={plans}
            client={{ calls, page, canMove: (item) => canMove(item) && !linked.has(item.id), canEdit: canMove }}
            onShow={({ dan, prikaz }) => {
              if (dan) setDay(dan)
              if (prikaz) setView(prikaz === 'nedelja' ? 'week' : 'month')
            }}
            onAdd={(on) => setOpen({ name: 'add', day: on })}
            onMove={(workout) => setOpen({ name: 'move', workout })}
            onChanged={reload}
          />
        </div>
      </ProfileSection>

      <ProfileSection id="figura" title="Figura i cilj" text="Računa se iz mera koje klijent deli sa tobom.">
        {has('weight_height') ? <FigureCard data={data} viewer /> : <Locked name={client.first_name} scope="weight_height" />}
      </ProfileSection>

      <ProfileSection id="telesni-podaci" title="Telesni podaci" text="Poslednje upisane vrednosti." theme="mint">
        {has('weight_height') || has('body_composition') || has('measurements')
          ? <BodyData data={data} viewer onMeasure={has('measurements') ? () => setOpen({ name: 'measure' }) : undefined} />
          : <Locked name={client.first_name} scope="measurements" />}
      </ProfileSection>

      {has('measurements') && hasProgress(data) && (
        <ProfileSection id="napredak" title="Napredak" text="Kako se rezultati menjaju tokom vremena.">
          <Progress data={data} viewer />
        </ProfileSection>
      )}

      {open?.name === 'add' && (
        <AddWorkoutModal day={open.day < now ? now : open.day} templates={templates} plans={plans} calls={calls} onClose={close} onSaved={done} />
      )}
      {open?.name === 'move' && <MoveModal workout={open.workout} calls={calls} onClose={close} onSaved={done} />}
      {open?.name === 'measure' && (
        <MeasurementModal
          data={{ profile: { height_cm: true }, measurements, consent: true }}
          save={(values) => addClientMeasurement(id, values)}
          onClose={close}
          onSaved={done}
        />
      )}
    </>
  )
}

function Locked({ name, scope }) {
  return (
    <div className={styles.locked}>
      <Icon name="skriveno" size={28} />
      <p><strong>{name} ne deli ovaj podatak sa tobom.</strong> Potrebna je dozvola „{SCOPES[scope]}“. Klijent je daje na stranici Moji zahtevi, dugmetom „Promeni šta deliš“.</p>
    </div>
  )
}
