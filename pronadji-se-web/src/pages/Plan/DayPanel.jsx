import { Link } from 'react-router'
import { PLACES } from '../../body.js'
import { longDay, shortDay, today } from '../../dates.js'
import { getWorkout } from '../../planApi.js'
import { STATUSES, describe, duration, exerciseCount, planText } from '../../training.js'
import { useLoad } from '../../useLoad.js'
import { useLogPage } from '../Workout/logPage.js'
import styles from './DayPanel.module.css'

/** Treninzi izabranog dana i nekoliko sledećih. */
export default function DayPanel({ day, workouts, next, onAdd, onMove }) {
  const now = today()
  const logPage = useLogPage()
  return (
    <div className={styles.panel}>
      <div className={styles.date}>
        <h3>{longDay(day)}</h3>
        {day === now && <span>Danas</span>}
      </div>
      {workouts.map((workout) => (
        // key: posle svake izmene statusa ponovo se učitavaju i vežbe
        <DayWorkout key={`${workout.id}-${workout.status}-${workout.sets_planned}`} card={workout} onMove={() => onMove(workout)} />
      ))}
      {!workouts.length && (
        <div className={styles.rest}>
          <h4>{day < now ? 'Nije bilo treninga' : 'Odmor i oporavak'}</h4>
          <p>{day < now ? 'Za ovaj dan ništa nije upisano.' : 'Lagana šetnja ili istezanje su dovoljni.'}</p>
        </div>
      )}
      <button type="button" className={`button button-purple ${styles.add}`} onClick={onAdd}>
        + Dodaj trening za ovaj dan
      </button>

      {next.length > 0 && (
        <>
          <h3 className={styles.nextTitle}>Sledeće</h3>
          <ul className={styles.next}>
            {next.slice(0, 2).map((workout) => (
              <li key={workout.id}>
                <Link to={logPage(workout)}>
                  <small>{shortDay(workout.scheduled_on)}</small>
                  <strong>{workout.name}</strong>
                  <span>{describe(workout).slice(1).join(' · ') || describe(workout)[0]}</span>
                </Link>
                <button type="button" className="button button-outline button-small" aria-label={`Premesti: ${workout.name}`} onClick={() => onMove(workout)}>
                  Premesti
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

function DayWorkout({ card, onMove }) {
  const { data } = useLoad(() => getWorkout(card.id), card.id)
  const later = card.scheduled_on > today()
  const editable = ['planned', 'missed'].includes(card.status)
  const logPage = useLogPage()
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
      <div className={styles.actions}>
        <Link to={logPage(card)} className={`button ${styles.open}`}>
          {later ? 'Pogledaj trening' : card.status === 'missed' ? 'Upiši naknadno' : 'Otvori evidenciju'}
        </Link>
        {editable && <Link to={`/moj-plan/trening/${card.id}/izmena`} className="button button-outline">Izmeni</Link>}
        {editable && <button type="button" className="button button-outline" onClick={onMove}>Premesti</button>}
      </div>
    </article>
  )
}
