import { addDays, longDay, mondayOf, today } from '../../dates.js'
import { getWorkouts } from '../../planApi.js'
import { isDone } from '../../training.js'
import { useLoad } from '../../useLoad.js'
import WeekStrip from './WeekStrip.jsx'
import { Log } from './Workout.jsx'
import styles from './Workout.module.css'

/**
 * „Evidencija treninga“ na stranici Moj plan treninga: nedelja, pa upis za izabrani dan.
 * trainingId: koji trening je otvoren, kada ih u danu ima više
 */
export default function DayLog({ day, trainingId, version, onPick, onAdd, onChanged }) {
  const monday = mondayOf(day)
  const { data: week, error } = useLoad(() => getWorkouts(monday, addDays(monday, 6)), `${monday}-${version}`)
  const workouts = week?.filter((item) => item.scheduled_on === day) ?? []
  // Bez izbora se otvara ono što tek treba uraditi
  const current = workouts.find((item) => item.id === trainingId) ?? workouts.find((item) => !isDone(item)) ?? workouts[0]

  return (
    <div className={`container ${styles.card}`}>
      <WeekStrip day={day} current={current?.id} workouts={week ?? []} onPick={onPick} />
      {error && <p className={styles.error} role="alert">{error}</p>}
      {workouts.length > 1 && (
        <div className={styles.choice} role="group" aria-label="Treninzi tog dana">
          {workouts.map((item) => (
            <button key={item.id} type="button" aria-pressed={item === current} onClick={() => onPick(day, item.id)}>{item.name}</button>
          ))}
        </div>
      )}
      {current && (
        <Log
          key={current.id}
          id={current.id}
          version={version}
          onChanged={onChanged}
          onMoved={(saved) => { onPick(saved.scheduled_on, saved.id); onChanged() }}
          onRemoved={onChanged}
        />
      )}
      {week && !current && (
        <div className={styles.empty}>
          <p className={styles.date}>{longDay(day)}</p>
          <h3>{day < today() ? 'Nije bilo treninga' : 'Odmor i oporavak'}</h3>
          <p>{day < today() ? 'Za ovaj dan ništa nije upisano.' : 'Za ovaj dan nema treninga. Lagana šetnja ili istezanje su dovoljni.'}</p>
          <button type="button" className="button button-outline" onClick={onAdd}>+ Dodaj trening za ovaj dan</button>
        </div>
      )}
    </div>
  )
}
