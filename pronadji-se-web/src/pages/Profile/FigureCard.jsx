import { activeGoal, bmiFrom, latestOf } from '../../body.js'
import { formatDate, formatNumber } from '../../format.js'
import { updateGoal } from '../../profileApi.js'
import BodyFigure from './BodyFigure.jsx'
import styles from './FigureCard.module.css'

const kg = (value) => `${formatNumber(value)} kg`
const fatText = (value) => (value === null ? null : `${formatNumber(value)} % masti`)

/** „Tvoja figura“: kako izgledaš sada i kuda ideš. */
export default function FigureCard({ data, onFigure, onMeasure, onGoal, onChanged }) {
  const { profile, measurements, goals } = data
  const height = profile.height_cm
  const weight = latestOf(measurements, 'weight_kg')?.value ?? null

  if (!height || !weight) return <Waiting figure={profile.figure} onMeasure={onMeasure} />

  const fat = latestOf(measurements, 'body_fat_pct')?.value ?? null
  const goal = activeGoal(goals, 'weight_kg')
  const fatGoal = activeGoal(goals, 'body_fat_pct')
  const target = goal && {
    weight: goal.target_value,
    fat: fatGoal?.target_value ?? null,
    // Bez cilja za masti zadržavamo sadašnji procenat, da se figure porede pošteno
    bmi: bmiFrom(goal.target_value, height),
  }

  return (
    <div className={styles.card}>
      <div className={styles.head}>
        <div>
          <h3>Tvoja figura</h3>
          <p>Kako izgledaš sada i kuda ideš</p>
        </div>
        <FigureToggle value={profile.figure} onChange={onFigure} />
      </div>

      <div className={styles.body}>
        <div className={styles.stage}>
          <Person label={`Sada · ${kg(weight)}`} fat={fatText(fat)}>
            <BodyFigure figure={profile.figure} bmi={bmiFrom(weight, height)} fat={fat} />
          </Person>
          {target && (
            <>
              <span className={styles.arrow} aria-hidden="true">→</span>
              <Person label={`Cilj · ${kg(target.weight)}`} fat={fatText(target.fat)} outline>
                <BodyFigure figure={profile.figure} bmi={target.bmi} fat={target.fat ?? fat} outline />
              </Person>
            </>
          )}
        </div>

        <div className={styles.side}>
          <Stat title="Sada" value={`${formatNumber(weight, 1)} kg`} text={fatText(fat)} />
          {target ? (
            <>
              <Stat title="Cilj" value={kg(target.weight)} text={fatText(target.fat)} dashed />
              <Progress goal={goal} onChanged={onChanged} />
              <button type="button" className={styles.edit} onClick={onGoal}>Izmeni cilj</button>
            </>
          ) : (
            <div className={styles.noGoal}>
              <p>Postavi ciljnu masu i ovde ćeš videti put do nje.</p>
              <button type="button" className="button button-coral" onClick={onGoal}>
                Postavi cilj
              </button>
            </div>
          )}
          <p className={styles.note}>
            Vizuelni prikaz služi samo kao ilustracija onoga što je ostvarivo, a ne da te
            opterećuje.
          </p>
        </div>
      </div>
      {(goal?.warning || fatGoal?.warning) && (
        <p className={styles.warning}>{goal?.warning ?? fatGoal.warning}</p>
      )}
    </div>
  )
}

function Person({ label, fat, outline, children }) {
  return (
    <figure className={styles.person}>
      {children}
      <figcaption>
        <strong className={outline ? styles.outline : undefined}>{label}</strong>
        {fat && <small>{fat}</small>}
      </figcaption>
    </figure>
  )
}

function Stat({ title, value, text, dashed }) {
  return (
    <div className={`${styles.stat} ${dashed ? styles.dashed : ''}`}>
      <small>{title}</small>
      <strong>{value}</strong>
      {text && <span>{text}</span>}
    </div>
  )
}

function Progress({ goal, onChanged }) {
  const finish = async () => {
    try {
      await updateGoal(goal.id, { status: 'achieved' })
      await onChanged()
    } catch (error) {
      alert(error.message)
    }
  }
  const percent = goal.progress_pct ?? 0
  return (
    <div className={styles.progress}>
      <p>{goal.reached ? 'Cilj je dostignut!' : `Put do cilja · ${percent} %`}</p>
      <div className={styles.track}><div style={{ width: `${percent}%` }} /></div>
      {goal.reached ? (
        <button type="button" className={styles.edit} onClick={finish}>Označi kao ostvaren</button>
      ) : (
        goal.due_on && <small>Do {formatDate(goal.due_on)}</small>
      )}
    </div>
  )
}

function FigureToggle({ value, onChange }) {
  return (
    <div className={styles.toggle} role="group" aria-label="Figura na profilu">
      {[['male', 'Muško'], ['female', 'Žensko']].map(([figure, label]) => (
        <button
          key={figure}
          type="button"
          aria-pressed={value === figure}
          onClick={() => value !== figure && onChange(figure)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

function Waiting({ figure, onMeasure }) {
  return (
    <div className={styles.card}>
      <div className={styles.head}><h3>Tvoja figura</h3></div>
      <div className={styles.waiting}>
        <BodyFigure figure={figure} outline />
        <div>
          <h4>Tvoja figura čeka merenja</h4>
          <p>
            Kada uneseš visinu i telesnu masu, ovde vidiš svoje trenutno stanje i put do cilja.
          </p>
          <button type="button" className="button button-coral" onClick={onMeasure}>
            Unesi merenja
          </button>
          <small>Prikaz je samo ilustracija onoga što je ostvarivo.</small>
        </div>
      </div>
    </div>
  )
}
