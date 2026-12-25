import { useState } from 'react'
import { FormError, SubmitButton, TextField } from '../../components/form/fields.jsx'
import { useSubmit } from '../../components/form/useSubmit.js'
import { collect } from '../../components/form/validate.js'
import Icon from '../../components/Icon.jsx'
import Modal from '../../components/Modal.jsx'
import { addDays, daysBetween, shortDay, today } from '../../dates.js'
import { ownPlan } from '../../planApi.js'
import { useLoad } from '../../useLoad.js'
import modal from '../Profile/MeasurementModal.module.css'
import styles from './PlanForms.module.css'

/** Premeštanje treninga na drugi dan. onSaved dobija izmenjen trening. calls: čiji je plan */
export default function MoveModal({ workout, calls = ownPlan, onClose, onSaved }) {
  const now = today()
  const days = daysBetween(now, addDays(now, 7)).filter((day) => day !== workout.scheduled_on)
  const [day, setDay] = useState(days[0])
  const { data: busy } = useLoad(() => calls.getWorkouts(day || now, day || now), day)
  const others = (day && busy ? busy : []).filter((item) => item.id !== workout.id && item.scheduled_on === day)

  const { formProps, errors, error, sending } = useSubmit(
    () => collect({ day: !day || day < now ? 'Izaberi današnji ili neki naredni dan.' : undefined }),
    async (form) => onSaved(await calls.moveWorkout(workout.id, {
      scheduled_on: day,
      scheduled_time: form.get('scheduled_time') || null,
    })),
  )

  return (
    <Modal title="Premesti trening" text={`${workout.name} · ${shortDay(workout.scheduled_on)}`} onClose={onClose}>
      <form {...formProps} className={modal.form}>
        <div className={styles.days} role="group" aria-label="Novi dan">
          {days.map((item) => (
            <button key={item} type="button" aria-pressed={item === day} onClick={() => setDay(item)}>
              {item === now ? 'Danas' : shortDay(item)}
            </button>
          ))}
        </div>
        <div className={modal.grid}>
          <TextField label="Drugi datum" name="day" type="date" min={now} value={day} onChange={(event) => setDay(event.target.value)} error={errors.day} />
          <TextField label="Vreme (nije obavezno)" name="scheduled_time" type="time" defaultValue={workout.scheduled_time?.slice(0, 5)} />
        </div>
        <p className={modal.hint}>
          <Icon name="kvacica-zelena" />
          {others.length
            ? `Tog dana je već zakazano: ${others.map((item) => item.name).join(', ')}. Oba treninga ostaju u kalendaru.`
            : 'Vežbe i serije ostaju iste, menja se samo dan.'}
        </p>
        <FormError>{error}</FormError>
        <div className={modal.actions}>
          <button type="button" className={modal.cancel} onClick={onClose}>Odustani</button>
          <SubmitButton sending={sending} wide={false}>
            {day ? `Premesti na ${shortDay(day)}` : 'Premesti'}
          </SubmitButton>
        </div>
      </form>
    </Modal>
  )
}
