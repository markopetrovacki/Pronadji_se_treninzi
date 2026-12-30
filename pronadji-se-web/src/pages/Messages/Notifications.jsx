import { useState } from 'react'
import { Link } from 'react-router'
import Avatar from '../../components/Avatar.jsx'
import { FormError } from '../../components/form/fields.jsx'
import { ago, dayOf, relativeDay } from '../../dates.js'
import { formatDate } from '../../format.js'
import {
  NOTIFICATIONS_PAGE, getNotifications, readAllNotifications, readNotification,
} from '../../messagesApi.js'
import { useUnread } from '../../unread.jsx'
import { useLoad } from '../../useLoad.js'
import Loading from '../Profile/Loading.jsx'
import Head from './Head.jsx'
import styles from './Notifications.module.css'

// Vrsta obaveštenja sa backenda -> oznaka, njena boja i tekst dugmeta
const KINDS = {
  novi_zahtev: ['Zahtev', 'blue', 'Pogledaj zahtev'],
  zahtev_prihvacen: ['Zahtev', 'blue', 'Pogledaj zahtev'],
  zahtev_odbijen: ['Zahtev', 'blue', 'Pogledaj odgovor'],
  trening_zavrsen: ['Trening', 'green', 'Pogledaj trening'],
  plan_izmenjen: ['Plan', 'purple', 'Otvori plan'],
  predlog_treninga: ['Trening', 'purple', 'Odgovori'],
  trening_prihvacen: ['Trening', 'green', 'Pogledaj plan'],
  trening_odbijen: ['Trening', 'red', 'Pogledaj plan'],
  novi_termin: ['Termin', 'purple', 'Pogledaj termin'],
  termin_izmenjen: ['Termin', 'purple', 'Pogledaj termin'],
  termin_potvrdjen: ['Termin', 'purple', 'Pogledaj termin'],
  termin_otkazan: ['Termin', 'red', 'Pogledaj'],
  nova_merenja: ['Merenje', 'green', 'Pogledaj merenje'],
  saradnja_zavrsena: ['Saradnja', 'red', 'Pogledaj'],
  novi_utisak: ['Utisak', 'gold', 'Pročitaj utisak'],
  diploma: ['Diploma', 'gold', 'Otvori profil'],
  odgovor_tima: ['Odgovor', 'blue', 'Pročitaj odgovor'],
  upozorenje_cilj: ['Upozorenje', 'red', 'Pogledaj cilj'],
}

/** „Završen trening: Ana Petrović“ -> Ana Petrović. Naslov bez imena je od sajta, pa piše samo P. */
const personIn = ({ type, title }) => (type === 'diploma' ? null : title.match(/: ([^:]+)$/)?.[1]) ?? 'Pronađi'

const groupOf = (item) => {
  const day = relativeDay(dayOf(item.created_at))
  return { danas: 'Danas', juče: 'Juče' }[day] ?? 'Ranije'
}

export default function Notifications({ trainer = false }) {
  const [onlyUnread, setOnlyUnread] = useState(false)
  const [problem, setProblem] = useState('')
  const { unread, refreshUnread } = useUnread()
  const { data, error, reload, setData } = useLoad(async () => {
    const items = await getNotifications(trainer, { onlyUnread })
    return { items, more: items.length === NOTIFICATIONS_PAGE }
  }, `${trainer}-${onlyUnread}`)
  if (!data) return <Loading error={error} onRetry={reload} />

  const { items, more } = data
  const count = trainer ? unread.trainer_notifications : unread.notifications
  const groups = Object.entries(Object.groupBy(items, groupOf))

  const run = async (action) => {
    setProblem('')
    try {
      await action()
    } catch (failure) {
      setProblem(failure.message)
    }
  }
  const readAll = () => run(async () => {
    await readAllNotifications(trainer)
    await Promise.all([reload(), refreshUnread()])
  })
  const loadMore = () => run(async () => {
    const next = await getNotifications(trainer, { onlyUnread, offset: items.length })
    const known = new Set(items.map((item) => item.id))
    setData({ items: [...items, ...next.filter((item) => !known.has(item.id))], more: next.length === NOTIFICATIONS_PAGE })
  })
  // Ne čekamo odgovor: ako ne uspe, obaveštenje samo ostaje nepročitano
  const open = (item) => { if (!item.read_at) readNotification(item.id).then(refreshUnread, () => {}) }

  return (
    <Head trainer={trainer} text={trainer ? 'Šta se dešava kod tvojih klijenata.' : 'Šta je novo sa tvojim planom, terminima i zahtevima.'}>
      <title>Obaveštenja | Pronađi se</title>
      <div className={styles.tools}>
        <div role="group" aria-label="Filter">
          <button type="button" aria-pressed={!onlyUnread} onClick={() => setOnlyUnread(false)}>Sve</button>
          <button type="button" aria-pressed={onlyUnread} onClick={() => setOnlyUnread(true)}>Nepročitana</button>
        </div>
        {count > 0 && <button type="button" className={styles.all} onClick={readAll}>Označi sve kao pročitano</button>}
      </div>
      <FormError>{problem || error}</FormError>
      {groups.map(([title, list]) => (
        <section key={title} className={styles.group}>
          <h2>{title}</h2>
          <ul>
            {list.map((item) => <Item key={item.id} item={item} onOpen={() => open(item)} />)}
          </ul>
        </section>
      ))}
      {!items.length && <p className={styles.empty}>{onlyUnread ? 'Sve je pročitano.' : 'Još nemaš obaveštenja.'}</p>}
      {more && <button type="button" className={`button button-outline ${styles.more}`} onClick={loadMore}>Prikaži još</button>}
    </Head>
  )
}

function Item({ item, onOpen }) {
  const [kind, tone, action] = KINDS[item.type] ?? ['Obaveštenje', 'purple', 'Pogledaj']
  // Adresa same stranice sa obaveštenjima nema šta da otvori
  const link = item.link && !item.link.endsWith('/obavestenja') ? item.link : null
  const day = dayOf(item.created_at)
  const time = groupOf(item) === 'Ranije' ? formatDate(day, { year: false }) : ago(item.created_at)
  return (
    <li className={item.read_at ? undefined : styles.unread}>
      <Avatar name={personIn(item)} className={styles.avatar} />
      <div>
        <strong>{link ? <Link to={link} onClick={onOpen}>{item.title}</Link> : item.title}</strong>
        <span className={styles[tone]}>{kind}</span>
      </div>
      {link && <span className={styles.action} aria-hidden="true">{action}</span>}
      <time>{time}</time>
    </li>
  )
}
