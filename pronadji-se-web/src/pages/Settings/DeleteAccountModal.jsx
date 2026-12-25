import { useNavigate } from 'react-router'
import { useAuth } from '../../auth.jsx'
import { deleteAccount } from '../../authApi.js'
import { FormError, PasswordField, TextField } from '../../components/form/fields.jsx'
import { useSubmit } from '../../components/form/useSubmit.js'
import { collect, required } from '../../components/form/validate.js'
import Modal from '../../components/Modal.jsx'
import modal from '../Profile/MeasurementModal.module.css'
import styles from './Settings.module.css'

/** Potvrđuje se lozinkom, a ko se prijavljuje samo preko Google-a upisuje svoj email. */
export default function DeleteAccountModal({ user, hasPassword, onClose }) {
  const { refresh } = useAuth()
  const navigate = useNavigate()
  const { formProps, errors, error, sending } = useSubmit(
    (form) => collect(hasPassword
      ? { password: required(form.get('password'), 'Upiši lozinku.') }
      : { email: form.get('email').trim().toLowerCase() === user.email ? undefined : 'Upiši tačno svoju email adresu.' }),
    async (form) => {
      await deleteAccount(user.email, form.get('password'))
      // Prvo na drugu stranicu, jer bi podešavanja gosta poslala na prijavu
      navigate('/nalog-obrisan', { replace: true })
      await refresh()
    },
  )
  return (
    <Modal title="Obriši nalog?" text="Ovo ne može da se poništi. Trajno brišemo:" small onClose={onClose}>
      <form {...formProps} className={modal.form}>
        <ul className={styles.consequences}>
          <li>Profil, merenja i istorija napretka</li>
          <li>Planovi, treninzi i ciljevi</li>
          <li>Poruke, i kod osobe sa kojom si se dopisivao/la</li>
          <li>Zahtevi trenerima i saradnja</li>
          {user.is_trainer && <li>Trenerski profil, saradnje sa klijentima, termini, utisci i beleške</li>}
        </ul>
        {hasPassword
          ? <PasswordField label="Upiši lozinku da potvrdiš" name="password" autoComplete="current-password" error={errors.password} />
          : <TextField label={`Upiši svoj email (${user.email}) da potvrdiš`} name="email" type="email" autoCapitalize="none" autoComplete="off" error={errors.email} />}
        <FormError>{error}</FormError>
        <div className={modal.actions}>
          <button type="button" className={modal.cancel} onClick={onClose}>Otkaži</button>
          <button className={`button ${styles.deleteButton}`} disabled={sending}>{sending ? 'Sačekaj...' : 'Obriši trajno'}</button>
        </div>
      </form>
    </Modal>
  )
}
