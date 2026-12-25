import { useDeferredValue, useState } from 'react'
import { EXPERIENCE, EXPERIENCE_OPTIONS } from '../../body.js'
import ConfirmButton from '../../components/ConfirmButton.jsx'
import { FormError, SelectField, SubmitButton, TextArea, TextField } from '../../components/form/fields.jsx'
import { useSubmit } from '../../components/form/useSubmit.js'
import { collect, required } from '../../components/form/validate.js'
import Modal from '../../components/Modal.jsx'
import { deleteExercise, saveExercise, searchExercises } from '../../planApi.js'
import { MEASURES, MEASURE_OPTIONS, MUSCLE_GROUPS } from '../../training.js'
import { useLoad } from '../../useLoad.js'
import modal from '../Profile/MeasurementModal.module.css'
import styles from './ExercisePicker.module.css'

const GROUP_OPTIONS = MUSCLE_GROUPS.map((name) => ({ value: name, label: name }))

/** Izbor vežbe za trening, i dodavanje svojih vežbi. */
export default function ExercisePicker({ chosen, full, onAdd, onClose }) {
  const [text, setText] = useState('')
  const [group, setGroup] = useState('')
  const [mine, setMine] = useState(false)
  const [editing, setEditing] = useState(null) // null | {} za novu | vežba koja se menja
  const search = useDeferredValue(text.trim())

  const params = { ...(search && { search }), ...(group && { muscle_group: group }), ...(mine && { only_mine: true }) }
  const { data, error, reload } = useLoad(() => searchExercises(params), JSON.stringify(params))

  if (editing) {
    return (
      <Modal title={editing.id ? 'Izmeni vežbu' : 'Nova vežba'} onClose={onClose}>
        <ExerciseForm
          exercise={editing}
          onCancel={() => setEditing(null)}
          onSaved={async (exercise) => {
            if (!editing.id && !full) onAdd(exercise)
            await reload()
            setEditing(null)
          }}
        />
      </Modal>
    )
  }

  return (
    <Modal title="Dodaj vežbu" onClose={onClose}>
      <div className={styles.picker}>
        <TextField label="Pretraga" type="search" placeholder="npr. čučanj" maxLength={80} value={text} onChange={(event) => setText(event.target.value)} />
        <div className={styles.groups} role="group" aria-label="Mišićna grupa">
          <button type="button" aria-pressed={mine} onClick={() => setMine(!mine)}>Samo moje</button>
          {MUSCLE_GROUPS.map((name) => (
            <button key={name} type="button" aria-pressed={group === name} onClick={() => setGroup(group === name ? '' : name)}>{name}</button>
          ))}
        </div>
        <FormError>{error}</FormError>
        {full && <p className={styles.full}>Trening može imati najviše 30 vežbi.</p>}
        <ul className={styles.list}>
          {data?.map((exercise) => {
            const times = chosen.filter((id) => id === exercise.id).length
            return (
              <li key={exercise.id}>
                <div>
                  <strong>{exercise.name}</strong>
                  <small>
                    {[exercise.muscle_group, EXPERIENCE[exercise.level]?.toLowerCase(), exercise.measure !== 'reps' && MEASURES[exercise.measure].toLowerCase(), !exercise.is_official && 'tvoja vežba']
                      .filter(Boolean).join(' · ')}
                  </small>
                </div>
                {!exercise.is_official && (
                  <button type="button" className={styles.edit} aria-label={`Izmeni: ${exercise.name}`} onClick={() => setEditing(exercise)}>Izmeni</button>
                )}
                <button type="button" className={`button button-small ${times ? 'button-green' : 'button-outline'}`} disabled={full} aria-label={`Dodaj: ${exercise.name}`} onClick={() => onAdd(exercise)}>
                  {times ? `Dodato${times > 1 ? ` × ${times}` : ''}` : 'Dodaj'}
                </button>
              </li>
            )
          })}
        </ul>
        {data && !data.length && <p className={styles.nothing}>Nema takve vežbe. Dodaj je kao svoju.</p>}
        <div className={styles.bottom}>
          <button type="button" className="button button-outline" onClick={() => setEditing({ name: text.trim() })}>+ Nova vežba</button>
          <button type="button" className="button button-coral" onClick={onClose}>Gotovo</button>
        </div>
      </div>
    </Modal>
  )
}

function ExerciseForm({ exercise, onCancel, onSaved }) {
  const { formProps, errors, error, sending } = useSubmit(
    (form) => collect({ name: required(form.get('name'), 'Upiši naziv vežbe.') }),
    async (form) => onSaved(await saveExercise({
      name: form.get('name').trim(),
      // Mera se ne menja, jer serije koje već postoje zavise od nje
      ...(!exercise.id && { measure: form.get('measure') }),
      muscle_group: form.get('muscle_group') || null,
      level: form.get('level') || null,
      description: form.get('description').trim() || null,
    }, exercise.id)),
  )
  return (
    <form {...formProps} className={modal.form}>
      <TextField label="Naziv vežbe" name="name" maxLength={120} defaultValue={exercise.name} error={errors.name} />
      <div className={modal.grid}>
        <SelectField label="Šta se meri" name="measure" placeholder="Izaberi" options={MEASURE_OPTIONS} defaultValue={exercise.measure ?? 'reps'} disabled={!!exercise.id} />
        <SelectField label="Mišićna grupa" name="muscle_group" placeholder="Nije obavezno" options={GROUP_OPTIONS} defaultValue={exercise.muscle_group ?? ''} />
        <SelectField label="Nivo" name="level" placeholder="Nije obavezno" options={EXPERIENCE_OPTIONS} defaultValue={exercise.level ?? ''} />
      </div>
      <TextArea label="Opis (nije obavezno)" name="description" maxLength={3000} placeholder="Kako se izvodi, na šta da paziš" defaultValue={exercise.description ?? ''} />
      <FormError>{error}</FormError>
      <div className={modal.actions}>
        {exercise.id && (
          <ConfirmButton question="Trajno obrisati?" onConfirm={async () => { await deleteExercise(exercise.id); await onSaved() }}>
            Obriši vežbu
          </ConfirmButton>
        )}
        <button type="button" className={modal.cancel} onClick={onCancel}>Nazad</button>
        <SubmitButton sending={sending} wide={false}>{exercise.id ? 'Sačuvaj' : 'Sačuvaj i dodaj'}</SubmitButton>
      </div>
    </form>
  )
}
