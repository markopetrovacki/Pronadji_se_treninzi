import { FormError, SelectField, SubmitButton, TextField } from '../../components/form/fields.jsx'
import { useSubmit } from '../../components/form/useSubmit.js'
import { collect, required } from '../../components/form/validate.js'
import Icon from '../../components/Icon.jsx'
import Modal from '../../components/Modal.jsx'
import { minutesOf, nextHour } from '../../appointments.js'
import { dayOf, timeOf, toMoment, today } from '../../dates.js'
import { getTemplates } from '../../planApi.js'
import { addAppointment, updateAppointment } from '../../trainerApi.js'
import { fullName } from '../../trainers.js'
import { duration } from '../../training.js'
import { useLoad } from '../../useLoad.js'
import modal from '../Profile/MeasurementModal.module.css'

const NONE = 'bez'
const KEEP = 'isti'
const LENGTHS = [30, 45, 60, 75, 90, 120]

/**
 * Nov termin, ili izmena postojećeg (`appointment`).
 * start: { day, time } na koji je trener kliknuo; clientId: unapred izabran klijent;
 * templateId: unapred izabran trening
 */
export default function AppointmentForm({ appointment, clients = [], clientId, templateId, start, location, onClose, onSaved }) {
  const from = appointment
    ? { day: dayOf(appointment.starts_at), time: timeOf(appointment.starts_at) }
    : { ...nextHour(), ...start }
  const length = appointment ? minutesOf(appointment) : 60
  const lengths = LENGTHS.includes(length) ? LENGTHS : [...LENGTHS, length].sort((a, b) => a - b)

  const { data: templates, error: templatesError } = useLoad(getTemplates, 'treninzi')
  const linked = appointment?.workout_id
  const trainings = [
    { value: NONE, label: 'Bez treninga' },
    ...(linked ? [{ value: KEEP, label: `${appointment.workout_name} (već poslat)` }] : []),
    ...(templates ?? []).map((item) => ({ value: item.id, label: item.is_official ? `${item.name} (primer sajta)` : item.name })),
  ]

  const { formProps, errors, error, sending } = useSubmit(
    (form) => {
      const day = form.get('day')
      const time = form.get('time')
      return collect({
        client: appointment ? undefined : required(form.get('client'), 'Izaberi klijenta.'),
        day: !day ? 'Izaberi dan.' : day < today() ? 'Termin mora biti u budućnosti.' : undefined,
        time: !time ? 'Upiši vreme.'
          : day && new Date(`${day}T${time}`) <= new Date() ? 'To vreme je već prošlo.' : undefined,
      })
    },
    async (form) => {
      const starts = toMoment(form.get('day'), form.get('time'))
      const data = {
        starts_at: starts,
        ends_at: new Date(new Date(starts).getTime() + Number(form.get('length')) * 60_000).toISOString(),
        location: form.get('location').trim() || null,
        focus: form.get('focus').trim() || null,
        ...trainingFrom(form.get('training')),
      }
      if (appointment) await updateAppointment(appointment.id, data)
      else await addAppointment(form.get('client'), data)
      await onSaved()
    },
  )

  const trainingFrom = (value) => {
    if (value === KEEP) return { workout_id: linked }
    return value && value !== NONE ? { template_id: Number(value) } : {}
  }

  return (
    <Modal
      title={appointment ? 'Izmeni termin' : 'Zakaži termin'}
      text={appointment?.other_name}
      onClose={onClose}
    >
      <form {...formProps} className={modal.form}>
        {!appointment && (
          <SelectField
            label="Klijent"
            name="client"
            placeholder="Izaberi klijenta"
            options={clients.map((client) => ({ value: client.collaboration_id, label: fullName(client) }))}
            defaultValue={clientId ?? (clients.length === 1 ? clients[0].collaboration_id : '')}
            error={errors.client}
          />
        )}
        <div className={modal.grid}>
          <TextField label="Dan" name="day" type="date" min={today()} defaultValue={from.day} error={errors.day} />
          <TextField label="Početak" name="time" type="time" defaultValue={from.time} error={errors.time} />
          <SelectField label="Trajanje" name="length" options={lengths.map((value) => ({ value, label: duration(value) }))} defaultValue={length} />
          <TextField label="Mesto (nije obavezno)" name="location" maxLength={160} placeholder="npr. Teretana, sala 2 ili online" defaultValue={appointment ? appointment.location ?? '' : location ?? ''} />
        </div>
        {/* Bez spiska izbor ne bi mogao da pokaže unapred izabran trening */}
        {(templates || templatesError) && (
          <SelectField
            label="Trening u ovom terminu"
            name="training"
            options={trainings}
            defaultValue={linked ? KEEP : templateId ?? NONE}
            help={templatesError || 'Tvoji treninzi i primeri sajta. Nov trening praviš na kartici Treninzi.'}
          />
        )}
        <TextField label="Fokus treninga (nije obavezno)" name="focus" maxLength={200} placeholder="npr. noge i stabilnost trupa" defaultValue={appointment?.focus ?? ''} />
        <p className={modal.hint}>
          <Icon name="kvacica-zelena" />
          {appointment
            ? 'Ako promeniš vreme, mesto ili trening, klijent ponovo potvrđuje termin.'
            : 'Termin i trening oboje odmah vidite u kalendaru, a važe kad ih klijent potvrdi.'}
        </p>
        <FormError>{error}</FormError>
        <div className={modal.actions}>
          <button type="button" className={modal.cancel} onClick={onClose}>Otkaži</button>
          <SubmitButton sending={sending || (!templates && !templatesError)} wide={false}>{appointment ? 'Sačuvaj' : 'Zakaži termin'}</SubmitButton>
        </div>
      </form>
    </Modal>
  )
}
