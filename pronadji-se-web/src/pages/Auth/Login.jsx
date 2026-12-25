import { Link, useLocation, useSearchParams } from 'react-router'
import { useAuth } from '../../auth.jsx'
import { login, safePath } from '../../authApi.js'
import { FormError, PasswordField, SubmitButton, TextField } from '../../components/form/fields.jsx'
import { useSubmit } from '../../components/form/useSubmit.js'
import * as check from '../../components/form/validate.js'
import AuthCard from './AuthCard.jsx'
import GoogleButton from './GoogleButton.jsx'
import styles from './Auth.module.css'

const validate = (data) => check.collect({
  email: check.email(data.get('email')),
  password: check.required(data.get('password'), 'Upiši lozinku.'),
})

export default function Login() {
  const { refresh } = useAuth()
  const { state } = useLocation()
  const [params] = useSearchParams()

  const { formProps, errors, error, sending } = useSubmit(validate, async (data) => {
    await login(data.get('email').trim(), data.get('password'))
    // Čim saznamo ko je prijavljen, GuestOnly ga vodi dalje
    if (!(await refresh())) throw new Error('Prijava nije uspela. Pokušaj ponovo.')
  })

  return (
    <AuthCard title="Prijavi se" className={styles.login}>
      <p className={styles.muted}>
        Prijavi se da bi pratio svoj plan, napredak i komunicirao sa trenerom.
      </p>
      {state?.notice && <p className={styles.notice} role="status">{state.notice}</p>}
      <FormError>{state?.error}</FormError>
      <GoogleButton next={safePath(params.get('dalje'))} />
      <form {...formProps}>
        <TextField
          label="Email adresa"
          name="email"
          type="email"
          autoComplete="username"
          placeholder="ime@email.com"
          error={errors.email}
        />
        <PasswordField
          label="Lozinka"
          name="password"
          autoComplete="current-password"
          placeholder="••••••••"
          error={errors.password}
        />
        <div className={styles.links}>
          <Link to="/zaboravljena-lozinka" className={styles.link}>Zaboravljena lozinka?</Link>
        </div>
        <FormError>{error}</FormError>
        <SubmitButton sending={sending}>Prijavi se</SubmitButton>
      </form>
      <div className={styles.links}>
        <span className={styles.small}>
          Nemaš nalog? <Link to="/registracija" className={styles.link}>Registruj se</Link>
        </span>
        <Link to="/registracija/trener" className={styles.link}>
          Personalni trener? Napravi trenerski nalog →
        </Link>
      </div>
    </AuthCard>
  )
}
