import { activeGoal, bmiFrom, latestOf } from '../../body.js'
import { formatDate, formatNumber } from '../../format.js'
import { updateGoal } from '../../profileApi.js'
import BodyFigure from './BodyFigure.jsx'
import GoalFigure, { hasPassed } from './GoalFigure.jsx'
import { girthsFrom } from './bodyShape.js'
import styles from './FigureCard.module.css'

const kg = (value) => `${formatNumber(value)} kg`
const fatText = (value) => (value === null ? null : `${formatNumber(value)} % masti`)

/** „Tvoja figura“: kako izgledaš sada i kuda ideš. viewer: gleda trener, pa nema dugmadi za izmenu */
export default function FigureCard({ data, onMeasure, onGoal, onChanged, viewer = false }) {
  const { profile, measurements, goals } = data
  const height = profile.height_cm
  const weight = latestOf(measurements, 'weight_kg')?.value ?? null

  if (!height || !weight) return <Waiting figure={profile.figure} onMeasure={onMeasure} viewer={viewer} />

  const fat = latestOf(measurements, 'body_fat_pct')?.value ?? null
  const goal = activeGoal(goals, 'weight_kg')
  const fatGoal = activeGoal(goals, 'body_fat_pct')
  const target = goal && {
    weight: goal.target_value,
    fat: fatGoal?.target_value ?? null,
    // Bez cilja za masti zadržavamo sadašnji procenat, da se figure porede pošteno
    bmi: bmiFrom(goal.target_value, height),
  }

  const sizes = girthsFrom((field) => latestOf(measurements, field)?.value ?? null, height)
  const girths = sizes && { sizes, bmi: bmiFrom(weight, height), fat }
  const now = { bmi: bmiFrom(weight, height), fat, girths }
  const states = target && {
    // Početak je masa u trenutku kada je cilj postavljen
    start: goal.start_value ? { bmi: bmiFrom(goal.start_value, height), fat: fatGoal?.start_value ?? fat, girths } : null,
    now,
    goal: { bmi: target.bmi, fat: target.fat ?? fat, girths },
  }

  return (
    <div className={styles.card}>
      <div className={styles.head}>
        <div>
          <h3>{viewer ? 'Figura klijenta' : 'Tvoja figura'}</h3>
          <p>{viewer ? 'Sadašnje stanje i cilj' : 'Kako izgledaš sada i kuda ideš'}</p>
        </div>
      </div>

      <div className={styles.body}>
        <div className={styles.stage}>
          <Person label={`Sada · ${kg(weight)}`} fat={fatText(fat)}>
            <BodyFigure figure={profile.figure} {...now} />
          </Person>
          {target && (
            <>
              <span className={styles.arrow} aria-hidden="true">→</span>
              <Person label={`Cilj · ${kg(target.weight)}`} fat={fatText(target.fat)} outline>
                <GoalFigure figure={profile.figure} {...states} />
              </Person>
              <ul className={styles.legend}>
                <li className={styles.nowLine}>{viewer ? 'Sadašnje stanje' : 'Kako sada izgledaš'}</li>
                {hasPassed(states) && <li className={styles.passed}>Već pređen put</li>}
              </ul>
            </>
          )}
        </div>

        <div className={styles.side}>
          <Stat title="Sada" value={`${formatNumber(weight, 1)} kg`} text={fatText(fat)} />
          {target ? (
            <>
              <Stat title="Cilj" value={kg(target.weight)} text={fatText(target.fat)} dashed />
              <Progress goal={goal} onChanged={onChanged} viewer={viewer} />
              {!viewer && <button type="button" className={styles.edit} onClick={onGoal}>Izmeni cilj</button>}
            </>
          ) : viewer ? (
            <div className={styles.noGoal}><p>Klijent još nije postavio ciljnu masu.</p></div>
          ) : (
            <div className={styles.noGoal}>
              <p>Postavi ciljnu masu i ovde ćeš videti put do nje.</p>
              <button type="button" className="button button-coral" onClick={onGoal}>
                Postavi cilj
              </button>
            </div>
          )}
          <p className={styles.note}>
            {viewer ? 'Vizuelni prikaz je samo ilustracija.' : 'Vizuelni prikaz služi samo kao ilustracija onoga što je ostvarivo, a ne da te opterećuje.'} {viewer ? (girths ? 'Prati unete obime.' : 'Obimi nisu uneti ili nisu podeljeni, pa je ovo procena iz visine i telesne mase.') : girths
              ? 'Prati obime koje si uneo/la.'
              : 'Sada je procena iz visine i telesne mase, a tačniji je kad uneseš i obime.'}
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

function Progress({ goal, onChanged, viewer }) {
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
      {goal.reached && !viewer ? (
        <button type="button" className={styles.edit} onClick={finish}>Označi kao ostvaren</button>
      ) : (
        goal.due_on && <small>Do {formatDate(goal.due_on)}</small>
      )}
    </div>
  )
}

function Waiting({ figure, onMeasure, viewer }) {
  if (viewer) {
    return (
      <div className={styles.card}>
        <div className={styles.head}><h3>Figura klijenta</h3></div>
        <div className={styles.waiting}>
          <BodyFigure figure={figure} outline />
          <div><h4>Nema podataka za prikaz</h4><p>Klijent nije upisao visinu i telesnu masu, ili ih ne deli sa tobom.</p></div>
        </div>
      </div>
    )
  }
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
