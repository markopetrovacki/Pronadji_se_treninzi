import { useState } from 'react'
import { Link } from 'react-router'
import MessageButton from '../../components/MessageButton.jsx'
import Modal from '../../components/Modal.jsx'
import { dayOf } from '../../dates.js'
import { formatDate } from '../../format.js'
import { getFormerClients } from '../../trainerApi.js'
import { fullName } from '../../trainers.js'
import { count } from '../../training.js'
import { useLoad } from '../../useLoad.js'
import Loading from '../Profile/Loading.jsx'
import Notes from './Notes.jsx'
import panel from './Panel.module.css'
import styles from './FormerClients.module.css'

/** Završene saradnje. Od klijenta ostaju samo ime i trenerove beleške. */
export default function FormerClients() {
  const { data: clients, error, reload } = useLoad(getFormerClients, 'bivsi')
  const [open, setOpen] = useState(null)
  if (!clients) return <Loading error={error} onRetry={reload} />

  return (
    <div className={panel.page}>
      <title>Bivši klijenti | Pronađi se</title>
      <div className="container">
        <div className={panel.head}>
          <div>
            <h1>Bivši klijenti</h1>
            <p>Posle saradnje više ne vidiš njihov plan i podatke. Ostaju samo tvoje beleške.</p>
          </div>
          <Link to="/trener/klijenti" className={panel.link}>Aktivni klijenti</Link>
        </div>
        {clients.length ? (
          <ul className={styles.list}>
            {clients.map((client) => (
              <li key={client.collaboration_id} className={panel.card}>
                <div>
                  <h2>{fullName(client)}</h2>
                  <p>{formatDate(dayOf(client.started_at))} – {formatDate(dayOf(client.ended_at))}</p>
                </div>
                <MessageButton collaborationId={client.collaboration_id} base="/trener/poruke" />
                {client.note_count > 0
                  ? <button type="button" className="button button-outline" onClick={() => setOpen(client)}>{count(client.note_count, 'beleška', 'beleške', 'beleški')}</button>
                  : <span>Bez beleški</span>}
              </li>
            ))}
          </ul>
        ) : (
          <div className={`${panel.card} ${panel.empty}`}><p>Još nemaš završenih saradnji.</p></div>
        )}
      </div>
      {open && (
        <Modal title={fullName(open)} onClose={() => setOpen(null)}>
          <Notes id={open.collaboration_id} ended onDeleted={reload} />
        </Modal>
      )}
    </div>
  )
}
