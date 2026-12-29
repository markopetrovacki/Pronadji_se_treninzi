import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { FormError } from '../../components/form/fields.jsx'
import Icon from '../../components/Icon.jsx'
import { dayOf, timeOf } from '../../dates.js'
import { useInterval } from '../../useInterval.js'
import { Compose, dayTitle, merge } from '../Messages/Chat.jsx'
import styles from '../Messages/Chat.module.css'

const REFRESH = 10_000
const PAGE = 50 // toliko poruka backend šalje odjednom

/**
 * Razgovor korisnika i tima sajta. Isti je za obe strane.
 * asTeam: gleda administrator, pa su poruke tima desno
 * load(beforeId), onSend(text), markRead(): pozivi backenda
 * onChanged: javlja listi da se nešto promenilo; back: na telefonu preko celog ekrana, sa strelicom nazad
 */
export default function SupportChat({ id, title, text, empty, asTeam = false, phone, back, load, onSend, markRead, onChanged }) {
  const [messages, setMessages] = useState(null)
  const [hasOlder, setHasOlder] = useState(false)
  const [error, setError] = useState('')
  const box = useRef(null)
  const atBottom = useRef(true)
  const heightBefore = useRef(null) // visina liste pre dodavanja starijih poruka
  const latest = useRef({})
  useEffect(() => { latest.current = { load, markRead, onChanged } })
  const isMine = (message) => message.from_team === asTeam

  const refresh = useCallback(async () => {
    try {
      const fresh = await latest.current.load()
      setMessages((old) => merge(old ?? [], fresh))
      setError('')
      if (fresh.some((message) => message.from_team !== asTeam && !message.read_at)) {
        await latest.current.markRead()
        await latest.current.onChanged?.()
      }
      return fresh
    } catch (problem) {
      setError(problem.message)
      return []
    }
  }, [asTeam])

  useEffect(() => {
    refresh().then((fresh) => setHasOlder(fresh.length === PAGE))
  }, [refresh])
  useInterval(refresh, REFRESH)

  const loadOlder = async () => {
    try {
      const older = await load(messages[0].id)
      heightBefore.current = box.current.scrollHeight
      setMessages((old) => merge(old, older))
      setHasOlder(older.length === PAGE)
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

  const submit = async (body) => {
    const sent = await onSend(body)
    atBottom.current = true
    setMessages((old) => merge(old ?? [], [sent]))
    await onChanged?.()
  }

  const lastMine = messages?.findLast(isMine)
  let previousDay = null
  return (
    <section className={`${styles.chat} ${back ? styles.full : ''}`} aria-label={`Razgovor: ${title}`}>
      <header className={styles.head}>
        {back && <Link to={back} className={styles.back} aria-label="Sva pitanja"><Icon name="nazad-bela" /></Link>}
        <div>
          <h2>{title}</h2>
          <p>{text}</p>
        </div>
      </header>
      <div ref={box} className={styles.messages} role="log" aria-label="Poruke" tabIndex={0} onScroll={onScroll}>
        <div className={styles.space} />
        {hasOlder && <button type="button" className={styles.older} onClick={loadOlder}>Prikaži starije poruke</button>}
        {messages === null && !error && <p className={styles.note}>Učitavam...</p>}
        {messages?.length === 0 && <p className={styles.note}>{empty}</p>}
        {(messages ?? []).map((message) => {
          const day = dayOf(message.created_at)
          const newDay = day !== previousDay
          previousDay = day
          return (
            <div key={message.id} className={styles.row}>
              {newDay && <p className={styles.note}>{dayTitle(day)}</p>}
              <div className={`${styles.bubble} ${isMine(message) ? styles.mine : ''}`}>
                <p>{message.body}</p>
                <small>{timeOf(message.created_at)}{message === lastMine && message.read_at && ' · pročitano'}</small>
              </div>
            </div>
          )
        })}
      </div>
      {error && <div className={styles.error}><FormError>{error}</FormError></div>}
      <Compose id={`tim-${id}`} phone={phone} onSend={submit} />
    </section>
  )
}
