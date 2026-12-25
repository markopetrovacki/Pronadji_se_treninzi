import { Link } from 'react-router'
import { FormError, SubmitButton, TextField } from '../../components/form/fields.jsx'
import { useSubmit } from '../../components/form/useSubmit.js'
import { collect, required } from '../../components/form/validate.js'
import Modal from '../../components/Modal.jsx'
import { ownPlan } from '../../planApi.js'
import { TYPE_COLORS, describe, exerciseCount } from '../../training.js'
import modal from '../Profile/MeasurementModal.module.css'
import { planFor } from './planFor.js'
import styles from './PlanForms.module.css'

/** Dodaje jedan trening u kalendar, po izabranom šablonu. calls: čiji je plan */
export default function AddWorkoutModal({ day, templates, plans, calls = ownPlan, onClose, onSaved }) {
  const { formProps, errors, error, sending } = useSubmit(
    (form) => collect({
      scheduled_on: required(form.get('scheduled_on'), 'Izaberi dan.'),
      template_id: required(form.get('template_id'), 'Izaberi trening.'),
    }),
    async (form) => {
      const on = form.get('scheduled_on')
      await calls.addWorkout({
        template_id: Number(form.get('template_id')),
        scheduled_on: on,
        scheduled_time: form.get('scheduled_time') || null,
        plan_id: planFor(plans, on),
      })
      await onSaved()
    },
  )

  return (
    <Modal title="Dodaj trening" text="Izaberi dan i trening. Sadržaj možeš da izmeniš i kasnije." onClose={onClose}>
      <form {...formProps} className={modal.form}>
        <div className={modal.grid}>
          <TextField label="Dan" name="scheduled_on" type="date" defaultValue={day} error={errors.scheduled_on} />
          <TextField label="Vreme (nije obavezno)" name="scheduled_time" type="time" />
        </div>
        <fieldset className={styles.templates}>
          <legend>Trening</legend>
          {templates.map((template, index) => (
            <label key={template.id} style={{ '--type': TYPE_COLORS[template.type] }}>
              <input type="radio" name="template_id" value={template.id} defaultChecked={index === 0} />
              <span>
                <strong>{template.name}</strong>
                <small>{[...describe(template), exerciseCount(template.exercise_count)].join(' · ')}</small>
              </span>
            </label>
          ))}
          {errors.template_id && <p className={styles.error}>{errors.template_id}</p>}
        </fieldset>
        <Link to="/moj-plan/treninzi/novi" className={styles.link}>+ Napravi nov trening</Link>
        <FormError>{error}</FormError>
        <div className={modal.actions}>
          <button type="button" className={modal.cancel} onClick={onClose}>Otkaži</button>
          <SubmitButton sending={sending} wide={false}>Dodaj u kalendar</SubmitButton>
        </div>
      </form>
    </Modal>
  )
}
