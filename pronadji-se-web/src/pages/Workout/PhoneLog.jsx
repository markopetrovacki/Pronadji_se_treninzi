import { useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { SET_FIELDS, clock, planText, step, toText, weightText } from '../../training.js'
import {
  allSets, initialTexts, isExerciseDone, isExtra, isSetDone, nextSet, progressOf, valuesFrom,
} from './log.js'
import { RestCard } from './Rest.jsx'
import styles from './PhoneLog.module.css'

/** Evidencija za telefon: jedna serija u jednom trenutku, sa velikim dugmadima. */
export default function PhoneLog({
  workout, previous, busy, locked, rest, notes, footer, onLog, onClear,
}) {
  // Šta je korisnik sam otvorio; null znači „prva neupisana serija“
  const [chosen, setChosen] = useState(null) // { itemId, setId: broj | 'new' | null }
  const sets = allSets(workout)
  const done = sets.filter(isSetDone).length

  const next = nextSet(workout, chosen?.itemId)
  const item = workout.exercises.find((row) => row.id === chosen?.itemId) ?? next?.item ?? workout.exercises[0]
  const adding = chosen?.setId === 'new'
  const set = adding ? null
    : item.sets.find((row) => row.id === chosen?.setId) ?? item.sets.find((row) => !isSetDone(row)) ?? null
  const others = workout.exercises.filter((row) => row !== item || rest.rest)

  const choose = (row) => {
    setChosen({ itemId: row.id, setId: null })
    if (rest.rest) rest.stop()
    window.scrollTo(0, 0)
  }
  const save = async (values) => {
    if (!await onLog(item, set, values)) return
    // Posle upisa ide dalje: sledeća serija iste vežbe, pa sledeća vežba
    const finished = item.sets.every((row) => row === set || isSetDone(row))
    setChosen(finished ? null : { itemId: item.id, setId: null })
  }

  return (
    <div className={styles.page}>
      {!locked && (
        <div className={styles.progress}>
          <p>{done} od {sets.length} serija<strong>{Math.round((done / sets.length) * 100)} %</strong></p>
          <div aria-hidden="true">
            {sets.map((row, index) => <span key={row.id} className={index < done ? styles.full : undefined} />)}
          </div>
        </div>
      )}
      <div className={styles.content}>
        {notes}
        {rest.rest && next ? (
          <>
            <RestCard rest={rest} caption={next.index ? 'Pauza pre sledeće serije' : 'Pauza pre sledeće vežbe'} />
            <div className={styles.next}>
              <small>Sledeće</small>
              <strong>{next.item.exercise.name}{next.index > 0 && ` · serija ${next.index + 1}`}</strong>
              <p>{planLine(next.item)}</p>
            </div>
          </>
        ) : !locked && (
          <section className={styles.current}>
            <small>Vežba {workout.exercises.indexOf(item) + 1} od {workout.exercises.length}</small>
            <h2>{item.exercise.name}</h2>
            <p>Plan: {planLine(item)}</p>
            {item.note && <p className={styles.note}>{item.note}</p>}
            <div className={styles.sets}>
              {item.sets.map((row, index) => (
                <Tile
                  key={row.id}
                  row={row}
                  number={index + 1}
                  measure={item.exercise.measure}
                  active={row === set}
                  onClick={() => setChosen({ itemId: item.id, setId: row.id })}
                />
              ))}
            </div>
            {set || adding ? (
              <Entry
                key={`${item.id}-${set?.id ?? 'new'}-${set?.done_at}`}
                item={item}
                set={set}
                number={set ? item.sets.indexOf(set) + 1 : item.sets.length + 1}
                last={previous.find((row) => row.exercise_id === item.exercise.id)?.sets}
                busy={busy}
                onSave={save}
                onClear={adding ? () => setChosen({ itemId: item.id, setId: null }) : () => onClear(set)}
              />
            ) : (
              <>
                <p className={styles.ready}>Sve serije su upisane. Dodirni seriju ako želiš da je ispraviš.</p>
                {next && <button type="button" className="button button-coral" onClick={() => setChosen(null)}>Sledeća vežba</button>}
                {item.sets.length < 20 && (
                  <button type="button" className="button button-outline" onClick={() => setChosen({ itemId: item.id, setId: 'new' })}>+ Dodatna serija</button>
                )}
              </>
            )}
          </section>
        )}

        {others.length > 0 && <h2 className={styles.title}>{locked ? 'Vežbe' : 'Ostale vežbe'}</h2>}
        <ul className={styles.others}>
          {(locked ? workout.exercises : others).map((row) => (
            <li key={row.id}>
              {locked ? <div className={styles.row}><OtherText row={row} locked /></div> : (
                <button type="button" className={styles.row} onClick={() => choose(row)}>
                  <span className={`${styles.state} ${isExerciseDone(row) ? styles.stateDone : ''}`}>
                    {isExerciseDone(row) && <Icon name="vezba-gotova" />}
                  </span>
                  <OtherText row={row} />
                  <Icon name="desno-mala" />
                </button>
              )}
            </li>
          ))}
        </ul>
        <div className={styles.footer}>{footer}</div>
      </div>
    </div>
  )
}

const planLine = (item) => [
  planText(item.exercise.measure, item.sets, 'planned_'),
  weightText(item.exercise.measure, item.sets, 'planned_'),
  item.rest_seconds && `pauza ${clock(item.rest_seconds)}`,
].filter(Boolean).join(' · ')

function OtherText({ row, locked }) {
  const progress = progressOf(row)
  return (
    <span className={styles.otherText}>
      <strong>{row.exercise.name}</strong>
      <small>
        {locked ? planLine(row)
          : progress.sets ? `${progress.done} od ${progress.planned} ${progress.unit} · ${progress.sets}/${row.sets.length} serija`
            : `${planText(row.exercise.measure, row.sets, 'planned_')} · još nije počelo`}
      </small>
    </span>
  )
}

function Tile({ row, number, measure, active, onClick }) {
  const [main] = SET_FIELDS[measure]
  const done = isSetDone(row)
  const below = done && !isExtra(row, measure) && row[`done_${main.name}`] < row[`planned_${main.name}`]
  const value = done ? toText(main, row[`done_${main.name}`]) : '—'
  return (
    <button
      type="button"
      className={[styles.tile, done && (below ? styles.below : styles.done), active && styles.active].filter(Boolean).join(' ')}
      aria-pressed={active}
      aria-label={`Serija ${number}: ${done ? `${value} ${main.unit}` : 'nije upisana'}`}
      onClick={onClick}
    >
      <small>S{number}</small>
      <strong>{value}</strong>
    </button>
  )
}

/** Unos jedne serije. set je null za dodatnu seriju. */
function Entry({ item, set, number, last, busy, onSave, onClear }) {
  const { measure } = item.exercise
  const [main, second] = SET_FIELDS[measure]
  const done = !!set && isSetDone(set)
  const before = last?.[Math.min(number, last.length) - 1]
  const [texts, setTexts] = useState(() => {
    const start = initialTexts(measure, set ?? item.sets.at(-1))
    return { ...start, [main.name]: start[main.name] || toText(main, before?.[main.name]) }
  })
  const [secondOpen, setSecondOpen] = useState(!!texts[second.name])
  const [invalid, setInvalid] = useState(false)

  const change = (field, value) => {
    setTexts({ ...texts, [field.name]: value })
    setInvalid(false)
  }
  const submit = (event) => {
    event.preventDefault()
    const values = valuesFrom(measure, texts)
    if (values) onSave(values)
    else setInvalid(true)
  }
  const counter = (field) => (
    <div className={field === main ? styles.counter : styles.small}>
      <button type="button" aria-label={`Manje: ${field.label}`} onClick={() => change(field, step(field, texts[field.name], -1, ''))}>−</button>
      <label>
        <input
          aria-label={`Serija ${number}: ${field.label}`}
          inputMode={field.whole ? 'numeric' : 'decimal'}
          autoComplete="off"
          maxLength={6}
          placeholder={field === main ? '0' : field.empty}
          value={texts[field.name]}
          onChange={(event) => change(field, event.target.value)}
          onFocus={(event) => event.target.select()}
        />
        {field !== main && <span aria-hidden="true">{field.unit}</span>}
      </label>
      <button type="button" aria-label={`Više: ${field.label}`} onClick={() => change(field, step(field, texts[field.name], 1, ''))}>+</button>
    </div>
  )

  return (
    <form className={styles.entry} onSubmit={submit} noValidate>
      <p className={styles.question}>{set ? `Serija ${number}` : 'Dodatna serija'} · {main.question}</p>
      {counter(main)}
      {before && (
        <p className={styles.before}>
          Prošli put: {toText(main, before[main.name])} {main.unit}
          {before[second.name] ? ` · ${toText(second, before[second.name])} ${second.unit}` : ''}
        </p>
      )}
      {secondOpen ? counter(second) : (
        <button type="button" className={styles.addSecond} onClick={() => setSecondOpen(true)}>{second.add}</button>
      )}
      {invalid && <p className={styles.error} role="alert">Upiši ispravan broj, najviše {main.max} {main.unit}</p>}
      <button className="button button-coral" disabled={busy}>
        {busy ? 'Sačekaj...' : done ? 'Sačuvaj izmenu' : 'Upiši seriju'}
      </button>
      {(done || !set) && (
        <button type="button" className={styles.undo} disabled={busy} onClick={onClear}>
          {set ? 'Poništi upis ove serije' : 'Odustani'}
        </button>
      )}
    </form>
  )
}
