import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'
import { usePhone } from '../usePhone.js'
import styles from './FeedbackForm.module.css'
import Icon from './Icon.jsx'

const TOPICS = [
  'Predlog za unapređenje',
  'Izmena postojećih funkcionalnosti',
  'Predlog nove funkcionalnosti',
  'Prijava problema',
  'Opšte mišljenje o sajtu',
  'Ostalo',
]

/**
 * Forma „Podeli svoje mišljenje“. Poruka stiže u admin deo i na email tima.
 * Na telefonu je skupljena i otvara se na dodir, ili linkom ka #podeli-misljenje.
 */
export default function FeedbackForm() {
  const { user } = useAuth()
  const [state, setState] = useState('idle') // idle | sending | sent
  const [error, setError] = useState('')
  const phone = usePhone()
  const { hash, key } = useLocation()
  const [open, setOpen] = useState(false)

  // key: isti link može da se klikne i drugi put
  useEffect(() => {
    if (hash === '#podeli-misljenje') setOpen(true)
  }, [hash, key])

  const submit = async (event) => {
    event.preventDefault()
    const form = Object.fromEntries(new FormData(event.currentTarget))
    setState('sending')
    setError('')
    try {
      await api('/feedback', { method: 'POST', body: { ...form, name: form.name.trim() || null } })
      setState('sent')
    } catch (problem) {
      setError(problem.message)
      setState('idle')
    }
  }

  if (state === 'sent') {
    return (
      <div id="podeli-misljenje" className={`${styles.form} ${styles.sent}`} role="status">
        <span className={styles.success}><Icon name="uspeh" size={30} /></span>
        <h2>Hvala na izdvojenom vremenu!</h2>
        <p>Tvoje mišljenje nam mnogo znači.</p>
        <button type="button" className={styles.again} onClick={() => setState('idle')}>
          Pošalji novi predlog
        </button>
      </div>
    )
  }

  return (
    // key: kada saznamo ko je prijavljen, polja se popune njegovim podacima
    <form id="podeli-misljenje" className={`${styles.form} ${phone && !open ? styles.closed : ''}`} onSubmit={submit} key={user?.id ?? 'gost'}>
      <div>
        <h2>
          {phone ? (
            <button type="button" className={styles.toggle} aria-expanded={open} onClick={() => setOpen(!open)}>
              Podeli svoje mišljenje
              <Icon name="strelica-ljubicasta" size={20} />
            </button>
          ) : 'Podeli svoje mišljenje'}
        </h2>
        <p className={styles.intro}>
          Imaš predlog, ideju za unapređenje ili želiš da vidiš neku novu funkcionalnost? Pošalji
          nam svoje mišljenje. Svaka sugestija nam pomaže da unapredimo platformu.
        </p>
      </div>
      <div className={styles.row}>
        <label>
          Ime (opciono)
          <input
            name="name"
            maxLength={80}
            autoComplete="given-name"
            placeholder="Tvoje ime"
            defaultValue={user?.first_name}
          />
        </label>
        <label>
          Email adresa
          <input
            name="email"
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            placeholder="ime@email.com"
            defaultValue={user?.email}
          />
        </label>
      </div>
      <label>
        Tema poruke
        <select name="topic" required defaultValue="">
          <option value="" disabled>Izaberi temu</option>
          {TOPICS.map((topic) => <option key={topic}>{topic}</option>)}
        </select>
      </label>
      <label>
        Poruka
        <textarea
          name="message"
          required
          maxLength={4000}
          placeholder="Napiši nam svoje mišljenje, predlog ili ideju..."
        />
      </label>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <div>
        <button className={`button button-coral ${styles.submit}`} disabled={state === 'sending'}>
          {state === 'sending' ? 'Šaljem...' : 'Pošalji predlog'}
        </button>
        <p className={styles.note}>
          <Icon name="katanac" size={14} />
          Tvoje podatke koristimo isključivo da bismo odgovorili na poruku i unapredili platformu.
        </p>
      </div>
    </form>
  )
}
