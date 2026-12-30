import { useState } from 'react'
import { Link } from 'react-router'
import { APPOINTMENT_STATUSES, hoursText, isOpen, minutesOf, needsAnswer } from '../../appointments.js'
import Avatar from '../../components/Avatar.jsx'
import ConfirmButton from '../../components/ConfirmButton.jsx'
import { FormError } from '../../components/form/fields.jsx'
import Icon from '../../components/Icon.jsx'
import Modal from '../../components/Modal.jsx'
import { dayOf, longDay } from '../../dates.js'
import { cancelAppointment, finishAppointment } from '../../trainerApi.js'
import { duration } from '../../training.js'
import styles from './Appointment.module.css'

/** Prozor sa svim o jednom terminu. client: prazno ako je saradnja završena */
export default function AppointmentDetails({ appointment, client, onEdit, onClose, onChanged }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const late = needsAnswer(appointment)
  const rows = [
    ['termin-dan', longDay(dayOf(appointment.starts_at))],
    ['termin-sat', `${hoursText(appointment)} (${duration(minutesOf(appointment))})`],
    ['termin-mesto', appointment.location],
    ['tegic', appointment.workout_name && `Trening: ${appointment.workout_name}`],
    ['termin-fokus', appointment.focus && `Fokus: ${appointment.focus}`],
  ].filter(([, text]) => text)

  const finish = async () => {
    setBusy(true)
    setError('')
    try {
      await finishAppointment(appointment.id)
      await onChanged()
    } catch (problem) {
      setError(problem.message)
      setBusy(false)
    }
  }

  return (
    <Modal title="Termin" small onClose={onClose}>
      <div className={styles.details}>
        <div className={styles.person}>
          <Avatar name={appointment.other_name} url={client?.avatar_url} className={styles.avatar} />
          <h3>{appointment.other_name}</h3>
          <Status value={appointment.status} />
        </div>
        <ul>
          {rows.map(([icon, text]) => <li key={icon}><Icon name={icon} size={20} />{text}</li>)}
        </ul>
        {!client && <p className={styles.note}>Saradnja je završena, pa termin više ne može da se menja.</p>}
        {client && late && <p className={styles.note}>Vreme termina je prošlo. Označi da li je održan.</p>}
        <FormError>{error}</FormError>
        {client && isOpen(appointment) && (
          <div className={styles.buttons}>
            {late
              ? <button type="button" className="button button-green" disabled={busy} onClick={finish}>Održan je</button>
              : <button type="button" className="button button-outline" onClick={onEdit}>Izmeni ili pomeri</button>}
            <ConfirmButton
              question={late ? 'Termin ostaje upisan kao otkazan.' : 'Klijent dobija obaveštenje da je termin otkazan.'}
              confirm="Otkaži termin"
              onConfirm={async () => { await cancelAppointment(appointment.id); await onChanged() }}
            >
              {late ? 'Nije održan' : 'Otkaži termin'}
            </ConfirmButton>
          </div>
        )}
        {client && (
          <Link to={`/trener/klijenti/${client.collaboration_id}`} className={styles.link}>
            Otvori stranicu klijenta<Icon name="strelica-desno" />
          </Link>
        )}
      </div>
    </Modal>
  )
}

export function Status({ value }) {
  return <span className={`${styles.status} ${styles[value]}`}>{APPOINTMENT_STATUSES[value]}</span>
}
