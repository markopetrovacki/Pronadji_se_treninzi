import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import Avatar from '../../components/Avatar.jsx'
import ConfirmModal from '../../components/ConfirmModal.jsx'
import { FormError } from '../../components/form/fields.jsx'
import Icon from '../../components/Icon.jsx'
import { useDropdown } from '../../components/useDropdown.js'
import { dayName, dayOf, timeOf, today } from '../../dates.js'
import { formatDate } from '../../format.js'
import {
  MESSAGES_PAGE, blockConversation, getMessages, markConversationRead, sendMessage,
  unblockConversation,
} from '../../messagesApi.js'
import { useUnread } from '../../unread.jsx'
import { useInterval } from '../../useInterval.js'
import styles from './Chat.module.css'

const REFRESH = 5000
const MAX = 4000
// Nedovršene poruke ostaju dok je sajt otvoren, i kada se pređe na drugi razgovor
const drafts = new Map()

/** Nove i izmenjene poruke (na primer, sada su pročitane) spaja sa već učitanim. */
export const merge = (old, fresh) => {
  const all = new Map([...old, ...fresh].map((message) => [message.id, message]))
  return [...all.values()].sort((a, b) => a.id - b.id)
}

/** Danas, 18.12. ili Četvrtak, 17.12. */
export const dayTitle = (day) => {
  const name = day === today() ? 'danas' : dayName(day)
  return `${name[0].toUpperCase()}${name.slice(1)}, ${formatDate(day, { year: day.slice(0, 4) !== today().slice(0, 4) })}`
}

/** Jedan razgovor. onChanged: javlja listi da se nešto promenilo */
export default function Chat({ conversation, base, phone, onChanged }) {
  const { id, i_am_trainer: trainer, other_name: name } = conversation
  const { refreshUnread } = useUnread()
  const [messages, setMessages] = useState(null)
  const [hasOlder, setHasOlder] = useState(false)
  const [error, setError] = useState('')
  const [blocking, setBlocking] = useState(false)
  const box = useRef(null)
  const atBottom = useRef(true)
  const heightBefore = useRef(null) // visina liste pre dodavanja starijih poruka

  const load = useCallback(async () => {
    try {
      const fresh = await getMessages(id)
      setMessages((old) => merge(old ?? [], fresh))
      setError('')
      if (fresh.some((message) => !message.is_mine && !message.read_at)) {
        await markConversationRead(id)
        await Promise.all([refreshUnread(), onChangedRef.current()])
      }
      return fresh
    } catch (problem) {
      setError(problem.message)
      return []
    }
  }, [id, refreshUnread])
  const onChangedRef = useRef(onChanged)
  useEffect(() => { onChangedRef.current = onChanged })

  useEffect(() => {
    load().then((fresh) => setHasOlder(fresh.length === MESSAGES_PAGE))
  }, [load])
  useInterval(load, REFRESH)

  const loadOlder = async () => {
    try {
      const older = await getMessages(id, messages[0].id)
      heightBefore.current = box.current.scrollHeight
      setMessages((old) => merge(old, older))
      setHasOlder(older.length === MESSAGES_PAGE)
    } catch (problem) {
      setError(problem.message)
    }
  }

  // Nova poruka pomera na dno samo ako je korisnik već na dnu, a starije ne pomeraju ono što čita
  useLayoutEffect(() => {
    const list = box.current
    if (heightBefore.current !== null) {
      list.scrollTop += list.scrollHeight - heightBefore.current
      heightBefore.current = null
    } else if (atBottom.current) {
      list.scrollTop = list.scrollHeight
    }
  }, [messages])
  const onScroll = ({ currentTarget: list }) => {
    atBottom.current = list.scrollHeight - list.scrollTop - list.clientHeight < 60
  }

  const send = async (body) => {
    const sent = await sendMessage(id, body)
    atBottom.current = true
    setMessages((old) => merge(old ?? [], [sent]))
    onChanged()
  }
  const setBlock = async (blocked) => {
    await (blocked ? blockConversation(id) : unblockConversation(id))
    await onChanged()
    setBlocking(false)
  }

  const profile = trainer
    ? conversation.collaboration_id && { to: `/trener/klijenti/${conversation.collaboration_id}`, label: 'Stranica klijenta' }
    : { to: `/treneri/${conversation.trainer_id}`, label: 'Profil trenera' }
  const lastMine = messages?.findLast((message) => message.is_mine)
  let previousDay = null

  return (
    <section className={`${styles.chat} ${phone ? styles.full : ''}`} aria-label={`Razgovor: ${name}`}>
      {phone && <title>{`${name} | Pronađi se`}</title>}
      <header className={styles.head}>
        {phone && <Link to={base} className={styles.back} aria-label="Svi razgovori"><Icon name="nazad-bela" /></Link>}
        <Avatar name={name} url={conversation.other_avatar_url} className={styles.avatar} />
        <div>
          <h2>{name}</h2>
          <p>{trainer ? 'Klijent' : 'Personalni trener'}{!conversation.collaboration_id && ' · saradnja je završena'}</p>
        </div>
        {!phone && profile && <Link to={profile.to} className="button button-outline">{profile.label}</Link>}
        <Menu
          profile={profile}
          blocked={conversation.blocked_by_me}
          onBlock={() => setBlocking(true)}
          onUnblock={() => setBlock(false).catch((problem) => setError(problem.message))}
        />
      </header>

      <div ref={box} className={styles.messages} role="log" aria-label="Poruke" tabIndex={0} onScroll={onScroll}>
        <div className={styles.space} />
        {hasOlder && <button type="button" className={styles.older} onClick={loadOlder}>Prikaži starije poruke</button>}
        {messages === null && !error && <p className={styles.note}>Učitavam...</p>}
        {messages?.length === 0 && <p className={styles.note}>Ovde počinje vaš razgovor. Napiši prvu poruku.</p>}
        {(messages ?? []).map((message) => {
          const day = dayOf(message.created_at)
          const newDay = day !== previousDay
          previousDay = day
          return (
            <div key={message.id} className={styles.row}>
              {newDay && <p className={styles.note}>{dayTitle(day)}</p>}
              <div className={`${styles.bubble} ${message.is_mine ? styles.mine : ''}`}>
                <p>{message.body}</p>
                <small>{timeOf(message.created_at)}{message === lastMine && message.read_at && ' · pročitano'}</small>
              </div>
            </div>
          )
        })}
      </div>

      {error && <div className={styles.error}><FormError>{error}</FormError></div>}
      {conversation.can_send ? <Compose id={id} phone={phone} onSend={send} /> : (
        <div className={styles.closed}>
          <p>{conversation.blocked_by_me ? 'Zaustavio/la si poruke u ovom razgovoru. Stare poruke ostaju.' : 'U ovom razgovoru trenutno ne mogu da se šalju poruke.'}</p>
          {conversation.blocked_by_me && (
            <button type="button" onClick={() => setBlock(false).catch((problem) => setError(problem.message))}>Ponovo dozvoli poruke</button>
          )}
        </div>
      )}
      {blocking && (
        <ConfirmModal
          title="Zaustavi poruke?"
          text={`Ni ti ni ${name} nećete moći da šaljete nove poruke. Stare poruke ostaju, a saradnja se ne prekida. Kasnije možeš ponovo da ih dozvoliš.`}
          confirm="Zaustavi poruke"
          cancel="Odustani"
          onConfirm={() => setBlock(true)}
          onClose={() => setBlocking(false)}
        />
      )}
    </section>
  )
}

function Menu({ profile, blocked, onBlock, onUnblock }) {
  const { open, setOpen, ref } = useDropdown()
  const pick = (action) => () => { setOpen(false); action() }
  return (
    <div ref={ref} className={styles.menu}>
      <button type="button" aria-label="Još opcija" aria-expanded={open} onClick={() => setOpen(!open)}><span aria-hidden="true">•••</span></button>
      {open && (
        <ul>
          {profile && <li><Link to={profile.to}>{profile.label}</Link></li>}
          <li>
            {blocked
              ? <button type="button" onClick={pick(onUnblock)}>Ponovo dozvoli poruke</button>
              : <button type="button" className={styles.danger} onClick={pick(onBlock)}>Zaustavi poruke</button>}
          </li>
        </ul>
      )}
    </div>
  )
}

export function Compose({ id, phone, onSend }) {
  const [text, setText] = useState(drafts.get(id) ?? '')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const field = useRef(null)

  const change = (value) => {
    setText(value)
    if (value) drafts.set(id, value)
    else drafts.delete(id)
  }
  const submit = async (event) => {
    event?.preventDefault()
    if (sending || !text.trim()) return
    setSending(true)
    setError('')
    try {
      await onSend(text.trim())
      change('')
    } catch (problem) {
      setError(problem.message)
    }
    setSending(false)
    field.current?.focus()
  }
  // Na računaru Enter šalje, a Shift + Enter prelazi u novi red. Na telefonu je Enter uvek novi red.
  const onKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !phone && !event.nativeEvent.isComposing) submit(event)
  }

  return (
    <form className={styles.compose} onSubmit={submit}>
      <FormError>{error}</FormError>
      <div>
        <textarea ref={field} aria-label="Nova poruka" placeholder="Napiši poruku..." rows={1} maxLength={MAX} value={text} onChange={(event) => change(event.target.value)} onKeyDown={onKeyDown} />
        <button className={`button button-coral ${styles.send}`} disabled={sending || !text.trim()} aria-label="Pošalji">
          {phone ? <Icon name="posalji" /> : 'Pošalji'}
        </button>
      </div>
    </form>
  )
}
