import { FormError, SelectField, SubmitButton, TextField } from '../../components/form/fields.jsx'
import { useSubmit } from '../../components/form/useSubmit.js'
import { collect, required } from '../../components/form/validate.js'
import Icon from '../../components/Icon.jsx'
import Modal from '../../components/Modal.jsx'
import { minutesOf, nextHour } from '../../appointments.js'
import { dayOf, timeOf, toMoment, today } from '../../dates.js'
import { addAppointment, updateAppointment } from '../../trainerApi.js'
import { fullName } from '../../trainers.js'
import { duration } from '../../training.js'
import modal from '../Profile/MeasurementModal.module.css'

const LENGTHS = [30, 45, 60, 75, 90, 120]

/**
 * Nov termin, ili izmena postojećeg (`appointment`).
 * start: { day, time } na koji je trener kliknuo; clientId: unapred izabran klijent
 */
export default function AppointmentForm({ appointment, clients = [], clientId, start, location, onClose, onSaved }) {
  const from = appointment
    ? { day: dayOf(appointment.starts_at), time: timeOf(appointment.starts_at) }
    : { ...nextHour(), ...start }
  const length = appointment ? minutesOf(appointment) : 60
  const lengths = LENGTHS.includes(length) ? LENGTHS : [...LENGTHS, length].sort((a, b) => a - b)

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
        workout_id: appointment?.workout_id ?? null,
      }
      if (appointment) await updateAppointment(appointment.id, data)
      else await addAppointment(form.get('client'), data)
      await onSaved()
    },
  )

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
        <TextField label="Fokus treninga (nije obavezno)" name="focus" maxLength={200} placeholder="npr. noge i stabilnost trupa" defaultValue={appointment?.focus ?? ''} />
        <p className={modal.hint}>
          <Icon name="kvacica-zelena" />
          {appointment
            ? 'Ako promeniš vreme ili mesto, klijent ponovo potvrđuje termin.'
            : 'Klijent dobija obaveštenje i potvrđuje termin na stranici Moj plan.'}
        </p>
        <FormError>{error}</FormError>
        <div className={modal.actions}>
          <button type="button" className={modal.cancel} onClick={onClose}>Otkaži</button>
          <SubmitButton sending={sending} wide={false}>{appointment ? 'Sačuvaj' : 'Zakaži termin'}</SubmitButton>
        </div>
      </form>
    </Modal>
  )
}
