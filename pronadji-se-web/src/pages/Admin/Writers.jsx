import { useState } from 'react'
import { findUsers, getWriters, setWritingRight } from '../../adminApi.js'
import ConfirmButton from '../../components/ConfirmButton.jsx'
import { SearchField } from '../../components/filters.jsx'
import { FormError } from '../../components/form/fields.jsx'
import { fullName } from '../../trainers.js'
import { useLoad } from '../../useLoad.js'
import Loading from '../Profile/Loading.jsx'
import panel from '../TrainerPanel/Panel.module.css'
import { Page } from './AdminPanel.jsx'
import styles from './Admin.module.css'

/** Ko sme da piše blog. Autor uređuje samo svoje objave i ne vidi ostatak admin dela. */
export default function Writers() {
  const [search, setSearch] = useState('')
  const [problem, setProblem] = useState('')
  const writers = useLoad(getWriters, 'autori')
  const found = useLoad(() => (search ? findUsers(search) : []), search)
  if (!writers.data) return <Loading error={writers.error} onRetry={writers.reload} />

  const change = async (user, allowed) => {
    setProblem('')
    await setWritingRight(user.id, allowed)
    await Promise.all([writers.reload(), found.reload()])
  }
  const allow = (user) => change(user, true).catch((error) => setProblem(error.message))

  return (
    <Page title="Autori objava" text="Autor sam piše i objavljuje svoje objave. Tuđe objave i ostatak admin dela ne vidi.">
      <div className={styles.writers}>
        <section className={panel.card}>
          <h2>Dodaj autora</h2>
          <SearchField label="Pronađi korisnika" placeholder="Ime ili email..." value={search} onChange={setSearch} />
          <FormError>{problem || found.error}</FormError>
          <ul className={styles.people}>
            {(found.data ?? []).map((user) => (
              <li key={user.id}>
                <Person user={user} />
                {user.is_staff ? <small>Administrator već piše</small>
                  : user.can_write_posts ? <small>Već je autor</small>
                    : <button type="button" className="button button-outline button-small" onClick={() => allow(user)}>Dozvoli pisanje</button>}
              </li>
            ))}
          </ul>
          {search && found.data?.length === 0 && <p className={styles.muted}>Nema korisnika sa tim imenom ili emailom.</p>}
        </section>
        <section className={panel.card}>
          <h2>Trenutni autori</h2>
          {!writers.data.length && <p className={styles.muted}>Zasad objave pišu samo administratori.</p>}
          <ul className={styles.people}>
            {writers.data.map((user) => (
              <li key={user.id}>
                <Person user={user} />
                <ConfirmButton question="Oduzeti pravo pisanja?" confirm="Oduzmi" onConfirm={() => change(user, false)}>Oduzmi pravo</ConfirmButton>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Page>
  )
}

const Person = ({ user }) => <p><strong>{fullName(user)}</strong><span>{user.email}</span></p>
