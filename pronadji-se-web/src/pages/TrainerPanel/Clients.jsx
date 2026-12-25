import { useState } from 'react'
import { Link } from 'react-router'
import { GOALS } from '../../body.js'
import Avatar from '../../components/Avatar.jsx'
import { dayOf, relativeDay, sinceMonth, timeOf } from '../../dates.js'
import { formatDate } from '../../format.js'
import { getClients } from '../../trainerApi.js'
import { fullName } from '../../trainers.js'
import { useLoad } from '../../useLoad.js'
import Loading from '../Profile/Loading.jsx'
import { SORTS, matches, needsAttention } from './clients.js'
import panel from './Panel.module.css'
import styles from './Clients.module.css'

export default function Clients() {
  const { data: clients, error, reload } = useLoad(getClients, 'klijenti')
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('attention')
  if (!clients) return <Loading error={error} onRetry={reload} />

  const waiting = clients.filter(needsAttention)
  const filters = [['all', 'Svi klijenti', clients], ['attention', 'Treba pažnju', waiting]]
  const chosen = filters.find(([value]) => value === filter)[2]
  const shown = SORTS[sort][1](chosen.filter((client) => matches(client, search)))

  return (
    <div className={panel.page}>
      <title>Moji klijenti | Pronađi se</title>
      <div className="container">
        <div className={panel.head}>
          <div>
            <h1>Moji klijenti</h1>
            <p>Klikni na klijenta da otvoriš njegov plan, merenja i svoje beleške.</p>
          </div>
          <Link to="/trener/bivsi-klijenti" className={panel.link}>Bivši klijenti</Link>
        </div>

        {clients.length ? (
          <>
            <div className={styles.tools}>
              <div className={panel.tabs} role="group" aria-label="Filter">
                {filters.map(([value, label, list]) => (
                  <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>
                    {label}<span>{list.length}</span>
                  </button>
                ))}
              </div>
              <input type="search" aria-label="Pretraži klijente" placeholder="Pretraži klijente..." maxLength={80} value={search} onChange={(event) => setSearch(event.target.value)} />
              <label className={styles.sort}>
                Sortiraj:
                <select value={sort} onChange={(event) => setSort(event.target.value)}>
                  {Object.entries(SORTS).map(([value, [label]]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
            </div>
            {shown.length ? <Table clients={shown} /> : (
              <div className={`${panel.card} ${panel.empty}`}>
                <p>{search ? 'Nijedan klijent ne odgovara pretrazi.' : 'Trenutno nijednom klijentu ne treba posebna pažnja.'}</p>
              </div>
            )}
            <p className={styles.explain}>„Treba pažnju“ znači da klijent nije trenirao 7 ili više dana, ili da nema ništa zakazano.</p>
          </>
        ) : (
          <div className={`${panel.card} ${panel.empty}`}>
            <h2>Još nemaš klijente</h2>
            <p>Kada prihvatiš zahtev za saradnju, klijent se pojavljuje ovde.</p>
            <Link to="/trener/zahtevi" className="button button-coral">Pogledaj zahteve</Link>
          </div>
        )}
      </div>
    </div>
  )
}

/** Na telefonu svaki red postaje kartica. */
function Table({ clients }) {
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>Klijent</th><th>Cilj</th><th>Napredak ka cilju</th><th>Poslednji trening</th>
          <th>Sledeći trening</th><th>Status</th><th><span className={styles.hidden}>Otvori</span></th>
        </tr>
      </thead>
      <tbody>
        {clients.map((client) => {
          const name = fullName(client)
          return (
            <tr key={client.collaboration_id}>
              <td>
                <div className={styles.client}>
                  <Avatar name={name} url={client.avatar_url} className={styles.avatar} />
                  <div>
                    <Link to={`/trener/klijenti/${client.collaboration_id}`}>{name}</Link>
                    <small>Klijent od {sinceMonth(dayOf(client.started_at))}</small>
                  </div>
                </div>
              </td>
              <td data-label="Cilj">{client.goal ? GOALS[client.goal] : '—'}</td>
              <td data-label="Napredak ka cilju"><Bar value={client.progress_pct} plain /></td>
              <td data-label="Poslednji trening"><LastTraining client={client} detailed /></td>
              <td data-label="Sledeći trening"><NextTraining client={client} detailed /></td>
              <td data-label="Status"><ClientStatus client={client} /></td>
              <td><span className={styles.open} aria-hidden="true">Otvori</span></td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

export function ClientStatus({ client }) {
  return needsAttention(client)
    ? <span className={`${styles.status} ${styles.warning}`}>Treba pažnju</span>
    : <span className={styles.status}>Redovno trenira</span>
}

/** Napredak ka cilju u procentima; prazno ako klijent nema cilj ili ga nije podelio */
export function Bar({ value, plain }) {
  return (
    <div className={`${styles.bar} ${plain ? '' : styles.box}`}>
      {!plain && <p>Napredak ka cilju<strong>{value === null ? '—' : `${value} %`}</strong></p>}
      {value === null
        ? <small>Cilj nije podeljen ili nije upisan</small>
        : <div><span aria-hidden="true"><i style={{ width: `${value}%` }} /></span>{plain && <strong>{value} %</strong>}</div>}
    </div>
  )
}

export function LastTraining({ client, detailed }) {
  const day = client.last_training_on
  const late = client.attention.includes('inactive')
  if (!day) return <span className={`${styles.when} ${late ? styles.late : ''}`}>Još nije trenirao/la</span>
  return (
    <span className={styles.when}>
      {formatDate(day)}
      {(detailed || late) && <small className={late ? styles.late : undefined}>{relativeDay(day)}</small>}
    </span>
  )
}

/** Termin sa trenerom ili samostalan trening iz plana, šta je pre. */
export function NextTraining({ client, detailed }) {
  const { next_workout_on: workout, next_appointment_at: appointment } = client
  if (!workout && !appointment) {
    return <span className={`${styles.when} ${styles.late}`}>Nije zakazan{detailed && <small>dogovori termin</small>}</span>
  }
  const withTrainer = appointment && (!workout || dayOf(appointment) <= workout)
  const day = withTrainer ? dayOf(appointment) : workout
  return (
    <span className={styles.when}>
      {formatDate(day, { year: false })}{withTrainer && ` · ${timeOf(appointment)}`}
      {detailed && <small>{relativeDay(day)}{withTrainer ? ' · sa tobom' : ' · samostalno'}</small>}
    </span>
  )
}
