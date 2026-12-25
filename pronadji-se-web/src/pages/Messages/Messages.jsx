import { useState } from 'react'
import { Link, useParams } from 'react-router'
import Avatar from '../../components/Avatar.jsx'
import Badge from '../../components/Badge.jsx'
import { FormError } from '../../components/form/fields.jsx'
import Icon from '../../components/Icon.jsx'
import { dayOf, relativeDay, timeOf, today } from '../../dates.js'
import { formatDate } from '../../format.js'
import { getConversations } from '../../messagesApi.js'
import { plain } from '../../text.js'
import { useInterval } from '../../useInterval.js'
import { useLoad } from '../../useLoad.js'
import { usePhone } from '../../usePhone.js'
import Loading from '../Profile/Loading.jsx'
import Chat from './Chat.jsx'
import Head from './Head.jsx'
import styles from './Messages.module.css'

const REFRESH_LIST = 20_000
// Pretraga i filter imaju smisla tek kada lista postane duga
const SHOW_SEARCH = 5

/** 09:40, juče, 17.12. */
const shortTime = (moment) => {
  const day = dayOf(moment)
  if (day === today()) return timeOf(moment)
  return relativeDay(day) === 'juče' ? 'juče' : formatDate(day, { year: false })
}

/** Lista razgovora i otvoren razgovor pored nje. Na telefonu se vidi samo jedno od to dvoje. */
export default function Messages({ trainer = false }) {
  const { id } = useParams()
  const phone = usePhone()
  const [search, setSearch] = useState('')
  const [waitingOnly, setWaitingOnly] = useState(false)
  const base = trainer ? '/trener/poruke' : '/poruke'
  const { data: conversations, error, reload } = useLoad(() => getConversations(trainer), String(trainer))
  useInterval(reload, REFRESH_LIST)
  if (!conversations) return <Loading error={error} onRetry={reload} />

  // Na računaru je najnoviji razgovor odmah otvoren
  const openId = Number(id) || (phone ? undefined : conversations[0]?.id)
  const open = conversations.find((item) => item.id === openId)
  const chat = open && <Chat key={open.id} conversation={open} base={base} phone={phone} onChanged={reload} />
  if (phone && open) return chat

  const isWaiting = (item) => item.last_message && !item.last_message_mine
  const waiting = conversations.filter(isWaiting)
  const shown = (waitingOnly ? waiting : conversations)
    .filter((item) => plain(item.other_name).includes(plain(search)))

  return (
    <Head trainer={trainer} text={trainer ? 'Dopisivanje sa klijentima, i posle završetka saradnje.' : 'Dopisivanje sa trenerom, i posle završetka saradnje.'}>
      <title>Poruke | Pronađi se</title>
      <FormError>{error}</FormError>
      {id && !open && <FormError>Ovaj razgovor ne postoji. Izaberi drugi iz liste.</FormError>}
      {conversations.length ? (
        <div className={styles.columns}>
          <div className={styles.list}>
            {conversations.length > SHOW_SEARCH && (
              <>
                <input type="search" aria-label="Pretraži razgovore" placeholder="Pretraži po imenu..." maxLength={80} value={search} onChange={(event) => setSearch(event.target.value)} />
                <div className={styles.filters} role="group" aria-label="Filter">
                  <button type="button" aria-pressed={!waitingOnly} onClick={() => setWaitingOnly(false)}>Sve</button>
                  <button type="button" aria-pressed={waitingOnly} onClick={() => setWaitingOnly(true)}>Čekaju odgovor {waiting.length}</button>
                </div>
              </>
            )}
            <ul>
              {shown.map((item) => (
                <li key={item.id}>
                  <Link to={`${base}/${item.id}`} state={{ keepScroll: true }} aria-current={item.id === openId ? 'true' : undefined} className={item.unread_count ? styles.unread : undefined}>
                    <Avatar name={item.other_name} url={item.other_avatar_url} className={styles.avatar} />
                    <div>
                      <p><strong>{item.other_name}</strong>{item.last_message_at && <time>{shortTime(item.last_message_at)}</time>}</p>
                      <p><span>{item.last_message ? `${item.last_message_mine ? 'Ti: ' : ''}${item.last_message}` : 'Još nema poruka'}</span><Badge count={item.unread_count} /></p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
            {!shown.length && <p className={styles.nothing}>Nema takvih razgovora.</p>}
          </div>
          {chat}
        </div>
      ) : <Empty trainer={trainer} />}
    </Head>
  )
}

function Empty({ trainer }) {
  return (
    <div className={styles.empty}>
      <span><Icon name="poruka" /></span>
      <h2>Još nemaš poruka</h2>
      <p>{trainer ? 'Otvori stranicu klijenta i klikni na „Pošalji poruku“.' : 'Kada trener prihvati tvoj zahtev, ovde možete da se dopisujete.'}</p>
      {trainer
        ? <Link to="/trener/klijenti" className="button button-coral">Moji klijenti</Link>
        : <Link to="/treneri" className="button button-coral">Pronađi trenera</Link>}
    </div>
  )
}
