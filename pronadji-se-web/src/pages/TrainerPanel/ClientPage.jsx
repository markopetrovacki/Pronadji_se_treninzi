import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { hoursText, isUpcoming } from '../../appointments.js'
import { EXPERIENCE, GOALS, PLACES } from '../../body.js'
import Avatar from '../../components/Avatar.jsx'
import ConfirmModal from '../../components/ConfirmModal.jsx'
import Icon from '../../components/Icon.jsx'
import MessageButton from '../../components/MessageButton.jsx'
import { dayOf, longDay, sinceMonth } from '../../dates.js'
import { formatDate, formatNumber } from '../../format.js'
import {
  addClientMeasurement, endClient, getAppointments, getClient, getClientGoals,
  getClientMeasurements,
} from '../../trainerApi.js'
import { BODY_SCOPES, SCOPES, fullName } from '../../trainers.js'
import { getOwnTrainer } from '../../trainersApi.js'
import { short } from '../../training.js'
import { useLoad } from '../../useLoad.js'
import TrendChart from '../History/TrendChart.jsx'
import Loading from '../Profile/Loading.jsx'
import MeasurementModal from '../Profile/MeasurementModal.jsx'
import AppointmentDetails, { Status } from './AppointmentDetails.jsx'
import AppointmentForm from './AppointmentForm.jsx'
import ClientPlan from './ClientPlan.jsx'
import Notes from './Notes.jsx'
import panel from './Panel.module.css'
import styles from './ClientPage.module.css'

const DAY = 86_400_000
const UNITS = {
  weight_kg: 'kg', body_fat_pct: '%', waist_cm: 'cm', workouts_per_week: 'nedeljno',
  workouts_per_month: 'mesečno', weeks_in_row: 'ned. zaredom',
  exercise_weight: 'kg', exercise_reps: 'pon.', exercise_seconds: 's', exercise_distance: 'm',
}

export default function ClientPage() {
  const { id } = useParams()
  return <Page key={id} id={id} />
}

/** Klijent, ili null ako ne postoji ili je saradnja završena. */
export const loadClient = (id) => (/^\d{1,15}$/.test(id) ? getClient(id) : Promise.resolve(null)).catch((error) => {
  if (error.status === 404) return null
  throw error
})

function Page({ id }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(null) // { name: 'appointment' | 'details' | 'measurement' | 'end', appointment }
  const { data, error, reload } = useLoad(async () => {
    const client = await loadClient(id)
    if (!client) return { client }
    const now = Date.now()
    const [goals, measurements, appointments, trainer] = await Promise.all([
      getClientGoals(id), getClientMeasurements(id), getAppointments(now, now + 99 * DAY), getOwnTrainer(),
    ])
    const own = appointments.filter((item) => item.collaboration_id === client.collaboration_id && isUpcoming(item))
    return { client, goals: goals.filter((goal) => goal.status === 'active'), measurements, appointments: own, trainer }
  }, id)

  if (!data) return <Loading error={error} onRetry={reload} />
  if (!data.client) return <NoClient />

  const { client, goals, measurements, appointments, trainer } = data
  const name = fullName(client)
  const close = () => setOpen(null)
  const done = async () => {
    await reload()
    close()
  }
  const facts = [
    client.height_cm && `${formatNumber(client.height_cm)} cm`,
    client.days_per_week && `${client.days_per_week} puta nedeljno`,
    `klijent od ${sinceMonth(dayOf(client.started_at))}`,
  ].filter(Boolean)

  return (
    <div className={panel.page}>
      <title>{`${name} | Pronađi se`}</title>
      <div className="container">
        <p className={styles.path}><Link to="/trener/klijenti">Moji klijenti</Link> / {name}</p>
        <header className={`${panel.card} ${styles.head}`}>
          <Avatar name={name} url={client.avatar_url} className={styles.avatar} />
          <div>
            <h1>{name}</h1>
            <p>{client.goal ? `Cilj: ${GOALS[client.goal].toLowerCase()}` : 'Cilj nije izabran'}</p>
            <small>{facts.join(' · ')}</small>
          </div>
          <div className={styles.headActions}>
            <Link to={`/trener/klijenti/${id}/pregled`} className="button button-outline">Vidi kao klijent</Link>
            <MessageButton collaborationId={client.collaboration_id} base="/trener/poruke" />
            <button type="button" className="button button-coral" onClick={() => setOpen({ name: 'appointment' })}>
              <Icon name="plus-beli" />Zakaži termin
            </button>
          </div>
        </header>
        {error && <p className={panel.error} role="alert">{error}</p>}

        <div className={styles.columns}>
          <div>
            <ClientPlan id={id} client={client} />
            <Measurements client={client} measurements={measurements} onAdd={() => setOpen({ name: 'measurement' })} />
          </div>
          <aside>
            <Goals goals={goals} />
            <NextAppointments
              appointments={appointments}
              onOpen={(appointment) => setOpen({ name: 'details', appointment })}
              onAdd={() => setOpen({ name: 'appointment' })}
            />
            <Notes id={id} />
            <About client={client} />
            <button type="button" className={styles.end} onClick={() => setOpen({ name: 'end' })}>Završi saradnju</button>
          </aside>
        </div>
      </div>

      {open?.name === 'appointment' && (
        <AppointmentForm
          appointment={open.appointment}
          clients={[client]}
          clientId={client.collaboration_id}
          location={trainer.workplace}
          onClose={close}
          onSaved={done}
        />
      )}
      {open?.name === 'details' && (
        <AppointmentDetails
          appointment={open.appointment}
          client={client}
          onEdit={() => setOpen({ name: 'appointment', appointment: open.appointment })}
          onClose={close}
          onChanged={done}
        />
      )}
      {open?.name === 'measurement' && (
        <MeasurementModal
          // Visinu i saglasnost upisuje samo klijent, pa ih prozor ovde ne traži
          data={{ profile: { height_cm: true }, measurements, consent: true }}
          save={(values) => addClientMeasurement(id, values)}
          onClose={close}
          onSaved={done}
        />
      )}
      {open?.name === 'end' && (
        <ConfirmModal
          title="Završi saradnju?"
          text={`Odmah gubiš pristup planu i podacima, a zakazani termini se otkazuju. Tvoje beleške ostaju kod tebe, a ${client.first_name} zadržava svoj plan i merenja.`}
          confirm="Završi saradnju"
          cancel="Odustani"
          onConfirm={async () => { await endClient(id); navigate('/trener/bivsi-klijenti', { replace: true }) }}
          onClose={close}
        />
      )}
    </div>
  )
}

export function NoClient() {
  return (
    <div className={panel.page}>
      <title>Klijent nije dostupan | Pronađi se</title>
      <div className="container">
        <div className={`${panel.card} ${panel.empty}`}>
          <h1>Ovaj klijent nije dostupan</h1>
          <p>Saradnja je možda završena, pa više ne vidiš njegov plan i podatke. Tvoje beleške su među bivšim klijentima.</p>
          <Link to="/trener/klijenti" className="button button-coral">Moji klijenti</Link>
          <Link to="/trener/bivsi-klijenti" className={panel.link}>Bivši klijenti</Link>
        </div>
      </div>
    </div>
  )
}

function Goals({ goals }) {
  const main = goals.find((goal) => goal.metric === 'weight_kg') ?? goals[0]
  if (!main) {
    return (
      <section className={panel.card}>
        <h2>Napredak ka cilju</h2>
        <p className={styles.muted}>Klijent nema cilj, ili ga ne deli sa tobom.</p>
      </section>
    )
  }
  const value = (goal, field) => (goal[field] === null ? '—' : `${short(goal[field])} ${UNITS[goal.metric]}`)
  return (
    <section className={styles.goal}>
      <h2>Napredak ka cilju</h2>
      <p>{main.exercise_name ? `${main.title} · ${main.exercise_name}` : main.title}</p>
      <strong>{main.progress_pct === null ? '—' : `${main.progress_pct} %`}</strong>
      <span className={styles.track} aria-hidden="true"><i style={{ width: `${main.progress_pct ?? 0}%` }} /></span>
      <dl>
        <div><dt>Početak</dt><dd>{value(main, 'start_value')}</dd></div>
        <div><dt>Sada</dt><dd>{value(main, 'current_value')}</dd></div>
        <div><dt>Cilj</dt><dd>{value(main, 'target_value')}</dd></div>
      </dl>
      {goals.length > 1 && (
        <ul>
          {goals.filter((goal) => goal !== main).map((goal) => (
            <li key={goal.id}>{goal.title}<b>{goal.progress_pct === null ? '—' : `${goal.progress_pct} %`}</b></li>
          ))}
        </ul>
      )}
    </section>
  )
}

function NextAppointments({ appointments, onOpen, onAdd }) {
  return (
    <section className={panel.card}>
      <h2>Sledeći termini</h2>
      {appointments.length ? (
        <ul className={styles.appointments}>
          {appointments.slice(0, 4).map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => onOpen(item)}>
                <strong>{longDay(dayOf(item.starts_at))}</strong>
                <span>{[hoursText(item), item.location].filter(Boolean).join(' · ')}</span>
                {item.focus && <span>{item.focus}</span>}
                <Status value={item.status} />
              </button>
            </li>
          ))}
        </ul>
      ) : <p className={styles.muted}>Nema zakazanih termina.</p>}
      <button type="button" className={`button button-outline ${styles.wide}`} onClick={onAdd}>+ Zakaži termin</button>
    </section>
  )
}

function About({ client }) {
  const rows = [
    ['Iskustvo', client.experience && EXPERIENCE[client.experience]],
    ['Trenira', client.place && PLACES[client.place]],
    ['Povrede', client.injuries],
  ].filter(([, value]) => value)
  return (
    <section className={panel.card}>
      <h2>O klijentu</h2>
      <dl className={styles.about}>
        {rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        {client.phone && <div><dt>Telefon</dt><dd><a href={`tel:${client.phone.replace(/\s/g, '')}`}>{client.phone}</a></dd></div>}
        <div>
          <dt>Deli sa tobom</dt>
          <dd>{client.shared.length ? client.shared.map((scope) => SCOPES[scope]).join(', ') : 'Samo plan treninga'}</dd>
        </div>
      </dl>
    </section>
  )
}

const COLUMNS = [
  ['weight_kg', 'Masa', 'kg', 1],
  ['body_fat_pct', 'Masti', '%', 1],
  ['muscle_mass_pct', 'Mišići', '%', 1],
  ['waist_cm', 'Struk', 'cm'],
]

function Measurements({ client, measurements, onAdd }) {
  const [all, setAll] = useState(false)
  const shares = client.shared.some((scope) => BODY_SCOPES.includes(scope))
  const canAdd = client.shared.includes('measurements')
  // Kolona se vidi samo ako u njoj ima bar jedan podeljen podatak
  const columns = COLUMNS.filter(([field]) => measurements.some((item) => item[field] !== null))
  const rows = all ? measurements : measurements.slice(0, 6)

  return (
    <>
      {canAdd && measurements.length > 1 && <TrendChart measurements={measurements} />}
      <section className={panel.card}>
        <div className={panel.cardHead}>
          <div>
            <h2>Merenja</h2>
            <p>
              {!shares ? 'Klijent ne deli telesne podatke sa tobom.'
                : canAdd ? 'Vidiš samo ono što je klijent podelio.'
                  : 'Klijent deli samo poslednje merenje, bez istorije.'}
            </p>
          </div>
          {canAdd && <button type="button" className="button button-outline button-small" onClick={onAdd}>+ Unesi merenje</button>}
        </div>
        {shares && !measurements.length && <p className={styles.muted}>Još nema upisanih merenja.</p>}
        {rows.length > 0 && (
          <div className={styles.scroll} tabIndex={0} role="group" aria-label="Tabela merenja">
            <table className={styles.table}>
              <thead>
                <tr><th>Datum</th>{columns.map(([field, label]) => <th key={field}>{label}</th>)}<th>Uneo/la</th></tr>
              </thead>
              <tbody>
                {rows.map((item) => (
                  <tr key={item.id}>
                    <td>{formatDate(item.measured_on)}</td>
                    {columns.map(([field, , unit, digits]) => (
                      <td key={field}>{item[field] === null ? '—' : `${formatNumber(item[field], digits)} ${unit}`}</td>
                    ))}
                    <td>{item.by_trainer ? 'Trener' : client.first_name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!all && measurements.length > rows.length && (
          <button type="button" className={panel.link} onClick={() => setAll(true)}>Prikaži sva merenja ({measurements.length})</button>
        )}
      </section>
    </>
  )
}
