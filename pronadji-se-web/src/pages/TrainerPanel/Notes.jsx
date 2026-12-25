import { useState } from 'react'
import ConfirmButton from '../../components/ConfirmButton.jsx'
import { FormError } from '../../components/form/fields.jsx'
import Icon from '../../components/Icon.jsx'
import { dayOf } from '../../dates.js'
import { formatDate } from '../../format.js'
import { addNote, deleteNote, getNotes } from '../../trainerApi.js'
import { useLoad } from '../../useLoad.js'
import panel from './Panel.module.css'
import styles from './Notes.module.css'

/** Beleške trenera o klijentu. ended: posle saradnje mogu samo da se čitaju i brišu */
export default function Notes({ id, ended, onDeleted }) {
  const { data: notes, error, reload } = useLoad(() => getNotes(id), id)
  const [body, setBody] = useState('')
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)

  const save = async (event) => {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setProblem('')
    try {
      await addNote(id, body.trim())
      setBody('')
      await reload()
    } catch (failure) {
      setProblem(failure.message)
    }
    setBusy(false)
  }

  return (
    <section className={ended ? undefined : panel.card}>
      {!ended && <h2>Beleške trenera</h2>}
      <p className={styles.private}><Icon name="katanac-zlatni" />Vidiš ih samo ti, ne i klijent</p>
      {!ended && (
        <form onSubmit={save} className={styles.form}>
          <textarea aria-label="Nova beleška" placeholder="Napiši novu belešku..." rows={3} maxLength={5000} value={body} onChange={(event) => setBody(event.target.value)} />
          <button className="button button-purple" disabled={busy || !body.trim()}>{busy ? 'Sačekaj...' : 'Sačuvaj belešku'}</button>
        </form>
      )}
      <FormError>{problem || error}</FormError>
      {notes && !notes.length && <p className={styles.none}>{ended ? 'Nema beleški.' : 'Još nema beleški.'}</p>}
      <ul className={styles.list}>
        {(notes ?? []).map((note) => (
          <li key={note.id}>
            <small>{formatDate(dayOf(note.created_at))}</small>
            <p>{note.body}</p>
            <ConfirmButton
              className={styles.delete}
              question="Beleška se trajno briše."
              onConfirm={async () => { await deleteNote(id, note.id); await reload(); await onDeleted?.() }}
            >
              Obriši
            </ConfirmButton>
          </li>
        ))}
      </ul>
    </section>
  )
}
