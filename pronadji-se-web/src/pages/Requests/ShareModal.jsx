import { useState } from 'react'
import { Checkbox, FormError, SubmitButton } from '../../components/form/fields.jsx'
import { useSubmit } from '../../components/form/useSubmit.js'
import { collect } from '../../components/form/validate.js'
import Modal from '../../components/Modal.jsx'
import { BODY_SCOPES } from '../../trainers.js'
import { updateCollaboration, updateRequestShare } from '../../trainersApi.js'
import BodyConsent, { CONSENT_ERROR } from '../Profile/BodyConsent.jsx'
import modal from '../Profile/MeasurementModal.module.css'
import { saveConsent } from '../Profile/measurementForm.js'
import ShareFields from '../Trainers/ShareFields.jsx'

const sharesBody = (form) => form.getAll('share').some((scope) => BODY_SCOPES.includes(scope))

/** Šta trener sme da vidi. collaboration: popunjeno kada saradnja već traje */
export default function ShareModal({ request, collaboration, consent, onClose, onSaved }) {
  const [asksConsent, setAsksConsent] = useState(false)
  const { formProps, errors, error, sending } = useSubmit(
    (form) => collect({
      body_consent: !consent && sharesBody(form) && !form.get('body_consent')
        ? CONSENT_ERROR.replace('sačuvamo', 'podelimo') : undefined,
    }),
    async (form) => {
      await saveConsent(form)
      const share = form.getAll('share')
      if (collaboration) {
        await updateCollaboration({ share, count_weight_loss: !!form.get('count_weight_loss') })
      } else {
        await updateRequestShare(request.id, share)
      }
      await onSaved()
    },
  )
  const onChange = (event) => {
    formProps.onChange(event)
    setAsksConsent(!consent && sharesBody(new FormData(event.currentTarget)))
  }

  return (
    <Modal title="Šta deliš sa trenerom" text={request.trainer_name} onClose={onClose}>
      <form {...formProps} onChange={onChange} className={modal.form}>
        <ShareFields selected={collaboration?.shared ?? request.shared} active={!!collaboration} />
        {asksConsent && <BodyConsent error={errors.body_consent} />}
        {collaboration && (
          <Checkbox
            name="count_weight_loss"
            defaultChecked={collaboration.count_weight_loss}
            label="Računaj i moj rezultat u javni zbir skinutih kilograma. Vidi se samo zbir više klijenata, bez imena."
          />
        )}
        <FormError>{error}</FormError>
        <div className={modal.actions}>
          <button type="button" className={modal.cancel} onClick={onClose}>Otkaži</button>
          <SubmitButton sending={sending} wide={false}>Sačuvaj</SubmitButton>
        </div>
      </form>
    </Modal>
  )
}
