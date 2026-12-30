import { useState } from 'react'
import { Link } from 'react-router'
import { hoursText, isUpcoming } from '../../appointments.js'
import ConfirmButton from '../../components/ConfirmButton.jsx'
import { FormError } from '../../components/form/fields.jsx'
import { addDays, dayOf, longDay, today } from '../../dates.js'
import { acceptWorkout, getWorkouts, rejectWorkout } from '../../planApi.js'
import { cancelMyAppointment, confirmMyAppointment, getMyAppointments } from '../../trainerApi.js'
import { describe } from '../../training.js'
import { useLoad } from '../../useLoad.js'
import styles from './TrainerAppointments.module.css'

const DAYS = 99
const DAY = 86_400_000
const SHOWN = 3

/** Zakazani termini i treninzi koje je trener predložio, zajedno, po vremenu. */
async function load() {
  const now = today()
  const [appointments, workouts] = await Promise.all([
    getMyAppointments(Date.now(), Date.now() + DAYS * DAY),
    getWorkouts(now, addDays(now, DAYS), { proposed: true }),
  ])
  const upcoming = appointments.filter(isUpcoming)
  const linked = new Set(upcoming.map((item) => item.workout_id))
  return [
    ...upcoming.map((item) => ({
      key: `t${item.id}`,
      day: dayOf(item.starts_at),
      when: hoursText(item),
      title: item.workout_name,
      text: [item.other_name, item.location, item.focus],
      waiting: item.status === 'pending',
      yes: () => confirmMyAppointment(item.id),
      no: () => cancelMyAppointment(item.id),
      cancel: 'Otkaži termin',
    })),
    ...workouts.filter((item) => item.status === 'proposed' && !linked.has(item.id)).map((item) => ({
      key: `w${item.id}`,
      day: item.scheduled_on,
      when: item.scheduled_time?.slice(0, 5),
      title: item.name,
      text: ['Predlog trenera', ...describe({ ...item, scheduled_time: null })],
      waiting: true,
      yes: () => acceptWorkout(item.id),
      no: () => rejectWorkout(item.id),
      cancel: 'Odbij trening',
    })),
  ]
}

/** Šta trener zakazuje i predlaže klijentu. Bez toga se ne vidi ništa. onChanged: osvežava kalendar */
export default function TrainerAppointments({ version, onChanged }) {
  const { data, error, reload } = useLoad(load, `termini-${version}`)
  const [busy, setBusy] = useState('')
  const [problem, setProblem] = useState('')
  const [all, setAll] = useState(false)
  if (!data?.length) return error ? <div className="container"><FormError>{error}</FormError></div> : null

  // Prvo oni koji čekaju odgovor, a među njima redom po vremenu
  const sorted = data.toSorted((a, b) => b.waiting - a.waiting
    || `${a.day}${a.when ?? ''}`.localeCompare(`${b.day}${b.when ?? ''}`))
  const answer = async (item) => {
    setBusy(item.key)
    setProblem('')
    try {
      await item.yes()
    } catch (failure) {
      setProblem(failure.message)
    }
    await Promise.all([reload(), onChanged()])
    setBusy('')
  }

  return (
    <section className={`container ${styles.box}`}>
      <h2>Termini i treninzi od trenera</h2>
      <p className={styles.explain}>Kad potvrdiš, trening ulazi u tvoj kalendar i među sledeće treninge.</p>
      <FormError>{problem}</FormError>
      <ul>
        {(all ? sorted : sorted.slice(0, SHOWN)).map((item) => (
          <li key={item.key}>
            <div>
              <strong>{[longDay(item.day), item.when].filter(Boolean).join(', ')}</strong>
              {item.title && <p className={styles.training}>Trening: <Link to={`/moj-plan/kalendar?dan=${item.day}#kalendar`}>{item.title}</Link></p>}
              <p>{item.text.filter(Boolean).join(' · ')}</p>
            </div>
            {item.waiting
              ? <button type="button" className="button button-green" disabled={busy === item.key} onClick={() => answer(item)}>Potvrdi</button>
              : <span>Potvrđen</span>}
            <ConfirmButton question="Trener dobija obaveštenje." confirm={item.cancel} onConfirm={async () => { await item.no(); await Promise.all([reload(), onChanged()]) }}>
              {item.waiting ? 'Odbij' : 'Otkaži'}
            </ConfirmButton>
          </li>
        ))}
      </ul>
      {!all && sorted.length > SHOWN && <button type="button" className={styles.more} onClick={() => setAll(true)}>Prikaži sve ({sorted.length})</button>}
    </section>
  )
}
