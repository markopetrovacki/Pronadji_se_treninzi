import { useState } from 'react'
import { Link } from 'react-router'
import { formatDate } from '../../format.js'
import { getStats } from '../../planApi.js'
import { getGoals, updateGoal } from '../../profileApi.js'
import { useLoad } from '../../useLoad.js'
import PlanSection from './PlanSection.jsx'
import TrainingGoalModal from './TrainingGoalModal.jsx'
import { GOAL_TYPES, isTrainingGoal, noteText, repeats, valueText } from './goalTypes.js'
import styles from './Goals.module.css'

/** „Moji ciljevi“: broj treninga, kontinuitet i rezultati na vežbama. */
export default function Goals({ version, id }) {
  const [open, setOpen] = useState(null) // null | {} za nov cilj | cilj koji se menja
  const [problem, setProblem] = useState('')
  const { data, error, reload } = useLoad(async () => {
    const goals = (await getGoals()).filter(isTrainingGoal)
    const streak = goals.some((goal) => goal.metric === 'weeks_in_row') ? (await getStats(1)).streak : null
    return { goals, record: streak?.record }
  }, version)

  const active = data?.goals.filter((goal) => goal.status === 'active').toReversed() ?? []
  const achieved = data?.goals.filter((goal) => goal.status === 'achieved') ?? []
  const finish = async (goal) => {
    setProblem('')
    try {
      await updateGoal(goal.id, { status: 'achieved' })
      await reload()
    } catch (failure) {
      setProblem(failure.message)
    }
  }

  return (
    <PlanSection
      id={id}
      white
      title="Moji ciljevi"
      text="Postavi ciljeve i prati koliko si im blizu."
      action={<button type="button" className="button button-purple" onClick={() => setOpen({})}>+ Novi cilj</button>}
    >
      <div className="container">
        {(error || problem) && <p className={styles.error} role="alert">{problem || error}</p>}
        <ul className={styles.goals}>
          {active.map((goal) => (
            <li key={goal.id} className={goal.reached ? styles.reached : undefined}>
              <div className={styles.top}>
                <span>{GOAL_TYPES[goal.metric].kicker}</span>
                <button type="button" aria-label={`Izmeni: ${goal.title}`} onClick={() => setOpen(goal)}>Izmeni</button>
              </div>
              <h3>{goal.title}</h3>
              <p>{valueText(goal)}<strong>{goal.progress_pct ?? 0} %</strong></p>
              <div className={styles.track} aria-hidden="true"><span style={{ width: `${goal.progress_pct ?? 0}%` }} /></div>
              <div className={styles.bottom}>
                <small>{noteText(goal, data.record)}</small>
                {goal.reached && (repeats(goal)
                  ? <span>Ostvareno</span>
                  : <button type="button" onClick={() => finish(goal)}>Označi kao ostvaren</button>)}
              </div>
            </li>
          ))}
          {data && (
            <li className={styles.add}>
              <button type="button" onClick={() => setOpen({})}>
                <span aria-hidden="true">+</span>
                <strong>{active.length ? 'Dodaj novi cilj' : 'Postavi prvi cilj'}</strong>
                <small>Npr. 3 treninga nedeljno ili 10 zgibova zaredom</small>
              </button>
            </li>
          )}
        </ul>
        {achieved.length > 0 && (
          <details className={styles.achieved}>
            <summary>Ostvareni ciljevi ({achieved.length})</summary>
            <ul>{achieved.map((goal) => <li key={goal.id}>{goal.title}<span>{goal.achieved_at && formatDate(goal.achieved_at)}</span></li>)}</ul>
          </details>
        )}
        <p className={styles.body}>Ciljnu masu i procenat masti postavljaš na <Link to="/moj-profil#cilj">svom profilu</Link>.</p>
      </div>
      {open && (
        <TrainingGoalModal
          goal={open.id ? open : null}
          onClose={() => setOpen(null)}
          onSaved={async () => { await reload(); setOpen(null) }}
        />
      )}
    </PlanSection>
  )
}
