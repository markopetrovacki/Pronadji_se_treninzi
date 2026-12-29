import { useState } from 'react'
import ConfirmButton from '../../components/ConfirmButton.jsx'
import Modal from '../../components/Modal.jsx'
import { FormError, NumberField, SelectField, SubmitButton, TextField } from '../../components/form/fields.jsx'
import { useSubmit } from '../../components/form/useSubmit.js'
import { collect, required } from '../../components/form/validate.js'
import { isoDate, parseNumber } from '../../format.js'
import { getAllExercises } from '../../planApi.js'
import { createGoal, deleteGoal, updateGoal } from '../../profileApi.js'
import { short } from '../../training.js'
import { useLoad } from '../../useLoad.js'
import modal from '../Profile/MeasurementModal.module.css'
import { GOAL_TYPES, targetInput } from './goalTypes.js'

const TYPE_OPTIONS = Object.entries(GOAL_TYPES).map(([value, { option }]) => ({ value, label: option }))

/** Nov cilj, ili izmena postojećeg. Kod izmene se menjaju samo vrednost i rok. */
export default function TrainingGoalModal({ goal, onClose, onSaved }) {
  const [metric, setMetric] = useState(goal?.metric ?? 'workouts_per_week')
  const type = GOAL_TYPES[metric]
  const { data: exercises, error: loadError } = useLoad(getAllExercises, 'vežbe')
  const options = (exercises ?? []).filter((item) => type.measures?.includes(item.measure))

  const { formProps, errors, error, sending } = useSubmit(
    (form) => {
      const value = parseNumber(form.get('target'))
      return collect({
        exercise_id: type.measures && !goal ? required(form.get('exercise_id'), 'Izaberi vežbu.') : undefined,
        target: !value || Number.isNaN(value) ? 'Upiši broj veći od nule.'
          : type.whole && !Number.isInteger(value) ? 'Upiši ceo broj.' : undefined,
        due_on: form.get('due_on') && form.get('due_on') !== goal?.due_on && form.get('due_on') <= isoDate() ? 'Izaberi datum u budućnosti.' : undefined,
      })
    },
    async (form) => {
      const value = parseNumber(form.get('target'))
      const target = Math.round(value * (type.factor ?? 1) * 100) / 100
      const due_on = form.get('due_on') || null
      if (goal && target === goal.target_value) {
        await updateGoal(goal.id, { due_on })
        return onSaved()
      }
      const exercise = type.measures && (goal
        ? { id: goal.exercise_id, name: goal.exercise_name }
        : options.find((item) => String(item.id) === form.get('exercise_id')))
      // Ciljna vrednost se ne menja, nego se pravi nov cilj koji pamti isti početak
      await createGoal({
        title: type.title(type.whole ? value : short(value), exercise?.name).slice(0, 160),
        metric,
        exercise_id: exercise?.id ?? null,
        start_value: type.measures && goal ? goal.start_value : null,
        target_value: target,
        due_on,
      })
      if (goal) await deleteGoal(goal.id)
      return onSaved()
    },
  )

  return (
    <Modal title={goal ? 'Izmeni cilj' : 'Novi cilj'} text={goal ? goal.title : 'Izaberi cilj koji možeš da držiš.'} onClose={onClose}>
      <form {...formProps} className={modal.form}>
        {!goal && (
          <SelectField label="Šta želiš da postigneš" name="metric" placeholder="Izaberi" options={TYPE_OPTIONS} value={metric} onChange={(event) => setMetric(event.target.value)} />
        )}
        {!goal && type.measures && (
          <SelectField
            key={metric}
            label="Vežba"
            name="exercise_id"
            placeholder={exercises ? 'Izaberi vežbu' : 'Učitavam vežbe...'}
            options={options.map((item) => ({ value: item.id, label: item.name }))}
            error={errors.exercise_id ?? loadError}
          />
        )}
        <div className={modal.grid}>
          <NumberField key={metric} name="target" label={type.label} suffix={type.unit} defaultValue={goal ? targetInput(goal) : ''} error={errors.target} />
          {type.measures && <TextField label="Do kada (nije obavezno)" name="due_on" type="date" defaultValue={goal?.due_on ?? ''} error={errors.due_on} />}
        </div>
        <FormError>{error}</FormError>
        <div className={modal.actions}>
          {goal && (
            <ConfirmButton question="Trajno obrisati cilj?" onConfirm={async () => { await deleteGoal(goal.id); await onSaved() }}>Obriši cilj</ConfirmButton>
          )}
          <button type="button" className={modal.cancel} onClick={onClose}>Otkaži</button>
          <SubmitButton sending={sending} wide={false}>Sačuvaj cilj</SubmitButton>
        </div>
      </form>
    </Modal>
  )
}
