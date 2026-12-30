import { useState } from 'react'
import { Link } from 'react-router'
import { hoursText } from '../../appointments.js'
import { PLACES } from '../../body.js'
import ConfirmButton from '../../components/ConfirmButton.jsx'
import { longDay, shortDay, today } from '../../dates.js'
import { acceptWorkout, ownPlan, rejectWorkout } from '../../planApi.js'
import { cancelMyAppointment, confirmMyAppointment } from '../../trainerApi.js'
import { STATUSES, describe, duration, exerciseCount, planText } from '../../training.js'
import { useLoad } from '../../useLoad.js'
import { useLogPage } from '../Workout/logPage.js'
import styles from './DayPanel.module.css'

/** Treninzi i termini izabranog dana i nekoliko sledećih. client: vidi Calendar.jsx */
export default function DayPanel({ day, workouts, appointments, next, client, canMove, onAdd, onMove, onChanged }) {
  const now = today()
  const ownLog = useLogPage()
  const logPage = client ? (workout) => `${client.page}/trening/${workout.id}` : ownLog
  return (
    <div className={styles.panel}>
      <div className={styles.date}>
        <h3>{longDay(day)}</h3>
        {day === now && <span>Danas</span>}
      </div>
      {workouts.map((workout) => (workout.appointment ? (
        <DayAppointment key={workout.id} card={workout} answers={!client} onChanged={onChanged} />
      ) : (
        // key: posle svake izmene statusa ponovo se učitavaju i vežbe
        <DayWorkout
          key={`${workout.id}-${workout.status}-${workout.sets_planned}`}
          card={workout}
          appointment={appointments.find((item) => item.workout_id === workout.id && item.status !== 'cancelled')}
          client={client}
          movable={canMove(workout)}
          page={logPage(workout)}
          onMove={() => onMove(workout)}
          onChanged={onChanged}
        />
      )))}
      {!workouts.length && (
        <div className={styles.rest}>
          <h4>{day < now ? 'Nije bilo treninga' : 'Odmor i oporavak'}</h4>
          <p>{day < now ? 'Za ovaj dan ništa nije upisano.' : 'Lagana šetnja ili istezanje su dovoljni.'}</p>
        </div>
      )}
      {(!client || day >= now) && (
        <button type="button" className={`button button-purple ${styles.add}`} onClick={onAdd}>
          + {client ? 'Predloži' : 'Dodaj'} trening za ovaj dan
        </button>
      )}

      {next.length > 0 && (
        <>
          <h3 className={styles.nextTitle}>Sledeće</h3>
          <ul className={styles.next}>
            {next.slice(0, 2).map((workout) => (
              <li key={workout.id}>
                {workout.appointment ? (
                  <div>
                    <small>{shortDay(workout.scheduled_on)}</small>
                    <strong>{workout.name}</strong>
                    <span>{[hoursText(workout.appointment), workout.appointment.location].filter(Boolean).join(' · ')}</span>
                  </div>
                ) : (
                  <Link to={logPage(workout)}>
                    <small>{shortDay(workout.scheduled_on)}</small>
                    <strong>{workout.name}</strong>
                    <span>{describe(workout).slice(1).join(' · ') || describe(workout)[0]}</span>
                  </Link>
                )}
                {canMove(workout) && (
                  <button type="button" className="button button-outline button-small" aria-label={`Premesti: ${workout.name}`} onClick={() => onMove(workout)}>
                    Premesti
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

/** Klijentov odgovor na predlog trenera */
function Answer({ yes, no, confirm, onChanged }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const accept = async () => {
    setBusy(true)
    setError('')
    try {
      await yes()
      await onChanged()
    } catch (problem) {
      setError(problem.message)
      setBusy(false)
    }
  }
  return (
    <>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <div className={styles.actions}>
        <button type="button" className="button button-green" disabled={busy} onClick={accept}>Prihvati</button>
        <ConfirmButton question="Trener dobija obaveštenje." confirm={confirm} onConfirm={async () => { await no(); await onChanged() }}>Odbij</ConfirmButton>
      </div>
    </>
  )
}

/** Termin sa trenerom uz koji nema upisanog treninga */
function DayAppointment({ card, answers, onChanged }) {
  const { appointment } = card
  const tags = [hoursText(appointment), appointment.location].filter(Boolean)
  return (
    <article className={`${styles.workout} ${styles[card.status]}`}>
      <div className={styles.title}>
        <h4>{card.name}</h4>
        <span>{{ pending: 'Čeka potvrdu', confirmed: 'Potvrđen', done: 'Održan' }[appointment.status]}</span>
      </div>
      <ul className={styles.tags}>{tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
      {appointment.focus && <p>Fokus: {appointment.focus}</p>}
      {answers && appointment.status === 'pending' && new Date(appointment.starts_at) > new Date() && (
        <Answer
          yes={() => confirmMyAppointment(appointment.id)}
          no={() => cancelMyAppointment(appointment.id)}
          confirm="Odbij termin"
          onChanged={onChanged}
        />
      )}
    </article>
  )
}

function DayWorkout({ card, appointment, client, movable, page, onMove, onChanged }) {
  const calls = client?.calls ?? ownPlan
  const { data } = useLoad(() => calls.getWorkout(card.id), card.id)
  const later = card.scheduled_on > today()
  const proposed = card.status === 'proposed'
  const tags = [
    describe({ type: card.type }).concat(card.place ? PLACES[card.place].toLowerCase() : []).join(' · '),
    card.scheduled_time?.slice(0, 5),
    card.duration_min && duration(card.duration_min),
    data && exerciseCount(data.exercises.length),
  ].filter(Boolean)

  return (
    <article className={`${styles.workout} ${styles[card.status]}`}>
      <div className={styles.title}>
        <h4>{card.name}</h4>
        <span>{STATUSES[card.status]}</span>
      </div>
      <ul className={styles.tags}>{tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
      {appointment && (
        <p>{client ? 'Termin sa tobom' : `Termin: ${appointment.other_name}`} · {[hoursText(appointment), appointment.location].filter(Boolean).join(' · ')}</p>
      )}
      {!client && proposed && <p>Trener ti predlaže ovaj trening. Kad ga prihvatiš, postaje deo tvog plana.</p>}
      {client && proposed && <p>Čeka da ga klijent prihvati.</p>}
      {data && (
        <ul className={styles.exercises}>
          {data.exercises.map((item) => (
            <li key={item.id}>
              {item.exercise.name}
              <span>{planText(item.exercise.measure, item.sets, 'planned_')}</span>
            </li>
          ))}
        </ul>
      )}
      {client ? (
        <div className={styles.actions}>
          <Link to={page} className={`button ${styles.open}`}>{client.canEdit(card) ? 'Izmeni vežbe' : 'Pogledaj vežbe'}</Link>
          {movable && <button type="button" className="button button-outline" onClick={onMove}>Premesti</button>}
          {movable && (
            <ConfirmButton question="Trening se briše iz klijentovog kalendara." onConfirm={async () => { await calls.deleteWorkout(card.id); await onChanged() }}>Obriši</ConfirmButton>
          )}
        </div>
      ) : proposed ? (
        <Answer yes={() => acceptWorkout(card.id)} no={() => rejectWorkout(card.id)} confirm={appointment ? 'Odbij termin i trening' : 'Odbij trening'} onChanged={onChanged} />
      ) : (
        <div className={styles.actions}>
          <Link to={page} className={`button ${styles.open}`}>
            {later ? 'Pogledaj trening' : card.status === 'missed' ? 'Upiši naknadno' : 'Otvori evidenciju'}
          </Link>
          {movable && <Link to={`/moj-plan/trening/${card.id}/izmena`} className="button button-outline">Izmeni</Link>}
          {movable && !appointment && <button type="button" className="button button-outline" onClick={onMove}>Premesti</button>}
        </div>
      )}
    </article>
  )
}
