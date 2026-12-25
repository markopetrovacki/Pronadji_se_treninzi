import { Link } from 'react-router'
import { useAuth } from '../../auth.jsx'
import { hasStarted, isOpen, isUpcoming, needsAnswer } from '../../appointments.js'
import { GOALS } from '../../body.js'
import Avatar from '../../components/Avatar.jsx'
import Icon from '../../components/Icon.jsx'
import { addDays, ago, dayOf, longDay, mondayOf, relativeDay, timeOf, today } from '../../dates.js'
import { formatDate } from '../../format.js'
import { getNotifications, readNotification } from '../../messagesApi.js'
import { getAppointments, getClients, getTrainerRequests } from '../../trainerApi.js'
import { fullName } from '../../trainers.js'
import { getOwnTrainer } from '../../trainersApi.js'
import { count } from '../../training.js'
import { useLoad } from '../../useLoad.js'
import Loading from '../Profile/Loading.jsx'
import Appointments from './Appointments.jsx'
import { Bar, LastTraining, NextTraining } from './Clients.jsx'
import { usePanel } from './Panel.jsx'
import RequestDecision from './RequestDecision.jsx'
import Statistics from './Statistics.jsx'
import { attentionFirst } from './clients.js'
import styles from './Overview.module.css'

/** Od početka nedelje pre 7 nedelja do 40 dana unapred, za brojke i grafikon */
const loadAppointments = (now) =>
  getAppointments(`${addDays(mondayOf(now), -49)}T00:00`, `${addDays(now, 40)}T00:00`)

export default function Overview() {
  const now = today()
  const { summary, reloadSummary } = usePanel()
  const { data, error, reload } = useLoad(async () => {
    const [trainer, clients, appointments, requests, notifications] = await Promise.all([
      getOwnTrainer(), getClients(), loadAppointments(now), getTrainerRequests('pending'), getNotifications(true, { limit: 5 }),
    ])
    return { trainer, clients, appointments, requests, notifications }
  }, now)
  if (!data) return <Loading error={error} onRetry={reload} />

  const { trainer, clients, appointments, requests, notifications } = data
  const shown = attentionFirst(clients).slice(0, 4)
  const refresh = () => Promise.all([reload(), reloadSummary()])

  return (
    <>
      <title>Trenerski panel | Pronađi se</title>
      <div className={`container ${styles.top}`}>
        {!trainer.is_published && (
          <div className={styles.unpublished}>
            <p><strong>Tvoj profil još nije javan.</strong> Dok ga ne objaviš, klijenti ne mogu da te nađu na stranici Treneri.</p>
            <Link to="/trener/profil" className="button button-purple">Dopuni i objavi profil</Link>
          </div>
        )}
        <Hero appointments={appointments} now={now} />
        <Numbers summary={summary} appointments={appointments} now={now} />
      </div>

      <Appointments clients={clients} location={trainer.workplace} onChanged={refresh} />

      <section className={styles.section}>
        <div className="container">
          <Head title="Moji klijenti" text="Prvo su oni kojima treba pažnja." to="/trener/klijenti" link="Prikaži sve klijente" />
          {shown.length ? (
            <ul className={styles.clients}>
              {shown.map((client) => <ClientCard key={client.collaboration_id} client={client} />)}
            </ul>
          ) : (
            <div className={styles.none}>
              <p>Još nemaš klijente. Kada prihvatiš prvi zahtev, klijent se pojavljuje ovde.</p>
              {trainer.is_published && <Link to={`/treneri/${trainer.id}`} className="button button-outline">Pogledaj svoj javni profil</Link>}
            </div>
          )}
        </div>
      </section>

      {clients.length > 0 && <Statistics clients={clients} appointments={appointments} now={now} />}

      {requests.length > 0 && (
        <section className={`${styles.section} ${styles.mint}`}>
          <div className="container">
            <Head title="Zahtevi za saradnju" text="Korisnici koji žele da postanu tvoji klijenti." to="/trener/zahtevi" link="Prikaži sve zahteve" />
            <ul className={styles.requests}>
              {requests.slice(0, 3).map((request) => (
                <li key={request.id}>
                  <div className={styles.who}>
                    <Avatar name={fullName(request)} url={request.avatar_url} className={styles.avatar} />
                    <div>
                      <h3><Link to={`/trener/zahtevi/${request.id}`}>{fullName(request)}</Link></h3>
                      <p>{GOALS[request.goal]}</p>
                    </div>
                    <small>{ago(request.created_at)}</small>
                  </div>
                  <p className={styles.message}>{request.message}</p>
                  <RequestDecision request={request} onDone={refresh} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {notifications.length > 0 && (
        <section className={styles.section}>
          <div className="container">
            <Head title="Poslednje aktivnosti" text="Najnovija dešavanja kod tvojih klijenata." to="/trener/obavestenja" link="Prikaži sva obaveštenja" />
            <ul className={styles.news}>
              {notifications.map((item) => (
                <li key={item.id}>
                  <Link
                    to={item.link}
                    className={item.read_at ? undefined : styles.unread}
                    // Ne čekamo odgovor: ako ne uspe, obaveštenje samo ostaje nepročitano
                    onClick={() => { if (!item.read_at) readNotification(item.id).catch(() => {}) }}
                  >
                    <strong>{item.title}</strong>
                    <small>{ago(item.created_at)}</small>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  )
}

function Head({ title, text, to, link }) {
  return (
    <div className={styles.head}>
      <div>
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
      {to && <Link to={to}>{link}<Icon name="strelica-desno" /></Link>}
    </div>
  )
}

function Hero({ appointments, now }) {
  const { user } = useAuth()
  const list = appointments.filter((item) => dayOf(item.starts_at) === now && item.status !== 'cancelled')
  const next = list.find(isUpcoming)
  const stateOf = (item) => {
    if (item.status === 'done') return ['Održan', styles.stateDone]
    if (item === next) return ['Sledeći', styles.stateNext]
    if (hasStarted(item)) return ['Označi', styles.stateNext]
    return [item.status === 'confirmed' ? 'Potvrđen' : 'Na čekanju', '']
  }
  return (
    <div className={styles.hero}>
      <div>
        <span className={styles.pill}>Trenerski nalog</span>
        <h1>Zdravo, {user.first_name}!</h1>
        <p>Upravljaj svojim klijentima i terminima, i prati njihov napredak na jednom mestu.</p>
        <div className={styles.heroActions}>
          <Link to="/trener/klijenti" className="button button-coral">Moji klijenti</Link>
          <Link to="/trener/profil" className="button button-light"><Icon name="korisnik-beli" />Trenerski profil<Icon name="strelica-desno-bela" /></Link>
        </div>
      </div>
      <div className={styles.todayCard}>
        <small>Danas · {longDay(now)}</small>
        <p><strong>{list.length}</strong> {count(list.length, 'termin', 'termina', 'termina').replace(/^\d+ /, '')} na rasporedu</p>
        {list.length > 0 && (
          <ul>
            {list.slice(0, 4).map((item) => {
              const [text, tone] = stateOf(item)
              return (
                <li key={item.id}>
                  <time>{timeOf(item.starts_at)}</time>
                  <span>{item.other_name}</span>
                  <em className={tone}>{text}</em>
                </li>
              )
            })}
          </ul>
        )}
        {list.length > 4 && <a href="#termini">Još {list.length - 4} u kalendaru</a>}
      </div>
    </div>
  )
}

function Numbers({ summary, appointments, now }) {
  const [first, last] = [mondayOf(now), addDays(mondayOf(now), 6)]
  const week = appointments.filter((item) => {
    const day = dayOf(item.starts_at)
    return day >= first && day <= last && item.status !== 'cancelled'
  })
  const upcoming = appointments.filter(isUpcoming)
  const waiting = appointments.filter(needsAnswer).length
  const [next] = upcoming
  const nextDay = next && dayOf(next.starts_at)
  const near = next && ['danas', 'sutra'].includes(relativeDay(nextDay))
  const items = [
    ['klijenti', summary.clients, 'Aktivni klijenti', summary.new_clients ? `+${summary.new_clients} ovog meseca` : 'saradnje koje traju', '/trener/klijenti'],
    ['tegic', week.length, 'Termini ove nedelje', `${week.filter((item) => item.status === 'done').length} održano · ${week.filter((item) => isOpen(item) && !hasStarted(item)).length} predstoji`, '#termini'],
    ['kalendar-plavi', upcoming.length, 'Predstojeći termini', waiting
      ? `${waiting} čeka da ih označiš`
      : next ? `Sledeći ${near ? relativeDay(nextDay) : formatDate(nextDay, { year: false })} u ${timeOf(next.starts_at)}` : 'nema zakazanih', '#termini'],
    ['novi-klijent', summary.pending, 'Novi zahtevi', summary.pending ? 'Čekaju tvoj odgovor' : 'svi su odgovoreni', '/trener/zahtevi'],
  ]
  return (
    <ul className={styles.numbers}>
      {items.map(([icon, number, label, note, to]) => {
        const content = (
          <>
            <span><Icon name={icon} /></span>
            <p><strong>{number}</strong><b>{label}</b><small>{note}</small></p>
          </>
        )
        return (
          <li key={label}>
            {to[0] === '#' ? <a href={to}>{content}</a> : <Link to={to}>{content}</Link>}
          </li>
        )
      })}
    </ul>
  )
}

function ClientCard({ client }) {
  const name = fullName(client)
  return (
    <li>
      <div className={styles.who}>
        <Avatar name={name} url={client.avatar_url} className={styles.avatar} />
        <div>
          <h3>{name}</h3>
          <p>{client.goal ? GOALS[client.goal] : 'Cilj nije izabran'}</p>
        </div>
      </div>
      <Bar value={client.progress_pct} />
      <dl>
        <div><dt>Poslednji trening</dt><dd><LastTraining client={client} /></dd></div>
        <div><dt>Sledeći trening</dt><dd><NextTraining client={client} /></dd></div>
      </dl>
      <Link to={`/trener/klijenti/${client.collaboration_id}`} className="button button-outline" aria-label={`Otvori: ${name}`}>Otvori</Link>
    </li>
  )
}
