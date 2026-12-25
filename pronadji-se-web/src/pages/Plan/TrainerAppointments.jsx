import { useState } from 'react'
import { hoursText, isUpcoming } from '../../appointments.js'
import ConfirmButton from '../../components/ConfirmButton.jsx'
import { FormError } from '../../components/form/fields.jsx'
import { dayOf, longDay } from '../../dates.js'
import { cancelMyAppointment, confirmMyAppointment, getMyAppointments } from '../../trainerApi.js'
import { useLoad } from '../../useLoad.js'
import styles from './TrainerAppointments.module.css'

const DAY = 86_400_000
const SHOWN = 3

/** Klijentovi zakazani termini sa trenerom, sa potvrdom i otkazivanjem. Bez termina se ne vidi ništa. */
export default function TrainerAppointments() {
  const { data, error, reload } = useLoad(() => getMyAppointments(Date.now(), Date.now() + 99 * DAY), 'termini')
  const [busy, setBusy] = useState(0)
  const [problem, setProblem] = useState('')
  const [all, setAll] = useState(false)
  const items = (data ?? []).filter(isUpcoming)
  if (!items.length) return error ? <div className="container"><FormError>{error}</FormError></div> : null

  // Prvo oni koji čekaju potvrdu; inače redom po vremenu, kako stižu sa backenda
  const sorted = items.toSorted((a, b) => (b.status === 'pending') - (a.status === 'pending'))
  const confirm = async (id) => {
    setBusy(id)
    setProblem('')
    try {
      await confirmMyAppointment(id)
      await reload()
    } catch (failure) {
      setProblem(failure.message)
      await reload()
    }
    setBusy(0)
  }

  return (
    <section className={`container ${styles.box}`}>
      <h2>Termini sa trenerom</h2>
      <FormError>{problem}</FormError>
      <ul>
        {(all ? sorted : sorted.slice(0, SHOWN)).map((item) => (
          <li key={item.id}>
            <div>
              <strong>{longDay(dayOf(item.starts_at))}, {hoursText(item)}</strong>
              <p>{[item.other_name, item.location, item.focus].filter(Boolean).join(' · ')}</p>
            </div>
            {item.status === 'pending'
              ? <button type="button" className="button button-green" disabled={busy === item.id} onClick={() => confirm(item.id)}>Potvrdi</button>
              : <span>Potvrđen</span>}
            <ConfirmButton question="Trener dobija obaveštenje." confirm="Otkaži termin" onConfirm={async () => { await cancelMyAppointment(item.id); await reload() }}>
              Otkaži
            </ConfirmButton>
          </li>
        ))}
      </ul>
      {!all && items.length > SHOWN && <button type="button" className={styles.more} onClick={() => setAll(true)}>Prikaži sve ({items.length})</button>}
    </section>
  )
}
