import { Link, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../../auth.jsx'
import { resetPassword } from '../../authApi.js'
import { FormError, PasswordField, SubmitButton } from '../../components/form/fields.jsx'
import { useSubmit } from '../../components/form/useSubmit.js'
import * as check from '../../components/form/validate.js'
import AuthCard from './AuthCard.jsx'
import { tokenFrom } from './token.js'
import styles from './Auth.module.css'

const validate = (data) => check.collect({
  password: check.newPassword(data.get('password')),
  repeated: check.repeatedPassword(data.get('repeated'), data.get('password')),
})

/** Otvara se iz emaila: /nova-lozinka#token=... */
export default function NewPassword() {
  const token = tokenFrom(useLocation().hash)
  const { refresh } = useAuth()
  const navigate = useNavigate()

  const { formProps, errors, error, sending } = useSubmit(validate, async (data) => {
    await resetPassword(token, data.get('password'))
    // Backend posle promene odjavljuje sve uređaje, pa i ovaj
    await refresh()
    navigate('/prijava', {
      replace: true,
      state: { notice: 'Lozinka je promenjena. Prijavi se novom lozinkom.' },
    })
  })

  if (!token) {
    return (
      <AuthCard title="Link nije ispravan" icon="katanac-ljubicasti">
        <p className={styles.text}>
          Otvori ceo link iz emaila koji smo ti poslali, ili zatraži novi.
        </p>
        <Link to="/zaboravljena-lozinka" className="button button-coral">Zatraži novi link</Link>
      </AuthCard>
    )
  }

  return (
    <AuthCard title="Nova lozinka" icon="katanac-ljubicasti">
      <p className={styles.text}>Izaberi lozinku koju ne koristiš na drugim sajtovima.</p>
      <form {...formProps}>
        <PasswordField
          label="Nova lozinka"
          name="password"
          autoComplete="new-password"
          help={check.PASSWORD_HELP}
          error={errors.password}
        />
        <PasswordField
          label="Ponovi lozinku"
          name="repeated"
          autoComplete="new-password"
          error={errors.repeated}
        />
        <FormError>{error}</FormError>
        <SubmitButton sending={sending}>Sačuvaj lozinku</SubmitButton>
      </form>
      {error && (
        <div className={styles.links}>
          <Link to="/zaboravljena-lozinka" className={styles.link}>Zatraži novi link</Link>
        </div>
      )}
    </AuthCard>
  )
}
