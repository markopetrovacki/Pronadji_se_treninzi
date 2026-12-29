import { Link } from 'react-router'
import { PLACES } from '../../body.js'
import Icon from '../../components/Icon.jsx'
import { DAY_SHORT, addDays, mondayOf, planWeek, today, weekTitle } from '../../dates.js'
import { formatDate } from '../../format.js'
import { count, isDone } from '../../training.js'
import { inWeek, sumUp } from './ownTraining.js'
import styles from './Training.module.css'

const MARKS = {
  done: ['znak-zavrsen', 'Završen'],
  planned: ['predstoji', 'Predstoji'],
  missed: ['znak-propusten', 'Propušten'],
  rest: ['mesec', 'Odmor'],
}
const markOf = (workout) =>
  !workout ? 'rest' : isDone(workout) ? 'done' : workout.status === 'missed' ? 'missed' : 'planned'
const trainings = (number) => count(number, 'trening', 'treninga', 'treninga').replace(/^\d+ /, '')

/** „Moj plan treninga“: šta je u planu ove nedelje i koliko je urađeno. */
export default function PlanWeek({ data, workouts }) {
  const now = today()
  const monday = mondayOf(now)
  const week = inWeek(workouts, monday)
  const plan = data.plans.find((item) => item.status === 'active')
  const total = sumUp(week)

  if (!plan && !workouts.length) {
    return (
      <div className={styles.empty}>
        <h3>Još nemaš plan treninga</h3>
        <p>Uzmi gotov plan ili složi svoj. Ovde ćeš videti treninge za svaki dan u nedelji.</p>
        <div>
          <Link to="/moj-plan/kalendar" className="button button-coral">Napravi plan</Link>
          <Link to="/moj-plan" className="button button-outline">Kako to funkcioniše</Link>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className={styles.plan}>
        <div className={styles.about}>
          <p className={styles.kicker}>{plan ? 'Trenutni plan' : 'Ova nedelja'}</p>
          <h3>{plan?.name ?? 'Treninzi van plana'}</h3>
          <p>{[plan && planWeek(plan), weekTitle(monday)].filter(Boolean).join(' · ')}</p>
          {plan && data.collaboration && <small>Plan uređuješ zajedno sa trenerom: {data.collaboration.trainer_name}</small>}
        </div>
        <dl className={styles.numbers}>
          <div><dt>U planu</dt><dd><strong>{total.planned}</strong> {trainings(total.planned)}</dd></div>
          <div className={styles.done}><dt>Završeno</dt><dd><strong>{total.done}</strong> {trainings(total.done)}</dd></div>
          <div className={styles.planned}><dt>Preostalo</dt><dd><strong>{total.left}</strong> {trainings(total.left)}</dd></div>
          <div className={styles.missed}><dt>Propušteno</dt><dd><strong>{total.missed}</strong> {trainings(total.missed)}</dd></div>
        </dl>
        <div className={styles.realized}>
          <p>Realizacija plana <strong>{total.percent} %</strong></p>
          <div className={styles.track}><span style={{ width: `${total.percent}%` }} /></div>
          <small>{total.done} od {total.planned} planiranih treninga</small>
        </div>
      </div>

      <div className={styles.legend}>
        <h3>Pregled po danima</h3>
        {Object.keys(MARKS).map((mark) => <Mark key={mark} mark={mark} />)}
      </div>
      <ol className={styles.days}>
        {DAY_SHORT.map((name, index) => {
          const day = addDays(monday, index)
          return <Day key={day} name={name} day={day} isToday={day === now} workouts={week.filter((item) => item.scheduled_on === day)} />
        })}
      </ol>
    </>
  )
}

function Mark({ mark }) {
  const [icon, label] = MARKS[mark]
  return <span className={`${styles.mark} ${styles[mark]}`}><Icon name={icon} size={12} />{label}</span>
}

function Day({ name, day, isToday, workouts }) {
  // Prvo ono što tek treba uraditi, pa ostalo
  const [workout] = workouts.toSorted((a, b) => (markOf(b) === 'planned') - (markOf(a) === 'planned'))
  const mark = markOf(workout)
  return (
    <li className={isToday ? styles.today : undefined}>
      <Link to={workout && workouts.length === 1 ? `/moj-plan/trening/${workout.id}` : `/moj-plan/kalendar?dan=${day}`}>
        <span className={styles.date}><b>{name}</b> {formatDate(day, { year: false })}{isToday && <i>Danas</i>}</span>
        <Mark mark={mark} />
        <span className={`${styles.name} ${mark === 'missed' ? styles.faded : ''}`}>
          <strong>{workout?.name ?? 'Odmor'}</strong>
          <small>
            {workout
              ? [workout.duration_min && `${workout.duration_min} min`, PLACES[workout.place]?.toLowerCase()].filter(Boolean).join(' · ')
              : 'Oporavak i šetnja'}
          </small>
        </span>
        <span className={`${styles.note} ${mark === 'done' ? styles.doneNote : ''}`}>
          {noteOf(workout, mark)}
          {workouts.length > 1 && <em>i još {count(workouts.length - 1, 'trening', 'treninga', 'treninga')}</em>}
        </span>
      </Link>
    </li>
  )
}

function noteOf(workout, mark) {
  if (mark === 'rest') return 'Dan za oporavak'
  const sets = count(workout.sets_planned, 'serija', 'serije', 'serija')
  if (mark === 'done') return `Urađeno ${workout.sets_done} od ${sets}`
  if (mark === 'missed') return 'Možeš da ga premestiš na drugi dan'
  if (workout.status === 'in_progress') return `U toku: ${workout.sets_done} od ${sets}`
  return workout.scheduled_time ? `Planirano u ${workout.scheduled_time.slice(0, 5)}` : `U planu: ${sets}`
}
