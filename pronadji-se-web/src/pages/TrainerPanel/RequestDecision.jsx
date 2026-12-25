import { useState } from 'react'
import { Link } from 'react-router'
import { FormError, SubmitButton, TextArea } from '../../components/form/fields.jsx'
import { useSubmit } from '../../components/form/useSubmit.js'
import { collect, required } from '../../components/form/validate.js'
import Icon from '../../components/Icon.jsx'
import Modal from '../../components/Modal.jsx'
import { acceptRequest, rejectRequest } from '../../trainerApi.js'
import { fullName } from '../../trainers.js'
import modal from '../Profile/MeasurementModal.module.css'
import styles from './RequestDecision.module.css'

const REASONS = [
  ['Trenutno nemam slobodnih termina', 'Zdravo, hvala ti na zahtevu. Trenutno nemam slobodnih termina, ali možeš ponovo da mi pišeš kasnije.'],
  ['Ne radim sa ovom vrstom cilja', 'Zdravo, hvala ti na zahtevu. Ne radim sa ovom vrstom cilja, pa ti je bolje da izabereš trenera koji se time bavi.'],
  ['Termini nam se ne poklapaju', 'Zdravo, hvala ti na zahtevu. Nažalost, termini nam se ne poklapaju.'],
  ['Napisaću svoju poruku', ''],
]

/** Dugmad „Prihvati“ i „Odbij“ sa svojim prozorima. onDone se poziva tek kada se prozor zatvori. */
export default function RequestDecision({ request, large, onDone }) {
  const [open, setOpen] = useState(null) // null | 'reject' | { id } prihvaćene saradnje
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const accept = async () => {
    setBusy(true)
    setError('')
    try {
      setOpen({ id: (await acceptRequest(request.id)).collaboration_id })
    } catch (problem) {
      setError(problem.message)
    }
    setBusy(false)
  }
  const close = async () => {
    await onDone()
    setOpen(null)
  }

  return (
    <div className={large ? styles.large : undefined}>
      <FormError>{error}</FormError>
      <div className={styles.buttons}>
        <button type="button" className={`button ${styles.accept}`} disabled={busy} onClick={accept}>
          <Icon name="prihvati" />{large ? 'Prihvati saradnju' : 'Prihvati'}
        </button>
        <button type="button" className={`button ${styles.reject}`} disabled={busy} onClick={() => setOpen('reject')}>
          <Icon name="odbij" />{large ? 'Odbij uz poruku' : 'Odbij'}
        </button>
      </div>
      {open === 'reject' && <RejectModal request={request} onClose={() => setOpen(null)} onSaved={close} />}
      {open?.id && (
        <Modal title="Saradnja je prihvaćena" small onClose={close}>
          <p className={styles.text}>
            {fullName(request)} dobija obaveštenje. Sada zajedno uređujete plan treninga, a ti možeš da
            zakažeš prvi termin.
          </p>
          <div className={modal.actions}>
            <button type="button" className={modal.cancel} onClick={close}>Zatvori</button>
            <Link to={`/trener/klijenti/${open.id}`} className={`button button-coral ${styles.open}`}>Otvori stranicu klijenta</Link>
          </div>
        </Modal>
      )}
    </div>
  )
}

function RejectModal({ request, onClose, onSaved }) {
  const [reason, setReason] = useState(0)
  const [reply, setReply] = useState(REASONS[0][1])
  const { formProps, errors, error, sending } = useSubmit(
    () => collect({ reply: required(reply, 'Napiši kratku poruku korisniku.') }),
    async () => {
      await rejectRequest(request.id, reply.trim())
      await onSaved()
    },
  )
  return (
    <Modal title="Odbij zahtev" text="Napiši kratak razlog, da korisnik ne ostane bez objašnjenja." onClose={onClose}>
      <form {...formProps} className={modal.form}>
        <fieldset className={styles.reasons}>
          <legend>Razlog</legend>
          {REASONS.map(([label, text], index) => (
            <label key={label}>
              <input type="radio" name="reason" checked={reason === index} onChange={() => { setReason(index); setReply(text) }} />
              {label}
            </label>
          ))}
        </fieldset>
        <TextArea label={`Poruka za: ${fullName(request)}`} name="reply" rows={3} maxLength={500} value={reply} onChange={(event) => setReply(event.target.value)} help="Uz tvoju poruku korisnik vidi i link ka drugim trenerima." error={errors.reply} />
        <FormError>{error}</FormError>
        <div className={modal.actions}>
          <button type="button" className={modal.cancel} onClick={onClose}>Otkaži</button>
          <SubmitButton sending={sending} wide={false}>Pošalji i odbij</SubmitButton>
        </div>
      </form>
    </Modal>
  )
}
