import { useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { SET_FIELDS, clock, planText, step, toText } from '../../training.js'
import { initialTexts, isExtra, isSetDone, progressOf, valuesFrom } from './log.js'
import styles from './WideLog.module.css'

/** Evidencija za računar i tablet: sve vežbe i serije na jednoj strani. */
export default function WideLog({ workout, busy, locked, active, onLog, onClear }) {
  return (
    <ol className={styles.log}>
      {workout.exercises.map((item, index) => (
        <Exercise
          key={item.id}
          item={item}
          number={index + 1}
          active={item.id === active}
          busy={busy}
          locked={locked}
          onLog={onLog}
          onClear={onClear}
        />
      ))}
    </ol>
  )
}

function Exercise({ item, number, active, busy, locked, onLog, onClear }) {
  const [extra, setExtra] = useState(false)
  const { exercise, sets } = item
  const current = active ? sets.findIndex((set) => !isSetDone(set)) : -1

  return (
    <li className={`${styles.exercise} ${active ? styles.active : ''}`}>
      <div className={styles.info}>
        <h2><span>{number}</span>{exercise.name}</h2>
        <p>
          Plan: {planText(exercise.measure, sets, 'planned_')}
          {item.rest_seconds ? ` · pauza ${clock(item.rest_seconds)}` : ''}
        </p>
        {item.note && <p className={styles.note}>{item.note}</p>}
      </div>
      <ol className={styles.sets}>
        {sets.map((set, index) => (
          <SetBox
            // key: posle upisa polja ponovo kreću od sačuvanih vrednosti
            key={`${set.id}-${set.done_at}`}
            set={set}
            number={index + 1}
            exercise={exercise}
            current={index === current}
            busy={busy}
            locked={locked}
            onSave={(values) => onLog(item, set, values)}
            onClear={() => onClear(set)}
          />
        ))}
        {extra && (
          <SetBox
            set={null}
            number={sets.length + 1}
            exercise={exercise}
            busy={busy}
            onSave={async (values) => { if (await onLog(item, null, values)) setExtra(false) }}
            onClear={() => setExtra(false)}
          />
        )}
        {!locked && !extra && sets.length < 20 && (
          <li className={styles.add}>
            <button type="button" aria-label={`Dodatna serija: ${exercise.name}`} onClick={() => setExtra(true)}>
              <span aria-hidden="true">+</span>Serija
            </button>
          </li>
        )}
      </ol>
      {!locked && <Summary item={item} />}
    </li>
  )
}

/** Jedna serija. set je null dok se upisuje dodatna. */
function SetBox({ set, number, exercise, current, busy, locked, onSave, onClear }) {
  const [main, second] = SET_FIELDS[exercise.measure]
  const done = !!set && isSetDone(set)
  const extra = !set || isExtra(set, exercise.measure)
  const planned = set ? toText(main, set[`planned_${main.name}`]) : ''
  const start = initialTexts(exercise.measure, set)
  // Glavno polje je prazno dok se ne upiše, da se vidi šta je urađeno, a šta samo planirano
  if (!done) start[main.name] = ''
  const [texts, setTexts] = useState(start)
  const [invalid, setInvalid] = useState(false)
  const dirty = texts[main.name] !== start[main.name] || texts[second.name] !== start[second.name]
  const below = done && !extra && set[`done_${main.name}`] < set[`planned_${main.name}`]
  const name = `${exercise.name}, serija ${number}`

  const change = (field, value) => {
    setTexts({ ...texts, [field.name]: value })
    setInvalid(false)
  }
  const save = () => {
    // Prazno glavno polje znači „kao što je planirano“
    const values = valuesFrom(exercise.measure, { ...texts, [main.name]: texts[main.name].trim() || planned })
    if (values) onSave(values)
    else setInvalid(true)
  }

  return (
    <li className={[styles.set, done && styles.done, (current || !set) && styles.current, below && styles.below].filter(Boolean).join(' ')}>
      <p><strong>S{number}</strong>{extra ? ' · dodatna' : ` · plan ${planned}`}</p>
      {done && <span className={styles.check}><Icon name="serija-gotova" /></span>}
      <form onSubmit={(event) => { event.preventDefault(); save() }}>
        <fieldset disabled={locked}>
          <div className={`${styles.main} ${invalid ? styles.invalid : ''}`}>
            <button type="button" aria-label={`Manje: ${name}`} onClick={() => change(main, step(main, texts[main.name], -1, planned))}>−</button>
            <input
              aria-label={`${name}: ${main.label}`}
              aria-invalid={invalid || undefined}
              inputMode={main.whole ? 'numeric' : 'decimal'}
              autoComplete="off"
              maxLength={7}
              placeholder={planned || '—'}
              value={texts[main.name]}
              onChange={(event) => change(main, event.target.value)}
              onFocus={(event) => event.target.select()}
            />
            <button type="button" aria-label={`Više: ${name}`} onClick={() => change(main, step(main, texts[main.name], 1, planned))}>+</button>
          </div>
          <label className={styles.second}>
            <input
              aria-label={`${name}: ${second.label}`}
              inputMode="decimal"
              autoComplete="off"
              maxLength={7}
              placeholder={second.empty}
              value={texts[second.name]}
              onChange={(event) => change(second, event.target.value)}
            />
            <span aria-hidden="true">{second.unit}</span>
          </label>
        </fieldset>
        {!locked && (done && !dirty ? (
          <button type="button" className={styles.undo} disabled={busy} aria-label={`Poništi upis: ${name}`} onClick={onClear}>Poništi</button>
        ) : (
          <div className={styles.buttons}>
            <button className={styles.save} disabled={busy} aria-label={`${done ? 'Sačuvaj' : 'Upiši'}: ${name}`}>{done ? 'Sačuvaj' : 'Upiši'}</button>
            {!set && <button type="button" aria-label="Odustani od dodatne serije" onClick={onClear}>×</button>}
          </div>
        ))}
      </form>
    </li>
  )
}

function Summary({ item }) {
  const progress = progressOf(item)
  const { difference } = progress
  const state = !progress.sets ? '' : difference < 0 ? styles.less : styles.good
  return (
    <div className={`${styles.summary} ${state}`}>
      <small>Ukupno</small>
      <strong>{progress.done}{progress.planned && ` / ${progress.planned}`} {progress.unit}</strong>
      <div aria-hidden="true"><span style={{ width: `${Math.min(progress.ratio, 1) * 100}%` }} /></div>
      <p>
        {!progress.sets ? 'Još nije počelo'
          : `${difference === 0 ? 'Po planu' : `${difference > 0 ? '+' : '−'}${progress.differenceText} ${progress.unit} u odnosu na plan`}${progress.sets < item.sets.length ? ` · ${progress.sets}/${item.sets.length} serija` : ''}`}
      </p>
    </div>
  )
}
