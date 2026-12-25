import ConfirmButton from '../../components/ConfirmButton.jsx'
import { FormError, SubmitButton, TextArea } from '../../components/form/fields.jsx'
import { useSubmit } from '../../components/form/useSubmit.js'
import { collect, required } from '../../components/form/validate.js'
import Modal from '../../components/Modal.jsx'
import { StarChoice } from '../../components/Stars.jsx'
import { deleteReview, saveReview } from '../../trainersApi.js'
import modal from '../Profile/MeasurementModal.module.css'

/** Jedan utisak po saradnji. Posle svake izmene ponovo čeka proveru. */
export default function ReviewModal({ collaboration, onClose, onSaved }) {
  const { review } = collaboration
  const { formProps, errors, error, sending } = useSubmit(
    (form) => collect({ rating: required(form.get('rating'), 'Izaberi ocenu.') }),
    async (form) => {
      await saveReview(collaboration.id, {
        rating: Number(form.get('rating')),
        body: form.get('body').trim() || null,
      })
      await onSaved()
    },
  )

  return (
    <Modal
      title={review ? 'Izmeni utisak' : 'Ostavi utisak'}
      text={`${collaboration.trainer_name} · utisak se objavljuje posle provere, sa tvojim imenom i početnim slovom prezimena.`}
      onClose={onClose}
    >
      <form {...formProps} className={modal.form}>
        <StarChoice selected={review?.rating} error={errors.rating} />
        <TextArea label="Utisak (nije obavezno)" name="body" maxLength={2000} rows={5} placeholder="Šta ti se dopalo, a šta bi moglo bolje?" defaultValue={review?.body ?? ''} help="Ne piši o svom zdravlju i ne navodi podatke drugih ljudi." />
        <FormError>{error}</FormError>
        <div className={modal.actions}>
          {review && (
            <ConfirmButton question="Trajno obrisati?" onConfirm={async () => { await deleteReview(collaboration.id); await onSaved() }}>
              Obriši utisak
            </ConfirmButton>
          )}
          <button type="button" className={modal.cancel} onClick={onClose}>Otkaži</button>
          <SubmitButton sending={sending} wide={false}>{review ? 'Sačuvaj' : 'Pošalji utisak'}</SubmitButton>
        </div>
      </form>
    </Modal>
  )
}
