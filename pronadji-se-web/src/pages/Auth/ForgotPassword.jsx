import { useState } from 'react'
import { Link } from 'react-router'
import { forgotPassword } from '../../authApi.js'
import { FormError, SubmitButton, TextField } from '../../components/form/fields.jsx'
import { useSubmit } from '../../components/form/useSubmit.js'
import * as check from '../../components/form/validate.js'
import AuthCard from './AuthCard.jsx'
import Resend from './Resend.jsx'
import styles from './Auth.module.css'

const validate = (data) => check.collect({ email: check.email(data.get('email')) })

export default function ForgotPassword() {
  const [sentTo, setSentTo] = useState('')
  const { formProps, errors, error, sending } = useSubmit(validate, async (data) => {
    const email = data.get('email').trim()
    await forgotPassword(email)
    setSentTo(email)
  })

  if (sentTo) {
    return (
      <AuthCard key="sent" title="Proveri email" icon="koverta">
        <p className={styles.text} role="status">
          Ako postoji nalog sa ovom adresom, na nju je stigao link za novu lozinku. Link važi 60
          minuta. Ako ga ne vidiš, pogledaj i folder Nepoželjno (Spam).
        </p>
        <Link to="/prijava" className="button button-coral">Nazad na prijavu</Link>
        <div className={styles.links}><Resend send={() => forgotPassword(sentTo)} /></div>
      </AuthCard>
    )
  }

  return (
    <AuthCard title="Zaboravljena lozinka" icon="katanac-ljubicasti">
      <p className={styles.text}>
        Upiši email sa kojim si napravio/la nalog i poslaćemo ti link za novu lozinku.
      </p>
      <form {...formProps}>
        <TextField
          label="Email adresa"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="ime@email.com"
          error={errors.email}
        />
        <FormError>{error}</FormError>
        <SubmitButton sending={sending}>Pošalji link</SubmitButton>
      </form>
      <div className={styles.links}>
        <Link to="/prijava" className={styles.link}>Nazad na prijavu</Link>
      </div>
    </AuthCard>
  )
}
