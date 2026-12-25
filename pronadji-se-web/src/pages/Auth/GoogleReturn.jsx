import { Navigate, useSearchParams } from 'react-router'
import { useAuth } from '../../auth.jsx'
import { rememberedNext } from '../../authApi.js'
import { homeOf } from './GuestOnly.jsx'

// Šifre koje šalje backend (app/services/google.py)
const ERRORS = {
  otkazano: 'Prijava preko Google-a je otkazana.',
  email_nije_potvrdjen: 'Google nije potvrdio tvoju email adresu. Prijavi se emailom.',
  prijavi_se_lozinkom:
    'Već imaš nalog sa ovim emailom, ali email nije potvrđen. Prijavi se lozinkom ili otvori link iz emaila za potvrdu, pa pokušaj ponovo.',
  nalog_iskljucen: 'Ovaj nalog je isključen. Piši nam ako misliš da je greška.',
  google_vec_povezan: 'Ovaj Google nalog je već povezan sa drugim nalogom.',
}
const OTHER = 'Prijava preko Google-a nije uspela. Pokušaj ponovo ili se prijavi emailom.'

/** Backend posle Google-a uvek vraća na /?google=... Odavde korisnik ide na pravu stranicu. */
export default function GoogleReturn() {
  const [params] = useSearchParams()
  const { user } = useAuth()
  const result = params.get('google')

  if (!result || user === undefined) return null
  if (result === 'uspeh' && user) {
    return <Navigate to={rememberedNext() || homeOf(user)} replace />
  }
  if (result === 'prihvati_uslove') {
    const notice = 'Još nemaš nalog. Izaberi vrstu naloga i nastavi preko Google-a.'
    return <Navigate to="/registracija" replace state={{ notice }} />
  }
  return <Navigate to="/prijava" replace state={{ error: ERRORS[result] ?? OTHER }} />
}
