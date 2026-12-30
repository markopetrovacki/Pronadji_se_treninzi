import { useState } from 'react'
import { closeAccount, findUsers, getClosedUsers, reopenAccount } from '../../adminApi.js'
import ConfirmButton from '../../components/ConfirmButton.jsx'
import { SearchField } from '../../components/filters.jsx'
import { FormError, SubmitButton, TextArea } from '../../components/form/fields.jsx'
import { useSubmit } from '../../components/form/useSubmit.js'
import { collect, required } from '../../components/form/validate.js'
import Modal from '../../components/Modal.jsx'
import { fullName } from '../../trainers.js'
import { useLoad } from '../../useLoad.js'
import Loading from '../Profile/Loading.jsx'
import form from '../Profile/MeasurementModal.module.css'
import panel from '../TrainerPanel/Panel.module.css'
import { Page } from './AdminPanel.jsx'
import styles from './Admin.module.css'

/** Zatvaranje naloga koji krši pravila. Ništa se ne briše, pa nalog može ponovo da se otvori. */
export default function Users() {
  const [search, setSearch] = useState('')
  const [closing, setClosing] = useState(null)
  const closed = useLoad(getClosedUsers, 'zatvoreni')
  const found = useLoad(() => (search ? findUsers(search) : []), search)
  if (!closed.data) return <Loading error={closed.error} onRetry={closed.reload} />
  const refresh = () => Promise.all([closed.reload(), found.reload()])

  return (
    <Page title="Korisnici" text="Nalog koji krši pravila možeš da zatvoriš. Osoba je odmah odjavljena i razlog joj stiže na email.">
      <div className={styles.writers}>
        <section className={panel.card}>
          <h2>Pronađi nalog</h2>
          <SearchField label="Pronađi korisnika" placeholder="Ime ili email..." value={search} onChange={setSearch} />
          <FormError>{found.error}</FormError>
          <ul className={styles.people}>
            {(found.data ?? []).map((user) => (
              <li key={user.id}>
                <Person user={user} />
                {user.is_staff ? <small>Administrator</small>
                  : !user.is_active ? <small>Zatvoren</small>
                    : <button type="button" className="button button-outline button-small" onClick={() => setClosing(user)}>Zatvori nalog</button>}
              </li>
            ))}
          </ul>
          {search && found.data?.length === 0 && <p className={styles.muted}>Nema korisnika sa tim imenom ili emailom.</p>}
        </section>
        <section className={panel.card}>
          <h2>Zatvoreni nalozi</h2>
          {!closed.data.length && <p className={styles.muted}>Nema zatvorenih naloga.</p>}
          <ul className={styles.people}>
            {closed.data.map((user) => (
              <li key={user.id}>
                <Person user={user} />
                <ConfirmButton question="Ponovo otvoriti nalog?" confirm="Otvori" onConfirm={async () => { await reopenAccount(user.id); await refresh() }}>Otvori ponovo</ConfirmButton>
              </li>
            ))}
          </ul>
        </section>
      </div>
      {closing && <CloseModal user={closing} onClose={() => setClosing(null)} onDone={async () => { await refresh(); setClosing(null) }} />}
    </Page>
  )
}

function CloseModal({ user, onClose, onDone }) {
  const { formProps, errors, error, sending } = useSubmit(
    (data) => collect({ reason: required(data.get('reason'), 'Upiši razlog, jer ga šaljemo korisniku.') }),
    async (data) => {
      await closeAccount(user.id, data.get('reason').trim())
      await onDone()
    },
  )
  return (
    <Modal title="Zatvori nalog" text={`${fullName(user)}, ${user.email}`} onClose={onClose}>
      <form {...formProps} className={form.form}>
        <TextArea label="Razlog" name="reason" rows={4} maxLength={1000} placeholder="Šta je prekršeno?" help="Ovaj tekst stiže korisniku na email." error={errors.reason} />
        <FormError>{error}</FormError>
        <div className={form.actions}>
          <button type="button" className={form.cancel} onClick={onClose}>Otkaži</button>
          <SubmitButton sending={sending} wide={false}>Zatvori nalog</SubmitButton>
        </div>
      </form>
    </Modal>
  )
}

const Person = ({ user }) => <p><strong>{fullName(user)}</strong><span>{user.email}</span></p>
