import { activeGoal, latestOf } from '../../body.js'
import Modal from '../../components/Modal.jsx'
import { FormError, NumberField, SubmitButton, TextField } from '../../components/form/fields.jsx'
import { useSubmit } from '../../components/form/useSubmit.js'
import { collect } from '../../components/form/validate.js'
import { formatNumber, isoDate, parseNumber } from '../../format.js'
import { createGoal, deleteGoal, updateGoal } from '../../profileApi.js'
import { numberError, toInput } from './measurementForm.js'
import styles from './MeasurementModal.module.css'

const TARGETS = [
  { metric: 'weight_kg', title: 'Ciljna telesna masa', label: 'Ciljna masa', suffix: 'kg' },
  { metric: 'body_fat_pct', title: 'Ciljne telesne masti', label: 'Telesne masti (nije obavezno)', suffix: '%' },
]

/** Čuva jedan cilj. Backend ne menja ciljnu vrednost, pa se umesto starog cilja pravi novi. */
async function saveTarget({ metric, title }, target, due, old, current) {
  if (target === null) return old && deleteGoal(old.id)
  const due_on = due || null
  if (old && old.target_value === target) {
    return old.due_on === due_on ? null : updateGoal(old.id, { due_on })
  }
  // Ako i novi cilj vodi na istu stranu, pređeni put ostaje sačuvan
  const sameWay = old && Math.sign(target - old.start_value) === Math.sign(target - current)
  await createGoal({
    title, metric, target_value: target, due_on, start_value: sameWay ? old.start_value : null,
  })
  if (old) await deleteGoal(old.id)
}

export default function GoalModal({ data, onClose, onChanged }) {
  const { goals, measurements } = data
  const fields = TARGETS.map((target) => ({
    ...target,
    old: activeGoal(goals, target.metric),
    current: latestOf(measurements, target.metric)?.value ?? null,
  }))
  const dueOn = fields.find((field) => field.old?.due_on)?.old.due_on ?? ''

  const { formProps, errors, error, sending } = useSubmit(
    (form) => {
      const found = {}
      for (const { metric, current } of fields) {
        found[metric] = numberError(metric, form.get(metric))
        if (!found[metric] && current !== null && parseNumber(form.get(metric)) === current) {
          found[metric] = 'Cilj treba da se razlikuje od sadašnje vrednosti.'
        }
      }
      if (!fields.some(({ metric, old }) => old || form.get(metric)?.trim())) {
        found.weight_kg ??= 'Upiši ciljnu masu.'
      }
      if (form.get('due_on') && form.get('due_on') <= isoDate()) {
        found.due_on = 'Izaberi datum u budućnosti.'
      }
      return collect(found)
    },
    async (form) => {
      try {
        for (const field of fields) {
          if (field.current === null) continue
          const target = parseNumber(form.get(field.metric))
          await saveTarget(field, target, form.get('due_on'), field.old, field.current)
        }
      } catch (problem) {
        await onChanged() // prvi cilj je možda već sačuvan
        throw problem
      }
      await onChanged()
      onClose()
    },
  )

  return (
    <Modal
      title="Postavi svoj cilj"
      text="Izaberi cilj koji možeš da držiš. Uvek možeš da ga promeniš."
      onClose={onClose}
    >
      <form {...formProps} className={styles.form}>
        <div className={styles.grid}>
          {fields.filter((field) => field.current !== null).map(({ metric, label, suffix, old, current }) => (
            <NumberField
              key={metric}
              name={metric}
              label={label}
              suffix={suffix}
              note={`sada: ${formatNumber(current, 1)} ${suffix}`}
              defaultValue={toInput(old?.target_value)}
              error={errors[metric]}
            />
          ))}
          <TextField
            label="Do kada (nije obavezno)"
            name="due_on"
            type="date"
            defaultValue={dueOn}
            error={errors.due_on}
          />
        </div>
        <FormError>{error}</FormError>
        <div className={styles.actions}>
          <button type="button" className={styles.cancel} onClick={onClose}>Otkaži</button>
          <SubmitButton sending={sending} wide={false}>Sačuvaj cilj</SubmitButton>
        </div>
      </form>
    </Modal>
  )
}
