import { Link } from 'react-router'
import { changePassword } from '../../authApi.js'
import { FormError, PasswordField, SubmitButton } from '../../components/form/fields.jsx'
import { useSubmit } from '../../components/form/useSubmit.js'
import * as check from '../../components/form/validate.js'
import Modal from '../../components/Modal.jsx'
import modal from '../Profile/MeasurementModal.module.css'
import styles from './Settings.module.css'

const validate = (data) => check.collect({
  current: check.required(data.get('current'), 'Upiši trenutnu lozinku.'),
  password: check.newPassword(data.get('password')),
  repeated: check.repeatedPassword(data.get('repeated'), data.get('password')),
})

export default function PasswordModal({ onClose, onSaved }) {
  const { formProps, errors, error, sending } = useSubmit(validate, async (data) => {
    await changePassword(data.get('current'), data.get('password'))
    await onSaved()
  })
  return (
    <Modal title="Promeni lozinku" text="Na svim drugim uređajima ćeš morati ponovo da se prijaviš." onClose={onClose}>
      <form {...formProps} className={modal.form}>
        <PasswordField label="Trenutna lozinka" name="current" autoComplete="current-password" error={errors.current} />
        <PasswordField label="Nova lozinka" name="password" autoComplete="new-password" help={check.PASSWORD_HELP} error={errors.password} />
        <PasswordField label="Ponovi novu lozinku" name="repeated" autoComplete="new-password" error={errors.repeated} />
        <Link to="/zaboravljena-lozinka" className={styles.link}>Ne znam trenutnu lozinku</Link>
        <FormError>{error}</FormError>
        <div className={modal.actions}>
          <button type="button" className={modal.cancel} onClick={onClose}>Otkaži</button>
          <SubmitButton sending={sending} wide={false}>Sačuvaj lozinku</SubmitButton>
        </div>
      </form>
    </Modal>
  )
}
