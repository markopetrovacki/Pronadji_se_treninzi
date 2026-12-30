import { useEffect, useId, useState } from 'react'
import { PLACE_OPTIONS } from '../../body.js'
import { FormError, NumberField, TextArea, TextField } from '../../components/form/fields.jsx'
import { SET_FIELDS, TYPE_OPTIONS, clock, count, setCount, short } from '../../training.js'
import ExercisePicker from './ExercisePicker.jsx'
import { contentFrom, formErrors, newRow, rowTotals, setErrorKey } from './editorForm.js'
import styles from './TrainingEditor.module.css'

const REST_OPTIONS = [0, 15, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300]
const MAX_EXERCISES = 30
const MAX_SETS = 20

/**
 * Sadržaj treninga: osnovni podaci, vežbe i serije. Koristi se i za šablon i za zakazan trening.
 * onSave(content) šalje podatke; ako baci grešku, prikaže se iznad dugmeta.
 * readOnly: gotov šablon sajta, koji može samo da se kopira
 */
export default function TrainingEditor({ initial, readOnly, withNote, saveLabel, onSave, onCancel, onDirty }) {
  const [form, setForm] = useState(initial)
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [picking, setPicking] = useState(false)
  const dirty = form !== initial

  useEffect(() => { onDirty?.(dirty) }, [dirty, onDirty])
  // Pitanje browsera pre zatvaranja kartice sa nesačuvanim izmenama
  useEffect(() => {
    if (!dirty) return
    const warn = (event) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const change = (changes) => setForm((old) => ({ ...old, ...changes }))
  const changeRow = (key, changes) => setForm((old) => ({
    ...old,
    exercises: old.exercises.map((row) => (row.key === key ? { ...row, ...changes } : row)),
  }))
  const move = (index, direction) => {
    const exercises = [...form.exercises]
    const [row] = exercises.splice(index, 1)
    exercises.splice(index + direction, 0, row)
    change({ exercises })
  }

  const submit = async (event) => {
    event.preventDefault()
    if (sending) return
    const found = formErrors(form)
    setErrors(found)
    setError('')
    if (Object.keys(found).length) return
    setSending(true)
    try {
      await onSave(contentFrom(form))
    } catch (problem) {
      setError(problem.message)
    }
    setSending(false)
  }

  const totals = form.exercises.map(rowTotals)
  const sum = (field) => totals.reduce((all, item) => all + item[field], 0)
  const reps = form.exercises.reduce(
    (all, row, index) => all + (row.exercise.measure === 'reps' ? totals[index].total : 0), 0)

  return (
    <>
      <form onSubmit={submit} noValidate>
        <fieldset disabled={readOnly} className={styles.editor}>
          <div className={styles.basics}>
            <TextField label="Naziv treninga" maxLength={120} placeholder="npr. Leđa i biceps" value={form.name} onChange={(event) => change({ name: event.target.value })} error={errors.name} />
            <Select label="Tip treninga" value={form.type} options={TYPE_OPTIONS} onChange={(type) => change({ type })} />
            <Select label="Mesto" value={form.place} options={[{ value: '', label: 'Bilo gde' }, ...PLACE_OPTIONS]} onChange={(place) => change({ place })} />
            <NumberField label="Procena trajanja" inputMode="numeric" suffix="min" maxLength={3} value={form.duration} onChange={(event) => change({ duration: event.target.value })} error={errors.duration} />
          </div>
          {withNote && (!readOnly || form.note) && (
            <div className={styles.noteField}>
              <TextArea label="Napomena" maxLength={2000} rows={2} placeholder="npr. Zagrevanje 10 min, kontrolisano spuštanje" value={form.note} onChange={(event) => change({ note: event.target.value })} />
            </div>
          )}

          <div className={styles.head}>
            <h3>Vežbe ({form.exercises.length}) · plan po serijama</h3>
            {!readOnly && <p>Za svaku seriju upiši vrednost; težina nije obavezna i može da ima decimale (12,5 ili 1.25)</p>}
          </div>
          <ol className={styles.exercises}>
            {form.exercises.map((row, index) => (
              <Exercise
                key={row.key}
                row={row}
                number={index + 1}
                totals={totals[index]}
                errors={errors}
                readOnly={readOnly}
                first={index === 0}
                last={index === form.exercises.length - 1}
                onChange={(changes) => changeRow(row.key, changes)}
                onMove={(direction) => move(index, direction)}
                onRemove={() => change({ exercises: form.exercises.filter((item) => item !== row) })}
              />
            ))}
          </ol>

          <div className={styles.tools}>
            {!readOnly && form.exercises.length < MAX_EXERCISES && (
              <button type="button" className={styles.addExercise} onClick={() => setPicking(true)}>+ Dodaj vežbu</button>
            )}
            {!readOnly && form.exercises.length > 0 && (
              <button
                type="button"
                className={styles.textButton}
                onClick={() => change({ exercises: form.exercises.map((row) => ({ ...row, sets: row.sets.map(() => ({ ...row.sets[0] })) })) })}
              >
                Kopiraj prvu seriju na sve
              </button>
            )}
            {form.exercises.length > 0 && (
              <p>
                Ukupno: {[
                  setCount(sum('sets')),
                  reps > 0 && count(reps, 'ponavljanje', 'ponavljanja', 'ponavljanja'),
                  sum('volume') > 0 && `obim ${short(sum('volume'))} kg`,
                ].filter(Boolean).join(' · ')}
              </p>
            )}
          </div>
        </fieldset>
        <FormError>{error || errors.exercises}</FormError>
        {!readOnly && (
          <div className={styles.save}>
            {onCancel && <button type="button" className="button button-outline" onClick={onCancel}>Otkaži</button>}
            <button className="button button-purple" disabled={sending}>{sending ? 'Sačekaj...' : saveLabel}</button>
          </div>
        )}
      </form>
      {picking && (
        <ExercisePicker
          chosen={form.exercises.map((row) => row.exercise.id)}
          full={form.exercises.length >= MAX_EXERCISES}
          onAdd={(exercise) => setForm((old) => ({ ...old, exercises: [...old.exercises, newRow(exercise)] }))}
          onClose={() => setPicking(false)}
        />
      )}
    </>
  )
}

function Select({ label, value, options, onChange }) {
  const id = useId()
  return (
    <div className={styles.select}>
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </div>
  )
}

function Exercise({ row, number, totals, errors, readOnly, first, last, onChange, onMove, onRemove }) {
  const [noteOpen, setNoteOpen] = useState(false)
  const { exercise, sets, rest, note } = row
  const fields = SET_FIELDS[exercise.measure]
  // Pauza koju je neko upisao mimo ponuđenih vrednosti ostaje u listi
  const rests = rest === '' || REST_OPTIONS.includes(Number(rest))
    ? REST_OPTIONS : [...REST_OPTIONS, Number(rest)].sort((a, b) => a - b)

  const changeSet = (index, name, value) =>
    onChange({ sets: sets.map((set, position) => (position === index ? { ...set, [name]: value } : set)) })

  return (
    <li className={styles.exercise}>
      <div className={styles.info}>
        <h4><span>{number}</span>{exercise.name}</h4>
        <label className={styles.rest}>
          Pauza
          <select value={rest} onChange={(event) => onChange({ rest: event.target.value })}>
            <option value="">bez merenja</option>
            {rests.map((seconds) => <option key={seconds} value={seconds}>{clock(seconds)}</option>)}
          </select>
        </label>
        {note || noteOpen ? (
          <input
            className={styles.exerciseNote}
            aria-label={`Napomena: ${exercise.name}`}
            placeholder="Napomena"
            maxLength={300}
            autoFocus={noteOpen}
            value={note}
            onChange={(event) => onChange({ note: event.target.value })}
          />
        ) : !readOnly && (
          <button type="button" className={styles.textButton} onClick={() => setNoteOpen(true)}>+ Napomena</button>
        )}
      </div>

      <ol className={styles.sets}>
        {sets.map((set, index) => (
          <li key={index}>
            <strong>Serija {index + 1}</strong>
            {fields.map((field) => (
              <label key={field.name} className={errors[setErrorKey(row, index, field)] ? styles.invalid : undefined}>
                <input
                  aria-label={`${exercise.name}, serija ${index + 1}: ${field.label}`}
                  aria-invalid={errors[setErrorKey(row, index, field)] || undefined}
                  inputMode={field.whole ? 'numeric' : 'decimal'}
                  autoComplete="off"
                  maxLength={7}
                  placeholder={field.empty ?? ''}
                  value={set[field.name]}
                  onChange={(event) => changeSet(index, field.name, event.target.value)}
                />
                <span aria-hidden="true">{field.unit}</span>
              </label>
            ))}
            {!readOnly && sets.length > 1 && (
              <button type="button" className={styles.removeSet} aria-label={`Ukloni seriju ${index + 1}`} onClick={() => onChange({ sets: sets.filter((_, position) => position !== index) })}>×</button>
            )}
          </li>
        ))}
        {!readOnly && sets.length < MAX_SETS && (
          <li className={styles.addSet}>
            <button type="button" aria-label={`Dodaj seriju: ${exercise.name}`} onClick={() => onChange({ sets: [...sets, { ...sets.at(-1) }] })}>
              <span aria-hidden="true">+</span>Serija
            </button>
          </li>
        )}
      </ol>

      <div className={styles.summary}>
        <p>{setCount(totals.sets)}</p>
        <strong>{totals.text}</strong>
        {exercise.measure === 'reps' && <p>{totals.volume ? `obim ${short(totals.volume)} kg` : 'bez težine'}</p>}
        {!readOnly && (
          <div>
            <button type="button" className={styles.move} data-tip="Pomeri vežbu nagore" disabled={first} aria-label={`Pomeri vežbu nagore: ${exercise.name}`} onClick={() => onMove(-1)}>↑</button>
            <button type="button" className={styles.move} data-tip="Pomeri vežbu nadole" disabled={last} aria-label={`Pomeri vežbu nadole: ${exercise.name}`} onClick={() => onMove(1)}>↓</button>
            <button type="button" className={styles.remove} aria-label={`Ukloni: ${exercise.name}`} onClick={onRemove}>Ukloni</button>
          </div>
        )}
      </div>
    </li>
  )
}
